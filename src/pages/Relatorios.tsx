import { useNavigate } from 'react-router-dom';
import { FileText, Download, Printer, Filter, ArrowRight, Camera, Wallet, BookOpen } from 'lucide-react';

export default function Relatorios() {
  const navigate = useNavigate();

  const reportTypes = [
    {
      titulo: 'Diário de Obra',
      descricao: 'Gere o diário de obra completo com efetivo, condições climáticas e serviços executados.',
      icon: BookOpen,
      path: '/diario',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    {
      titulo: 'Relatório Fotográfico',
      descricao: 'Compile fotos da evolução da obra com legendas, datas e observações técnicas.',
      icon: Camera,
      path: '/fotos',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      titulo: 'Relatório Financeiro',
      descricao: 'Extrato completo de contas a pagar, receber e fluxo de caixa por obra ou período.',
      icon: Wallet,
      path: '/financeiro',
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
  ];

  const historico = [
    {
      id: 1,
      tipo: 'Diário de Obra - 24/10/2023',
      obra: 'Residencial Aurora',
      data: '24/10/2023 17:45',
      responsavel: 'Eng. Carlos Silva',
      iconColor: 'text-orange-600',
      icon: BookOpen,
    },
    {
      id: 2,
      tipo: 'Relatório Fotográfico - Outubro',
      obra: 'Galpão Industrial LogTech',
      data: '20/10/2023 14:20',
      responsavel: 'Eng. Mariana Lopes',
      iconColor: 'text-blue-600',
      icon: Camera,
    }
  ];

  return (
    <div className="p-8 flex flex-col gap-6 bg-[#f8fafc]">
      <div className="flex flex-col gap-1">
        <p className="text-slate-500 text-sm">Geração de relatórios e diários de obra</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {reportTypes.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.path}
              onClick={() => navigate(item.path)}
              className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col h-full"
            >
              <div className={`w-12 h-12 rounded-xl ${item.bgColor} flex items-center justify-center ${item.color} mb-6`}>
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">{item.titulo}</h3>
              <p className="text-slate-500 text-sm mb-6 leading-relaxed flex-1">
                {item.descricao}
              </p>
              <div className={`flex items-center gap-2 text-sm font-bold ${item.color} group-hover:gap-3 transition-all`}>
                <span>Gerar Relatório</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-4">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800">Histórico de Relatórios</h3>
          <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
            <Filter className="w-4 h-4" />
            Filtrar
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tipo</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Obra Referência</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data de Geração</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Responsável</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {historico.map((item) => {
                const Icon = item.icon;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${item.iconColor}`} />
                        <span className="text-sm font-bold text-slate-700">{item.tipo}</span>
                      </div>
                    </td>
                  <td className="px-6 py-4 text-sm text-slate-500">{item.obra}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{item.data}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">{item.responsavel}</td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-4 text-slate-400">
                      <button className="hover:text-slate-600 transition-colors"><Download className="w-4 h-4" /></button>
                      <button className="hover:text-slate-600 transition-colors"><Printer className="w-4 h-4" /></button>
                    </div>
                  </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
