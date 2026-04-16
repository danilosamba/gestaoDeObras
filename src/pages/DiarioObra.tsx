import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Calendar, Building2, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';

export default function DiarioObra() {
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Diário de Obra') === 'Total';

  const [obrasComDiarios, setObrasComDiarios] = useState<any[]>([]);
  const [todasObras, setTodasObras] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [obraToDelete, setObraToDelete] = useState<any>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const getTodayFormatted = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [novaData, setNovaData] = useState(getTodayFormatted());
  const [obraSelecionada, setObraSelecionada] = useState('');

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch all obras
      const resObras = await fetch('/api/obras', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const obras = await resObras.json();
      setTodasObras(obras);

      // Fetch all diarios
      const resDiarios = await fetch('/api/diarios', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const diarios = await resDiarios.json();

      // Group diarios by obra
      const grouped = diarios.reduce((acc: any, diario: any) => {
        if (!acc[diario.obra_id]) {
          const obra = obras.find((o: any) => o.id === Number(diario.obra_id));
          acc[diario.obra_id] = {
            obra_id: diario.obra_id,
            obra_nome: obra ? obra.nome : 'Obra Desconhecida',
            total_diarios: 0,
            ultimo_diario: diario.data
          };
        }
        acc[diario.obra_id].total_diarios += 1;
        if (diario.data > acc[diario.obra_id].ultimo_diario) {
          acc[diario.obra_id].ultimo_diario = diario.data;
        }
        return acc;
      }, {});

      setObrasComDiarios(Object.values(grouped));
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar diários');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateDiario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obraSelecionada || !novaData) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/diarios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          obra_id: obraSelecionada,
          data: novaData,
          clima_manha: 'OPERACIONAL',
          clima_tarde: 'OPERACIONAL',
          mao_de_obra: {},
          descricao_servicos: '',
          entrega_materiais: '',
          ocorrencias: '',
          observacoes_fiscalizacao: ''
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        toast.success('Diário criado com sucesso!');
        navigate(`/diario/${obraSelecionada}`);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao criar diário');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar diário');
    }
  };

  const handleDeleteDiarios = async () => {
    if (deleteConfirmText.toLowerCase() !== 'confirmar' || !obraToDelete) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/diarios/obra/${obraToDelete.obra_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setIsDeleteModalOpen(false);
        setObraToDelete(null);
        setDeleteConfirmText('');
        toast.success('Diários excluídos com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir diários');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir diários');
    }
  };

  if (loading || permissionsLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Diário de Obra (RDO)</h2>
        <div className="flex gap-4">
          {canEdit && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Novo Diário
            </button>
          )}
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
            placeholder="Buscar obra..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-500">Carregando...</div>
      ) : obrasComDiarios.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Nenhum diário registrado</h3>
          <p className="text-slate-500 mb-6">Clique em "Novo Diário" para começar a registrar o dia a dia das suas obras.</p>
          {canEdit && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-orange-500 text-white px-6 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Novo Diário
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {obrasComDiarios.map((item: any) => (
            <div 
              key={item.obra_id} 
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative"
            >
              <div 
                className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {canEdit && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setObraToDelete(item);
                      setIsDeleteModalOpen(true);
                    }}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Excluir Diários desta Obra"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div 
                className="cursor-pointer"
                onClick={() => navigate(`/diario/${item.obra_id}`)}
              >
                <div className="flex justify-between items-start mb-4 pr-10">
                  <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-700 truncate max-w-[150px]">
                    {item.total_diarios} {item.total_diarios === 1 ? 'registro' : 'registros'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2">{item.obra_nome}</h3>
                <div className="flex items-center gap-2 text-sm text-slate-500 mt-4 pt-4 border-t border-slate-100">
                  <Calendar className="w-4 h-4" />
                  <span>Último registro: {item.ultimo_diario ? (() => {
                    const [ano, mes, dia] = item.ultimo_diario.split('-').map(Number);
                    return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
                  })() : 'Nenhum'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Novo Diário */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Novo Diário de Obra</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateDiario} className="p-6">
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selecione a Obra *</label>
                  <select 
                    value={obraSelecionada}
                    onChange={(e) => setObraSelecionada(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  >
                    <option value="">Selecione...</option>
                    {todasObras.map(obra => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data do Diário *</label>
                  <input 
                    type="date" 
                    value={novaData}
                    onChange={(e) => setNovaData(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                >
                  Criar Diário
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Excluir Diários da Obra */}
      {isDeleteModalOpen && obraToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                Excluir Diários
              </h3>
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setObraToDelete(null);
                  setDeleteConfirmText('');
                }} 
                className="text-red-400 hover:text-red-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                Tem certeza que deseja excluir <strong>todos os registros de diário</strong> da obra <strong>{obraToDelete.obra_nome}</strong>? Esta ação não pode ser desfeita.
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Digite <span className="font-bold text-red-600">confirmar</span> para excluir:
                </label>
                <input 
                  type="text" 
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                  placeholder="confirmar"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setObraToDelete(null);
                    setDeleteConfirmText('');
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={handleDeleteDiarios}
                  disabled={deleteConfirmText.toLowerCase() !== 'confirmar'}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Excluir Diários
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
