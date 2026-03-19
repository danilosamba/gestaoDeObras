import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Filter, Plus, ShoppingCart, History, CheckCircle, Info, FileText, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import ReportHeader from '../components/ReportHeader';

export default function HistoricoItens() {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/historico-itens');
      if (res.ok) setItems(await res.json());
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar histórico');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toggleSelection = (item: any) => {
    if (selectedItems.some(i => i.id === item.id)) {
      setSelectedItems(selectedItems.filter(i => i.id !== item.id));
    } else {
      setSelectedItems([...selectedItems, item]);
    }
  };

  const handleGenerateMapa = () => {
    if (selectedItems.length === 0) return;
    
    // Create a new map with these items
    const newMapa = {
      obra_id: '',
      centro_custo: '',
      responsavel: '',
      fornecedores: [{
        id: Date.now(),
        fornecedor_id: 0,
        nome: 'Novo Fornecedor',
        contato: '',
        uf: '',
        prazo_entrega: 0,
        prazo_pagamento: 0,
        itens: selectedItems.map(i => ({
          id: Math.random().toString(36).substr(2, 9),
          produto: i.produto,
          quantidade: i.quantidade || 1,
          preco: i.preco_unitario || 0,
          ipi: 0,
          ibs: 0,
          cbs: 0,
          last_quote_date: i.data_cotacao
        }))
      }]
    };

    // In a real app, we'd save this or pass it via state
    // For now, let's just navigate to a new map page and we could potentially pass state
    // But since we are using mock API, let's just toast and navigate to 'novo'
    toast.success(`${selectedItems.length} itens selecionados para o novo mapa!`);
    navigate('/compras/mapa/novo', { state: { initialItems: selectedItems } });
  };

  const filteredItems = items.filter(i => 
    i.produto?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.fornecedor_nome?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 flex flex-col gap-6 print:p-0">
      <ReportHeader
        title="Base de Itens"
        subtitle="Histórico de Preços e Cotações"
        date={new Date().toLocaleDateString('pt-BR')}
      />

      <div className="flex justify-between items-center print:hidden">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/compras')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Base de Itens</h2>
            <p className="text-slate-500">Histórico de preços e cotações anteriores</p>
          </div>
        </div>
        <button 
          onClick={handleGenerateMapa}
          disabled={selectedItems.length === 0}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 disabled:opacity-50 disabled:shadow-none"
        >
          <FileText className="w-5 h-5" />
          Gerar Mapa de Cotação ({selectedItems.length})
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por produto ou fornecedor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Imprimir Base
          </button>
          <button className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtrar por Data
          </button>
        </div>
      </div>

      {/* Items List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
        <table className="w-full text-left report-table no-gray">
          <thead>
            <tr>
              <th className="px-6 py-4 w-12 print:hidden">
                <input 
                  type="checkbox" 
                  checked={selectedItems.length === filteredItems.length && filteredItems.length > 0}
                  onChange={() => {
                    if (selectedItems.length === filteredItems.length) setSelectedItems([]);
                    else setSelectedItems(filteredItems);
                  }}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Produto</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Último Fornecedor</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Última Cotação</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Preço Unit.</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">Carregando histórico...</td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">Nenhum item encontrado no histórico</td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr 
                  key={item.id} 
                  className={`hover:bg-slate-50 transition-colors cursor-pointer ${selectedItems.some(i => i.id === item.id) ? 'bg-indigo-50/50' : ''}`}
                  onClick={() => toggleSelection(item)}
                >
                  <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      checked={selectedItems.some(i => i.id === item.id)}
                      onChange={() => toggleSelection(item)}
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-800">{item.produto}</span>
                      <span className="text-xs text-slate-500">Qtd: {item.quantidade} {item.unidade}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{item.fornecedor_nome}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {new Date(item.data_cotacao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800 text-right">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.preco_unitario || 0)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                      <Plus className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Info Box */}
      {selectedItems.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl flex items-start gap-3">
          <Info className="w-5 h-5 text-indigo-600 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-indigo-800">Dica de Produtividade</p>
            <p className="text-sm text-indigo-700">
              Ao gerar um novo mapa com itens selecionados, os preços serão preenchidos automaticamente com base na última cotação feita em {new Date(Math.max(...selectedItems.map(i => {
                const d = new Date(i.data_cotacao);
                return isNaN(d.getTime()) ? 0 : d.getTime();
              }).filter(t => t > 0), Date.now())).toLocaleDateString('pt-BR')}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
