import { ReactNode } from "react";

interface PresetButtonProps {
    name: string;
    icon: ReactNode,
    producerDelayInMilisecconds: number;
    consumerDelayInMilisecconds: number;
    onClick: () => void;
}

const PresetButton = ({ name, icon, producerDelayInMilisecconds, consumerDelayInMilisecconds, onClick }: PresetButtonProps) => (
    <button
        onClick={onClick}
        className="w-full p-4 text-left border rounded-lg transition-all
                 hover:bg-orange-50 hover:border-orange-200
                 focus:outline-none focus:ring-2 focus:ring-orange-500
                 active:bg-orange-100"
        aria-label={`Selecionar preset ${name} com produtor de ${producerDelayInMilisecconds}ms
                   e consumidor de ${consumerDelayInMilisecconds}ms`}
    >
        <div className="flex items-center gap-2 mb-1">
            {icon}
            <span className="font-medium text-gray-900">{name}</span>
        </div>
        <div className="font-medium text-gray-900 mb-1">
            {name}
        </div>
        <div className="text-sm text-gray-600">
            <span className="inline-block min-w-[70px]">Prod: {producerDelayInMilisecconds}ms</span>
            <span className="mx-2">|</span>
            <span className="inline-block min-w-[85px]">Cons: {consumerDelayInMilisecconds}ms</span>
        </div>
    </button>
);

export default PresetButton;
