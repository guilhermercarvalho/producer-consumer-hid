// Lógica pura do simulador standalone (roda inteiramente no navegador).
export const MIN_DELAY_MS = 100;
export const MAX_DELAY_MS = 5000;
export const MIN_CAPACITY = 1;
export const MAX_CAPACITY = 50;
export const DEFAULT_CAPACITY = 15;
export const DEFAULT_PRODUCER_MS = 800;
export const DEFAULT_CONSUMER_MS = 1000;
export const MAX_EVENTS = 8;

export interface Preset {
  id: string;
  label: string;
  producerMs: number;
  consumerMs: number;
}

export const PRESETS: Preset[] = [
  { id: "steady", label: "Fluxo contínuo", producerMs: 800, consumerMs: 1000 },
  {
    id: "fast-producer",
    label: "Produtor rápido",
    producerMs: 500,
    consumerMs: 1500,
  },
  {
    id: "fast-consumer",
    label: "Consumidor rápido",
    producerMs: 1500,
    consumerMs: 500,
  },
];

export type EventKind = "inserted" | "overflow" | "consumed" | "idle";

export interface SimEvent {
  id: number;
  kind: EventKind;
  item?: number;
}

export interface State {
  capacity: number;
  buffer: number[];
  produced: number;
  consumed: number;
  lost: number;
  lastProduced: number | null;
  lastConsumed: number | null;
  nextId: number;
  events: SimEvent[];
  eventSeq: number;
}

export type Action =
  | { type: "PRODUCE" }
  | { type: "CONSUME" }
  | { type: "SET_CAPACITY"; capacity: number }
  | { type: "RESET"; capacity: number };

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const itemRate = (delayMs: number) => 1000 / delayMs;

export const formatRate = (delayMs: number) =>
  itemRate(delayMs).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export const createInitialState = (capacity = DEFAULT_CAPACITY): State => ({
  capacity,
  buffer: [],
  produced: 0,
  consumed: 0,
  lost: 0,
  lastProduced: null,
  lastConsumed: null,
  nextId: 1,
  events: [],
  eventSeq: 0,
});

function addEvent(state: State, event: Omit<SimEvent, "id">): State {
  const nextEvent: SimEvent = { ...event, id: state.eventSeq + 1 };
  return {
    ...state,
    events: [nextEvent, ...state.events].slice(0, MAX_EVENTS),
    eventSeq: state.eventSeq + 1,
  };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "PRODUCE": {
      const item = state.nextId;
      const base: State = {
        ...state,
        produced: state.produced + 1,
        nextId: item + 1,
      };

      if (state.buffer.length < state.capacity) {
        return addEvent(
          {
            ...base,
            buffer: [...state.buffer, item],
            lastProduced: item,
          },
          { kind: "inserted", item },
        );
      }

      // Buffer cheio: o item é descartado (overflow).
      return addEvent({ ...base, lost: state.lost + 1 }, {
        kind: "overflow",
        item,
      });
    }
    case "CONSUME": {
      if (state.buffer.length === 0) {
        // Evita repetir "ocioso" em sequência quando o consumidor fica esperando.
        if (state.events[0]?.kind === "idle") return state;
        return addEvent(state, { kind: "idle" });
      }

      const [item, ...rest] = state.buffer;
      return addEvent(
        {
          ...state,
          buffer: rest,
          consumed: state.consumed + 1,
          lastConsumed: item,
        },
        { kind: "consumed", item },
      );
    }
    case "SET_CAPACITY": {
      const capacity = clamp(action.capacity, MIN_CAPACITY, MAX_CAPACITY);
      if (capacity >= state.buffer.length) {
        return { ...state, capacity };
      }
      // Reduziu a capacidade: os itens excedentes saem do buffer.
      const dropped = state.buffer.length - capacity;
      return {
        ...state,
        capacity,
        buffer: state.buffer.slice(0, capacity),
        lost: state.lost + dropped,
      };
    }
    case "RESET":
      return createInitialState(
        clamp(action.capacity, MIN_CAPACITY, MAX_CAPACITY),
      );
    default:
      return state;
  }
}
