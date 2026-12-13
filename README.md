# Produtor–Consumidor

Simulador interativo do problema clássico de concorrência com **buffer limitado**:
produtores enchem a fila, consumidores esvaziam, e o que não cabe é descartado — tudo
visível em tempo real, sem esconder o estado em logs.

🔗 **Demo:** [guilhermercarvalho.github.io/producer-consumer-hid](https://guilhermercarvalho.github.io/producer-consumer-hid/)

## O que o projeto mostra

- buffer limitado (15 posições) com contadores de **produzidos, consumidos e perdidos**;
- produtores e consumidores rodando em intervalos independentes;
- interface que expõe o estado do buffer a cada tick, incluindo descarte por overflow.

## Stack

React 18 · TypeScript · Vite · Tailwind CSS · Lucide

## Rodar localmente

```bash
npm install
npm run dev
```

## Deploy

```bash
npm run deploy   # build + gh-pages
```

## Próximos passos

- [ ] controles de velocidade, tamanho do buffer e política de descarte;
- [ ] testes do reducer e dos cenários de overflow;
- [ ] métricas de vazão e latência no painel;
- [ ] núcleo de sincronização com bloqueio real em [`producer-consumer-api`](https://github.com/guilhermercarvalho/producer-consumer-api).
