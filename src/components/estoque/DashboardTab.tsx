import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, Package, AlertTriangle, History } from 'lucide-react';

interface DashboardTabProps {
  estoqueId: number;
  obraId: number;
}

export default function DashboardTab({ estoqueId, obraId }: DashboardTabProps) {
  const [stats, setStats] = useState({
    totalItens: 0,
    itensBaixoEstoque: 0,
    valorTotal: 0,
    movimentacoesRecentes: 0
  });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);

        const [produtosRes, movimentacoesRes] = await Promise.all([
          fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoque-movimentacoes?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (produtosRes.ok && movimentacoesRes.ok) {
          const produtos = await produtosRes.json();
          const movimentacoes = await movimentacoesRes.json();

          const totalItens = produtos.length;
          const itensBaixoEstoque = produtos.filter((p: any) => p.estoque_atual < 10).length; // Arbitrary low stock threshold
          const valorTotal = produtos.reduce((acc: number, p: any) => acc + (p.estoque_atual * (p.custo_unitario || 0)), 0);
          
          // Count movements in the last 7 days
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          const movimentacoesRecentes = movimentacoes.filter((m: any) => new Date(m.data_movimentacao) >= sevenDaysAgo).length;

          setStats({
            totalItens,
            itensBaixoEstoque,
            valorTotal,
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

        {['Administrador', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-emerald-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
            <h3 className="text-slate-500 text-sm font-medium">Valor Total em Estoque</h3>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.valorTotal)}
            </p>
          </div>
        )}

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

      {/* Placeholder for charts or more detailed lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col items-center justify-center min-h-[300px]">
          <BarChart3 className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500">Gráfico de Entradas vs Saídas (Em breve)</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col items-center justify-center min-h-[300px]">
          <Package className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500">Top 5 Materiais Mais Requisitados (Em breve)</p>
        </div>
      </div>
    </div>
  );
}
