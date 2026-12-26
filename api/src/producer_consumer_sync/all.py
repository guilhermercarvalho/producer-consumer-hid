import json
import multiprocessing
import os
import queue
import random
import time
import uuid
from typing import Any, Callable

import redis
import redis.exceptions

if multiprocessing.get_start_method(allow_none=True) != "spawn":
    multiprocessing.set_start_method("spawn", force=True)

MAX_BUFFER_SIZE = int(os.getenv("BUFFER_CAPACITY", "10000"))
DEFAULT_REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

# Tempo máximo de espera de uma operação no buffer, em segundos.
# Mantém o loop responsivo ao stop_event sem transformar buffer vazio em erro.
INSERT_TIMEOUT = 0.1
REMOVE_TIMEOUT = 0.2


class BufferUnavailable(RuntimeError):
    """Buffer externo (Redis) indisponível."""


class BufferStrategy:
    def insert(self, item: Any) -> bool:
        raise NotImplementedError

    def remove(self) -> Any | None:
        raise NotImplementedError

    def size(self) -> int:
        raise NotImplementedError

    def close(self) -> None:
        raise NotImplementedError


class _MetricsMixin:
    metrics: dict
    locks: dict

    def _inc(self, name: str) -> None:
        with self.locks["state"]:
            self.metrics[name].value += 1

    def _add(self, name: str, value: float) -> None:
        with self.locks["state"]:
            self.metrics[name].value += value


class QueueBuffer(_MetricsMixin, BufferStrategy):
    def __init__(
        self, queue: Any, metrics: dict, locks: dict, capacity: int = MAX_BUFFER_SIZE
    ):
        self.queue = queue
        self.metrics = metrics
        self.locks = locks
        self.capacity = capacity

    def insert(self, item: Any) -> bool:
        try:
            # O timestamp permite medir a latência real (tempo no buffer).
            self.queue.put((time.time(), item), block=True, timeout=INSERT_TIMEOUT)
        except queue.Full:
            self._inc("insert_errors")
            return False

        self._inc("produced")
        return True

    def remove(self) -> Any | None:
        try:
            produced_at, item = self.queue.get(block=True, timeout=REMOVE_TIMEOUT)
        except queue.Empty:
            # Buffer vazio não é erro: o consumidor apenas aguarda o produtor.
            return None

        self._inc("consumed")
        self._add("latency_total_ms", (time.time() - produced_at) * 1000)
        return item

    def size(self) -> int:
        return self.queue.qsize()

    def close(self) -> None:
        while True:
            try:
                self.queue.get_nowait()
            except queue.Empty:
                break


class RedisBuffer(_MetricsMixin, BufferStrategy):
    def __init__(
        self,
        metrics: dict,
        locks: dict,
        channel: str = "buffer_channel",
        capacity: int = MAX_BUFFER_SIZE,
        redis_url: str | None = None,
    ):
        self.metrics = metrics
        self.locks = locks
        self.channel = channel
        self.capacity = capacity
        self.redis_url = redis_url or os.getenv("REDIS_URL") or DEFAULT_REDIS_URL
        self._client: redis.Redis | None = None
        self._connect()

    def _create_client(self) -> redis.Redis:
        return redis.Redis.from_url(
            self.redis_url,
            socket_connect_timeout=1,
            socket_timeout=1,
            decode_responses=True,
        )

    def _connect(self) -> redis.Redis:
        client = self._create_client()
        try:
            client.ping()
        except redis.exceptions.RedisError as exc:
            raise BufferUnavailable(
                f"Não foi possível conectar ao Redis em {self.redis_url}: {exc}"
            ) from exc
        self._client = client
        return client

    @property
    def redis(self) -> redis.Redis:
        # O cliente é criado sob demanda para que o objeto possa ser enviado
        # aos processos filhos (o cliente em si não é picklable).
        if self._client is None:
            self._client = self._create_client()
        return self._client

    def __getstate__(self) -> dict:
        state = self.__dict__.copy()
        state["_client"] = None
        return state

    def __setstate__(self, state: dict) -> None:
        self.__dict__.update(state)

    def insert(self, item: Any) -> bool:
        try:
            if self.redis.llen(self.channel) >= self.capacity:
                self._inc("insert_errors")
                return False
            self.redis.rpush(self.channel, json.dumps({"t": time.time(), "v": item}))
        except (redis.exceptions.RedisError, TypeError):
            self._inc("insert_errors")
            return False

        self._inc("produced")
        return True

    def remove(self) -> Any | None:
        try:
            raw = self.redis.lpop(self.channel)
        except redis.exceptions.RedisError:
            self._inc("remove_errors")
            return None

        if raw is None:
            return None

        if not isinstance(raw, (str, bytes)):
            return None

        entry = json.loads(raw)
        self._inc("consumed")
        self._add("latency_total_ms", (time.time() - entry["t"]) * 1000)
        return entry["v"]

    def size(self) -> int:
        try:
            return self.redis.llen(self.channel)
        except redis.exceptions.RedisError:
            return 0

    def close(self) -> None:
        try:
            self.redis.delete(self.channel)
        except redis.exceptions.RedisError:
            pass


class Producer:
    def __init__(
        self,
        buffer: BufferStrategy,
        produce: Callable[[], Any],
        stop_event: Any,
        metrics: dict,
        locks: dict,
        delay: float = 0.0,
        max_iterations: float = float("inf"),
    ):
        self.buffer = buffer
        self.produce = produce
        self.stop_event = stop_event
        self.metrics = metrics
        self.locks = locks
        self.delay = max(0.0, delay)
        self.max_iterations = max_iterations

    def run(self) -> None:
        iteration = 0
        while not self.stop_event.is_set() and iteration < self.max_iterations:
            item = self.produce()
            self.buffer.insert(item)

            # O ritmo configurado vale para cada item produzido.
            if self.delay:
                self.stop_event.wait(self.delay)

            iteration += 1


class Consumer:
    def __init__(
        self,
        buffer: BufferStrategy,
        consume: Callable[[Any], Any],
        stop_event: Any,
        metrics: dict,
        locks: dict,
        delay: float = 0.0,
        max_iterations: float = float("inf"),
    ):
        self.buffer = buffer
        self.consume = consume
        self.stop_event = stop_event
        self.metrics = metrics
        self.locks = locks
        self.delay = max(0.0, delay)
        self.max_iterations = max_iterations

    def run(self) -> None:
        iteration = 0
        while not self.stop_event.is_set() and iteration < self.max_iterations:
            item = self.buffer.remove()

            if item is not None:
                self.consume(item)
                # O ritmo configurado vale para cada item consumido.
                if self.delay:
                    self.stop_event.wait(self.delay)

            iteration += 1


def produce() -> int:
    return random.randint(1, 1000)


def consume(item: Any) -> None:
    pass


def _run_producer(
    buffer: BufferStrategy,
    produce_fn: Callable[[], Any],
    stop_event: Any,
    metrics: dict,
    locks: dict,
    delay: float,
) -> None:
    Producer(buffer, produce_fn, stop_event, metrics, locks, delay).run()


def _run_consumer(
    buffer: BufferStrategy,
    consume_fn: Callable[[Any], Any],
    stop_event: Any,
    metrics: dict,
    locks: dict,
    delay: float,
) -> None:
    Consumer(buffer, consume_fn, stop_event, metrics, locks, delay).run()


class ProcessManager:
    def __init__(self, capacity: int = MAX_BUFFER_SIZE):
        self.capacity = capacity
        self.manager = multiprocessing.Manager()
        # Estado compartilhado entre a API (pai) e os workers (filhos).
        self.processes: dict[str, dict] = {}
        self.metrics: dict[str, dict] = {}
        self._procs: dict[
            str, tuple[multiprocessing.Process, multiprocessing.Process]
        ] = {}
        self.locks = {"state": self.manager.Lock()}

    def _create_buffer(
        self, buffer_type: str, process_id: str, metrics: dict
    ) -> BufferStrategy:
        if buffer_type == "queue":
            buffer_queue = self.manager.Queue(maxsize=self.capacity)
            return QueueBuffer(buffer_queue, metrics, self.locks, self.capacity)

        if buffer_type == "redis":
            return RedisBuffer(metrics, self.locks, process_id, self.capacity)

        raise ValueError("buffer_type deve ser 'queue' ou 'redis'")

    def start_process(
        self,
        buffer_type: str = "queue",
        producer_rate: float = 1000,
        consumer_rate: float = 1000,
    ) -> str:
        """Inicia produtor e consumidor. Os rates são delays em milissegundos."""
        process_id = str(uuid.uuid4())
        stop_event = self.manager.Event()
        metrics = {
            "produced": self.manager.Value("i", 0),
            "consumed": self.manager.Value("i", 0),
            "insert_errors": self.manager.Value("i", 0),
            "remove_errors": self.manager.Value("i", 0),
            "latency_total_ms": self.manager.Value("d", 0.0),
        }

        buffer = self._create_buffer(buffer_type, process_id, metrics)

        self.processes[process_id] = {
            "buffer_type": buffer_type,
            "buffer": buffer,
            "stop_event": stop_event,
            "start_time": time.time(),
            "producer_rate": producer_rate,
            "consumer_rate": consumer_rate,
        }
        self.metrics[process_id] = metrics

        producer_proc = multiprocessing.Process(
            target=_run_producer,
            args=(
                buffer,
                produce,
                stop_event,
                metrics,
                self.locks,
                producer_rate / 1000,
            ),
            name=f"producer-{process_id[:8]}",
            daemon=True,
        )
        consumer_proc = multiprocessing.Process(
            target=_run_consumer,
            args=(
                buffer,
                consume,
                stop_event,
                metrics,
                self.locks,
                consumer_rate / 1000,
            ),
            name=f"consumer-{process_id[:8]}",
            daemon=True,
        )

        producer_proc.start()
        consumer_proc.start()

        self._procs[process_id] = (producer_proc, consumer_proc)
        return process_id

    def _join(self, proc: multiprocessing.Process | None, timeout: float = 1.0) -> None:
        if proc is None:
            return
        proc.join(timeout=timeout)
        if proc.is_alive():
            proc.terminate()
            proc.join(timeout=timeout)

    def cleanup_process(self, process_id: str) -> bool:
        proc = self.processes.pop(process_id, None)
        if proc is None:
            return False

        proc["stop_event"].set()

        producer_proc, consumer_proc = self._procs.pop(process_id, (None, None))
        self._join(producer_proc)
        self._join(consumer_proc)

        proc["buffer"].close()
        self.metrics.pop(process_id, None)
        return True

    def stop_process(self, process_id: str) -> bool:
        return self.cleanup_process(process_id)

    def get_process_status(self, process_id: str) -> dict | None:
        proc = self.processes.get(process_id)
        if proc is None:
            return None

        metrics = self.metrics[process_id]
        try:
            size = proc["buffer"].size()
        except Exception:
            size = 0

        elapsed = max(0.001, time.time() - proc["start_time"])
        produced = metrics["produced"].value
        consumed = metrics["consumed"].value
        errors = metrics["insert_errors"].value + metrics["remove_errors"].value
        latency_total = metrics["latency_total_ms"].value

        return {
            "buffer_type": proc["buffer_type"],
            "running": not proc["stop_event"].is_set(),
            "capacity": self.capacity,
            "producer_rate": proc["producer_rate"],
            "consumer_rate": proc["consumer_rate"],
            "produced": produced,
            "consumed": consumed,
            "buffer_size": size,
            "queue_length": size,
            "buffer_utilization": (
                min(100.0, (size / self.capacity) * 100) if self.capacity else 0.0
            ),
            "items_processed": consumed,
            "processing_time": 0.0,
            "total_time": elapsed,
            "throughput": consumed / elapsed,
            "efficiency": (consumed / produced * 100) if produced else 0.0,
            "error_rate": (
                (errors / (produced + consumed + errors) * 100)
                if (produced + consumed + errors)
                else 0.0
            ),
            # Já em milissegundos (tempo médio do item dentro do buffer).
            "latency": (latency_total / consumed) if consumed else 0.0,
        }
