interface ControlInputProps {
    label: string;
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
}

const ControlInput = ({ label, value, onChange, min = 0, max = 10000, step = 100 }: ControlInputProps) => {
    const inputId = `input-${label.replace(/ /g, '-').toLowerCase()}`;

    return (
        <div className="space-y-1">
            <label
                htmlFor={inputId}
                className="block text-sm font-medium text-gray-700"
            >
                {label}
            </label>

            <div className="relative rounded-md shadow-sm">
                <input
                    id={inputId}
                    type="number"
                    value={value}
                    min={min}
                    max={max}
                    step={step}
                    onChange={(e) => {
                        const newValue = Math.max(min, Math.min(max, Number(e.target.value)));
                        onChange(newValue);
                    }}
                    className="block w-full rounded-md border-gray-300 pl-3 pr-12 py-2 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    aria-describedby={`${inputId}-description`}
                />

                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm" id={`${inputId}-description`}>
                        ms
                    </span>
                </div>
            </div>
        </div>
    );
};

export default ControlInput;
