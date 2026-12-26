import { Cpu, Database, Gauge, Layers, Timer } from "lucide-react";

const NOTES = [
  {
    icon: Cpu,
    title: "Processos reais",
    text: "Cada execução inicia dois processos independentes com multiprocessing: um produtor e um consumidor. Eles compartilham o buffer e os contadores de métricas.",
  },
  {
    icon: Layers,
    title: "Buffer limitado",
    text: "Fila com capacidade máxima (padrão 10.000, ajustável por BUFFER_CAPACITY), em memória (queue) ou no Redis. Quando cheio, novas inserções são recusadas e contabilizadas como erro.",
  },
  {
    icon: Timer,
    title: "Ritmo por item",
    text: "Os delays em milissegundos valem para cada item: 1000 ms no produtor significa ~1 item por segundo; 500 ms, ~2 itens por segundo.",
  },
  {
    icon: Gauge,
    title: "Métricas reais",
    text: "Produzidos e consumidos vêm de contadores compartilhados. Throughput é consumidos por segundo; eficiência é consumidos ÷ produzidos; erros vêm de inserções recusadas.",
  },
  {
    icon: Database,
    title: "Latência",
    text: "Tempo médio que um item passa no buffer entre ser produzido e ser consumido. Quanto mais cheio o buffer, maior a espera média.",
  },
];

const ImplementationNotes = () => (
  <section aria-labelledby="como-funciona" className="space-y-4">
    <h2 id="como-funciona" className="text-xl font-semibold text-gray-900">
      Como esta aplicação implementa
    </h2>

    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {NOTES.map(({ icon: Icon, title, text }) => (
        <li
          key={title}
          className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm"
        >
          <div className="flex items-center gap-2 mb-1">
            <Icon className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <h3 className="font-semibold text-gray-900">{title}</h3>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">{text}</p>
        </li>
      ))}
    </ul>
  </section>
);

export default ImplementationNotes;
