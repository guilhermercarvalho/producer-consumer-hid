interface ProcessStatusIndicatorProps {
    lastUpdated?: number;
}

const POLL_INTERVAL_IN_MILISECCONDS = 1500;

const ProcessStatusIndicator = ({ lastUpdated }: ProcessStatusIndicatorProps) => {
    const isOnline = lastUpdated && Date.now() - lastUpdated <= POLL_INTERVAL_IN_MILISECCONDS * 2;
    const statusLabel = isOnline ? "Online" : "Offline";

    return (
        <div
            role="status"
            aria-live="polite"
            className="flex items-center"
        >
            <span
                aria-label={`Status: ${statusLabel}`}
                className={`w-3 h-3 rounded-full mr-2 ${isOnline ? 'bg-green-500' : 'bg-red-500 animate-pulse'
                    }`}
            />
            <time
                dateTime={new Date(lastUpdated || 0).toISOString()}
                className="text-sm text-gray-500"
            >
                Última atualização: {new Date(lastUpdated || 0).toLocaleTimeString()}
            </time>
        </div>
    );
}

export default ProcessStatusIndicator
