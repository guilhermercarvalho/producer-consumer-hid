import { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
import { Activity, Zap, Play, StopCircle, Box, Package } from 'lucide-react';

Chart.register(...registerables);

const API_URL = 'http://localhost:5000';
const POLL_INTERVAL = 3000; // Intervalo de 3 segundos

interface ProcessConfig {
    producerDelay: number;
    consumerDelay: number;
    bufferType: 'queue' | 'redis';
}

interface ProcessStatus {
    id: string;
    config: ProcessConfig;
    metrics: {
        produced: number;
        consumed: number;
        bufferSize: number;
        throughput: number;
        efficiency: number;
    };
    history: {
        time: number;
        bufferSize: number;
        throughput: number;
    }[];
    bufferItems: string[];
    lastUpdated?: number;
}

function App() {
    const [processes, setProcesses] = useState<ProcessStatus[]>([]);
    const [selectedProcess, setSelectedProcess] = useState<ProcessStatus | null>(null);
    const [config, setConfig] = useState<ProcessConfig>({
        producerDelay: 1000,
        consumerDelay: 1500,
        bufferType: 'queue'
    });

    // Iniciar novo processo
    const startProcess = async () => {
        try {
            const response = await fetch(`${API_URL}/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    buffer_type: config.bufferType,
                    producer_rate: config.producerDelay,
                    consumer_rate: config.consumerDelay
                })
            });

            const { process_id } = await response.json();

            setProcesses(prev => [...prev, {
                id: process_id,
                config: { ...config },
                metrics: {
                    produced: 0,
                    consumed: 0,
                    bufferSize: 0,
                    throughput: 0,
                    efficiency: 0
                },
                history: [],
                bufferItems: [],
                lastUpdated: Date.now()
            }]);

        } catch (error) {
            console.error('Erro ao iniciar processo:', error);
        }
    };

    // Parar processo existente
    const stopProcess = async (processId: string) => {
        try {
            await fetch(`${API_URL}/stop/${processId}`, { method: 'POST' });
            setProcesses(prev => prev.filter(p => p.id !== processId));
            if (selectedProcess?.id === processId) {
                setSelectedProcess(null);
            }
        } catch (error) {
            console.error('Erro ao parar processo:', error);
        }
    };

    // Atualizar status de um processo individual
    const updateProcessStatus = async (processId: string) => {
        try {
            const response = await fetch(`${API_URL}/status/${processId}`);
            const stats = await response.json();

            setProcesses(prev => prev.map(p => {
                if (p.id === processId) {
                    const efficiency = stats.consumed > 0
                        ? (stats.consumed / stats.produced) * 100
                        : 0;

                    return {
                        ...p,
                        metrics: {
                            produced: stats.produced,
                            consumed: stats.consumed,
                            bufferSize: stats.buffer_size,
                            throughput: stats.throughput,
                            efficiency
                        },
                        history: [
                            ...p.history,
                            {
                                time: Date.now(),
                                bufferSize: stats.buffer_size,
                                throughput: stats.throughput
                            }
                        ].slice(-30),
                        bufferItems: stats.buffer_items || [],
                        lastUpdated: Date.now()
                    };
                }
                return p;
            }));
        } catch (error) {
            console.error(`Erro ao atualizar processo ${processId}:`, error);
        }
    };

    // Configurar intervalos de atualização
    useEffect(() => {
        const intervals = processes.map(process => {
            return setInterval(() => {
                updateProcessStatus(process.id);
            }, POLL_INTERVAL);
        });

        return () => intervals.forEach(clearInterval);
    }, [processes]);

    const presetConfigs = [
        {
            name: 'Eficiente (Equilibrado)',
            config: { producerDelay: 1000, consumerDelay: 1000, bufferType: 'queue' }
        },
        {
            name: 'Ineficiente (Produtor Rápido)',
            config: { producerDelay: 500, consumerDelay: 1500, bufferType: 'queue' }
        },
        {
            name: 'Ineficiente (Consumidor Lento)',
            config: { producerDelay: 1500, consumerDelay: 500, bufferType: 'redis' }
        }
    ];

    return (
        <div >
            <div >
                <div >
                    <Activity  />
                    <h1 >Simulação de Eficiência Produtor-Consumidor</h1>
                </div>

                {/* Controles */}
                <div >
                    <div >
                        <div>
                            <label >Delay Produtor (ms)</label>
                            <input
                                type="number"
                                value={config.producerDelay}
                                onChange={e => setConfig({ ...config, producerDelay: +e.target.value })}

                            />
                        </div>

                        <div>
                            <label >Delay Consumidor (ms)</label>
                            <input
                                type="number"
                                value={config.consumerDelay}
                                onChange={e => setConfig({ ...config, consumerDelay: +e.target.value })}

                            />
                        </div>

                        <div>
                            <label >Tipo de Buffer</label>
                            <select
                                value={config.bufferType}
                                onChange={e => setConfig({ ...config, bufferType: e.target.value as 'queue' | 'redis' })}

                            >
                                <option value="queue">Queue</option>
                                <option value="redis">Redis</option>
                            </select>
                        </div>

                        <div >
                            <button
                                onClick={startProcess}

                            >
                                <Play  />
                                Iniciar Processo
                            </button>
                        </div>
                    </div>

                    <div >
                        {presetConfigs.map((preset, i) => (
                            <button
                                key={i}
                                onClick={() => setConfig(preset.config as ProcessConfig)}

                            >
                                <div >{preset.name}</div>
                                <div >
                                    Prod: {preset.config.producerDelay}ms / Cons: {preset.config.consumerDelay}ms
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Lista de Processos Ativos */}
                <div >
                    {processes.map(process => (
                        <div
                            key={process.id}

                        >
                            {/* Indicador de Status */}
                            <div >
                                <div
                                    className={`w-3 h-3 rounded-full mr-2 ${process.lastUpdated && Date.now() - process.lastUpdated > POLL_INTERVAL * 2
                                            ? 'bg-red-500'
                                            : 'bg-green-500'
                                        }`}
                                />
                                <span >
                                    {new Date(process.lastUpdated || 0).toLocaleTimeString()}
                                </span>
                            </div>

                            {/* Cabeçalho do Processo */}
                            <div >
                                <div>
                                    <h3 >
                                        <Zap  />
                                        Processo {process.id.slice(0, 6)}
                                    </h3>
                                    <div >
                                        {process.config.bufferType.toUpperCase()} |
                                        Produção: {process.config.producerDelay}ms |
                                        Consumo: {process.config.consumerDelay}ms
                                    </div>
                                </div>
                                <button
                                    onClick={() => stopProcess(process.id)}

                                >
                                    <StopCircle  />
                                    Parar
                                </button>
                            </div>

                            {/* Visualização do Buffer em Tempo Real */}
                            <div >
                                <div >
                                    <Package  />
                                    <span >Buffer ({process.metrics.bufferSize})</span>
                                </div>
                                <div >
                                    {process.bufferItems.map((_, index) => (
                                        <div
                                            key={index}

                                        />
                                    ))}
                                    {Array.from({ length: 10 - process.bufferItems.length }).map((_, index) => (
                                        <div
                                            key={`empty-${index}`}

                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Estatísticas Chave */}
                            <div >
                                <div >
                                    <div >Produzidos</div>
                                    <div >
                                        {process.metrics.produced}
                                    </div>
                                </div>

                                <div >
                                    <div >Consumidos</div>
                                    <div >
                                        {process.metrics.consumed}
                                    </div>
                                </div>

                                <div >
                                    <div >Eficiência</div>
                                    <div >
                                        {process.metrics.efficiency.toFixed(1)}%
                                    </div>
                                </div>

                                <div >
                                    <div >Throughput</div>
                                    <div >
                                        {process.metrics.throughput.toFixed(1)}/s
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Modal de Detalhes */}
                {selectedProcess && (
                    <div >
                        <div >
                            <div >
                                <h2 >
                                    <Zap  />
                                    Detalhes do Processo {selectedProcess.id.slice(0, 6)}
                                </h2>
                                <button
                                    onClick={() => setSelectedProcess(null)}

                                >
                                    Fechar
                                </button>
                            </div>

                            {/* Representação do Buffer */}
                            <div >
                                <h3 >
                                    <Package  />
                                    Estado do Buffer
                                </h3>
                                <div >
                                    {selectedProcess.bufferItems.map((_item, index) => (
                                        <div
                                            key={index}

                                        >
                                            <Box  />
                                        </div>
                                    ))}
                                    {[...Array(10 - selectedProcess.bufferItems.length)].map((_, index) => (
                                        <div
                                            key={`empty-${index}`}

                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Gráficos */}
                            <div >
                                <div>
                                    <h3 >
                                        <Activity  />
                                        Métricas ao Longo do Tempo
                                    </h3>
                                    <div >
                                        <Line
                                            data={{
                                                labels: selectedProcess.history.map(p => new Date(p.time).toLocaleTimeString()),
                                                datasets: [
                                                    {
                                                        label: 'Tamanho do Buffer',
                                                        data: selectedProcess.history.map(p => p.bufferSize),
                                                        borderColor: '#3b82f6',
                                                        tension: 0.2
                                                    },
                                                    {
                                                        label: 'Throughput (itens/seg)',
                                                        data: selectedProcess.history.map(p => p.throughput),
                                                        borderColor: '#10b981',
                                                        tension: 0.2
                                                    }
                                                ]
                                            }}
                                            options={{ responsive: true, maintainAspectRatio: false }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;
