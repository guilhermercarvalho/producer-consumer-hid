import { useEffect, useReducer, useState } from "react";
import {
  Activity,
  AlertCircle,
  Box,
  History,
  Minus,
  Package,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from "lucide-react";
import ConceptsGrid from "../components/Didactic/ConceptsGrid";
import ProblemIntro from "../components/Didactic/ProblemIntro";
import {
  DEFAULT_CAPACITY,
  DEFAULT_CONSUMER_MS,
  DEFAULT_PRODUCER_MS,
  MAX_CAPACITY,
  MAX_DELAY_MS,
  MAX_EVENTS,
  MIN_CAPACITY,
  MIN_DELAY_MS,
  PRESETS,
  createInitialState,
  formatRate,
  reducer,
  type SimEvent,
} from "./simulation";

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

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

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
        ? clampValue(parsed, min, max)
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

const EVENT_STYLE: Record<SimEvent["kind"], { dot: string; text: string }> = {
  inserted: { dot: "bg-green-500", text: "text-green-800" },
  overflow: { dot: "bg-red-500", text: "text-red-700" },
  consumed: { dot: "bg-blue-500", text: "text-blue-800" },
  idle: { dot: "bg-gray-400", text: "text-gray-500" },
};

function describeEvent(event: SimEvent): string {
  switch (event.kind) {
    case "inserted":
      return `Produtor inseriu #${event.item} no buffer`;
    case "overflow":
      return `Buffer cheio: #${event.item} foi descartado (overflow)`;
    case "consumed":
      return `Consumidor retirou #${event.item} do buffer`;
    case "idle":
      return "Buffer vazio: consumidor aguardou (ocioso)";
  }
}

const StandaloneDemo = () => {
  const [state, dispatch] = useReducer(
    reducer,
    DEFAULT_CAPACITY,
    createInitialState,
  );
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [running, setRunning] = useState(true);
  const [producerMs, setProducerMs] = useState(DEFAULT_PRODUCER_MS);
  const [consumerMs, setConsumerMs] = useState(DEFAULT_CONSUMER_MS);

  const auto = mode === "auto";

  useEffect(() => {
    if (!auto || !running) return;
    const id = setInterval(() => dispatch({ type: "PRODUCE" }), producerMs);
    return () => clearInterval(id);
  }, [auto, running, producerMs]);

  useEffect(() => {
    if (!auto || !running) return;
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
  }, [auto, running, consumerMs]);

  const selectMode = (next: "auto" | "manual") => {
    setMode(next);
    if (next === "auto") setRunning(true);
  };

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

  const regimeText = producerFaster
    ? `O produtor é mais rápido (${formatRate(producerMs)} itens/s contra ${formatRate(consumerMs)} itens/s do consumidor): o buffer tende a encher e, quando cheio, o excedente é descartado.`
    : consumerFaster
      ? `O consumidor é mais rápido (${formatRate(consumerMs)} itens/s contra ${formatRate(producerMs)} itens/s do produtor): o buffer tende a esvaziar e o consumidor aguarda quando está vazio.`
      : `Os dois têm o mesmo ritmo (${formatRate(producerMs)} itens/s): o buffer fica com poucos itens e o consumo acompanha a produção.`;

  const bufferText =
    state.buffer.length === state.capacity
      ? `O buffer está cheio (${state.buffer.length}/${state.capacity}): o próximo item produzido será descartado.`
      : state.buffer.length === 0
        ? "O buffer está vazio: o consumidor não tem o que retirar."
        : `Há ${state.buffer.length} de ${state.capacity} itens no buffer aguardando consumo.`;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
            <Activity className="h-8 w-8 text-blue-600" />
            Simulador Produtor–Consumidor
          </h1>
          <p className="text-gray-600">
            Demo interativa e didática (sem backend): simulação local com buffer
            limitado e descarte por overflow
          </p>
        </div>

        <ProblemIntro />

        {/* Controles */}
        <section
          aria-label="Controles da simulação"
          className="bg-white rounded-xl shadow-lg p-6 space-y-4"
        >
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
            <div
              role="group"
              aria-label="Modo de simulação"
              className="inline-flex rounded-md border border-gray-300 overflow-hidden"
            >
              <button
                type="button"
                aria-pressed={auto}
                onClick={() => selectMode("auto")}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  auto
                    ? "bg-gray-800 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Automático
              </button>
              <button
                type="button"
                aria-pressed={!auto}
                onClick={() => selectMode("manual")}
                className={`px-3 py-1.5 text-sm font-medium border-l border-gray-300 transition-colors ${
                  !auto
                    ? "bg-gray-800 text-white"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                Manual (passo a passo)
              </button>
            </div>

            {PRESETS.map((preset) => {
              const active =
                auto &&
                preset.producerMs === producerMs &&
                preset.consumerMs === consumerMs;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setProducerMs(preset.producerMs);
                    setConsumerMs(preset.consumerMs);
                    if (auto) setRunning(true);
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

            {auto ? (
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
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "PRODUCE" })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-green-600 text-white hover:bg-green-700"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Produzir 1 item
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "CONSUME" })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                  Consumir 1 item
                </button>
              </>
            )}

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

            <p className="text-xs text-gray-500 mt-4">
              Conta sempre fecha: produzidos = consumidos + perdidos + no
              buffer.
            </p>
          </section>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* O que está acontecendo */}
          <section
            aria-labelledby="demo-acontecendo"
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-5 w-5 text-blue-600" aria-hidden="true" />
              <h2
                id="demo-acontecendo"
                className="text-lg font-semibold text-gray-900"
              >
                O que está acontecendo?
              </h2>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 mb-3">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500" />
                Produtor: 1 item a cada {producerMs} ms (
                {formatRate(producerMs)} itens/s)
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                Consumidor: 1 item a cada {consumerMs} ms (
                {formatRate(consumerMs)} itens/s)
              </span>
            </div>

            <p className="text-sm text-gray-700 leading-relaxed">
              {auto
                ? regimeText
                : "Modo manual (passo a passo): produza e consuma itens você mesmo para observar o que acontece quando o buffer enche ou esvazia."}
            </p>
            <p className="text-sm text-gray-700 leading-relaxed mt-2">
              {bufferText}
            </p>
          </section>

          {/* Registro de eventos */}
          <section
            aria-labelledby="demo-eventos"
            className="bg-white rounded-xl shadow-lg p-6"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <History
                  className="h-5 w-5 text-blue-600"
                  aria-hidden="true"
                />
                <h2
                  id="demo-eventos"
                  className="text-lg font-semibold text-gray-900"
                >
                  Registro de eventos
                </h2>
              </div>
              <span className="text-xs text-gray-400">
                últimos {MAX_EVENTS}
              </span>
            </div>

            {state.events.length === 0 ? (
              <p className="text-sm text-gray-400">Nenhum evento ainda.</p>
            ) : (
              <ul className="space-y-2 text-sm max-h-52 overflow-y-auto pr-1">
                {state.events.map((event) => (
                  <li key={event.id} className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${EVENT_STYLE[event.kind].dot}`}
                      aria-hidden="true"
                    />
                    <span className={EVENT_STYLE[event.kind].text}>
                      {describeEvent(event)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <ConceptsGrid />

        <div className="text-center">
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
