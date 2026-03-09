import { useState } from 'react';
import { Plus, Search, Filter, Camera, Building2, Calendar } from 'lucide-react';

export default function RelatorioFotos() {
  const [relatorios, setRelatorios] = useState([
    { id: 1, obra: 'Residencial Alpha', data: '2023-10-25', responsavel: 'Eng. Carlos Silva', fotos: 12 },
    { id: 2, obra: 'Edifício Beta', data: '2023-10-24', responsavel: 'Mestre João', fotos: 8 },
  ]);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Relatório Fotográfico</h2>
        <div className="flex gap-4">
          <button className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors">
            <Plus className="w-5 h-5" />
            Novo Relatório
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
            placeholder="Buscar relatório..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatorios.map(relatorio => (
          <div key={relatorio.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4" />
                <span className="text-sm font-medium">{new Date(relatorio.data).toLocaleDateString('pt-BR')}</span>
              </div>
              <span className="px-2 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-700 flex items-center gap-1">
                <Camera className="w-3 h-3" />
                {relatorio.fotos} fotos
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-orange-500" />
              {relatorio.obra}
            </h3>
            <p className="text-sm text-slate-600 mb-6">Responsável: {relatorio.responsavel}</p>
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button className="text-orange-600 hover:text-orange-700 text-sm font-bold flex items-center gap-1">
                Ver Galeria
              </button>
              <button className="text-slate-500 hover:text-slate-700 text-sm font-medium">
                Gerar PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
