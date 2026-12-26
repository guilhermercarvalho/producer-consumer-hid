import { Lightbulb } from "lucide-react";

interface ProcessExplanationProps {
    producerDelayMs: number;
    consumerDelayMs: number;
    bufferSize: number;
    capacity: number;
    latency: number;
}

const formatRate = (delayMs: number) => {
    if (!delayMs || delayMs <= 0) return "—";
    return (1000 / delayMs).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
};

const formatNumber = (value: number) =>
    value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const ProcessExplanation = ({
    producerDelayMs,
    consumerDelayMs,
    bufferSize,
    capacity,
    latency,
}: ProcessExplanationProps) => {
    const producerFaster = producerDelayMs < consumerDelayMs;
    const consumerFaster = consumerDelayMs < producerDelayMs;

    const regimeText = producerFaster
        ? "O produtor é mais rápido: o buffer tende a encher e, quando cheio, novas inserções são recusadas e contadas como erro."
        : consumerFaster
            ? "O consumidor é mais rápido: o buffer tende a ficar vazio e o consumidor aguarda novos itens."
            : "Os dois têm o mesmo ritmo: o fluxo tende a ser contínuo, com o buffer quase sempre vazio.";

    const bufferText =
        bufferSize === 0
            ? "Agora o buffer está vazio."
            : capacity > 0 && bufferSize >= capacity
                ? `Agora o buffer está cheio (${bufferSize}/${capacity}).`
                : `Agora há ${bufferSize} itens no buffer (capacidade ${capacity}).`;

    return (
        <section
            aria-labelledby="explicacao-processo"
            className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2"
        >
            <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
                <h3
                    id="explicacao-processo"
                    className="font-semibold text-gray-900"
                >
                    Entendendo este processo
                </h3>
            </div>

            <p className="text-sm text-gray-700 leading-relaxed">
                Ritmo configurado: produtor ~{formatRate(producerDelayMs)} itens/s
                (1 item a cada {producerDelayMs} ms) e consumidor ~
                {formatRate(consumerDelayMs)} itens/s (1 item a cada{" "}
                {consumerDelayMs} ms).
            </p>
            <p className="text-sm text-gray-700 leading-relaxed">{regimeText}</p>
            <p className="text-sm text-gray-700 leading-relaxed">
                {bufferText} Latência média: {formatNumber(latency)} ms — tempo
                que os itens passam no buffer entre a produção e o consumo.
            </p>
        </section>
    );
};

export default ProcessExplanation;
