import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Download, Save, Trash2, ShoppingCart, Users, CheckCircle, AlertCircle, FileText, Clock, Plus, Search, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PedidoCompra() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pedido, setPedido] = useState<any>(null);
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showSupplierList, setShowSupplierList] = useState(false);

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
      const [resFornecedores, resObras] = await Promise.all([
        fetch('/api/fornecedores'),
        fetch('/api/obras')
      ]);
      
      const fornecedoresData = resFornecedores.ok ? await resFornecedores.json() : [];
      const obrasData = resObras.ok ? await resObras.json() : [];
      
      setFornecedores(fornecedoresData);
      setObras(obrasData);

      if (id && id !== 'novo') {
        const resPedido = await fetch(`/api/pedidos-compra/${id}`);
        if (resPedido.ok) setPedido(await resPedido.json());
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
          status: 'Pendente',
          calc_in_percentage: true,
          consider_taxes: true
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

  const handleSave = async () => {
    if (!pedido.fornecedor_id || !pedido.obra_id || pedido.itens.length === 0) {
      toast.error('Preencha fornecedor, obra e adicione pelo menos um item');
      return;
    }
    setSaving(true);
    try {
      const method = id && id !== 'novo' ? 'PUT' : 'POST';
      const url = id && id !== 'novo' ? `/api/pedidos-compra/${id}` : '/api/pedidos-compra';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pedido)
      });
      if (res.ok) {
        toast.success(id === 'novo' ? 'Pedido criado!' : 'Pedido atualizado!');
        navigate('/compras');
      }
    } catch (error) {
      toast.error('Erro ao salvar');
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
    const newTotal = calculateTotal(newItens, pedido.consider_taxes, pedido.calc_in_percentage);
    setPedido({ ...pedido, itens: newItens, valor_total: newTotal });
  };

  const calculateTotal = (itens: any[], considerTaxes: boolean, inPercentage: boolean) => {
    return itens.reduce((acc, item) => {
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
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItens = [...pedido.itens];
    newItens[index] = { ...newItens[index], [field]: value };
    const newTotal = calculateTotal(newItens, pedido.consider_taxes, pedido.calc_in_percentage);
    setPedido({ ...pedido, itens: newItens, valor_total: newTotal });
  };

  const toggleTaxes = (field: 'consider_taxes' | 'calc_in_percentage') => {
    const newValue = !pedido[field];
    const newPedido = { ...pedido, [field]: newValue };
    newPedido.valor_total = calculateTotal(newPedido.itens, newPedido.consider_taxes, newPedido.calc_in_percentage);
    setPedido(newPedido);
  };

  const handleDelete = async () => {
    if (!confirm('Deseja excluir este pedido?')) return;
    try {
      const res = await fetch(`/api/pedidos-compra/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Pedido excluído!');
        navigate('/compras');
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Carregando pedido de compra...</div>;
  if (!pedido) return <div className="p-8 text-center text-red-500">Pedido não encontrado</div>;

  const currentFornecedor = fornecedores.find(f => f.id === Number(pedido.fornecedor_id));
  const currentObra = obras.find(o => o.id === Number(pedido.obra_id));

  const filteredFornecedores = fornecedores.filter(f => 
    f.nome.toLowerCase().includes(supplierSearch.toLowerCase()) ||
    f.cnpj?.includes(supplierSearch)
  );

  const installments = pedido.dias_medios > 0 ? Math.ceil(pedido.prazo_pagamento / pedido.dias_medios) : 0;

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6 max-w-6xl mx-auto">
      {/* Print Header */}
      <div className="hidden print:block mb-8 border-b-2 border-slate-900 pb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">PEDIDO DE COMPRA</h1>
            <p className="text-slate-600 font-medium">Sistema de Gestão de Obras</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-slate-900">Nº Pedido: {pedido.numero_pedido}</p>
            <p className="text-sm text-slate-600">Data: {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}</p>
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
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>

      {/* Status Banner */}
      <div className={`p-4 rounded-xl border flex items-center gap-3 no-print ${
        pedido.status === 'Pago' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
        pedido.status === 'Pendente' ? 'bg-amber-50 border-amber-200 text-amber-800' :
        'bg-slate-50 border-slate-200 text-slate-800'
      }`}>
        {pedido.status === 'Pago' ? <CheckCircle className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
        <div>
          <p className="font-bold">Status: {pedido.status}</p>
          <p className="text-sm opacity-80">
            {pedido.status === 'Pendente' ? 'Aguardando aprovação ou pagamento.' : 'Pedido finalizado e pago.'}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <button 
            onClick={() => setPedido({ ...pedido, status: 'Pendente' })}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${pedido.status === 'Pendente' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-amber-600 border-amber-200 hover:bg-amber-50'}`}
          >
            Pendente
          </button>
          <button 
            onClick={() => setPedido({ ...pedido, status: 'Pago' })}
            className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${pedido.status === 'Pago' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'}`}
          >
            Pago
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
              onClick={() => setShowSupplierList(!showSupplierList)}
              className="w-full flex items-center justify-between px-4 py-2 border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors no-print"
            >
              <span className={pedido.fornecedor_id ? "text-slate-800 font-medium" : "text-slate-400 italic"}>
                {currentFornecedor ? currentFornecedor.nome : "Selecione um fornecedor na lista"}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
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
                onChange={(e) => setPedido({ ...pedido, obra_id: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {obras.map(o => (
                  <option key={o.id} value={o.id}>{o.nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Centro de Custo</label>
              <select 
                value={pedido.centro_custo}
                onChange={(e) => setPedido({ ...pedido, centro_custo: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {categorias.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Prazo Pagamento (dias)</label>
                <input 
                  type="number"
                  value={pedido.prazo_pagamento || ''}
                  onChange={(e) => setPedido({ ...pedido, prazo_pagamento: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Dias Médios</label>
                <input 
                  type="number"
                  value={pedido.dias_medios || ''}
                  onChange={(e) => setPedido({ ...pedido, dias_medios: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 mt-2">
              <p className="text-sm font-bold text-slate-800">Condições de Pagamento</p>
              <p className="text-sm text-slate-600">Prazo: {pedido.prazo_pagamento} dias</p>
              <p className="text-sm text-slate-600">Parcelamento: {installments} boletos (a cada {pedido.dias_medios} dias)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Items List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-indigo-600" />
            Itens do Pedido
          </h3>
          <div className="flex flex-wrap items-center gap-4 no-print">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Impostos:</span>
              <button 
                onClick={() => toggleTaxes('consider_taxes')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${pedido.consider_taxes ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                {pedido.consider_taxes ? 'Considerar' : 'Ignorar'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Tipo:</span>
              <button 
                onClick={() => toggleTaxes('calc_in_percentage')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${pedido.calc_in_percentage ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'}`}
              >
                {pedido.calc_in_percentage ? 'Percentual (%)' : 'Valor (R$)'}
              </button>
            </div>
          </div>
        </div>
        <table className="w-full text-left min-w-[1000px]">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase">Produto</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-center w-20">Un</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-center w-24">Qtd</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-right w-32">Preço Unit.</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-center w-20">IPI</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-center w-20">IBS</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-center w-20">CBS</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-right w-32">Total</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase text-right w-12 no-print"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pedido.itens?.map((item: any, index: number) => (
              <tr key={index}>
                <td className="px-6 py-4">
                  <input 
                    type="text"
                    value={item.produto}
                    onChange={(e) => updateItem(index, 'produto', e.target.value)}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none font-medium"
                    placeholder="Nome do produto"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="text"
                    value={item.unidade}
                    onChange={(e) => updateItem(index, 'unidade', e.target.value)}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="number"
                    value={item.quantidade || ''}
                    onChange={(e) => updateItem(index, 'quantidade', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="number"
                    value={item.preco || ''}
                    onChange={(e) => updateItem(index, 'preco', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-right"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="number"
                    value={item.ipi || ''}
                    onChange={(e) => updateItem(index, 'ipi', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center text-xs"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="number"
                    value={item.ibs || ''}
                    onChange={(e) => updateItem(index, 'ibs', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center text-xs"
                  />
                </td>
                <td className="px-6 py-4">
                  <input 
                    type="number"
                    value={item.cbs || ''}
                    onChange={(e) => updateItem(index, 'cbs', Number(e.target.value))}
                    className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center text-xs"
                  />
                </td>
                <td className="px-6 py-4 text-sm font-bold text-slate-800 text-right">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    calculateTotal([item], pedido.consider_taxes, pedido.calc_in_percentage)
                  )}
                </td>
                <td className="px-6 py-4 text-right no-print">
                  <button onClick={() => handleRemoveItem(index)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            <tr className="no-print">
              <td colSpan={9} className="px-6 py-4">
                <button 
                  onClick={handleAddItem}
                  className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Item
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot className="bg-slate-50 font-bold">
            <tr>
              <td colSpan={7} className="px-6 py-4 text-right text-slate-600 uppercase text-xs">Valor Total do Pedido</td>
              <td className="px-6 py-4 text-right text-xl text-indigo-600">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.valor_total || 0)}
              </td>
              <td className="no-print"></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-4 no-print">
        <button 
          onClick={handleDelete}
          className="px-6 py-3 text-red-600 font-bold hover:bg-red-50 rounded-xl transition-all flex items-center gap-2"
        >
          <Trash2 className="w-5 h-5" />
          Excluir Pedido
        </button>
      </div>

      {/* Print Only Section */}
      <div className="hidden print:block mt-20 border-t-2 border-slate-800 pt-10">
        <div className="flex justify-between mb-10">
          <div className="w-64 border-b border-slate-800 text-center">
            <p className="text-xs uppercase mt-2">Assinatura do Fornecedor</p>
          </div>
          <div className="w-64 border-b border-slate-800 text-center">
            <p className="text-xs uppercase mt-2">Assinatura da Empresa</p>
          </div>
        </div>
        <p className="text-center text-[10px] text-slate-400">
          Este documento é uma autorização formal de compra baseada na cotação aprovada.
        </p>
      </div>
    </div>
  );
}
