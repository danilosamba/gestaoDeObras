import { useState, useEffect } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Calendar, Building, UserPlus, ClipboardList } from 'lucide-react';

export default function Tarefas() {
  const [tarefas, setTarefas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTarefas = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/tarefas', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setTarefas(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTarefas();
  }, []);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Sistema de Tarefas</h2>
        <div className="flex gap-4">
          <button className="bg-orange-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-700 transition-colors">
            <Plus className="w-5 h-5" />
            Nova Tarefa
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-gray-200 mb-6">
        <button className="px-6 py-4 text-orange-600 font-bold border-b-2 border-orange-600 text-sm">Todas Tarefas</button>
        <button className="px-6 py-4 text-slate-500 hover:text-slate-800 font-medium text-sm transition-colors">Pendentes</button>
        <button className="px-6 py-4 text-slate-500 hover:text-slate-800 font-medium text-sm transition-colors">Em Execução</button>
        <button className="px-6 py-4 text-slate-500 hover:text-slate-800 font-medium text-sm transition-colors">Concluídas</button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="text-center py-8 text-slate-500">Carregando...</div>
        ) : tarefas.length === 0 ? (
          <div className="text-center py-8 text-slate-500">Nenhuma tarefa cadastrada.</div>
        ) : (
          tarefas.map((tarefa: any) => (
            <article key={tarefa.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row hover:shadow-md transition-shadow">
              <div className="w-full md:w-72 relative flex-shrink-0 bg-slate-100 h-48 md:h-auto flex items-center justify-center">
                <span className={`absolute top-4 left-4 text-white text-[10px] font-bold px-3 py-1 rounded-full tracking-wider ${
                  tarefa.prioridade === 'ALTA' ? 'bg-red-500' :
                  tarefa.prioridade === 'MÉDIA' ? 'bg-amber-500' : 'bg-teal-500'
                }`}>
                  PRIORIDADE: {tarefa.prioridade || 'NORMAL'}
                </span>
                <ClipboardList className="w-16 h-16 text-slate-300" />
              </div>
              <div className="flex-1 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-slate-800">{tarefa.titulo}</h3>
                    <div className="flex gap-3 text-slate-400">
                      <button className="hover:text-blue-600 transition-colors"><Edit className="w-5 h-5" /></button>
                      <button className="hover:text-red-600 transition-colors"><Trash2 className="w-5 h-5" /></button>
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6">{tarefa.descricao}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-slate-100 p-2 rounded-lg">
                        <Building className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Obra Vinculada</p>
                        <p className="text-sm font-semibold text-slate-700">{tarefa.obra_nome || 'Não vinculada'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="bg-slate-100 p-2 rounded-lg">
                        <Calendar className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Data Limite</p>
                        <p className="text-sm font-bold text-slate-700">{tarefa.data_limite || '-'}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                      {tarefa.responsavel_nome ? (
                        <span className="font-bold text-slate-600">{tarefa.responsavel_nome.substring(0, 2).toUpperCase()}</span>
                      ) : (
                        <span className="text-slate-400">?</span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Responsável</p>
                      <p className="text-sm font-semibold text-slate-700">{tarefa.responsavel_nome || 'Não atribuído'}</p>
                    </div>
                  </div>
                  <button className="bg-orange-50 text-orange-600 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-orange-100 transition-colors">
                    <UserPlus className="w-4 h-4" />
                    Delegar
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
