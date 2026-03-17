import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, FileText, ShoppingCart, Users, History, MoreVertical, Eye, Printer, Trash2, Copy, CheckCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Compras() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'mapas' | 'pedidos'>('mapas');
  const [mapas, setMapas] = useState<any[]>([]);
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resMapas, resPedidos] = await Promise.all([
        fetch('/api/mapas-cotacao'),
        fetch('/api/pedidos-compra')
      ]);
      
      if (resMapas.ok) setMapas(await resMapas.json());
      if (resPedidos.ok) setPedidos(await resPedidos.json());
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteMapa = async (id: number) => {
    if (!confirm('Deseja excluir este mapa de cotação?')) return;
    try {
      const res = await fetch(`/api/mapas-cotacao/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Mapa excluído!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    }
  };

  const handleDeletePedido = async (id: number) => {
    if (!confirm('Deseja excluir este pedido de compra?')) return;
    try {
      const res = await fetch(`/api/pedidos-compra/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Pedido excluído!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    }
  };

  const handleClonePedido = async (pedido: any) => {
    if (!confirm('Deseja repetir esta compra?')) return;
    try {
      const { id, numero_pedido, data_pedido, ...rest } = pedido;
      const res = await fetch('/api/pedidos-compra', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...rest, status: 'Pendente' })
      });
      if (res.ok) {
        toast.success('Pedido clonado com sucesso!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao clonar pedido');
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

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Módulo de Compras</h2>
          <p className="text-slate-500">Gestão de cotações e pedidos de compra</p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button 
            onClick={() => navigate('/compras/fornecedores')}
            className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <Users className="w-4 h-4" />
            Fornecedores
          </button>
          <button 
            onClick={() => navigate('/compras/historico')}
            className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <History className="w-4 h-4" />
            Base de Itens
          </button>
          <button 
            onClick={() => navigate('/compras/mapa/novo')}
            className="flex-1 sm:flex-none px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Novo Mapa
          </button>
          <button 
            onClick={() => navigate('/compras/pedido/novo')}
            className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Novo Pedido
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar">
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
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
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
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
          {activeTab === 'mapas' ? (
            <table className="w-full text-left min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Data</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Título / Obra</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Responsável</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Fornecedores</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMapas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">Nenhum mapa de cotação encontrado</td>
                  </tr>
                ) : (
                  filteredMapas.map((mapa) => (
                    <tr key={mapa.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(mapa.data_criacao).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-slate-800">{mapa.titulo || 'Sem Título'}</div>
                        <div className="text-xs text-slate-500">{mapa.obra_nome}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{mapa.responsavel}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {mapa.fornecedores?.length || 0} fornecedores
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-700">
                          Em Cotação
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => navigate(`/compras/mapa/${mapa.id}`)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Editar"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteMapa(mapa.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Pedido #</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Data</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Fornecedor</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Valor Total</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPedidos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">Nenhum pedido de compra encontrado</td>
                  </tr>
                ) : (
                  filteredPedidos.map((pedido) => (
                    <tr key={pedido.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-indigo-600">{pedido.numero_pedido}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-800">{pedido.fornecedor_nome}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.valor_total || 0)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                          pedido.status === 'Pago' ? 'bg-emerald-100 text-emerald-700' :
                          pedido.status === 'Pendente' ? 'bg-amber-100 text-amber-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {pedido.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => navigate(`/compras/pedido/${pedido.id}`)}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Ver Detalhes"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleClonePedido(pedido)}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Repetir Compra"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button 
                            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Imprimir"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeletePedido(pedido.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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
    </div>
  );
}
