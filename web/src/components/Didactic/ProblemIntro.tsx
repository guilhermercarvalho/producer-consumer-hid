import { ArrowRight, BookOpen } from "lucide-react";

const ProblemIntro = () => (
  <section
    aria-labelledby="problema-classico"
    className="bg-white rounded-xl shadow-lg p-6"
  >
    <div className="flex items-center gap-2 mb-3">
      <BookOpen className="h-6 w-6 text-blue-600" aria-hidden="true" />
      <h2 id="problema-classico" className="text-xl font-semibold text-gray-900">
        O problema clássico
      </h2>
    </div>

    <p className="text-gray-600 leading-relaxed mb-5">
      Produtor e consumidor compartilham um{" "}
      <strong>buffer limitado</strong> — uma fila com capacidade máxima. O
      produtor gera itens e os coloca no buffer; o consumidor retira itens do
      buffer para processá-los. O desafio é coordenar ritmos diferentes: se o
      produtor for mais rápido, o buffer enche; se o consumidor for mais rápido,
      ele fica ocioso. Sem sincronização, os dois podem acessar o buffer ao
      mesmo tempo e corromper a fila (condição de corrida).
    </p>

    <div className="grid md:grid-cols-[1fr_auto_1fr_auto_1fr] items-stretch gap-3">
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <h3 className="font-semibold text-green-900 mb-1">Produtor</h3>
        <p className="text-sm text-green-800">
          Gera itens em intervalos e tenta inseri-los no buffer.
        </p>
      </div>

      <ArrowRight
        className="hidden md:block h-6 w-6 text-gray-400 self-center"
        aria-hidden="true"
      />

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
        <h3 className="font-semibold text-blue-900 mb-1">
          Buffer limitado (FIFO)
        </h3>
        <p className="text-sm text-blue-800">
          Fila com capacidade máxima. O primeiro item que entra é o primeiro que
          sai.
        </p>
      </div>

      <ArrowRight
        className="hidden md:block h-6 w-6 text-gray-400 self-center"
        aria-hidden="true"
      />

      <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4">
        <h3 className="font-semibold text-indigo-900 mb-1">Consumidor</h3>
        <p className="text-sm text-indigo-800">
          Retira o item mais antigo do buffer e o processa no seu ritmo.
        </p>
      </div>
    </div>

    <p className="text-sm text-gray-500 mt-4">
      Quando o buffer está cheio, o produtor não consegue inserir; quando está
      vazio, o consumidor não tem o que retirar. Em sistemas reais isso é
      coordenado com bloqueio e sincronização. Nesta aplicação, o item excedente
      é descartado e contabilizado como perdido/erro, enquanto o consumidor
      aguarda quando o buffer está vazio.
    </p>
  </section>
);

export default ProblemIntro;
