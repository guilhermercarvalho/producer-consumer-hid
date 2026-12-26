interface ProcessMetricsProps {
    metrics: {
        produced: number;
        consumed: number;
        efficiency: number;
        throughput: number;
    };
}

const ProcessMetrics = ({ metrics }: ProcessMetricsProps) => {
    const metricsList = [
        { label: 'Produzidos', value: metrics.produced },
        { label: 'Consumidos', value: metrics.consumed },
        { label: 'Eficiência', value: `${metrics.efficiency.toFixed(1)}%` },
        { label: 'Throughput', value: `${metrics.throughput.toFixed(1)}/s` }
    ];

    return (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1 mb-6">
            {metricsList.map((metric, index) => (
                <div
                    key={index}
                    className="bg-gray-50 p-2 rounded-lg border border-gray-200"
                    role="region"
                    aria-label={metric.label}
                >
                    <dt className="text-xs font-medium text-gray-500 mb-1">
                        {metric.label}
                    </dt>
                    <dd className="text-xl font-semibold text-gray-900">
                        {metric.value}
                    </dd>
                </div>
            ))}
        </section>
    );
}
export default ProcessMetrics
