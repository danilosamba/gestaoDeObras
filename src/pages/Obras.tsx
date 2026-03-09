import { useState, useEffect } from 'react';
import { Building2, Search, Filter, Plus, Edit, Eye } from 'lucide-react';

export default function Obras() {
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchObras = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/obras', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setObras(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchObras();
  }, []);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="w-full md:max-w-md">
          <label className="relative block">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
              <Search className="w-5 h-5" />
            </span>
            <input 
              type="text" 
              placeholder="Buscar por nome, contrato ou contratante..." 
              className="block w-full rounded-xl border-none bg-white py-3 pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 text-sm shadow-sm"
            />
          </label>
        </div>
        <div className="flex gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-bold whitespace-nowrap">
            Todas
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200">
            Em Andamento
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200">
            Concluídas
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200">
            Atrasadas
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
          <button className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-lg font-bold transition-all shadow-sm ml-2">
            <Plus className="w-4 h-4" />
            <span>Nova Obra</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nome da Obra</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nº Contrato</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Contratante</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Valor</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
              ) : obras.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhuma obra cadastrada.</td></tr>
              ) : (
                obras.map((obra: any) => (
                  <tr key={obra.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{obra.nome}</p>
                          <p className="text-xs text-slate-500">{obra.cidade}, {obra.estado}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-mono">{obra.n_contrato}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{obra.contratante}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span>
                        {obra.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-900">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(obra.valor)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button className="p-2 text-slate-400 hover:text-orange-500 transition-colors" title="Editar">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-orange-500 hover:text-white transition-all">
                          <Eye className="w-3 h-3" />
                          Ver Detalhes
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
