.PHONY: install install-api install-web run run-api run-web demo test test-api test-web lint build deploy up down

install: install-api install-web

install-api:
	pip install -r api/requirements/dev.txt

install-web:
	cd web && npm ci

# Sobe a API Flask + Socket.IO em http://localhost:5000
run: run-api

run-api:
	PYTHONPATH=api/src python -m producer_consumer_sync.app

# Sobe o frontend (Vite) em http://localhost:5173
run-web:
	cd web && npm run dev

# Demo didática em terminal (threads/semáforos)
demo:
	python api/src/producer_consumer_sync/core.py

test: test-api

test-api:
	cd api && pytest tests/ -q

test-web:
	cd web && npm run typecheck && npm run lint

build:
	cd web && npm run build

lint:
	cd api && flake8 src/producer_consumer_sync/all.py src/producer_consumer_sync/app.py src/producer_consumer_sync/__main__.py tests/test_all.py tests/test_app.py
	cd api && mypy --ignore-missing-imports src/producer_consumer_sync/all.py src/producer_consumer_sync/app.py
	cd web && npm run typecheck
	cd web && npm run lint

# Publica o build do frontend (app + demo standalone) no GitHub Pages
deploy: build
	cd web && npm run deploy

up:
	docker compose up --build

down:
	docker compose down
