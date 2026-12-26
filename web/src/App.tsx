import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

import { Play, Loader2, Zap, Turtle, Snail } from 'lucide-react';
import BufferTypeSelector from './components/Buffer/BufferTypeSelector';
import ControlInput from './components/Input/ControlInput';
import PresetButton from './components/Input/PresetButton';
import ProcessCard from './components/Process/ProcessCard';
import Nav from './components/Nav';
import ProcessModal from './components/Process/ProcessModal';
import Footer from './components/Footer';
import ProblemIntro from './components/Didactic/ProblemIntro';
import ConceptsGrid from './components/Didactic/ConceptsGrid';
import ImplementationNotes from './components/Didactic/ImplementationNotes';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const POLL_INTERVAL = 500;

interface ProcessConfig {
    producerDelayInMilisecconds: number;
    consumerDelayInMilisecconds: number;
    bufferType: 'queue' | 'redis';
}
interface ProcessStatus {
    id: string;
    config: ProcessConfig;
    capacity: number;
    running: boolean;
    metrics: {
        produced: number;
        consumed: number;
        bufferSize: number;
        bufferUtilization: number; // Nova métrica
        throughput: number;
        efficiency: number;
        errorRate: number;
        latency: number;
    };
    lastUpdated: number;
}

export type ProcessType = ProcessStatus;

function App() {
    const [processes, setProcesses] = useState<ProcessStatus[]>([]);
    const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
    const [config, setConfig] = useState<ProcessConfig>({
        producerDelayInMilisecconds: 500,
        consumerDelayInMilisecconds: 1000,
        bufferType: 'queue'
    });
    const [isStarting, setIsStarting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const processesRef = useRef<ProcessStatus[]>([]);
    useEffect(() => {
        processesRef.current = processes;
    }, [processes]);

    const selectedProcess = processes.find((p) => p.id === selectedProcessId) ?? null;

    const isValidConfig = config.producerDelayInMilisecconds > 0 && config.consumerDelayInMilisecconds > 0;

    const startProcess = useCallback(async () => {
        setIsStarting(true);
        setError(null);
        try {
            const response = await axios.post(`${API_URL}/start`, {
                buffer_type: config.bufferType,
                producer_rate: config.producerDelayInMilisecconds,
                consumer_rate: config.consumerDelayInMilisecconds
            }, { timeout: 5000 });

            // A API responde só depois de criar os processos, então o card
            // pode ser exibido imediatamente (sem depender de evento posterior).
            const newProcess: ProcessStatus = {
                id: response.data.process_id,
                config: { ...config },
                capacity: response.data.capacity,
                running: true,
                metrics: {
                    produced: 0,
                    consumed: 0,
                    bufferSize: 0,
                    bufferUtilization: 0,
                    throughput: 0,
                    efficiency: 0,
                    errorRate: 0,
                    latency: 0,
                },
                lastUpdated: Date.now()
            };

            setProcesses(prev => [...prev, newProcess]);
        } catch (err) {
            const message = axios.isAxiosError(err)
                ? err.response?.data?.error ?? 'Falha ao iniciar processo. Verifique o servidor.'
                : 'Falha ao iniciar processo. Verifique o servidor.';
            setError(message);
            console.error('Erro ao iniciar processo:', err);
        } finally {
            setIsStarting(false);
        }
    }, [config]);

    const stopProcess = useCallback(async (processId: string) => {
        try {
            await axios.post(`${API_URL}/stop/${processId}`);
            setProcesses(prev => prev.filter(p => p.id !== processId));
            if (selectedProcessId === processId) {
                setSelectedProcessId(null);
            }
        } catch (err) {
            setError('Falha ao parar processo.');
            console.error('Erro ao parar processo:', err);
        }
    }, [selectedProcessId]);

    const updateProcessStatus = useCallback(async (processId: string) => {
        try {
            const response = await axios.get(`${API_URL}/status/${processId}`);
            const stats = response.data;

            setProcesses(prev => prev.map(p => {
                if (p.id === processId) {
                    return {
                        ...p,
                        capacity: stats.capacity,
                        running: stats.running,
                        metrics: {
                            produced: stats.produced,
                            consumed: stats.consumed,
                            bufferSize: stats.buffer_size,
                            bufferUtilization: stats.buffer_utilization,
                            throughput: stats.throughput,
                            efficiency: stats.efficiency,
                            errorRate: stats.error_rate,
                            latency: stats.latency,
                        },
                        lastUpdated: Date.now()
                    };
                }
                return p;
            }));
        } catch (err) {
            console.error(`Erro ao atualizar processo ${processId}:`, err);
        }
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            processesRef.current
                .filter(process => process.running)
                .forEach(process => {
                    updateProcessStatus(process.id);
                });
        }, POLL_INTERVAL);

        return () => clearInterval(interval);
    }, [updateProcessStatus]);

    const presetConfigs = [
        {
            id: 'balanced',
            name: 'Equilibrado (Queue)',
            description: 'Ritmos iguais: o fluxo é contínuo e o buffer fica quase sempre vazio.',
            icon: <Zap className="h-4 w-4 text-green-600" />,
            config: { producerDelayInMilisecconds: 1000, consumerDelayInMilisecconds: 1000, bufferType: 'queue' as const }
        },
        {
            id: 'fast-producer',
            name: 'Produtor rápido (Queue)',
            description: 'Produtor mais rápido: o buffer tende a encher e o excedente é descartado.',
            icon: <Turtle className="h-4 w-4 text-yellow-600" />,
            config: { producerDelayInMilisecconds: 500, consumerDelayInMilisecconds: 1500, bufferType: 'queue' as const }
        },
        {
            id: 'fast-consumer',
            name: 'Consumidor rápido (Redis)',
            description: 'Consumidor mais rápido: o buffer tende a esvaziar e o consumidor aguarda.',
            icon: <Snail className="h-4 w-4 text-orange-600" />,
            config: { producerDelayInMilisecconds: 1500, consumerDelayInMilisecconds: 500, bufferType: 'redis' as const }
        }
    ];

    return (
        <div className='min-h-screen flex flex-col'>
            <Nav />
            <main className="flex-grow container mx-auto px-4 py-8">
                {error && (
                    <div
                        role="alert"
                        className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded"
                    >
                        {error}
                    </div>
                )}

                <div className="mb-8">
                    <ProblemIntro />
                </div>

                <section className="grid md:grid-cols-2 md:flex-row-reverse gap-6 mb-8">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            startProcess();
                        }}
                        className="md:order-2 space-y-4 p-6 bg-gray-50 rounded-lg border border-gray-200"
                        aria-label="Formulário de configuração do processo"
                    >
                        <fieldset>
                            <legend className="text-lg font-semibold mb-4">
                                Configurações do Processo
                            </legend>

                            <div className="space-y-4">
                                <ControlInput
                                    label="Delay Produtor (ms)"
                                    value={config.producerDelayInMilisecconds}
                                    onChange={v => setConfig(prev => ({
                                        ...prev,
                                        producerDelayInMilisecconds: Math.max(0, v)
                                    }))}
                                    min={0}
                                    step={100}
                                />

                                <ControlInput
                                    label="Delay Consumidor (ms)"
                                    value={config.consumerDelayInMilisecconds}
                                    onChange={v => setConfig(prev => ({
                                        ...prev,
                                        consumerDelayInMilisecconds: Math.max(0, v)
                                    }))}
                                    min={0}
                                    step={100}
                                />

                                <BufferTypeSelector
                                    value={config.bufferType}
                                    onChange={v => setConfig(prev => ({ ...prev, bufferType: v }))}
                                />

                                <p className="text-xs text-gray-500">
                                    Dica: delay do produtor menor que o do consumidor enche o buffer; o contrário esvazia. Os delays valem por item.
                                </p>

                                <button
                                    type="submit"
                                    disabled={!isValidConfig || isStarting}
                                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    {isStarting ? (
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                        <Play className="h-5 w-5" />
                                    )}
                                    {isStarting ? 'Iniciando...' : 'Iniciar Processo'}
                                </button>
                            </div>
                        </fieldset>
                    </form>

                    <section
                        aria-labelledby="presets-heading"
                        className="md:order-1 space-y-4 p-6 bg-gray-50 rounded-lg border border-gray-200"
                    >
                        <h2 id="presets-heading" className="text-lg font-semibold mb-4">
                            Configurações Pré-definidas
                        </h2>

                        <ul className="space-y-3">
                            {presetConfigs.map((preset) => (
                                <li key={preset.id}>
                                    <PresetButton
                                        name={preset.name}
                                        description={preset.description}
                                        icon={preset.icon}
                                        producerDelayInMilisecconds={preset.config.producerDelayInMilisecconds}
                                        consumerDelayInMilisecconds={preset.config.consumerDelayInMilisecconds}
                                        onClick={() => setConfig(preset.config as ProcessConfig)}
                                    />
                                </li>
                            ))}
                        </ul>
                    </section>
                </section>

                <section
                    aria-labelledby="active-processes"
                    className="space-y-4"
                    aria-live="polite"
                >
                    <h2 id="active-processes" className="text-xl font-semibold text-gray-900">
                        Processos Ativos
                        <span className="sr-only">, lista de processos em execução</span>
                    </h2>

                    {processes.length === 0 ? (
                        <p className="text-center text-gray-500 py-4">
                            Nenhum processo em execução
                        </p>
                    ) : (
                        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {processes.map((process) => (
                                <li key={process.id}>
                                    <ProcessCard
                                        process={process}
                                        stopProcess={stopProcess}
                                        setSelectedProcess={setSelectedProcessId}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="mt-10 space-y-8">
                    <ImplementationNotes />
                    <ConceptsGrid />
                </div>

                <ProcessModal
                    selectedProcess={selectedProcess}
                    onClose={() => setSelectedProcessId(null)}
                />
            </main>
            <Footer />
        </div>
    );
}

export default App;
