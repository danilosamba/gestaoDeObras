import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, FileText, ShoppingCart, Users, History, MoreVertical, Eye, Printer, Trash2, Copy, CheckCircle, Clock, AlertCircle, Package, User, Building2, Calendar, Send, ListChecks, Coins } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import SolicitarMaterialTab from '../components/SolicitarMaterialTab';
import { usePermissions } from '../hooks/usePermissions';

export default function Compras() {
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  
  const canSolicitar = getPermission('Compras - Solicitar Material');
  const canMapas = getPermission('Compras - Mapas de Cotação');
  const canPedidos = getPermission('Compras - Pedidos de Compra');

  const [activeTab, setActiveTab] = useState<'solicitar' | 'mapas' | 'pedidos'>(() => {
    const saved = localStorage.getItem('compras_active_tab');
    return (saved === 'solicitar' || saved === 'mapas' || saved === 'pedidos')
      ? saved as 'solicitar' | 'mapas' | 'pedidos'
      : 'solicitar';
  });

  useEffect(() => {
    localStorage.setItem('compras_active_tab', activeTab);
  }, [activeTab]);

  // Set initial active tab based on permissions
  useEffect(() => {
    const saved = localStorage.getItem('compras_active_tab');
    if (!permissionsLoading && !saved) {
      if (canSolicitar !== 'Nenhum') setActiveTab('solicitar');
      else if (canMapas !== 'Nenhum') setActiveTab('mapas');
      else if (canPedidos !== 'Nenhum') setActiveTab('pedidos');
    }
  }, [permissionsLoading, canSolicitar, canMapas, canPedidos]);
  const [mapas, setMapas] = useState<any[]>([]);
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [user, setUser] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [empresa, setEmpresa] = useState<any>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfig, setDeleteConfig] = useState<{ id: number; type: 'mapa' | 'pedido' } | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [selectedPedidoForApproval, setSelectedPedidoForApproval] = useState<any>(null);
  const [selectedPedidoForCancellation, setSelectedPedidoForCancellation] = useState<any>(null);

  const [obras, setObras] = useState<any[]>([]);
  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resMapas, resPedidos, resSolicitacoes, resEmpresa, resObras] = await Promise.all([
        fetch('/api/mapas-cotacao', { headers }),
        fetch('/api/pedidos-compra', { headers }),
        fetch('/api/solicitacoes-materiais', { headers }),
        fetch('/api/empresa', { headers }),
        fetch('/api/obras', { headers })
      ]);
      
      if (resMapas.ok) setMapas(await resMapas.json());
      if (resPedidos.ok) setPedidos(await resPedidos.json());
      if (resObras.ok) setObras(await resObras.json());
      if (resEmpresa.ok) {
        const data = await resEmpresa.json();
        setEmpresa(cleanData(data));
      }
      if (resSolicitacoes.ok) {
        const data = await resSolicitacoes.json();
        const userDataStr = localStorage.getItem('user');
        const currentUser = userDataStr ? JSON.parse(userDataStr) : null;

        const canViewAll = canMapas !== 'Nenhum' || canPedidos !== 'Nenhum';

        const filtered = data.filter((s: any) => {
          const isPendente = s.status === 'Pendente';
          if (!isPendente) return false;

          if (canViewAll) return true;
          return Number(s.requisitante_id) === Number(currentUser?.id);
        });

        setPendingCount(filtered.length);
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));
    fetchData();
  }, []);

  const handleDeleteMapa = async (id: number) => {
    setDeleteConfig({ id, type: 'mapa' });
    setDeleteModalOpen(true);
  };

  const handleDeletePedido = async (id: number) => {
    setDeleteConfig({ id, type: 'pedido' });
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteConfig) return;
    const { id, type } = deleteConfig;
    const endpoint = type === 'mapa' ? `/api/mapas-cotacao/${id}` : `/api/pedidos-compra/${id}`;
    const token = localStorage.getItem('token');
    
    try {
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success(`${type === 'mapa' ? 'Mapa' : 'Pedido'} excluído!`);
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    } finally {
      setDeleteConfig(null);
    }
  };

  const handleClonePedido = async (pedido: any) => {
    if (!confirm('Deseja duplicar este pedido de compra?')) return;
    try {
      const { id, numero_pedido, data_pedido, ...rest } = pedido;
      const token = localStorage.getItem('token');
      const res = await fetch('/api/pedidos-compra', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...rest, status: 'Pendente', motivo_cancelamento: '' })
      });
      if (res.ok) {
        toast.success('Pedido duplicado com sucesso!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao duplicar pedido');
    }
  };

  const handleCloneMapa = async (mapa: any) => {
    if (!confirm('Deseja duplicar este mapa de cotação?')) return;
    try {
      const { id, numero_mapa, data_criacao, ...rest } = mapa;
      const token = localStorage.getItem('token');
      const res = await fetch('/api/mapas-cotacao', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...rest, status: 'Pendente', motivo_cancelamento: '' })
      });
      if (res.ok) {
        toast.success('Mapa duplicado com sucesso!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao duplicar mapa');
    }
  };

  const handleUpdateStatus = async (id: number, newStatus: string, motivo?: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/pedidos-compra/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: newStatus,
          motivo_cancelamento: newStatus === 'Cancelado' ? motivo : ''
        })
      });
      if (res.ok) {
        toast.success(`Status atualizado para ${newStatus}`);
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  const filteredMapas = mapas.filter(m => {
    const matchesSearch = m.titulo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.responsavel?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.obra_nome?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const date = new Date(m.data_criacao);
    const matchesStart = !dateStart || date >= new Date(dateStart + 'T00:00:00');
    const matchesEnd = !dateEnd || date <= new Date(dateEnd + 'T23:59:59');
    
    return matchesSearch && matchesStart && matchesEnd;
  });

  const filteredPedidos = pedidos.filter(p => {
    const matchesSearch = p.fornecedor_nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.numero_pedido?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const date = new Date(p.data_pedido);
    const matchesStart = !dateStart || date >= new Date(dateStart + 'T00:00:00');
    const matchesEnd = !dateEnd || date <= new Date(dateEnd + 'T23:59:59');
    
    return matchesSearch && matchesStart && matchesEnd;
  });

  const canManage = user?.perfil === 'Administrador' || user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Engenheiro';

  if (permissionsLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6 print:p-0 print:gap-2">
      {/* Print Header */}
      <div className="hidden print:flex flex-col gap-4 mb-6 border-b-2 border-slate-800 pb-4 compras-print-header">
        <div className="flex justify-between items-start">
          <div className="flex gap-4 items-center">
            {empresa?.logo && (
              <img 
                src={empresa.logo} 
                alt="Logo" 
                className="w-20 h-20 object-contain"
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">{empresa?.nome || 'Relatório de Compras'}</h1>
              <div className="text-[10px] text-slate-600 space-y-0.5 font-bold uppercase">
                <p>CNPJ: {empresa?.cnpj || 'N/A'}</p>
                <p>{empresa?.endereco || 'Endereço não informado'}</p>
                <p>{empresa?.telefone || ''} {empresa?.email ? `• ${empresa.email}` : ''}</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="bg-slate-900 text-white px-3 py-1 rounded mb-2">
              <p className="text-[10px] font-bold uppercase tracking-widest">
                {activeTab === 'mapas' ? 'Listagem de Mapas de Cotação' : 
                 activeTab === 'pedidos' ? 'Listagem de Pedidos de Compra' : 
                 'Listagem de Solicitações'}
              </p>
            </div>
            <p className="text-xs font-bold text-slate-900">{new Date().toLocaleDateString('pt-BR')}</p>
            <p className="text-[8px] text-slate-500 uppercase">Data de Emissão</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Módulo de Compras</h2>
          <p className="text-slate-500">Gestão de solicitações, cotações e pedidos</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button 
            onClick={() => navigate('/compras/fornecedores')}
            className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4" />
            Fornecedores
          </button>
          {(canMapas !== 'Nenhum' || canPedidos !== 'Nenhum') && (
            <button
              onClick={() => navigate('/compras/solicitacoes-pendentes')}
              className="relative flex-1 sm:flex-none px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 transition-colors flex items-center justify-center gap-2"
            >
              <ListChecks className="w-4 h-4" />
              Solicitações Pendentes
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
              )}
            </button>
          )}
          <button 
            onClick={() => navigate('/compras/historico')}
            className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <History className="w-4 h-4" />
            Base de Itens
          </button>
          {canMapas === 'Total' && (
            <button 
              onClick={() => navigate('/compras/mapa/novo')}
              className="flex-1 sm:flex-none px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo Mapa
            </button>
          )}
          {canPedidos === 'Total' && (
            <button 
              onClick={() => navigate('/compras/pedido/novo')}
              className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo Pedido
            </button>
          )}
        </div>
      </div>

      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar no-print">
        {canSolicitar !== 'Nenhum' && (
          <button
            onClick={() => setActiveTab('solicitar')}
            className={`px-6 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'solicitar' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Solicitar Material
          </button>
        )}
        {canMapas !== 'Nenhum' && (
          <button
            onClick={() => setActiveTab('mapas')}
            className={`px-6 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'mapas' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Mapas de Cotação
          </button>
        )}
        {canPedidos !== 'Nenhum' && (
          <button
            onClick={() => setActiveTab('pedidos')}
            className={`px-6 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'pedidos' 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Pedidos de Compra
          </button>
        )}
      </div>

      {activeTab === 'solicitar' ? (
        <SolicitarMaterialTab />
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm no-print">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder={activeTab === 'mapas' ? "Buscar por obra ou responsável..." : "Buscar por fornecedor ou número..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
            <span className="text-xs font-bold text-slate-500 uppercase">De:</span>
            <input 
              type="date" 
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              className="bg-transparent text-sm outline-none"
            />
          </div>
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200">
            <span className="text-xs font-bold text-slate-500 uppercase">Até:</span>
            <input 
              type="date" 
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              className="bg-transparent text-sm outline-none"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Carregando...</div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto print:border-none print:shadow-none print:overflow-visible">
          {activeTab === 'mapas' ? (
            <table className="w-full text-left min-w-[800px] print:min-w-0 print:text-[8px]">
              <thead className="bg-slate-50 border-b border-slate-200 print:bg-white print:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Data</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Título / Obra</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Responsável</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Fornecedores</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right no-print">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                {filteredMapas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 print:py-1">Nenhum mapa de cotação encontrado</td>
                  </tr>
                ) : (
                  filteredMapas.map((mapa) => (
                    <tr key={mapa.id} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                      <td className="px-6 py-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">
                        {new Date(mapa.data_criacao).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 print:py-0.5 print:px-1">
                        <div className="text-sm font-medium text-slate-800 print:text-[8px]">{mapa.titulo || mapa.solicitacao_titulo || 'Sem Título'}</div>
                        <div className="text-xs text-slate-500 print:text-[7px]">{mapa.obra_nome}</div>
                        {mapa.status === 'Cancelado' && mapa.motivo_cancelamento && (
                          <div className="text-[10px] text-red-500 mt-0.5 italic flex items-center gap-1 print:text-[7px]">
                            <AlertCircle className="w-3 h-3 print:w-2 print:h-2" />
                            Motivo: {mapa.motivo_cancelamento}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">
                        {mapa.responsavel || mapa.solicitacao_requisitante}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">
                        {mapa.fornecedores?.length || 0} fornecedores
                      </td>
                      <td className="px-6 py-4 print:py-0.5 print:px-1">
                        <span className={`px-2 py-1 text-xs font-bold rounded-full print:bg-transparent print:border print:border-slate-300 print:text-slate-800 print:p-0 print:px-1 print:text-[7px] ${
                          mapa.status === 'Cancelado' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {mapa.status === 'Cancelado' ? 'Cancelado' : 'Em Cotação'}
                        </span>
                      </td>
                          <td className="px-6 py-4 text-right no-print">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => navigate(`/compras/mapa/${mapa.id}`)}
                                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                title={canMapas === 'Total' && mapa.status !== 'Cancelado' ? "Editar" : "Visualizar"}
                              >
                                {canMapas === 'Total' && mapa.status !== 'Cancelado' ? <FileText className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                              {canMapas === 'Total' && (
                                <button 
                                  onClick={() => handleCloneMapa(mapa)}
                                  className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  title="Duplicar Mapa"
                                >
                                  <Copy className="w-4 h-4" />
                                </button>
                              )}
                              {mapa.status !== 'Cancelado' && (
                                <>
                                  <button 
                                    onClick={() => navigate(`/compras/mapa/${mapa.id}?print=true`)}
                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                    title="Imprimir Mapa"
                                  >
                                    <Printer className="w-4 h-4" />
                                  </button>
                                  {canMapas === 'Total' && (
                                    <button 
                                      onClick={() => handleDeleteMapa(mapa.id)}
                                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                      title="Excluir"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left min-w-[800px] print:min-w-0 print:text-[8px]">
              <thead className="bg-slate-50 border-b border-slate-200 print:bg-white print:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Pedido #</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Data</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Fornecedor</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Valor Total</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right no-print">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                {filteredPedidos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 print:py-1">Nenhum pedido de compra encontrado</td>
                  </tr>
                ) : (
                  filteredPedidos.map((pedido) => (
                    <tr key={pedido.id} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                      <td className="px-6 py-4 text-sm font-bold text-indigo-600 print:py-0.5 print:px-1 print:text-[8px]">{pedido.numero_pedido}</td>
                      <td className="px-6 py-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">
                        {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 print:py-0.5 print:px-1">
                        <div className="text-sm font-medium text-slate-800 print:text-[8px]">{pedido.fornecedor_nome}</div>
                        {pedido.status === 'Cancelado' && pedido.motivo_cancelamento && (
                          <div className="text-[10px] text-red-500 mt-0.5 italic flex items-center gap-1 print:text-[7px]">
                            <AlertCircle className="w-3 h-3 print:w-2 print:h-2" />
                            Motivo: {pedido.motivo_cancelamento}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.valor_total || 0)}
                      </td>
                      <td className="px-6 py-4 print:py-0.5 print:px-1">
                        <div className="no-print">
                          <select 
                            value={pedido.status}
                            disabled={canPedidos !== 'Total'}
                            onChange={(e) => {
                              if (e.target.value === 'Autorizado') {
                                setSelectedPedidoForApproval(pedido);
                                setShowApproveModal(true);
                              } else if (e.target.value === 'Cancelado') {
                                setSelectedPedidoForCancellation(pedido);
                                setCancelReason('');
                                setShowCancelModal(true);
                              } else {
                                handleUpdateStatus(pedido.id, e.target.value);
                              }
                            }}
                            className={`px-2 py-1 text-xs font-bold rounded-full outline-none cursor-pointer border-none appearance-none ${
                              pedido.status === 'Autorizado' ? 'bg-emerald-100 text-emerald-700' :
                              pedido.status === 'Pendente' ? 'bg-amber-100 text-amber-700' :
                              pedido.status === 'Cancelado' ? 'bg-red-100 text-red-700' :
                              'bg-slate-100 text-slate-700'
                            } ${canPedidos !== 'Total' ? 'cursor-not-allowed opacity-80' : ''}`}
                          >
                            <option value="Pendente">Pendente</option>
                            <option value="Autorizado">Autorizado</option>
                            <option value="Cancelado">Cancelado</option>
                          </select>
                        </div>
                        <div className="hidden print:block">
                          <span className="px-2 py-1 text-[7px] font-bold rounded-full border border-slate-300 text-slate-800">
                            {pedido.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right no-print">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => navigate(`/compras/pedido/${pedido.id}`)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title={pedido.status === 'Cancelado' ? "Ver Detalhes" : (canPedidos === 'Total' ? "Editar" : "Ver Detalhes")}
                          >
                            {pedido.status !== 'Cancelado' && canPedidos === 'Total' ? <FileText className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          {canPedidos === 'Total' && (
                            <button 
                              onClick={() => handleClonePedido(pedido)}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Duplicar Pedido de Compra"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
                          {pedido.status !== 'Cancelado' && (
                            <>
                              <button 
                                onClick={() => navigate(`/compras/pedido/${pedido.id}?print=true`)}
                                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                title="Imprimir Pedido"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              {canPedidos === 'Total' && (
                                <button 
                                  onClick={() => handleDeletePedido(pedido.id)}
                                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      )}
        </>
      )}

      <ConfirmDeleteModal 
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title={`Excluir ${deleteConfig?.type === 'mapa' ? 'Mapa' : 'Pedido'}`}
        message={`Tem certeza que deseja excluir este ${deleteConfig?.type === 'mapa' ? 'mapa de cotação' : 'pedido de compra'}? Esta ação não poderá ser desfeita.`}
      />

      {/* Approval Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 bg-emerald-50">
              <div className="flex items-center gap-3 text-emerald-600 mb-2">
                <CheckCircle className="w-6 h-6" />
                <h3 className="text-xl font-bold">Aprovar Pedido?</h3>
              </div>
              <p className="text-emerald-800 text-sm font-medium">
                Ao aprovar, o pedido será lançado automaticamente no financeiro.
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-800 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>
                  <strong>Importante:</strong> Após aprovado, não é possível fazer qualquer alteração no pedido. Certifique-se de que todas as informações estão corretas.
                </p>
              </div>
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setSelectedPedidoForApproval(null);
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Voltar
              </button>
              <button
                onClick={() => {
                  if (!selectedPedidoForApproval) return;

                  if (!selectedPedidoForApproval.categoria) {
                    toast.error('Categoria é obrigatória para aprovar o pedido');
                    setShowApproveModal(false);
                    setSelectedPedidoForApproval(null);
                    return;
                  }
                  if (!selectedPedidoForApproval.prazo_pagamento || !selectedPedidoForApproval.primeira_parcela || !selectedPedidoForApproval.dias_medios) {
                    toast.error('Prazo PG, 1ª Parcela e Dias Médios são obrigatórios para aprovar o pedido');
                    setShowApproveModal(false);
                    setSelectedPedidoForApproval(null);
                    return;
                  }

                  if (Number(selectedPedidoForApproval.prazo_pagamento) < Number(selectedPedidoForApproval.primeira_parcela)) {
                    toast.error('o prazo deve ser igual ou maior que os dias da primeira parcela');
                    setShowApproveModal(false);
                    setSelectedPedidoForApproval(null);
                    return;
                  }

                  // Number of installments calculation
                  const p = selectedPedidoForApproval;
                  let numInstallments = 0;
                  if (p.prazo_pagamento > 0 && p.primeira_parcela > 0 && p.dias_medios > 0) {
                    if (p.prazo_pagamento <= p.primeira_parcela) numInstallments = 1;
                    else numInstallments = 1 + Math.ceil((p.prazo_pagamento - p.primeira_parcela) / p.dias_medios);
                  }

                  if (numInstallments > 5) {
                    toast('há mais de 5 titulos a serem lançados', { icon: '⚠️' });
                  }

                  handleUpdateStatus(selectedPedidoForApproval.id, 'Autorizado');
                  setShowApproveModal(false);
                  setSelectedPedidoForApproval(null);
                }}
                className="px-6 py-2 bg-emerald-600 text-white text-sm font-bold rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Confirmar e Aprovar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3 text-red-600 mb-2">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-xl font-bold">Motivo do Cancelamento</h3>
              </div>
              <p className="text-slate-500 text-sm">
                Por favor, informe o motivo do cancelamento do pedido <strong>{selectedPedidoForCancellation?.numero_pedido}</strong>.
              </p>
            </div>
            <div className="p-6">
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ex: Erro no orçamento, duplicidade, mudança de projeto..."
                className="w-full h-32 p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 transition-all resize-none"
                autoFocus
              />
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedPedidoForCancellation(null);
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Voltar
              </button>
              <button
                onClick={() => {
                  if (!cancelReason.trim()) {
                    toast.error('Informe o motivo do cancelamento');
                    return;
                  }
                  handleUpdateStatus(selectedPedidoForCancellation.id, 'Cancelado', cancelReason);
                  setShowCancelModal(false);
                  setSelectedPedidoForCancellation(null);
                }}
                className="px-6 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 transition-colors"
              >
                Confirmar Cancelamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
