import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Building2, Users, Wallet, TrendingUp, TrendingDown, AlertTriangle, Info, Package } from 'lucide-react';

const data = [
  { name: 'JAN', faturamento: 4000, custos: 2400 },
  { name: 'FEV', faturamento: 3000, custos: 1398 },
  { name: 'MAR', faturamento: 2000, custos: 9800 },
  { name: 'ABR', faturamento: 2780, custos: 3908 },
  { name: 'MAI', faturamento: 1890, custos: 4800 },
  { name: 'JUN', faturamento: 2390, custos: 3800 },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ obrasAtivas: 0, totalFuncionarios: 0, saldoMensal: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Visão Geral</h1>
        <p className="text-slate-500">Acompanhamento em tempo real das suas operações e métricas financeiras.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <p className="text-slate-500 font-medium text-sm">Obras Ativas</p>
            <Building2 className="text-orange-500 w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold">{stats.obrasAtivas}</h3>
            <span className="text-emerald-500 text-sm font-bold flex items-center">
              +2.4% <TrendingUp className="w-3 h-3 ml-1" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">3 novas obras iniciadas este mês</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <p className="text-slate-500 font-medium text-sm">Total de Funcionários</p>
            <Users className="text-orange-500 w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold">{stats.totalFuncionarios}</h3>
            <span className="text-emerald-500 text-sm font-bold flex items-center">
              +5.2% <TrendingUp className="w-3 h-3 ml-1" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Crescimento constante do quadro técnico</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <p className="text-slate-500 font-medium text-sm">Saldo Mensal</p>
            <Wallet className="text-orange-500 w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold">
              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.saldoMensal)}
            </h3>
            <span className="text-rose-500 text-sm font-bold flex items-center">
              -1.5% <TrendingDown className="w-3 h-3 ml-1" />
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Referente ao período de faturamento atual</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-6">
          <h4 className="font-bold text-lg">Faturamento vs Custo Mensal</h4>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} />
                <Legend iconType="circle" />
                <Bar dataKey="faturamento" name="Faturamento" fill="#f97316" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="custos" name="Custos" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-6">
          <h4 className="font-bold text-lg">Distribuição de Despesas</h4>
          <div className="flex-1 flex flex-col items-center justify-center gap-6">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="#f1f5f9" strokeWidth="3"></circle>
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="#f97316" strokeWidth="3" strokeDasharray="45, 100" strokeLinecap="round"></circle>
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="#fb923c" strokeWidth="3" strokeDasharray="25, 100" strokeDashoffset="-45" strokeLinecap="round"></circle>
                <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="#334155" strokeWidth="3" strokeDasharray="30, 100" strokeDashoffset="-70" strokeLinecap="round"></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold">100%</span>
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 w-full">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                <span className="text-xs text-slate-500 font-medium">Material (45%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                <span className="text-xs text-slate-500 font-medium">Mão de Obra (25%)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                <span className="text-xs text-slate-500 font-medium">Logística (30%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-lg">Alertas de Inteligência Artificial</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-orange-50/50 border border-orange-200 p-4 rounded-xl flex gap-3 group hover:border-orange-500 transition-all cursor-pointer">
            <div className="bg-orange-500 rounded-lg p-2 h-fit flex items-center justify-center">
              <AlertTriangle className="text-white w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-orange-600 uppercase tracking-tighter mb-1">Desperdício Identificado</p>
              <p className="text-sm font-semibold mb-1">Excesso de Brita em Obra A</p>
              <p className="text-xs text-slate-500">Consumo 15% acima do projetado nos últimos 3 dias.</p>
            </div>
          </div>
          <div className="bg-emerald-50/50 border border-emerald-200 p-4 rounded-xl flex gap-3 group hover:border-emerald-500 transition-all cursor-pointer">
            <div className="bg-emerald-500 rounded-lg p-2 h-fit flex items-center justify-center">
              <TrendingUp className="text-white w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-tighter mb-1">Oportunidade de Corte</p>
              <p className="text-sm font-semibold mb-1">Otimização de Escalas</p>
              <p className="text-xs text-slate-500">Remanejamento sugerido para reduzir horas extras na Obra C.</p>
            </div>
          </div>
          <div className="bg-blue-50/50 border border-blue-200 p-4 rounded-xl flex gap-3 group hover:border-blue-500 transition-all cursor-pointer">
            <div className="bg-blue-500 rounded-lg p-2 h-fit flex items-center justify-center">
              <Info className="text-white w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-tighter mb-1">Insight Logístico</p>
              <p className="text-sm font-semibold mb-1">Previsão de Chuva</p>
              <p className="text-xs text-slate-500">Antecipe a concretagem programada para Quinta-feira.</p>
            </div>
          </div>
          <div className="bg-amber-50/50 border border-amber-200 p-4 rounded-xl flex gap-3 group hover:border-amber-500 transition-all cursor-pointer">
            <div className="bg-amber-500 rounded-lg p-2 h-fit flex items-center justify-center">
              <Package className="text-white w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-bold text-amber-600 uppercase tracking-tighter mb-1">Alerta de Estoque</p>
              <p className="text-sm font-semibold mb-1">Reposição de Cimento</p>
              <p className="text-xs text-slate-500">Estoque atual dura apenas mais 48h no ritmo atual.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
