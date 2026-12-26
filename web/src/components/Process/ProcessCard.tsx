import { ProcessType } from "../../App";
import BufferVisualization from "../Buffer/BufferVisualization";
import ProcessStatusIndicator from "./ProcessStatusIndicator";

interface ProcessCardProps {
    process: ProcessType;
    stopProcess: (id: string) => void;
    setSelectedProcess: (id: string | null) => void;
}

const ProcessCard = ({ process, stopProcess, setSelectedProcess }: ProcessCardProps) => (
    <article
        role="button"
        tabIndex={0}
        aria-labelledby={`process-${process.id}-title`}
        onClick={() => setSelectedProcess(process.id)}
        onKeyDown={(e) => e.key === 'Enter' && setSelectedProcess(process.id)}
        className={`group relative cursor-pointer p-4 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500 ${!process.running ? 'opacity-50' : ''
            }`}
    >
        <ProcessStatusIndicator lastUpdated={process.lastUpdated} />

        <header className="flex justify-between items-start mb-4">
            <h2
                id={`process-${process.id}-title`}
                className="text-lg font-semibold text-gray-800"
            >
                Processo <span aria-label={`ID ${process.id}`}>{process.id.slice(0, 8)}</span>
            </h2>

            <button
                aria-label={`Parar processo ${process.id}`}
                onClick={(e) => {
                    e.stopPropagation();
                    stopProcess(process.id);
                }}
                className="group relative px-3 py-1 text-red-600 hover:bg-red-100 rounded-md transition-colors"
            >
                <span aria-hidden="true">🚫</span>
                <span className="sr-only">Parar</span>
            </button>
        </header>

        <section aria-labelledby={`buffer-${process.id}`}>
            <h3 id={`buffer-${process.id}`} className="sr-only">Estado do buffer</h3>
            <BufferVisualization
                bufferType={process.config.bufferType}
                capacity={process.capacity}
                currentSize={process.metrics.bufferSize}
                bufferUtilization={process.metrics.bufferUtilization} // Nova métrica
                produced={process.metrics.produced}
                consumed={process.metrics.consumed}
                throughput={process.metrics.throughput}
                efficiency={process.metrics.efficiency}
                errorRate={process.metrics.errorRate}
                latency={process.metrics.latency}
            />
        </section>
    </article>
);

export default ProcessCard;
