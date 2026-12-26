import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO

from .all import MAX_BUFFER_SIZE, BufferUnavailable, ProcessManager

DEFAULT_CORS_ORIGINS = "http://localhost:5173"
MAX_RATE_MS = 60_000


def _cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS)
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _parse_rate(value, field: str) -> float:
    try:
        rate = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field} deve ser um número (delay em milissegundos)")

    if rate <= 0:
        raise ValueError(f"{field} deve ser maior que zero")
    if rate > MAX_RATE_MS:
        raise ValueError(f"{field} deve ser menor ou igual a {MAX_RATE_MS}")

    return rate


class App:
    def __init__(self, capacity: int = MAX_BUFFER_SIZE):
        self.app = Flask(__name__)
        CORS(self.app, origins=_cors_origins())
        self.socketio = SocketIO(self.app, cors_allowed_origins=_cors_origins())
        self.process_manager = ProcessManager(capacity=capacity)
        self.setup_routes()
        self.setup_socketio_handlers()

    def setup_routes(self):
        self.app.add_url_rule("/start", "start", self.start, methods=["POST"])
        self.app.add_url_rule(
            "/status/<process_id>", "get_status", self.get_status, methods=["GET"]
        )
        self.app.add_url_rule("/stop/<process_id>", "stop", self.stop, methods=["POST"])
        self.app.add_url_rule("/health", "health", self.health, methods=["GET"])

    def setup_socketio_handlers(self):
        @self.socketio.on("connect")
        def handle_connect():
            print("Cliente conectado ao WebSocket")

    def start(self):
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"error": "Corpo JSON inválido"}), 400

        buffer_type = payload.get("buffer_type", "queue")
        if buffer_type not in ("queue", "redis"):
            return jsonify({"error": "buffer_type deve ser 'queue' ou 'redis'"}), 400

        try:
            producer_rate = _parse_rate(
                payload.get("producer_rate", 1000), "producer_rate"
            )
            consumer_rate = _parse_rate(
                payload.get("consumer_rate", 1000), "consumer_rate"
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        try:
            process_id = self.process_manager.start_process(
                buffer_type, producer_rate, consumer_rate
            )
        except BufferUnavailable as exc:
            return jsonify({"error": str(exc)}), 503
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        return (
            jsonify(
                {
                    "process_id": process_id,
                    "buffer_type": buffer_type,
                    "capacity": self.process_manager.capacity,
                    "producer_rate": producer_rate,
                    "consumer_rate": consumer_rate,
                }
            ),
            200,
        )

    def get_status(self, process_id: str):
        status = self.process_manager.get_process_status(process_id)
        if status is None:
            return jsonify({"error": "Processo não encontrado"}), 404
        return jsonify(status), 200

    def stop(self, process_id: str):
        if not self.process_manager.stop_process(process_id):
            return jsonify({"error": "Processo não encontrado"}), 404
        return jsonify({"message": f"Processo {process_id} parado"}), 200

    def health(self):
        return jsonify({"status": "ok", "capacity": self.process_manager.capacity}), 200


def create_app(capacity: int | None = None) -> App:
    return App(capacity=capacity or MAX_BUFFER_SIZE)


def main() -> None:
    application = create_app()
    application.socketio.run(
        application.app,
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG") == "1",
        use_reloader=False,
        allow_unsafe_werkzeug=True,
    )


if __name__ == "__main__":
    main()
