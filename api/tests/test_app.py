import time

import pytest

from src.producer_consumer_sync.app import create_app


@pytest.fixture
def api():
    application = create_app(capacity=50)
    yield application
    for process_id in list(application.process_manager.processes):
        application.process_manager.stop_process(process_id)
    application.process_manager.manager.shutdown()


@pytest.fixture
def client(api):
    return api.app.test_client()


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json() == {"status": "ok", "capacity": 50}


def test_start_status_and_stop(client):
    response = client.post(
        "/start",
        json={"buffer_type": "queue", "producer_rate": 100, "consumer_rate": 100},
    )

    assert response.status_code == 200
    body = response.get_json()
    assert body["buffer_type"] == "queue"
    assert body["capacity"] == 50
    process_id = body["process_id"]

    time.sleep(0.6)
    status = client.get(f"/status/{process_id}").get_json()

    assert status["running"] is True
    assert status["produced"] > 0
    assert status["consumed"] > 0
    assert status["capacity"] == 50
    assert status["producer_rate"] == 100
    assert status["consumer_rate"] == 100
    # Latência já vem em ms; não deve chegar a segundos neste cenário.
    assert 0 <= status["latency"] < 1000

    stop_response = client.post(f"/stop/{process_id}")
    assert stop_response.status_code == 200
    assert client.get(f"/status/{process_id}").status_code == 404
    assert client.post(f"/stop/{process_id}").status_code == 404


@pytest.mark.parametrize(
    "payload",
    [
        {"buffer_type": "invalid"},
        {"producer_rate": 0},
        {"producer_rate": -1},
        {"consumer_rate": 0},
        {"producer_rate": "abc"},
        {"consumer_rate": 60_001},
    ],
)
def test_start_rejects_invalid_payload(client, payload):
    assert client.post("/start", json=payload).status_code == 400


def test_start_rejects_non_json_body(client):
    assert client.post("/start", data="not json").status_code == 400


def test_unknown_process_returns_404(client):
    assert client.get("/status/does-not-exist").status_code == 404
    assert client.post("/stop/does-not-exist").status_code == 404


def test_redis_unavailable_returns_503(client, monkeypatch):
    monkeypatch.setenv("REDIS_URL", "redis://127.0.0.1:1")
    response = client.post(
        "/start",
        json={"buffer_type": "redis", "producer_rate": 100, "consumer_rate": 100},
    )

    assert response.status_code == 503
    assert "Redis" in response.get_json()["error"]
