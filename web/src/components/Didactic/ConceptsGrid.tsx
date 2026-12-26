import { Lightbulb } from "lucide-react";

interface Concept {
  title: string;
  text: string;
}

const CONCEPTS: Concept[] = [
  {
    title: "Buffer limitado (FIFO)",
    text: "Fila com capacidade máxima. Itens entram no fim e saem do início, preservando a ordem (First In, First Out).",
  },
  {
    title: "Overflow (descarte)",
    text: "Quando o buffer está cheio, o produtor não tem onde inserir. Nesta aplicação o item excedente é descartado e contabilizado como perdido/erro.",
  },
  {
    title: "Ociosidade",
    text: "Quando o buffer está vazio, o consumidor não tem o que retirar e aguarda. Quanto mais rápido o consumidor, mais tempo ocioso.",
  },
  {
    title: "Condição de corrida",
    text: "Se produtor e consumidor acessam o buffer ao mesmo tempo sem proteção, a ordem das operações altera o resultado e pode corromper a fila e os contadores.",
  },
  {
    title: "Exclusão mútua (mutex)",
    text: "Apenas um processo por vez modifica o buffer (seção crítica). O mutex garante que a fila e os contadores permaneçam consistentes.",
  },
  {
    title: "Semáforos (empty/full)",
    text: "Contadores de slots: empty indica vagas livres e full indica itens disponíveis. O produtor espera empty; o consumidor espera full.",
  },
  {
    title: "Deadlock (impasse)",
    text: "Erro de sincronização em que produtor e consumidor ficam esperando um pelo outro para sempre — por exemplo, se um deles esquece de sinalizar o semáforo.",
  },
  {
    title: "Vazão (throughput)",
    text: "Quantidade de itens consumidos por segundo. É limitada pelo lado mais lento: produtor, consumidor ou capacidade do buffer.",
  },
  {
    title: "Latência",
    text: "Tempo que um item passa no buffer entre ser produzido e ser consumido. Quanto mais cheio o buffer, maior a espera média.",
  },
];

const ConceptsGrid = () => (
  <section aria-labelledby="conceitos-chave" className="space-y-4">
    <div className="flex items-center gap-2">
      <Lightbulb className="h-6 w-6 text-amber-500" aria-hidden="true" />
      <h2
        id="conceitos-chave"
        className="text-xl font-semibold text-gray-900"
      >
        Conceitos-chave
      </h2>
    </div>

    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {CONCEPTS.map((concept) => (
        <li
          key={concept.title}
          className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm"
        >
          <h3 className="font-semibold text-gray-900 mb-1">{concept.title}</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            {concept.text}
          </p>
        </li>
      ))}
    </ul>
  </section>
);

export default ConceptsGrid;
