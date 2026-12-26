import multiprocessing
import time

import pytest
from fakeredis import FakeRedis

from src.producer_consumer_sync.all import (
    MAX_BUFFER_SIZE,
    Consumer,
    ProcessManager,
    Producer,
    QueueBuffer,
    RedisBuffer,
    consume,
    produce,
)


@pytest.fixture
def manager():
    manager = multiprocessing.Manager()
    yield manager
    manager.shutdown()


@pytest.fixture
def metrics(manager):
    return {
        "produced": manager.Value("i", 0),
        "consumed": manager.Value("i", 0),
        "insert_errors": manager.Value("i", 0),
        "remove_errors": manager.Value("i", 0),
        "latency_total_ms": manager.Value("d", 0.0),
    }


@pytest.fixture
def locks(manager):
    return {"state": manager.Lock()}


@pytest.fixture
def queue_buffer(manager, metrics, locks):
    return QueueBuffer(manager.Queue(maxsize=10), metrics, locks, capacity=10)


@pytest.fixture
def redis_buffer(monkeypatch, metrics, locks):
    fake = FakeRedis(decode_responses=True)
    monkeypatch.setattr(
        "src.producer_consumer_sync.all.redis.Redis.from_url",
        lambda *args, **kwargs: fake,
    )
    return RedisBuffer(metrics, locks, channel="test_channel", capacity=10)


# ---------------------------------------------------------------------------
# QueueBuffer
# ---------------------------------------------------------------------------


def test_queue_buffer_insert_remove(queue_buffer, metrics):
    assert queue_buffer.insert(123) is True
    assert queue_buffer.size() == 1
    assert metrics["produced"].value == 1

    assert queue_buffer.remove() == 123
    assert queue_buffer.size() == 0
    assert metrics["consumed"].value == 1
    assert metrics["latency_total_ms"].value >= 0


def test_queue_buffer_remove_empty_is_not_error(queue_buffer, metrics):
    assert queue_buffer.remove() is None
    assert metrics["remove_errors"].value == 0


def test_queue_buffer_insert_full_counts_error(manager, metrics, locks):
    buffer = QueueBuffer(manager.Queue(maxsize=1), metrics, locks, capacity=1)
    assert buffer.insert(1) is True
    assert buffer.insert(2) is False
    assert metrics["insert_errors"].value == 1
    assert buffer.size() == 1


def test_queue_buffer_close_drains(manager, metrics, locks):
    buffer = QueueBuffer(manager.Queue(maxsize=2), metrics, locks, capacity=2)
    buffer.insert(1)
    buffer.insert(2)
    buffer.close()
    assert buffer.size() == 0


# ---------------------------------------------------------------------------
# RedisBuffer
# ---------------------------------------------------------------------------


def test_redis_buffer_insert_remove(redis_buffer, metrics):
    assert redis_buffer.insert(123) is True
    assert redis_buffer.size() == 1
    assert metrics["produced"].value == 1

    assert redis_buffer.remove() == 123
    assert redis_buffer.size() == 0
    assert metrics["consumed"].value == 1


def test_redis_buffer_remove_empty_is_not_error(redis_buffer, metrics):
    assert redis_buffer.remove() is None
    assert metrics["remove_errors"].value == 0


def test_redis_buffer_respects_capacity(redis_buffer, metrics):
    for value in range(10):
        assert redis_buffer.insert(value) is True

    assert redis_buffer.insert(999) is False
    assert metrics["insert_errors"].value == 1
    assert redis_buffer.size() == 10


def test_redis_buffer_close_deletes_channel(redis_buffer):
    redis_buffer.insert(1)
    redis_buffer.close()
    assert redis_buffer.size() == 0


def test_redis_buffer_can_be_sent_to_child_processes(redis_buffer):
    import pickle

    clone = pickle.loads(pickle.dumps(redis_buffer))

    # O cliente Redis não é picklable; ele é recriado no processo filho.
    assert clone._client is None
    assert clone.channel == redis_buffer.channel
    assert clone.redis is not None


# ---------------------------------------------------------------------------
# Producer / Consumer
# ---------------------------------------------------------------------------


def test_producer_respects_delay(queue_buffer, manager, metrics, locks):
    stop_event = manager.Event()
    producer = Producer(
        queue_buffer, produce, stop_event, metrics, locks, delay=0.05, max_iterations=3
    )

    started = time.time()
    producer.run()
    elapsed = time.time() - started

    assert metrics["produced"].value == 3
    # 3 itens => pelo menos 2 esperas de 50ms entre eles.
    assert elapsed >= 0.09


def test_consumer_respects_delay(queue_buffer, manager, metrics, locks):
    stop_event = manager.Event()
    for value in (1, 2):
        queue_buffer.insert(value)

    consumer = Consumer(
        queue_buffer, consume, stop_event, metrics, locks, delay=0.05, max_iterations=2
    )

    started = time.time()
    consumer.run()
    elapsed = time.time() - started

    assert metrics["consumed"].value == 2
    assert elapsed >= 0.04


def test_stop_event_interrupts_delay(queue_buffer, manager, metrics, locks):
    stop_event = manager.Event()
    stop_event.set()

    producer = Producer(
        queue_buffer, produce, stop_event, metrics, locks, delay=10, max_iterations=1
    )
    started = time.time()
    producer.run()

    assert time.time() - started < 1
    assert metrics["produced"].value == 0


# ---------------------------------------------------------------------------
# ProcessManager (integração com multiprocessing real)
# ---------------------------------------------------------------------------


def test_process_manager_runs_producer_and_consumer():
    process_manager = ProcessManager(capacity=100)
    process_id = process_manager.start_process(
        "queue", producer_rate=100, consumer_rate=100
    )
    try:
        time.sleep(0.6)
        status = process_manager.get_process_status(process_id)

        assert status is not None
        assert status["running"] is True
        assert status["produced"] > 0
        assert status["consumed"] > 0
        assert status["capacity"] == 100
        assert (
            abs(status["buffer_size"] - (status["produced"] - status["consumed"])) <= 1
        )
    finally:
        assert process_manager.stop_process(process_id) is True

    assert process_manager.get_process_status(process_id) is None
    assert process_manager.stop_process(process_id) is False


def test_process_manager_bounds_the_buffer():
    process_manager = ProcessManager(capacity=2)
    process_id = process_manager.start_process(
        "queue", producer_rate=10, consumer_rate=1000
    )
    try:
        time.sleep(0.9)
        status = process_manager.get_process_status(process_id)
        assert status["buffer_size"] <= 2
        assert status["buffer_utilization"] <= 100
        assert status["error_rate"] > 0
    finally:
        process_manager.stop_process(process_id)


def test_process_manager_rejects_unknown_buffer_type():
    process_manager = ProcessManager()
    with pytest.raises(ValueError):
        process_manager.start_process("unknown")


def test_max_buffer_size_default():
    assert MAX_BUFFER_SIZE > 0
