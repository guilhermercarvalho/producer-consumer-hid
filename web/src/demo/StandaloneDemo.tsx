import { useReducer, useEffect, useRef } from "react";
import { Activity, Package, Box, AlertCircle } from "lucide-react";

// Simulador standalone: roda inteiramente no navegador, sem API.
const BUFFER_SIZE = 15;

interface State {
  buffer: string[];
  produced: number;
  consumed: number;
  lost: number;
}

type Action =
  | { type: "PRODUCE"; payload: { itemId: number } }
  | { type: "CONSUME" };

const initialState: State = {
  buffer: [],
  produced: 0,
  consumed: 0,
  lost: 0,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "PRODUCE": {
      const newProduced = state.produced + 1;
      if (state.buffer.length < BUFFER_SIZE) {
        return {
          ...state,
          buffer: [...state.buffer, `Item ${action.payload.itemId}`],
          produced: newProduced,
        };
      }
      return { ...state, produced: newProduced, lost: state.lost + 1 };
    }
    case "CONSUME": {
      if (state.buffer.length === 0) return state;
      return {
        ...state,
        buffer: state.buffer.slice(1),
        consumed: state.consumed + 1,
      };
    }
    default:
      return state;
  }
}

const StandaloneDemo = () => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const nextId = useRef(1);

  useEffect(() => {
    const producerInterval = setInterval(() => {
      dispatch({ type: "PRODUCE", payload: { itemId: nextId.current++ } });
    }, 1000);

    const consumerInterval = setInterval(() => {
      dispatch({ type: "CONSUME" });
    }, 1500);

    return () => {
      clearInterval(producerInterval);
      clearInterval(consumerInterval);
    };
  }, []);

  const bufferPercentage = (state.buffer.length / BUFFER_SIZE) * 100;
  const bufferColorClass =
    bufferPercentage >= 80
      ? "bg-red-200"
      : bufferPercentage >= 50
        ? "bg-yellow-200"
        : "bg-green-200";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4 flex items-center justify-center gap-2">
            <Activity className="h-8 w-8 text-blue-600" />
            Simulador Produtor–Consumidor
          </h1>
          <p className="text-gray-600">
            Demo standalone (sem backend): produção de 1 item/s e consumo de 1
            item a cada 1,5 s
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <Package className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Buffer Queue</h2>
            </div>

            <div
              className={`rounded-lg p-4 mb-4 transition-colors duration-300 ${bufferColorClass}`}
            >
              <div className="grid grid-cols-5 gap-2">
                {[...Array(BUFFER_SIZE)].map((_, index) => (
                  <div
                    key={index}
                    className={`aspect-square rounded-lg flex items-center justify-center text-sm
                      ${state.buffer[index] ? "bg-white shadow-sm" : "bg-gray-100 border-2 border-dashed border-gray-300"}`}
                  >
                    {state.buffer[index] ? (
                      <Box className="h-5 w-5 text-blue-600" />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center text-sm text-gray-600">
              <span>Capacidade do buffer:</span>
              <span className="font-medium">
                {state.buffer.length} / {BUFFER_SIZE}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-6">
              <AlertCircle className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Estatísticas</h2>
            </div>

            <div className="space-y-4">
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
                <span className="text-red-700">Perdidos</span>
                <span className="text-lg font-semibold text-red-700">
                  {state.lost}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Status do sistema</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Produtor: 1 item/segundo</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>Consumidor: 1 item/1,5 segundo</span>
            </div>
          </div>
        </div>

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
