import pytest

pytest.skip(
    "app_old.py é uma implementação legada mantida apenas para consulta; "
    "os testes da API atual estão em tests/test_app.py.",
    allow_module_level=True,
)

import threading  # noqa: E402,F401
import time  # noqa: E402,F401

from src.producer_consumer_sync.organize.app_old import app  # noqa: E402


@pytest.fixture
def client():
    return app.test_client()


def test_start(client):
    response = client.post("/start")
    assert response.status_code == 200
    assert response.json["id"] == 0
    # Verifique se o processo foi criado corretamente
    assert len(app.processes) == 1


def test_stop(client):
    # Crie um processo
    response = client.post("/start")
    process_id = response.json["id"]

    # Pare o processo
    response = client.post(f"/stop/{process_id}")
    assert response.status_code == 200
    assert response.json["message"] == "Processo parado"
    # Verifique se o processo foi parado corretamente
    assert process_id not in app.processes


def test_stats(client):
    # Crie um processo
    response = client.post("/start")
    process_id = response.json["id"]

    # Obtenha as estatísticas do processo
    response = client.get(f"/stats/{process_id}")
    assert response.status_code == 200
    assert "production" in response.json
