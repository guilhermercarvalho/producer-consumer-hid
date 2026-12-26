import { useEffect, useReducer, useState } from "react";
import {
  Activity,
  AlertCircle,
  Box,
  Package,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

// Simulador standalone: roda inteiramente no navegador, sem API.
const MIN_DELAY_MS = 100;
const MAX_DELAY_MS = 5000;
const MIN_CAPACITY = 1;
const MAX_CAPACITY = 50;
const DEFAULT_CAPACITY = 15;

interface State {
  capacity: number;
  buffer: number[];
  produced: number;
  consumed: number;
  lost: number;
  lastProduced: number | null;
  lastConsumed: number | null;
  nextId: number;
}

type Action =
  | { type: "PRODUCE" }
  | { type: "CONSUME" }
  | { type: "SET_CAPACITY"; capacity: number }
  | { type: "RESET"; capacity: number };

interface Preset {
  id: string;
  label: string;
  producerMs: number;
  consumerMs: number;
}

const PRESETS: Preset[] = [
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

const DEFAULT_PRODUCER_MS = 800;
const DEFAULT_CONSUMER_MS = 1000;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const createInitialState = (capacity = DEFAULT_CAPACITY): State => ({
  capacity,
  buffer: [],
  produced: 0,
  consumed: 0,
  lost: 0,
  lastProduced: null,
  lastConsumed: null,
  nextId: 1,
});

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "PRODUCE": {
      const item = state.nextId;
      if (state.buffer.length < state.capacity) {
        return {
          ...state,
          buffer: [...state.buffer, item],
          produced: state.produced + 1,
          lastProduced: item,
          nextId: item + 1,
        };
      }
      // Buffer cheio: o item é descartado (overflow).
      return {
        ...state,
        produced: state.produced + 1,
        lost: state.lost + 1,
        nextId: item + 1,
      };
    }
    case "CONSUME": {
      if (state.buffer.length === 0) return state;
      const [item, ...rest] = state.buffer;
      return {
        ...state,
        buffer: rest,
        consumed: state.consumed + 1,
        lastConsumed: item,
      };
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

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (value: number) => void;
}

const NumberField = ({
  id,
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: NumberFieldProps) => {
  // Texto local para permitir digitar sem o clamp "pular" a cada tecla.
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  const handleChange = (raw: string) => {
    setText(raw);
    const parsed = Number(raw);
    if (
      raw.trim() !== "" &&
      Number.isFinite(parsed) &&
      parsed >= min &&
      parsed <= max
    ) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    const parsed = Number(text);
    const next =
      text.trim() !== "" && Number.isFinite(parsed)
        ? clamp(parsed, min, max)
        : value;
    setText(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className="space-y-1">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <div className="relative rounded-md shadow-sm">
        <input
          id={id}
          type="number"
          value={text}
          min={min}
          max={max}
          step={step}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={handleBlur}
          className="block w-full rounded-md border border-gray-300 pl-3 pr-10 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {suffix && (
          <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-sm text-gray-500 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};

const StandaloneDemo = () => {
  const [state, dispatch] = useReducer(
    reducer,
    DEFAULT_CAPACITY,
    createInitialState,
  );
  const [running, setRunning] = useState(true);
  const [producerMs, setProducerMs] = useState(DEFAULT_PRODUCER_MS);
  const [consumerMs, setConsumerMs] = useState(DEFAULT_CONSUMER_MS);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => dispatch({ type: "PRODUCE" }), producerMs);
    return () => clearInterval(id);
  }, [running, producerMs]);

  useEffect(() => {
    if (!running) return;
    // O consumidor começa meio período defasado do produtor para que o item
    // fique visível no buffer antes de ser consumido, mesmo com ritmos iguais.
    let intervalId: ReturnType<typeof setInterval> | undefined;
    const timeoutId = setTimeout(() => {
      dispatch({ type: "CONSUME" });
      intervalId = setInterval(
        () => dispatch({ type: "CONSUME" }),
        consumerMs,
      );
    }, Math.round(consumerMs / 2));
    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== undefined) clearInterval(intervalId);
    };
  }, [running, consumerMs]);

  const occupancy =
    state.capacity > 0 ? (state.buffer.length / state.capacity) * 100 : 0;
  const occupancyClass =
    occupancy >= 80
      ? "bg-red-500"
      : occupancy >= 50
        ? "bg-yellow-500"
        : "bg-green-500";

  const producerFaster = producerMs < consumerMs;
  const consumerFaster = consumerMs < producerMs;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            <Activity className="h-8 w-8 text-blue-600" />
            Simulador Produtor–Consumidor
          </h1>
          <p className="text-gray-600">
            Demo standalone (sem backend): simulação local com buffer limitado e
            descarte por overflow
          </p>
        </div>

        {/* Controles */}
        <section className="bg-white rounded-xl shadow-lg p-6 mb-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumberField
              id="demo-producer-ms"
              label="Delay do produtor (ms)"
              value={producerMs}
              min={MIN_DELAY_MS}
              max={MAX_DELAY_MS}
              step={100}
              suffix="ms"
              onChange={setProducerMs}
            />
            <NumberField
              id="demo-consumer-ms"
              label="Delay do consumidor (ms)"
              value={consumerMs}
              min={MIN_DELAY_MS}
              max={MAX_DELAY_MS}
              step={100}
              suffix="ms"
              onChange={setConsumerMs}
            />
            <NumberField
              id="demo-capacity"
              label="Capacidade do buffer"
              value={state.capacity}
              min={MIN_CAPACITY}
              max={MAX_CAPACITY}
              step={1}
              onChange={(capacity) =>
                dispatch({ type: "SET_CAPACITY", capacity })
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => {
              const active =
                preset.producerMs === producerMs &&
                preset.consumerMs === consumerMs;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setProducerMs(preset.producerMs);
                    setConsumerMs(preset.consumerMs);
                  }}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium border transition-colors ${
                    active
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <div className="flex-1" />

            <button
              type="button"
              onClick={() => setRunning((value) => !value)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-700"
            >
              {running ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              {running ? "Pausar" : "Retomar"}
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: "RESET", capacity: state.capacity })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reiniciar
            </button>
          </div>
        </section>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Buffer */}
          <section className="md:col-span-2 bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-semibold">Buffer (FIFO)</h2>
              </div>
              <span className="text-sm text-gray-600">
                {state.buffer.length} / {state.capacity} itens
              </span>
            </div>

            {/* Barra de ocupação */}
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden mb-4">
              <div
                className={`h-3 rounded-full transition-all duration-300 ${occupancyClass}`}
                style={{ width: `${occupancy}%` }}
              />
            </div>

            <div className="rounded-lg p-3 bg-gray-50 border border-gray-200 mb-4">
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: state.capacity }).map((_, index) => {
                  const item = state.buffer[index];
                  return (
                    <div
                      key={index}
                      className={`aspect-square rounded-lg flex items-center justify-center text-sm transition-colors ${
                        item !== undefined
                          ? "bg-blue-50 border border-blue-300 text-blue-700 shadow-sm"
                          : "bg-gray-100 border-2 border-dashed border-gray-300"
                      }`}
                    >
                      {item !== undefined ? (
                        <span className="font-semibold">#{item}</span>
                      ) : (
                        <Box
                          className="h-4 w-4 text-gray-300"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-green-50 text-green-800">
                <div className="text-xs uppercase tracking-wide text-green-600 mb-0.5">
                  Último produzido
                </div>
                <div className="text-lg font-semibold">
                  {state.lastProduced !== null
                    ? `#${state.lastProduced}`
                    : "—"}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-blue-50 text-blue-800">
                <div className="text-xs uppercase tracking-wide text-blue-600 mb-0.5">
                  Último consumido
                </div>
                <div className="text-lg font-semibold">
                  {state.lastConsumed !== null
                    ? `#${state.lastConsumed}`
                    : "—"}
                </div>
              </div>
            </div>
          </section>

          {/* Estatísticas */}
          <section className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-6">
              <AlertCircle className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Estatísticas</h2>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-green-700">Produzidos</span>
                <span className="text-lg font-semibold text-green-700">
                  {state.produced}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-blue-700">Consumidos</span>
                <span className="text-lg font-semibold text-blue-700">
                  {state.consumed}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <span className="text-red-700">Perdidos (overflow)</span>
                <span className="text-lg font-semibold text-red-700">
                  {state.lost}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-700">Ocupação</span>
                <span className="text-lg font-semibold text-gray-700">
                  {Math.round(occupancy)}%
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Status do sistema */}
        <section className="mt-6 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-3">Status do sistema</h3>
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm text-gray-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-green-500" />
              Produtor: 1 item a cada {producerMs} ms
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500" />
              Consumidor: 1 item a cada {consumerMs} ms
            </span>
            <span className="font-medium text-gray-700">
              {producerFaster &&
                "Produtor mais rápido: o buffer tende a encher e o excedente é perdido."}
              {consumerFaster &&
                "Consumidor mais rápido: o buffer tende a esvaziar e o consumidor aguarda."}
              {!producerFaster &&
                !consumerFaster &&
                "Ritmos iguais: o buffer permanece estável."}
            </span>
          </div>
        </section>

        <div className="mt-8 text-center">
          <a
            href={import.meta.env.BASE_URL}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 underline"
          >
            Abrir o app integrado à API →
          </a>
        </div>
      </div>
    </div>
  );
};

export default StandaloneDemo;
