import { Activity, ExternalLink } from "lucide-react";

const Nav = () => (
    <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <Activity
                    className="h-8 w-8 text-blue-600 shrink-0"
                    aria-hidden="true"
                />
                <h1 className="text-xl font-bold text-gray-900">
                    <span className="sr-only">Sistema de </span>
                    Simulação PC
                </h1>
            </div>

            <div className="flex items-center gap-4">
                <p className="hidden md:block text-sm text-gray-600">
                    Problema clássico produtor-consumidor
                </p>
                <a
                    href={`${import.meta.env.BASE_URL}demo/`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 underline-offset-2 hover:underline"
                >
                    Demo standalone
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
            </div>
        </div>
    </header>
);

export default Nav;
