import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Search, Plus, ArrowRight, Building2, AlertTriangle, TrendingUp, TrendingDown, History, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';

export default function Estoque() {
  const navigate = useNavigate();
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Estoque') === 'Total';

  const [obras, setObras] = useState<any[]>([]);
  const [estoques, setEstoques] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedObraId, setSelectedObraId] = useState<string>('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);

        const [obrasRes, estoquesRes] = await Promise.all([
          fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/estoques', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (obrasRes.ok && estoquesRes.ok) {
          const obrasData = await obrasRes.json();
          const estoquesData = await estoquesRes.json();
          setObras(obrasData);
          setEstoques(estoquesData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleCreateEstoque = async (e?: React.FormEvent, obraId?: number) => {
    if (e) e.preventDefault();
    const targetObraId = obraId || selectedObraId;
    
    if (!targetObraId) {
      toast.error('Selecione uma obra');
      return;
    }

    setCreating(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/estoques', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ obra_id: Number(targetObraId) })
      });

      if (res.ok) {
        const newEstoque = await res.json();
        setEstoques([...estoques, newEstoque]);
        toast.success('Estoque criado com sucesso!');
        setIsModalOpen(false);
        navigate(`/estoque/${targetObraId}`);
      } else {
        const error = await res.json();
        toast.error(error.message || 'Erro ao criar estoque');
      }
    } catch (error) {
      console.error('Error creating estoque:', error);
      toast.error('Erro ao criar estoque');
    } finally {
      setCreating(false);
    }
  };

  const canCreateEstoqueForObra = (obraId: number) => {
    if (!canEdit) return false;
    const hasEstoque = estoques.some(e => e.obra_id === obraId);
    if (hasEstoque) return false;

    // If super admin or privileged profiles, can create for any obra
    if (['Administrador', 'Administrador do Sistema', 'Super Admin', 'Eng. Responsável Técnico', 'Diretor / Sócio', 'Gerente de Projetos', 'Financeiro'].includes(user?.perfil)) {
      return true;
    }
    // Otherwise only for their assigned obra
    return user?.obra_id === obraId;
  };

  const getEstoqueForObra = (obraId: number) => {
    return estoques.find(e => e.obra_id === obraId);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  const obrasSemEstoque = obras.filter(o => !getEstoqueForObra(o.id) && canCreateEstoqueForObra(o.id));

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Gestão de Estoque</h1>
          <p className="text-slate-500">Visão geral e controle de inventário por obra</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="w-5 h-5" />
            Criar Novo Estoque
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {obras.map((obra) => {
          const estoque = getEstoqueForObra(obra.id);
          const isUserObra = user?.obra_id === obra.id;

          return (
            <div 
              key={obra.id}
              className={`bg-white rounded-xl shadow-sm border p-6 flex flex-col ${
                isUserObra ? 'border-orange-500 ring-1 ring-orange-500' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${
                    estoque ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800">{obra.nome}</h3>
                    {isUserObra && (
                      <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full">
                        Sua Obra
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-1">
                {estoque ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">Status</span>
                      <span className="font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">Ativo</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">Total de Itens</span>
                      <span className="font-bold text-slate-800">
                        {estoque.total_itens || 0}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full py-6 text-center">
                    <Package className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="text-sm text-slate-500">Nenhum estoque criado para esta obra.</p>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                {estoque ? (
                  <button
                    onClick={() => navigate(`/estoque/${obra.id}`)}
                    className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    Acessar Estoque
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : canCreateEstoqueForObra(obra.id) ? (
                  <button
                    onClick={() => handleCreateEstoque(undefined, obra.id)}
                    className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Criar Estoque
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-400 px-4 py-2 rounded-lg font-medium cursor-not-allowed"
                  >
                    {canEdit ? 'Estoque Indisponível' : 'Apenas Consulta'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Package className="w-5 h-5 text-orange-500" />
                Criar Novo Estoque
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <span className="sr-only">Fechar</span>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateEstoque} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Selecione a Obra *
                  </label>
                  <select
                    required
                    value={selectedObraId}
                    onChange={(e) => setSelectedObraId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Selecione uma obra...</option>
                    {obrasSemEstoque.map(obra => (
                      <option key={obra.id} value={obra.id}>
                        {obra.nome}
                      </option>
                    ))}
                  </select>
                  {obrasSemEstoque.length === 0 && (
                    <p className="text-sm text-orange-600 mt-2">
                      Não há obras disponíveis para criar estoque ou você não tem permissão.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating || !selectedObraId}
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  {creating ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Criar Estoque
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
