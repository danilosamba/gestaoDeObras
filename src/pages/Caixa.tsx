import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Wallet, Building, X, Save, HardHat, TrendingUp, TrendingDown, AlertTriangle, ChevronDown, ChevronUp, Printer, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { usePermissions } from '../hooks/usePermissions';

export default function Caixa() {
  const { getPermission } = usePermissions();
  const permission = getPermission('Caixa');
  const canEdit = permission === 'Total';
  const [contas, setContas] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [financeiro, setFinanceiro] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('bancarias'); // 'bancarias' | 'obras'
  const [expandedObra, setExpandedObra] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    nome: '',
    banco: '',
    agencia: '',
    conta: '',
    saldo_inicial: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const [resContas, resObras, resFin] = await Promise.all([
        fetch('/api/contas-bancarias', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/financeiro', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (resContas.ok) setContas(await resContas.json());
      if (resObras.ok) setObras(await resObras.json());
      if (resFin.ok) setFinanceiro(await resFin.json());
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = (conta?: any) => {
    if (conta) {
      setEditingId(conta.id);
      setFormData({
        nome: conta.nome || '',
        banco: conta.banco || '',
        agencia: conta.agencia || '',
        conta: conta.conta || '',
        saldo_inicial: conta.saldo_inicial || 0
      });
    } else {
      setEditingId(null);
      setFormData({
        nome: '',
        banco: '',
        agencia: '',
        conta: '',
        saldo_inicial: 0
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/contas-bancarias/${editingId}` : '/api/contas-bancarias';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setIsModalOpen(false);
        toast.success(editingId ? 'Conta atualizada com sucesso!' : 'Conta cadastrada com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao salvar conta');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar conta');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir esta conta?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/contas-bancarias/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Conta excluída com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir conta');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir conta');
    }
  };

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Módulo Caixa</h2>
        {activeTab === 'bancarias' && canEdit && (
          <button 
            onClick={() => handleOpenModal()}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nova Conta
          </button>
        )}
      </div>

      <div className="flex gap-4 border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('bancarias')}
          className={`pb-4 px-2 text-sm font-bold uppercase tracking-wider transition-colors border-b-2 ${
            activeTab === 'bancarias' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Contas Bancárias
        </button>
        <button
          onClick={() => setActiveTab('obras')}
          className={`pb-4 px-2 text-sm font-bold uppercase tracking-wider transition-colors border-b-2 ${
            activeTab === 'obras' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Caixa das Obras
        </button>
      </div>

      {activeTab === 'bancarias' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="text-center py-8 text-slate-500 col-span-full">Carregando...</div>
          ) : contas.length === 0 ? (
            <div className="text-center py-8 text-slate-500 col-span-full">Nenhuma conta cadastrada.</div>
          ) : (
            contas.map((conta: any) => (
              <div key={conta.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-orange-100 p-3 rounded-xl">
                      <Building className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">{conta.nome}</h3>
                      <p className="text-sm text-slate-500">{conta.banco}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleOpenModal(conta)} 
                      className="p-2 text-slate-400 hover:text-blue-600 transition-colors rounded-lg hover:bg-blue-50"
                      title={canEdit ? "Editar" : "Visualizar"}
                    >
                      {canEdit ? <Edit className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {canEdit && (
                      <button onClick={() => handleDelete(conta.id)} className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Agência:</span>
                    <span className="font-medium text-slate-700">{conta.agencia || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Conta:</span>
                    <span className="font-medium text-slate-700">{conta.conta || '-'}</span>
                  </div>
                </div>

                <div className="mt-6 bg-slate-50 p-4 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Wallet className="w-5 h-5" />
                    <span className="font-medium">Saldo Atual</span>
                  </div>
                  <span className={`text-xl font-bold truncate ${conta.saldo_atual >= 0 ? 'text-green-600' : 'text-red-600'}`} title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(conta.saldo_atual || 0)}>
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(conta.saldo_atual || 0)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'obras' && (
        <div className="space-y-6">
          {loading ? (
            <div className="text-center py-8 text-slate-500">Carregando...</div>
          ) : obras.length === 0 ? (
            <div className="text-center py-8 text-slate-500">Nenhuma obra cadastrada.</div>
          ) : (
            obras.map(obra => {
              const titulosObra = financeiro.filter(t => Number(t.obra_id) === obra.id);
              
              const despesas = titulosObra.filter(t => t.tipo === 'pagar');
              const receitas = titulosObra.filter(t => t.tipo === 'receber');
              
              const despesasPagas = despesas.filter(t => t.status === 'Pago');
              const provisoes = despesas.filter(t => t.status !== 'Pago');
              
              const receitasPagas = receitas.filter(t => t.status === 'Pago');
              const provisoesReceitas = receitas.filter(t => t.status !== 'Pago');

              const totalGasto = despesasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
              const totalRecebido = receitasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
              const totalProvisoes = provisoes.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
              const totalProvisoesReceitas = provisoesReceitas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
              const saldo = totalRecebido - totalGasto;
              
              const valorContrato = parseFloat(obra.valor) || 0;
              const percentualRecebido = valorContrato > 0 ? (totalRecebido / valorContrato) * 100 : 0;
              const faltaReceber = Math.max(0, valorContrato - totalRecebido);

              // Group data by month for the chart
              const chartDataMap = new Map();
              
              titulosObra.forEach(t => {
                const dateStr = t.data_pagamento || t.vencimento;
                if (!dateStr) return;
                
                const date = new Date(dateStr);
                const monthYear = `${date.toLocaleString('pt-BR', { month: 'short' })}/${date.getFullYear()}`;
                const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                
                if (!chartDataMap.has(sortKey)) {
                  chartDataMap.set(sortKey, {
                    name: monthYear,
                    sortKey,
                    receitas: 0,
                    despesas: 0,
                    provisoesReceitas: 0,
                    provisoesDespesas: 0
                  });
                }
                
                const dataPoint = chartDataMap.get(sortKey);
                const valor = Number(t.valor_atualizado || t.valor_original || 0);
                
                if (t.tipo === 'receber') {
                  if (t.status === 'Pago') {
                    dataPoint.receitas += valor;
                  } else {
                    dataPoint.provisoesReceitas += valor;
                  }
                } else if (t.tipo === 'pagar') {
                  if (t.status === 'Pago') {
                    dataPoint.despesas += valor;
                  } else {
                    dataPoint.provisoesDespesas += valor;
                  }
                }
              });
              
              const chartData = Array.from(chartDataMap.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));

              const isExpanded = expandedObra === obra.id;

              return (
                <div key={obra.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div 
                    className="p-6 cursor-pointer hover:bg-slate-50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    onClick={() => setExpandedObra(isExpanded ? null : obra.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-100 p-3 rounded-xl">
                        <HardHat className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">{obra.nome}</h3>
                        <p className="text-sm text-slate-500">{obra.cliente}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-8 w-full md:w-auto">
                      <div className="flex flex-col items-end">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Saldo da Obra</span>
                        <span className={`text-xl font-black truncate ${saldo >= 0 ? 'text-emerald-600' : 'text-red-600'}`} title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(saldo)}>
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(saldo)}
                        </span>
                      </div>
                      <div className="text-slate-400">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-6 border-t border-slate-100 bg-slate-50/50">
                      <div className="flex justify-end mb-4">
                        <button
                          onClick={() => window.open(`/relatorio-obra/${obra.id}`, '_blank')}
                          className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-700 transition-colors shadow-sm"
                        >
                          <Printer className="w-4 h-4" />
                          Imprimir Relatório
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 text-slate-500 mb-2">
                            <Wallet className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Valor do Contrato</span>
                          </div>
                          <span className="text-lg font-bold text-slate-800 truncate" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorContrato)}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorContrato)}
                          </span>
                        </div>
                        
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 text-emerald-600 mb-2">
                            <TrendingUp className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Total Recebido</span>
                          </div>
                          <span className="text-lg font-bold text-emerald-700 truncate" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRecebido)}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRecebido)}
                          </span>
                          <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5">
                            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, percentualRecebido)}%` }}></div>
                          </div>
                          <div className="flex justify-between items-center mt-1">
                            <p className="text-[10px] text-slate-500">{percentualRecebido.toFixed(1)}% concluído</p>
                            <p className="text-[10px] text-slate-500 font-medium">
                              Falta: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(faltaReceber)}
                            </p>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 text-red-600 mb-2">
                            <TrendingDown className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Total Gasto</span>
                          </div>
                          <span className="text-lg font-bold text-red-700 truncate" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalGasto)}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalGasto)}
                          </span>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 text-teal-600 mb-2">
                            <AlertTriangle className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Provisões de Receitas</span>
                          </div>
                          <span className="text-lg font-bold text-teal-700 truncate" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoesReceitas)}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoesReceitas)}
                          </span>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                          <div className="flex items-center gap-2 text-orange-600 mb-2">
                            <AlertTriangle className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Provisões de Despesas</span>
                          </div>
                          <span className="text-lg font-bold text-orange-700 truncate" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoes)}>
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoes)}
                          </span>
                        </div>
                      </div>

                      {chartData.length > 0 && (
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm mb-8">
                          <h4 className="font-bold text-slate-800 mb-6">Fluxo de Caixa da Obra</h4>
                          <div className="h-80 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis 
                                  dataKey="name" 
                                  axisLine={false}
                                  tickLine={false}
                                  tick={{ fill: '#64748B', fontSize: 12 }}
                                  dy={10}
                                />
                                <YAxis 
                                  axisLine={false}
                                  tickLine={false}
                                  tick={{ fill: '#64748B', fontSize: 12 }}
                                  tickFormatter={(value) => new Intl.NumberFormat('pt-BR', { notation: 'compact', compactDisplay: 'short', style: 'currency', currency: 'BRL' }).format(value)}
                                />
                                <Tooltip 
                                  formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                                />
                                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                <Line type="monotone" dataKey="receitas" name="Receitas (Pagas)" stroke="#10B981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="despesas" name="Despesas (Pagas)" stroke="#EF4444" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="provisoesReceitas" name="Provisões de Receitas" stroke="#0D9488" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="provisoesDespesas" name="Provisões de Despesas" stroke="#F97316" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Receitas Pagas */}
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                          <div className="bg-emerald-50 px-4 py-3 border-b border-emerald-100">
                            <h4 className="font-bold text-emerald-800 text-sm uppercase tracking-wider">Receitas da Obra (Pagas)</h4>
                          </div>
                          <div className="p-0 max-h-64 overflow-y-auto">
                            {receitasPagas.length === 0 ? (
                              <p className="p-4 text-sm text-slate-500 text-center">Nenhuma receita paga registrada.</p>
                            ) : (
                              <table className="w-full text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Descrição</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Valor</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {receitasPagas.map(r => (
                                    <tr key={r.id}>
                                      <td className="px-4 py-2 text-slate-700">{r.descricao}</td>
                                      <td className="px-4 py-2">
                                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 text-emerald-700`}>
                                          {r.status}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2 text-right font-medium text-slate-800">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(r.valor_atualizado || r.valor_original)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot className="bg-slate-50 sticky bottom-0 border-t border-slate-200">
                                  <tr>
                                    <td colSpan={2} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                                    <td className="px-4 py-2 text-right font-bold text-emerald-700">
                                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalRecebido)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            )}
                          </div>
                        </div>

                        {/* Despesas Pagas */}
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                          <div className="bg-red-50 px-4 py-3 border-b border-red-100">
                            <h4 className="font-bold text-red-800 text-sm uppercase tracking-wider">Despesas da Obra (Pagas)</h4>
                          </div>
                          <div className="p-0 max-h-64 overflow-y-auto">
                            {despesasPagas.length === 0 ? (
                              <p className="p-4 text-sm text-slate-500 text-center">Nenhuma despesa paga registrada.</p>
                            ) : (
                              <table className="w-full text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Descrição</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Categoria</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Valor</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {despesasPagas.map(d => (
                                    <tr key={d.id}>
                                      <td className="px-4 py-2 text-slate-700">{d.descricao}</td>
                                      <td className="px-4 py-2 text-slate-500 text-xs">{d.categoria || '-'}</td>
                                      <td className="px-4 py-2 text-right font-medium text-slate-800">
                                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(d.valor_atualizado || d.valor_original)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot className="bg-slate-50 sticky bottom-0 border-t border-slate-200">
                                  <tr>
                                    <td colSpan={2} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                                    <td className="px-4 py-2 text-right font-bold text-red-700">
                                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalGasto)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            )}
                          </div>
                        </div>

                        {/* Provisões de Receitas */}
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                          <div className="bg-teal-50 px-4 py-3 border-b border-teal-100">
                            <h4 className="font-bold text-teal-800 text-sm uppercase tracking-wider">Provisões de Receitas</h4>
                          </div>
                          <div className="p-0 max-h-64 overflow-y-auto">
                            {provisoesReceitas.length === 0 ? (
                              <p className="p-4 text-sm text-slate-500 text-center">Nenhuma provisão de receita registrada.</p>
                            ) : (
                              <table className="w-full text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Descrição</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Valor</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {provisoesReceitas.map(p => {
                                    const isAtrasado = p.status === 'Atrasado' || (new Date(p.data_vencimento) < new Date() && p.status !== 'Pago');
                                    const statusLabel = isAtrasado ? 'Atrasado' : 'Pendente';
                                    const statusColor = isAtrasado ? 'bg-red-100 text-red-700' : 'bg-teal-100 text-teal-700';

                                    return (
                                      <tr key={p.id}>
                                        <td className="px-4 py-2 text-slate-700">{p.descricao}</td>
                                        <td className="px-4 py-2">
                                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${statusColor}`}>
                                            {statusLabel}
                                          </span>
                                        </td>
                                        <td className="px-4 py-2 text-right font-medium text-slate-800">
                                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.valor_atualizado || p.valor_original)}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot className="bg-slate-50 sticky bottom-0 border-t border-slate-200">
                                  <tr>
                                    <td colSpan={2} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                                    <td className="px-4 py-2 text-right font-bold text-teal-700">
                                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoesReceitas)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            )}
                          </div>
                        </div>

                        {/* Provisões de Despesas */}
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                          <div className="bg-orange-50 px-4 py-3 border-b border-orange-100">
                            <h4 className="font-bold text-orange-800 text-sm uppercase tracking-wider">Provisões de Despesas</h4>
                          </div>
                          <div className="p-0 max-h-64 overflow-y-auto">
                            {provisoes.length === 0 ? (
                              <p className="p-4 text-sm text-slate-500 text-center">Nenhuma provisão registrada.</p>
                            ) : (
                              <table className="w-full text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Descrição</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Valor</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {provisoes.map(p => {
                                    const isAtrasado = p.status === 'Atrasado' || (new Date(p.data_vencimento) < new Date() && p.status !== 'Pago');
                                    const statusLabel = isAtrasado ? 'Atrasado' : 'Pendente';
                                    const statusColor = isAtrasado ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700';

                                    return (
                                      <tr key={p.id}>
                                        <td className="px-4 py-2 text-slate-700">{p.descricao}</td>
                                        <td className="px-4 py-2">
                                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${statusColor}`}>
                                            {statusLabel}
                                          </span>
                                        </td>
                                        <td className="px-4 py-2 text-right font-medium text-slate-800">
                                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.valor_atualizado || p.valor_original)}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot className="bg-slate-50 sticky bottom-0 border-t border-slate-200">
                                  <tr>
                                    <td colSpan={2} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                                    <td className="px-4 py-2 text-right font-bold text-orange-700">
                                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalProvisoes)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            )}
                          </div>
                        </div>

                        {/* Maiores Custos */}
                        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden lg:col-span-2">
                          <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                            <h4 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Maiores Custos da Obra</h4>
                          </div>
                          <div className="p-0 max-h-64 overflow-y-auto">
                            {despesas.length === 0 ? (
                              <p className="p-4 text-sm text-slate-500 text-center">Nenhum custo registrado.</p>
                            ) : (
                              <table className="w-full text-sm">
                                <thead className="bg-slate-50 sticky top-0">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Descrição</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Categoria</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-slate-500">Status</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-slate-500">Valor</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {[...despesas].sort((a, b) => Number(b.valor_atualizado || b.valor_original || 0) - Number(a.valor_atualizado || a.valor_original || 0)).map(d => {
                                    const isAtrasado = d.status === 'Atrasado' || (new Date(d.data_vencimento) < new Date() && d.status !== 'Pago');
                                    let statusLabel = d.status;
                                    let statusColor = 'bg-slate-100 text-slate-600';
                                    
                                    if (d.status === 'Pago') {
                                      statusColor = 'bg-emerald-100 text-emerald-700';
                                    } else if (isAtrasado) {
                                      statusLabel = 'Atrasado';
                                      statusColor = 'bg-red-100 text-red-700';
                                    } else {
                                      statusLabel = 'Pendente';
                                      statusColor = 'bg-orange-100 text-orange-700';
                                    }

                                    return (
                                      <tr key={d.id}>
                                        <td className="px-4 py-2 text-slate-700">{d.descricao}</td>
                                        <td className="px-4 py-2 text-slate-500 text-xs">{d.categoria || '-'}</td>
                                        <td className="px-4 py-2">
                                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${statusColor}`}>
                                            {statusLabel}
                                          </span>
                                        </td>
                                        <td className="px-4 py-2 text-right font-medium text-slate-800">
                                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(d.valor_atualizado || d.valor_original)}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? (canEdit ? 'Editar Conta' : 'Visualizar Conta') : 'Nova Conta'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome da Conta (Apelido) *</label>
                <input 
                  type="text" 
                  value={formData.nome}
                  onChange={e => setFormData({...formData, nome: e.target.value})}
                  required
                  disabled={!canEdit}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Ex: Conta Principal, Caixinha"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Banco</label>
                <input 
                  type="text" 
                  value={formData.banco}
                  onChange={e => setFormData({...formData, banco: e.target.value})}
                  disabled={!canEdit}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Ex: Itaú, Bradesco, Nubank"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Agência</label>
                  <input 
                    type="text" 
                    value={formData.agencia}
                    onChange={e => setFormData({...formData, agencia: e.target.value})}
                    disabled={!canEdit}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Conta</label>
                  <input 
                    type="text" 
                    value={formData.conta}
                    onChange={e => setFormData({...formData, conta: e.target.value})}
                    disabled={!canEdit}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              </div>

              {!editingId && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Saldo Inicial (R$)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={formData.saldo_inicial}
                    onChange={e => setFormData({...formData, saldo_inicial: parseFloat(e.target.value) || 0})}
                    disabled={!canEdit}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                >
                  {canEdit ? 'Cancelar' : 'Fechar'}
                </button>
                {canEdit && (
                  <button 
                    type="submit"
                    className="px-6 py-2 bg-orange-600 text-white font-bold rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Salvar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
