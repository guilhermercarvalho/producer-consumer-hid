import { ProcessType } from "../../App";
import BufferVisualization from "../Buffer/BufferVisualization";
import ProcessMetrics from "./ProcessMetrics";
import ProcessExplanation from "../Didactic/ProcessExplanation";
import { X } from 'lucide-react';
import { useEffect } from 'react';

interface ProcessModalProps {
    selectedProcess: ProcessType | null;
    onClose: () => void;
}

const ProcessModal = ({ selectedProcess, onClose }: ProcessModalProps) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    if (!selectedProcess) return null;

    return (
        <div
            role="dialog"
            aria-labelledby="modal-title"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center p-6 border-b">
                    <h2 id="modal-title" className="text-2xl font-bold">
                        Processo {selectedProcess.id}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-700 transition-colors"
                        aria-label="Fechar modal"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <section aria-labelledby="metrics-heading">
                        <h3 id="metrics-heading" className="sr-only">Métricas do Processo</h3>
                        <ProcessMetrics metrics={selectedProcess.metrics} />
                    </section>

                    <section aria-labelledby="buffer-heading">
                        <div className="flex items-center gap-2 mb-4">
                            <h3 id="buffer-heading" className="text-xl font-semibold">
                                Estado do Buffer
                            </h3>
                            <span className="text-gray-500">
                                ({selectedProcess.metrics.bufferSize})
                            </span>
                        </div>
                        <BufferVisualization
                            bufferType={selectedProcess.config.bufferType}
                            capacity={selectedProcess.capacity}
                            currentSize={selectedProcess.metrics.bufferSize}
                            bufferUtilization={selectedProcess.metrics.bufferUtilization} // Nova métrica
                            produced={selectedProcess.metrics.produced}
                            consumed={selectedProcess.metrics.consumed}
                            throughput={selectedProcess.metrics.throughput}
                            efficiency={selectedProcess.metrics.efficiency}
                            errorRate={selectedProcess.metrics.errorRate}
                            latency={selectedProcess.metrics.latency}
                        />
                    </section>

                    <ProcessExplanation
                        producerDelayMs={selectedProcess.config.producerDelayInMilisecconds}
                        consumerDelayMs={selectedProcess.config.consumerDelayInMilisecconds}
                        bufferSize={selectedProcess.metrics.bufferSize}
                        capacity={selectedProcess.capacity}
                        latency={selectedProcess.metrics.latency}
                    />
                </div>
            </div>
        </div>
    );
};

export default ProcessModal;
