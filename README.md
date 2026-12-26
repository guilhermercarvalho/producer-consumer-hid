# Produtor–Consumidor

Simulador interativo do problema clássico **produtor–consumidor** com buffer limitado.
Produtores geram itens, consumidores retiram do buffer e a interface mostra o estado em
tempo real (buffer, vazão, latência, erros).

Este é um monorepo com três partes:

| Pasta | O que é |
| --- | --- |
| [`api/`](api) | Backend Flask + Socket.IO + `multiprocessing` (buffer em `Queue` ou Redis) e a demo didática de terminal (`core.py`) |
| [`web/`](web) | Frontend React + TypeScript + Vite + Tailwind. Contém o app integrado à API (`/`) e a demo standalone (`/demo/`) |
| [`docs/archive/`](docs/archive) | Notas antigas mantidas apenas como referência |

## Demonstração online

🔗 https://guilhermercarvalho.github.io/producer-consumer-hid/

- `/` — frontend integrado à API. No GitHub Pages não há backend rodando; para iniciar
  processos use a API localmente (veja abaixo) ou abra a demo standalone.
- `/demo/` — simulador standalone que roda 100% no navegador, sem API.

## Rodando localmente

Pré-requisitos: Python 3.11+ e Node.js 20.19+ (ou 22.12+).

```bash
make install     # pip install -r api/requirements/dev.txt && (cd web && npm ci)

# terminal 1 — API em http://localhost:5000
make run-api

# terminal 2 — frontend em http://localhost:5173
make run-web
```

- App integrado: http://localhost:5173/
- Demo standalone: http://localhost:5173/demo/
- API: http://localhost:5000

### Demos

```bash
make demo   # demo didática em terminal (threads/semáforos) em api/.../core.py
```

A demo standalone é a página `/demo/` do frontend: simulação local sem backend, com
buffer configurável (15 por padrão), controles de ritmo, pausa, reset, modo manual
passo a passo, registro de eventos e itens identificados na fila (FIFO), incluindo
descarte por overflow. A página traz ainda a explicação do problema clássico e um
glossário de conceitos (condição de corrida, mutex, semáforos, deadlock, latência…).

O app integrado também inclui a explicação do problema, um bloco de "como esta
aplicação implementa" (processos, buffers, métricas), presets comentados e uma
explicação ao vivo por processo no modal (ritmo, regime do buffer e latência).

## Docker

```bash
docker compose up --build
```

Sobe:

| Serviço | Porta | Descrição |
| --- | --- | --- |
| `web` | `5173` | Vite dev server (app + demo standalone) |
| `api` | `5000` | Flask + Socket.IO |
| `redis` | `6379` | Redis para o buffer persistente |

```bash
docker compose down
```

## Dev Container

Abra a raiz do repositório no VS Code e use **Dev Containers: Reopen in Container**.
O `.devcontainer/` sobe `app` (Python + Node) e `redis`, com as portas `5000` e `5173`
encaminhadas.

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` | Healthcheck e capacidade do buffer |
| `POST` | `/start` | Inicia um processo. Corpo: `{"buffer_type": "queue" \| "redis", "producer_rate": 1000, "consumer_rate": 1000}` (rates = delay em ms por item) |
| `GET` | `/status/<process_id>` | Contadores, tamanho/utilização do buffer, throughput, eficiência, latência (ms), erros |
| `POST` | `/stop/<process_id>` | Encerra o processo e limpa o buffer |

Variáveis de ambiente da API:

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `5000` | Porta da API |
| `BUFFER_CAPACITY` | `10000` | Capacidade do buffer |
| `REDIS_URL` | `redis://localhost:6379` | Redis do buffer persistente (no compose: `redis://redis:6379`) |
| `CORS_ORIGINS` | `http://localhost:5173` | Origens permitidas, separadas por vírgula |

Variável do frontend:

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | URL da API usada pelo app integrado |

## Testes, lint e build

```bash
make test        # pytest da API (api/tests)
make test-web    # typecheck + eslint do frontend
make lint        # flake8 + mypy + typecheck + eslint
make build       # build de produção do frontend (app + demo standalone)
```

## Deploy (GitHub Pages)

```bash
make deploy   # build + publica web/dist na branch gh-pages
```

O build gera `dist/index.html` (app integrado) e `dist/demo/index.html` (demo
standalone), com `base` `/producer-consumer-hid/` para o GitHub Pages.

## Estrutura

```
.
├── api/
│   ├── Dockerfile
│   ├── requirements/
│   ├── src/producer_consumer_sync/
│   │   ├── all.py        # buffers, Producer/Consumer, ProcessManager
│   │   ├── app.py        # rotas Flask + factory create_app()
│   │   ├── __main__.py   # python -m producer_consumer_sync
│   │   └── core.py       # demo didática em terminal
│   └── tests/
├── web/
│   ├── demo/index.html   # entrada da demo standalone
│   └── src/
│       ├── App.tsx       # app integrado à API
│       ├── components/
│       └── demo/         # simulador standalone (sem backend)
├── .devcontainer/
├── .github/workflows/ci.yml
├── docker-compose.yml
├── Makefile
└── README.md
```
