import React from "react";
import { BookOpen, Brain, Heart, Info, AlertTriangle, Lightbulb } from "lucide-react";

export const distorcoesInfo: Record<string, { definicao: string; exemplo: string; contrapartida: string }> = {
  "Catastrofização": {
    definicao: "Esperar o pior cenário possível, mesmo sem evidências concretas para isso.",
    exemplo: "Ex: 'Vou errar na apresentação das aulas, passar mal e todos vão rir de mim.'",
    contrapartida: "Como reestruturar: 'Mesmo se eu mude de ritmo, eu domino o conteúdo. É seguro ir passo a passo.'",
  },
  "Pensamento Tudo-ou-Nada": {
    definicao: "Ver as coisas em categorias de 'preto ou branco'. Se não for perfeito, é um fracasso total.",
    exemplo: "Ex: 'Se eu cometer um erro simples no cronograma do planejamento escolar, sou um profissional horrível.'",
    contrapartida: "Como reestruturar: 'Erros de planejamento acontecem com todos. Posso corrigir com serenidade.'",
  },
  "Leitura de Mente": {
    definicao: "Achar que sabe exatamente o que os outros estão pensando de ruim sobre você sem provas reais.",
    exemplo: "Ex: 'A psicóloga Dra. Janaina está achando que eu não estou evoluindo nas sessões.'",
    contrapartida: "Como reestruturar: 'A Janaina está aqui para me apoiar de forma profissional e acolhedora. Se tiver dúvidas, posso conversar abertamente com ela.'",
  },
  "Raciocínio Emocional": {
    definicao: "Achar que as suas emoções refletem a realidade factual absoluta.",
    exemplo: "Ex: 'Estou sentindo um aperto forte e ansiedade hoje, logo alguma coisa terrível vai acontecer.'",
    contrapartida: "Como reestruturar: 'Sentir ansiedade é apenas uma resposta física do meu corpo ao cansaço, não um prenúncio de uma catástrofe.'",
  },
  "Filtro Mental Negativo": {
    definicao: "Focar obsessivamente em um único detalhe negativo e ignorar todo o resto positivo de uma situação.",
    exemplo: "Ex: 'A aula foi ótima hoje, mas um aluno pareceu disperso. Sinto que falhei de forma completa.'",
    contrapartida: "Como reestruturar: 'A maioria dos alunos estava participativa. Não posso controlar a energia de cada indivíduo o tempo todo.'",
  },
  "Personalização": {
    definicao: "Atribuir a si mesmo a culpa por eventos externos que estão totalmente fora do seu controle direto.",
    exemplo: "Ex: 'O projeto da escola foi adiado hoje por falta de verba. A culpa deve ser minha que demorei para preencher o plano.'",
    contrapartida: "Como reestruturar: 'O adiamento depende de ordens de orçamento externas e macro. Meu papel é planejar o que me cabe.'",
  },
};

export default function DistorcoesBiblioteca() {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
        <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
          <BookOpen className="text-teal-600 w-5 h-5" />
          Biblioteca de Distorções Cognitivas
        </h2>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          As distorções cognitivas são caminhos automáticos que nossa mente utiliza para interpretar a realidade de maneira enviesada ou exagerada. Conhecê-las ajuda André a recuperar a racionalidade e o controle lógico em momentos de estresse.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(distorcoesInfo).map(([nome, info], index) => (
          <div key={nome} className="bg-white p-5 rounded-2xl shadow-xs border border-slate-200 flex flex-col justify-between hover:border-teal-300 transition-colors duration-200">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="bg-teal-50 text-teal-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-teal-100">
                  Padrão #{index + 1}
                </span>
                <Brain className="text-teal-500/80 w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mt-1">{nome}</h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">{info.definicao}</p>
              
              <div className="bg-rose-50/50 border-l-2 border-rose-300 p-2 rounded-r-lg mt-3">
                <p className="text-[11px] text-rose-900 italic font-medium">{info.exemplo}</p>
              </div>
              
              <div className="bg-teal-50/30 border-l-2 border-teal-500 p-2 rounded-r-lg mt-2">
                <p className="text-[11px] text-teal-900 font-medium">{info.contrapartida}</p>
              </div>
            </div>
            <div className="pt-3 mt-4 border-t border-slate-100 flex items-center gap-1.5 text-[10px] text-slate-400">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span>Nomenclatura usada na psicologia clínica (TCC).</span>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-linear-to-r from-teal-50 to-indigo-50 border border-teal-100 p-6 rounded-2xl max-w-2xl mx-auto text-center space-y-3">
        <Heart className="text-teal-600 w-8 h-8 mx-auto" />
        <h3 className="font-bold text-teal-950 text-sm">Prática da Autocompaixão</h3>
        <p className="text-xs leading-relaxed text-teal-800">
          Mentes analíticas, focadas em hiperfoco ou planejamento detalhado, frequentemente cansam com o excesso de processamento lógico. Mapear esses padrões no diário desmistifica e reduz a reatividade emocional espontânea, liberando espaço para um cotidiano mais equilibrado e amável.
        </p>
      </div>
    </div>
  );
}
