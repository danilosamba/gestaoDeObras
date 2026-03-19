import React, { useState, useEffect } from 'react';
import { TrendingUp, Package, AlertTriangle, History } from 'lucide-react';

interface DashboardTabProps {
  estoqueId: number;
  obraId: number;
}

export default function DashboardTab({ estoqueId, obraId }: DashboardTabProps) {
  const [stats, setStats] = useState({
    totalItens: 0,
    itensBaixoEstoque: 0,
    valorTotal: 0,
    totalUnidades: 0,
    movimentacoesRecentes: 0
  });
  const [expedicoes, setExpedicoes] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);

        const [produtosRes, movimentacoesRes, expedicoesRes, usuariosRes] = await Promise.all([
          fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoque-movimentacoes?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoque-expedicoes?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (produtosRes.ok && movimentacoesRes.ok && expedicoesRes.ok && usuariosRes.ok) {
          const produtos = await produtosRes.json();
          const movimentacoes = await movimentacoesRes.json();
          const allExpedicoes = await expedicoesRes.json();
          const allUsuarios = await usuariosRes.json();

          setUsuarios(allUsuarios);
          // Sort by date and take the last 5
          const sortedExpedicoes = [...allExpedicoes].sort((a, b) => 
            new Date(b.data_expedicao).getTime() - new Date(a.data_expedicao).getTime()
          ).slice(0, 5);
          setExpedicoes(sortedExpedicoes);

          const totalItens = produtos.filter((p: any) => p.estoque_atual > 0).length;
          const itensBaixoEstoque = produtos.filter((p: any) => p.estoque_atual > 0 && p.estoque_atual < 10).length;
          const valorTotal = produtos.reduce((acc: number, p: any) => acc + (p.estoque_atual * (p.custo_unitario || 0)), 0);
          const totalUnidades = produtos.reduce((acc: number, p: any) => acc + (p.estoque_atual || 0), 0);
          
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          const movimentacoesRecentes = movimentacoes.filter((m: any) => new Date(m.data_movimentacao) >= sevenDaysAgo).length;

          setStats({
            totalItens,
            itensBaixoEstoque,
            valorTotal,
            totalUnidades,
            movimentacoesRecentes
          });
        }
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [estoqueId]);

  const getUserName = (id: number) => {
    const user = usuarios.find(u => u.id === id);
    return user ? user.nome : 'Desconhecido';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">Total de Itens</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.totalItens}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 p-3 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">Itens em Baixo Estoque</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.itensBaixoEstoque}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-emerald-100 p-3 rounded-lg">
              <TrendingUp className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">Volume Total em Estoque</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {stats.totalUnidades.toLocaleString('pt-BR')}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-purple-100 p-3 rounded-lg">
              <History className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-slate-500 text-sm font-medium">Movimentações (7 dias)</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.movimentacoesRecentes}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <History className="w-5 h-5 text-orange-500" />
            Últimas Expedições
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            As 5 expedições mais recentes realizadas neste estoque.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-4 font-semibold text-slate-700 text-sm">ID</th>
                <th className="p-4 font-semibold text-slate-700 text-sm">Data</th>
                <th className="p-4 font-semibold text-slate-700 text-sm">Requisitante</th>
                <th className="p-4 font-semibold text-slate-700 text-sm">Etapa</th>
                <th className="p-4 font-semibold text-slate-700 text-sm text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expedicoes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Nenhuma expedição registrada recentemente.
                  </td>
                </tr>
              ) : (
                expedicoes.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-sm font-medium text-slate-900">#{exp.id}</td>
                    <td className="p-4 text-sm text-slate-600">
                      {new Date(exp.data_expedicao).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="p-4 text-sm text-slate-800">{getUserName(exp.requisitante_id)}</td>
                    <td className="p-4 text-sm text-slate-600">{exp.etapa_obra || '-'}</td>
                    <td className="p-4 text-sm text-center">
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-md">
                        {exp.status}
                      </span>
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
