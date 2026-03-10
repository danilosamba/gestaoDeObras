import { useNavigate } from 'react-router-dom';
import { Camera, Wallet, BarChart3, ArrowRight } from 'lucide-react';

export default function Relatorios() {
  const navigate = useNavigate();

  const relatorios = [
    {
      titulo: 'Relatório Fotográfico',
      descricao: 'Acompanhamento visual do progresso das obras com registros fotográficos.',
      icon: Camera,
      path: '/fotos',
      color: 'bg-indigo-500',
    },
    {
      titulo: 'Resumo Financeiro',
      descricao: 'Visão geral de contas a pagar e receber por obra e período.',
      icon: Wallet,
      path: '/financeiro',
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className="p-8 flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
          <BarChart3 className="w-8 h-8 text-orange-500" />
          Central de Relatórios
        </h1>
        <p className="text-slate-500">Acesse aqui todos os relatórios e indicadores da sua empresa.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatorios.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.path}
              onClick={() => navigate(item.path)}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
            >
              <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform`}>
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">{item.titulo}</h3>
              <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                {item.descricao}
              </p>
              <div className="flex items-center gap-2 text-sm font-bold text-orange-500 group-hover:gap-3 transition-all">
                <span>Acessar Relatório</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 p-8 bg-slate-900 rounded-3xl text-white relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <h2 className="text-2xl font-bold mb-4">Precisa de um relatório personalizado?</h2>
          <p className="text-slate-400 mb-6">
            Nossa equipe de suporte pode ajudar você a criar visões específicas para as necessidades da sua empresa. Entre em contato para saber mais.
          </p>
          <button className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-xl font-bold transition-colors">
            Solicitar Customização
          </button>
        </div>
        <BarChart3 className="absolute -bottom-10 -right-10 w-64 h-64 text-white/5 rotate-12" />
      </div>
    </div>
  );
}
