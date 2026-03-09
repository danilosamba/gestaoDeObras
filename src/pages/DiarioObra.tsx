import { useState } from 'react';
import { Plus, Search, Filter, FileText, Calendar, Building2 } from 'lucide-react';

export default function DiarioObra() {
  const [diarios, setDiarios] = useState([
    { id: 1, obra: 'Residencial Alpha', data: '2023-10-25', responsavel: 'Eng. Carlos Silva', status: 'Aprovado' },
    { id: 2, obra: 'Edifício Beta', data: '2023-10-25', responsavel: 'Mestre João', status: 'Pendente' },
  ]);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Diário de Obra (RDO)</h2>
        <div className="flex gap-4">
          <button className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors">
            <Plus className="w-5 h-5" />
            Novo Diário
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
        <div className="relative w-64">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            placeholder="Buscar diário..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {diarios.map(diario => (
          <div key={diario.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4" />
                <span className="text-sm font-medium">{new Date(diario.data).toLocaleDateString('pt-BR')}</span>
              </div>
              <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                diario.status === 'Aprovado' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
              }`}>
                {diario.status}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-orange-500" />
              {diario.obra}
            </h3>
            <p className="text-sm text-slate-600 mb-6">Responsável: {diario.responsavel}</p>
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button className="text-orange-600 hover:text-orange-700 text-sm font-bold flex items-center gap-1">
                <FileText className="w-4 h-4" />
                Ver PDF
              </button>
              <button className="text-slate-500 hover:text-slate-700 text-sm font-medium">
                Editar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
