import { Package, Box, AlertCircle, Zap } from "lucide-react";
import { Tooltip } from "react-tooltip";

const MAX_RENDERED_ITEMS = 100;

interface BufferVisualizationProps {
    bufferType: string;
    capacity: number;
    currentSize: number;
    bufferUtilization: number; // Nova métrica da API
    produced: number;
    consumed: number;
    throughput: number;
    efficiency: number;
    errorRate: number;
    latency: number; // Já vem em milissegundos da API
}

const BufferVisualization = ({
    bufferType,
    capacity,
    currentSize,
    bufferUtilization,
    produced,
    consumed,
    throughput,
    efficiency,
    errorRate,
    latency
}: BufferVisualizationProps) => {
    const bufferColorClass = bufferUtilization >= 100
        ? 'bg-red-600'
        : bufferUtilization >= 75
            ? 'bg-orange-500'
            : 'bg-blue-600';

    return (
        <section className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            {/* Cabeçalho */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Package className="h-6 w-6 text-blue-600" />
                    <h2 className="capitalize text-lg font-semibold">
                        Buffer {bufferType}
                    </h2>
                </div>
                <span className="text-sm text-gray-600">
                    Capacidade: {capacity}
                </span>
            </div>

            {/* Barra de Progresso */}
            <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                    className={`h-4 rounded-full transition-all duration-300 ${bufferColorClass}`}
                    style={{ width: `${bufferUtilization}%` }}
                    aria-label={`Buffer ocupado em ${Math.round(bufferUtilization)}%`}
                />
            </div>

            {/* Estatísticas de Produção/Consumo */}
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                    <div className="flex items-center gap-1 text-green-600">
                        <Box className="h-4 w-4" />
                        <span>Produzidos: {produced}</span>
                    </div>
                    <div className="flex items-center gap-1 text-red-600">
                        <Box className="h-4 w-4" />
                        <span>Consumidos: {consumed}</span>
                    </div>
                </div>
                <div className="space-y-1">
                    <div className="flex items-center gap-1">
                        <Zap className="h-4 w-4 text-yellow-500" />
                        <span>Throughput: {throughput?.toFixed(2)}/s</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        <span>Erros: {Math.max(errorRate, 0)?.toFixed(1)}%</span>
                    </div>
                </div>
            </div>

            {/* Métricas de Desempenho */}
            <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-1">
                    <span>⏱ Latência:</span>
                    <span className="font-medium">{latency?.toFixed(2)}ms</span>
                </div>
                <div className="flex items-center gap-1">
                    <span>📈 Eficiência:</span>
                    <span className="font-medium">{Math.min(efficiency, 100)?.toFixed(1)}%</span>
                </div>
            </div>

            {/* Representação dos Itens no Buffer */}
            <div className="h-48 overflow-y-auto border border-gray-200 rounded-lg p-2 bg-gray-50">
                {currentSize === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-400">
                        Buffer vazio
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-2">
                        {Array.from({ length: Math.min(currentSize, MAX_RENDERED_ITEMS) }).map((_, index) => (
                            <div
                                key={`item-${index}`}
                                className="p-2 bg-white rounded shadow-sm flex items-center gap-1"
                            >
                                <Box className="h-3 w-3 text-blue-400" />
                                <span className="text-xs">Item #{index + 1}</span>
                            </div>
                        ))}
                        {currentSize > MAX_RENDERED_ITEMS && (
                            <div className="p-2 text-xs text-gray-500 col-span-3">
                                + {currentSize - MAX_RENDERED_ITEMS} itens
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Tooltips para Explicação das Métricas */}
            <Tooltip id="buffer-tooltip" />
            <div className="text-xs text-gray-500">
                <span data-tooltip-id="buffer-tooltip" data-tooltip-content="Taxa de produção/consumo de itens por segundo.">
                    🚀 Throughput
                </span>
                <span data-tooltip-id="buffer-tooltip" data-tooltip-content="Porcentagem de utilização do buffer.">
                    📊 Utilização
                </span>
                <span data-tooltip-id="buffer-tooltip" data-tooltip-content="Tempo médio para processar um item.">
                    ⏱ Latência
                </span>
            </div>
        </section>
    );
};

export default BufferVisualization;
