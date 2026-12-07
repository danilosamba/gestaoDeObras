import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Download, Save, Trash2, ShoppingCart, Users, CheckCircle, AlertCircle, FileText, Clock, Plus, Search, ChevronDown, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';
import { cleanData } from '../lib/utils';
import { CategorySelect } from '../components/CategorySelect';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

import { maskCurrency } from '../lib/masks';

const UNIDADES = ['UN', 'PC', 'KG', 'M', 'L', 'CX', 'FD', 'MIL', 'PAR', 'M2', 'M3', 'TON'];

export default function PedidoCompra() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getPermission, user, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Compras - Pedidos de Compra') === 'Total';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pedido, setPedido] = useState<any>(null);
  const [diasMediosInput, setDiasMediosInput] = useState('0');
  const [primeiraParcelaInput, setPrimeiraParcelaInput] = useState('0');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [caixas, setCaixas] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showSupplierList, setShowSupplierList] = useState(false);
  const [empresa, setEmpresa] = useState<any>(null);

  const categorias = [
    'Material de Construção',
    'Mão de Obra',
    'Equipamentos',
    'Administrativo',
    'Impostos',
    'Outros'
  ];

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resFornecedores, resObras, resCaixas] = await Promise.all([
        fetch('/api/fornecedores', { headers }),
        fetch('/api/obras', { headers }),
        fetch('/api/caixas', { headers })
      ]);
      
      const fornecedoresData = resFornecedores.ok ? await resFornecedores.json() : [];
      const obrasData = resObras.ok ? await resObras.json() : [];
      const caixasData = resCaixas.ok ? await resCaixas.json() : [];
      
      setFornecedores(fornecedoresData);
      setObras(obrasData);
      setCaixas(caixasData);

      // Fetch company data
      try {
        const resEmpresa = await fetch('/api/empresa', { headers });
        if (resEmpresa.ok) {
          const data = await resEmpresa.json();
          setEmpresa(cleanData(data));
        }
      } catch (err) {
        console.error('Erro ao carregar dados da empresa:', err);
      }

      if (id && id !== 'novo') {
        const resPedido = await fetch(`/api/pedidos-compra/${id}`, { headers });
        if (resPedido.ok) {
          const data = await resPedido.json();
          setPedido(data);
          setDiasMediosInput((data.dias_medios || 0).toString());
          setPrimeiraParcelaInput((data.primeira_parcela || 0).toString());
          setCancelReason(data.motivo_cancelamento || '');
        }
      } else {
        setPedido({
          numero_pedido: `PC-${Date.now().toString().slice(-6)}`,
          data_pedido: new Date().toISOString(),
          fornecedor_id: '',
          obra_id: obrasData[0]?.id || '',
          centro_custo: categorias[0],
          itens: [],
          valor_total: 0,
          prazo_pagamento: 0,
          dias_medios: 0,
          primeira_parcela: 0,
            frete: 0,
          status: 'Pendente',
          calc_in_percentage: true,
            consider_taxes: true,
            caixa_id: '',
            categoria: ''
        });
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('print') === 'true' && !loading && pedido) {
      // Small delay to ensure layout is ready
      const timer = setTimeout(() => {
        window.print();
        // Remove the param after printing to avoid re-printing on refresh
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [loading, pedido]);

  const handleSave = async (skipValidation = false, overrides: { status?: string; motivo_cancelamento?: string } = {}) => {
    const dataToSave = { ...pedido, ...overrides };

    if (!skipValidation) {
      if (!dataToSave.fornecedor_id || !dataToSave.obra_id || dataToSave.itens.length === 0) {
        toast.error('Preencha fornecedor, obra e adicione pelo menos um item');
        return;
      }

      if (!dataToSave.categoria) {
        toast.error('Categoria é obrigatória para salvar o pedido');
        return;
      }

      if (!dataToSave.prazo_pagamento || !dataToSave.primeira_parcela || !dataToSave.dias_medios) {
        toast.error('Prazo PG, 1ª Parcela e Dias Médios são obrigatórios');
        return;
      }

      if (Number(dataToSave.prazo_pagamento) < Number(dataToSave.primeira_parcela)) {
        toast.error('o prazo deve ser igual ou maior que os dias da primeira parcela');
        return;
      }
    }

    if (dataToSave.status === 'Cancelado' && !dataToSave.motivo_cancelamento && !cancelReason) {
      setShowCancelModal(true);
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const method = id && id !== 'novo' ? 'PUT' : 'POST';
      const url = id && id !== 'novo' ? `/api/pedidos-compra/${id}` : '/api/pedidos-compra';
      
      const payload = {
        ...dataToSave,
        motivo_cancelamento: dataToSave.status === 'Cancelado' ? (dataToSave.motivo_cancelamento || cancelReason) : ''
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success(id === 'novo' ? 'Pedido criado!' : 'Pedido atualizado!');
        navigate('/compras');
      } else {
        const errorText = await res.text().catch(() => '');
        let errorData = {};
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          console.error('Resposta do servidor não é JSON:', errorText);
        }
        console.error('Erro ao salvar pedido:', errorData || errorText);
        toast.error((errorData as any)?.error || (errorData as any)?.message || 'Erro ao salvar pedido de compra');
      }
    } catch (error) {
      console.error('Erro na requisição de salvar pedido:', error);
      toast.error('Erro de conexão ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = () => {
    const newItem = { 
      produto: '', 
      quantidade: 1, 
      preco: 0,
      ipi: 0,
      ibs: 0,
      cbs: 0,
      unidade: 'Un'
    };
    setPedido({
      ...pedido,
      itens: [...pedido.itens, newItem]
    });
  };

  const handleRemoveItem = (index: number) => {
    const newItens = [...pedido.itens];
    newItens.splice(index, 1);
    const newTotal = calculateTotal(newItens, pedido.consider_taxes, pedido.calc_in_percentage, pedido.frete);
    setPedido({ ...pedido, itens: newItens, valor_total: newTotal });
  };

  const calculateTotal = (itens: any[], considerTaxes: boolean, inPercentage: boolean, frete = 0) => {
    const itemsTotal = itens.reduce((acc, item) => {
      const base = (item.quantidade || 0) * (item.preco || 0);
      if (!considerTaxes) return acc + base;
      
      let taxAmount = 0;
      if (inPercentage) {
        taxAmount = base * (((item.ipi || 0) + (item.ibs || 0) + (item.cbs || 0)) / 100);
      } else {
        taxAmount = (item.ipi || 0) + (item.ibs || 0) + (item.cbs || 0);
      }
      return acc + base + taxAmount;
    }, 0);
    return itemsTotal + Number(frete || 0);
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItens = [...pedido.itens];
    newItens[index] = { ...newItens[index], [field]: value };
    const newTotal = calculateTotal(newItens, pedido.consider_taxes, pedido.calc_in_percentage, pedido.frete);
    setPedido({ ...pedido, itens: newItens, valor_total: newTotal });
  };

  const toggleTaxes = (field: 'consider_taxes' | 'calc_in_percentage') => {
    const newValue = !pedido[field];
    const newPedido = { ...pedido, [field]: newValue };
    newPedido.valor_total = calculateTotal(newPedido.itens, newPedido.consider_taxes, newPedido.calc_in_percentage, newPedido.frete);
    setPedido(newPedido);
  };

  const handleDelete = async () => {
    const canDelete = user?.perfil === 'Diretor' || user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Super Admin';

    if (!canDelete) {
      toast.error('Apenas Diretores ou Administradores do Sistema podem excluir pedidos');
      return;
    }

    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/pedidos-compra/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Pedido excluído!');
        navigate('/compras');
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    }
  };

  if (loading || permissionsLoading) return <div className="p-8 text-center text-slate-500">Carregando pedido de compra...</div>;
  if (!pedido) return <div className="p-8 text-center text-red-500">Pedido não encontrado</div>;

  const currentFornecedor = fornecedores.find(f => f.id === Number(pedido.fornecedor_id));
  const currentObra = obras.find(o => o.id === Number(pedido.obra_id));

  const filteredFornecedores = fornecedores.filter(f => 
    f.nome.toLowerCase().includes(supplierSearch.toLowerCase()) ||
    f.cnpj?.includes(supplierSearch)
  );

  const getInstallmentsCount = (prazoPagamento: number, primeira: number, medios: number) => {
    if (prazoPagamento <= 0) return 0;
    if (primeira <= 0 || medios <= 0) return 0;
    if (prazoPagamento <= primeira) return 1;
    return 1 + Math.ceil((prazoPagamento - primeira) / medios);
  };

  const installments = getInstallmentsCount(pedido.prazo_pagamento, pedido.primeira_parcela, pedido.dias_medios);
  const isApproved = pedido.status === 'Autorizado';
  const isCancelled = pedido.status === 'Cancelado';

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6 max-w-6xl mx-auto">
      {/* Print Header */}
      <div className="hidden print:flex flex-col gap-4 mb-4 border-b-2 border-slate-800 pb-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            {empresa?.logo && (
              <div className="h-16 w-40 flex items-center justify-start overflow-hidden">
                <img src={empresa.logo} alt="Logo" className="max-h-full max-w-full object-contain" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">{empresa?.nome_fantasia || empresa?.razao_social || 'Pedido de Compra'}</h1>
              <div className="text-[10px] text-slate-600 font-bold uppercase leading-tight">
                <p>{empresa?.razao_social}</p>
                <p>CNPJ: {empresa?.cnpj}</p>
                <p>{empresa?.endereco}</p>
                <p>{empresa?.telefone} • {empresa?.email}</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-lg font-black uppercase text-slate-900">Pedido de Compra</h2>
            <p className="text-sm font-bold text-slate-700">#{pedido.numero_pedido}</p>
            <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase">Data: {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-8 text-[10px] mt-2 border-t border-slate-300 pt-4">
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Fornecedor</p>
            <p className="font-bold text-slate-900">{currentFornecedor?.nome}</p>
            <p className="text-slate-700">{currentFornecedor?.cnpj} • {currentFornecedor?.telefone}</p>
            <p className="text-slate-700">{currentFornecedor?.endereco}, {currentFornecedor?.uf}</p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Destino / Obra</p>
            <p className="font-bold text-slate-900">{currentObra?.nome}</p>
            <p className="text-slate-700">Centro de Custo: {pedido.centro_custo}</p>
            <p className="text-slate-700">Pagamento: {pedido.prazo_pagamento} dias ({installments}x)</p>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/compras')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Pedido de Compra: {pedido.numero_pedido}</h2>
            <p className="text-slate-500">Gerado em {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          {canEdit && (
            <button 
              onClick={() => handleSave()}
              disabled={saving}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      <div className={`p-4 rounded-xl border flex items-center gap-3 no-print ${
        pedido.status === 'Autorizado' ? 'bg-white border-emerald-200 text-emerald-800' :
        pedido.status === 'Pendente' ? 'bg-white border-amber-200 text-amber-800' :
        pedido.status === 'Cancelado' ? 'bg-white border-red-200 text-red-800' :
        'bg-white border-slate-200 text-slate-800'
      }`}>
        {pedido.status === 'Autorizado' ? <CheckCircle className="w-6 h-6" /> : 
         pedido.status === 'Cancelado' ? <AlertCircle className="w-6 h-6" /> :
         <Clock className="w-6 h-6" />}
        <div className="flex-1">
          <p className="font-bold flex items-center gap-2">
            Status: {pedido.status}
            {isCancelled && <AlertCircle className="w-4 h-4 text-red-600" />}
          </p>
          {isCancelled ? (
            <div className="mt-1 p-2 bg-red-50 border border-red-100 rounded-lg">
              <p className="text-sm font-bold text-red-800">Motivo do Cancelamento:</p>
              <p className="text-sm text-red-700 italic">"{pedido.motivo_cancelamento || cancelReason || 'Não informado'}"</p>
            </div>
          ) : (
            <p className="text-sm opacity-80">
              {pedido.status === 'Pendente' ? 'Aguardando aprovação ou pagamento.' : 'Pedido finalizado e autorizado.'}
            </p>
          )}
        </div>
        <div className="ml-auto flex gap-2">
          {canEdit && !isApproved && !isCancelled ? (
            <>
              <button 
                onClick={() => setPedido({ ...pedido, status: 'Pendente' })}
                className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${pedido.status === 'Pendente' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-amber-600 border-amber-200 hover:bg-amber-50'}`}
              >
                Pendente
              </button>
              <button 
                onClick={() => setShowApproveModal(true)}
                className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${pedido.status === 'Autorizado' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'}`}
              >
                Autorizado
              </button>
              <button 
                onClick={() => {
                  setShowCancelModal(true);
                }}
                className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${pedido.status === 'Cancelado' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-red-600 border-red-200 hover:bg-red-50'}`}
              >
                Cancelado
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              {isCancelled && canEdit && (
                 <button
                 onClick={() => {
                   if (confirm('Deseja reabrir este pedido?')) {
                     if (id && id !== 'novo') {
                        handleSave(true, { status: 'Pendente', motivo_cancelamento: '' });
                     } else {
                        setPedido({ ...pedido, status: 'Pendente', motivo_cancelamento: '' });
                     }
                   }
                 }}
                 className="px-3 py-1 text-xs font-bold rounded-lg border bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50"
               >
                 Reabrir Pedido
               </button>
              )}
              <span className="px-3 py-1 text-xs font-bold rounded-lg border bg-slate-50 text-slate-600 border-slate-200">
                {isApproved ? 'Pedido Aprovado (Bloqueado)' : isCancelled ? 'Pedido Cancelado' : 'Somente Visualização'}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
        {/* Fornecedor Info */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Fornecedor
            </h3>
          </div>
          
          <div className="relative">
            <button
              onClick={() => canEdit && !isApproved && !isCancelled && setShowSupplierList(!showSupplierList)}
              className={`w-full flex items-center justify-between px-4 py-2 border border-slate-200 rounded-lg bg-white hover:bg-slate-100 transition-colors no-print ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
            >
              <span className={pedido.fornecedor_id ? "text-slate-800 font-medium" : "text-slate-400 italic"}>
                {currentFornecedor ? currentFornecedor.nome : "Selecione um fornecedor na lista"}
              </span>
              {canEdit && <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showSupplierList && (
              <div className="absolute z-50 top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden no-print">
                <div className="p-2 border-b border-slate-100">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Buscar fornecedor..."
                      value={supplierSearch}
                      onChange={(e) => setSupplierSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border-none rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filteredFornecedores.length > 0 ? (
                    filteredFornecedores.map(f => (
                      <button
                        key={f.id}
                        onClick={() => {
                          setPedido({ ...pedido, fornecedor_id: f.id });
                          setShowSupplierList(false);
                          setSupplierSearch('');
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none"
                      >
                        <p className="text-sm font-bold text-slate-800">{f.nome}</p>
                        <p className="text-xs text-slate-500">{f.cnpj || 'Sem CNPJ'}</p>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center text-sm text-slate-400 italic">Nenhum fornecedor encontrado</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {currentFornecedor && (
            <div className="mt-4 space-y-2">
              <p className="text-sm font-bold text-slate-800">{currentFornecedor.nome}</p>
              <p className="text-sm text-slate-600">{currentFornecedor.email}</p>
              <p className="text-sm text-slate-600">{currentFornecedor.telefone}</p>
              <p className="text-sm text-slate-600">{currentFornecedor.endereco} - {currentFornecedor.uf}</p>
            </div>
          )}
        </div>

        {/* Obra Info */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-indigo-600" />
            Destino / Obra
          </h3>
          <div className="space-y-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Obra</label>
              <select 
                value={pedido.obra_id}
                disabled={!canEdit || isApproved || isCancelled}
                onChange={(e) => setPedido({ ...pedido, obra_id: Number(e.target.value) })}
                className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
              >
                {obras.map(o => (
                  <option key={o.id} value={o.id}>{o.nome}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Centro de Custo</label>
                <select
                  value={pedido.centro_custo}
                  disabled={!canEdit || isApproved || isCancelled}
                  onChange={(e) => setPedido({ ...pedido, centro_custo: e.target.value })}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                >
                  {categorias.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">FRETE (R$)</label>
                <input
                  type="text"
                  value={maskCurrency(pedido.frete || 0)}
                  disabled={!canEdit || isApproved || isCancelled}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    const num = Number(val) / 100;
                    const newPedido = { ...pedido, frete: num };
                    newPedido.valor_total = calculateTotal(newPedido.itens, newPedido.consider_taxes, newPedido.calc_in_percentage, num);
                    setPedido(newPedido);
                  }}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Caixa (Financeiro)</label>
                <select
                  value={pedido.caixa_id}
                  disabled={!canEdit || isApproved || isCancelled}
                  onChange={(e) => setPedido({ ...pedido, caixa_id: e.target.value })}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                >
                  <option value="">Selecione o Caixa</option>
                  {caixas.map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Categoria (Financeiro) *</label>
                <CategorySelect
                  value={pedido.categoria}
                  onChange={(val) => setPedido({ ...pedido, categoria: val })}
                  className={!canEdit || isApproved || isCancelled ? 'opacity-80 pointer-events-none' : ''}
                />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">PRAZO PG (DIAS)</label>
                <input 
                  type="number"
                  value={pedido.prazo_pagamento === 0 ? '' : pedido.prazo_pagamento}
                  disabled={!canEdit || isApproved || isCancelled}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => setPedido({ ...pedido, prazo_pagamento: e.target.value === '' ? 0 : Number(e.target.value) })}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">1ª Parcela Para</label>
                <input 
                  type="number"
                  value={primeiraParcelaInput === '0' ? '' : primeiraParcelaInput}
                  disabled={!canEdit || isApproved || isCancelled}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrimeiraParcelaInput(val);
                    if (val.length >= 2) {
                      setPedido({ ...pedido, primeira_parcela: Number(val) });
                    }
                  }}
                  onBlur={() => {
                    if (primeiraParcelaInput.length === 1) {
                      setPedido({ ...pedido, primeira_parcela: Number(primeiraParcelaInput) });
                    }
                  }}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dias Médios</label>
                <input 
                  type="number"
                  value={diasMediosInput === '0' ? '' : diasMediosInput}
                  disabled={!canEdit || isApproved || isCancelled}
                  onWheel={(e) => (e.target as HTMLInputElement).blur()}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDiasMediosInput(val);
                    if (val.length >= 2) {
                      setPedido({ ...pedido, dias_medios: Number(val) });
                    }
                  }}
                  onBlur={() => {
                    if (diasMediosInput.length === 1) {
                      setPedido({ ...pedido, dias_medios: Number(diasMediosInput) });
                    }
                  }}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 mt-2">
              <p className="text-sm font-bold text-slate-800">Condições de Pagamento</p>
              <p className="text-sm text-slate-600">Prazo: {pedido.prazo_pagamento} dias</p>
              <p className="text-sm text-slate-600">Parcelamento: {installments} boletos</p>
              {pedido.prazo_pagamento > 0 && pedido.dias_medios > 0 && pedido.primeira_parcela > 0 && (
                pedido.dias_medios < 5 ? (
                  <p className="text-xs text-amber-600 font-bold mt-1 italic">
                    Atenção: Vencimento em curto prazo ({pedido.dias_medios} dias).
                  </p>
                ) : (
                  <p className="text-xs text-indigo-600 font-bold mt-1">
                    Vencimentos: {
                      Array.from({ length: installments })
                        .map((_, i) => i === 0 ? pedido.primeira_parcela : pedido.primeira_parcela + i * pedido.dias_medios)
                        .join('/')
                    } dias
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Items List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto print:border-slate-800 print:rounded-none print:shadow-none">
        <div className="px-6 py-4 bg-white border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:bg-white print:border-slate-800">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-indigo-600 no-print" />
            Itens do Pedido
          </h3>
          <div className="flex flex-wrap items-center gap-4 no-print">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Impostos:</span>
              <button 
                  onClick={() => canEdit && !isApproved && !isCancelled && toggleTaxes('consider_taxes')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${pedido.consider_taxes ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'} ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
              >
                {pedido.consider_taxes ? 'Considerar' : 'Ignorar'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Tipo:</span>
              <button 
                  onClick={() => canEdit && !isApproved && !isCancelled && toggleTaxes('calc_in_percentage')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${pedido.calc_in_percentage ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'} ${!canEdit || isApproved || isCancelled ? 'cursor-default opacity-80' : ''}`}
              >
                {pedido.calc_in_percentage ? 'Percentual (%)' : 'Valor (R$)'}
              </button>
            </div>
          </div>
        </div>
        <table className="w-full text-left print:min-w-full print:text-[8px] table-fixed">
          <thead className="bg-white border-b border-slate-200 print:bg-transparent print:border-slate-800">
            <tr>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase print:text-slate-800 print:py-0.5 print:px-1 w-auto">Produto</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800 print:py-0.5 print:px-1">Un</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-center w-20 print:text-slate-800 print:py-0.5 print:px-1">Qtd</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-right w-36 print:text-slate-800 print:py-0.5 print:px-1">Preço Unit.</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800 print:py-0.5 print:px-1">IPI</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800 print:py-0.5 print:px-1">IBS</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800 print:py-0.5 print:px-1">CBS</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-right w-32 print:text-slate-800 print:py-0.5 print:px-1">Total</th>
              <th className="px-2 py-3 text-[10px] font-bold text-slate-500 uppercase text-right w-10 no-print"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 print:divide-slate-800">
            {pedido.itens?.map((item: any, index: number) => (
              <tr key={index}>
                <td className="px-2 py-2 print:py-0.5 print:px-1 align-top">
                  <textarea 
                    rows={1}
                    value={item.produto}
                    disabled={!canEdit || isApproved || isCancelled}
                    onChange={(e) => updateItem(index, 'produto', e.target.value)}
                    className={`w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none font-medium print:p-0 print:border-none print:bg-transparent resize-none overflow-hidden break-words whitespace-pre-wrap text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                    placeholder="Nome do produto"
                    style={{ height: 'auto', minHeight: '32px' }}
                    onInput={(e: any) => {
                      e.target.style.height = 'auto';
                      e.target.style.height = e.target.scrollHeight + 'px';
                    }}
                  />
                </td>
                <td className="px-1 py-2 text-center print:py-0.5 print:px-1 align-top">
                  <select 
                    value={item.unidade}
                    disabled={!canEdit || isApproved || isCancelled}
                    onChange={(e) => updateItem(index, 'unidade', e.target.value)}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center bg-transparent text-[11px] appearance-none ${!canEdit || isApproved || isCancelled ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    {UNIDADES.map(un => (
                      <option key={un} value={un}>{un}</option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-2 text-center print:py-0.5 print:px-1 align-top">
                  <input 
                    type="number"
                    value={item.quantidade === 0 ? '' : item.quantidade}
                    disabled={!canEdit || isApproved || isCancelled}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => updateItem(index, 'quantidade', e.target.value === '' ? 0 : Number(e.target.value))}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:border-none print:bg-transparent text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                  />
                </td>
                <td className="px-1 py-2 text-right print:py-0.5 print:px-1 align-top">
                  <input 
                    type="text"
                    value={maskCurrency(item.preco)}
                    disabled={!canEdit || isApproved || isCancelled}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      const num = Number(val) / 100;
                      if (num <= 9999999) {
                        updateItem(index, 'preco', num);
                      }
                    }}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-right print:p-0 print:border-none print:bg-transparent text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                  />
                </td>
                <td className="px-1 py-2 text-center print:py-0.5 print:px-1 align-top">
                  <input 
                    type="number"
                    value={item.ipi === 0 ? '' : item.ipi}
                    disabled={!canEdit || isApproved || isCancelled}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => updateItem(index, 'ipi', e.target.value === '' ? 0 : Number(e.target.value))}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:border-none print:bg-transparent text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                  />
                </td>
                <td className="px-1 py-2 text-center print:py-0.5 print:px-1 align-top">
                  <input 
                    type="number"
                    value={item.ibs === 0 ? '' : item.ibs}
                    disabled={!canEdit || isApproved || isCancelled}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => updateItem(index, 'ibs', e.target.value === '' ? 0 : Number(e.target.value))}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:border-none print:bg-transparent text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                  />
                </td>
                <td className="px-1 py-2 text-center print:py-0.5 print:px-1 align-top">
                  <input 
                    type="number"
                    value={item.cbs === 0 ? '' : item.cbs}
                    disabled={!canEdit || isApproved || isCancelled}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onChange={(e) => updateItem(index, 'cbs', e.target.value === '' ? 0 : Number(e.target.value))}
                    className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:border-none print:bg-transparent text-[11px] ${!canEdit || isApproved || isCancelled ? 'cursor-default' : ''}`}
                  />
                </td>
                <td className="px-2 py-3 text-sm font-bold text-slate-800 text-right print:py-0.5 print:px-1 align-top text-[11px]">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    calculateTotal([item], pedido.consider_taxes, pedido.calc_in_percentage)
                  )}
                </td>
                <td className="px-2 py-3 text-right no-print align-top">
                  {canEdit && !isApproved && !isCancelled && (
                    <button onClick={() => handleRemoveItem(index)} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
            <tr className="no-print">
              <td colSpan={9} className="px-2 py-4">
                {canEdit && !isApproved && !isCancelled && (
                  <button 
                    onClick={handleAddItem}
                    className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar Item
                  </button>
                )}
              </td>
            </tr>
          </tbody>
          <tfoot className="bg-white font-bold print:bg-transparent print:border-t-2 print:border-slate-800">
            <tr>
              <td colSpan={7} className="px-2 py-4 text-right text-slate-600 uppercase text-xs print:text-slate-800 print:py-1 print:text-[10px]">Valor Total do Pedido</td>
              <td className="px-2 py-4 text-right text-xl text-indigo-600 print:text-slate-800 print:py-1 print:text-[10px]">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.valor_total || 0)}
              </td>
              <td className="no-print"></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-4 no-print">
        {canEdit && (
          <button 
            onClick={handleDelete}
            className="px-6 py-3 text-red-600 font-bold hover:bg-red-50 rounded-xl transition-all flex items-center gap-2"
          >
            <Trash2 className="w-5 h-5" />
            Excluir Pedido
          </button>
        )}
      </div>

      {/* Print Footer */}
      <div className="hidden print:block mt-12 pt-8 border-t border-slate-200">
        <div className="grid grid-cols-2 gap-20">
          <div className="text-center">
            <div className="border-b border-slate-800 mb-2 h-10"></div>
            <p className="text-[10px] font-bold uppercase">Assinatura do Comprador</p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-800 mb-2 h-10"></div>
            <p className="text-[10px] font-bold uppercase">Assinatura do Fornecedor</p>
          </div>
        </div>
        <p className="text-[8px] text-slate-500 mt-8 text-center italic">
          Este pedido de compra é um documento formal e sua aceitação implica no compromisso de entrega dos itens nas condições aqui descritas.
        </p>
      </div>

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
                onClick={() => setShowApproveModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Voltar
              </button>
              <button
                onClick={() => {
                  if (!pedido.categoria) {
                    toast.error('Categoria é obrigatória para aprovar o pedido');
                    setShowApproveModal(false);
                    return;
                  }
                  if (!pedido.prazo_pagamento || !pedido.primeira_parcela || !pedido.dias_medios) {
                    toast.error('Prazo PG, 1ª Parcela e Dias Médios são obrigatórios para aprovar o pedido');
                    setShowApproveModal(false);
                    return;
                  }
                  if (Number(pedido.prazo_pagamento) < Number(pedido.primeira_parcela)) {
                    toast.error('o prazo deve ser igual ou maior que os dias da primeira parcela');
                    setShowApproveModal(false);
                    return;
                  }

                  const numInstallments = getInstallmentsCount(pedido.prazo_pagamento, pedido.primeira_parcela, pedido.dias_medios);
                  if (numInstallments > 5) {
                    toast('há mais de 5 titulos a serem lançados', { icon: '⚠️' });
                  }

                  setShowApproveModal(false);
                  handleSave(true, { status: 'Autorizado' });
                }}
                className="px-6 py-2 bg-emerald-600 text-white text-sm font-bold rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Confirmar e Aprovar
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Pedido"
        message="Tem certeza que deseja excluir este pedido? Esta ação também removerá os lançamentos financeiros vinculados a este pedido aprovado."
      />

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
                Por favor, informe o motivo do cancelamento deste pedido de compra.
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
                  if (!pedido.motivo_cancelamento) {
                    setPedido({ ...pedido, status: 'Pendente' });
                  }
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
                  setShowCancelModal(false);
                  handleSave(false, { status: 'Cancelado', motivo_cancelamento: cancelReason });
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
