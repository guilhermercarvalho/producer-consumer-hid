interface BufferTypeSelectorProps {
    value: 'queue' | 'redis';
    onChange: (value: 'queue' | 'redis') => void;
}

const BufferTypeSelector = ({ value, onChange }: BufferTypeSelectorProps) => {
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value;
        if (val === 'queue' || val === 'redis') {
            onChange(val);
        }
    };

    return (
        <div className="space-y-1">
            <label
                htmlFor="buffer-type-select"
                className="block text-sm font-medium text-gray-700"
            >
                Tipo de Buffer
                <span className="sr-only">, selecione entre Queue ou Redis</span>
            </label>

            <div className="relative">
                <select
                    id="buffer-type-select"
                    value={value}
                    onChange={handleChange}
                    className="block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-blue-500 focus:outline-none focus:ring-blue-500 sm:text-sm"
                    aria-describedby="buffer-type-description"
                >
                    <option value="queue">Queue (Memória Local)</option>
                    <option value="redis">Redis (Persistente)</option>
                </select>

                {/* <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                    <ChevronDown className="h-5 w-5 text-gray-400" aria-hidden="true" />
                </div> */}
            </div>

            <p id="buffer-type-description" className="text-sm text-gray-500">
                Queue para memória temporária, Redis para persistência
            </p>
        </div>
    );
};

export default BufferTypeSelector;
