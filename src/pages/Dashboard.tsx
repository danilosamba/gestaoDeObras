import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Building2, Users, Wallet, TrendingUp, TrendingDown, AlertTriangle, Info, Package, ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';
import { cleanData } from '../lib/utils';

const data = [
  { name: 'JAN', faturamento: 4000, custos: 2400 },
  { name: 'FEV', faturamento: 3000, custos: 1398 },
  { name: 'MAR', faturamento: 2000, custos: 9800 },
  { name: 'ABR', faturamento: 2780, custos: 3908 },
  { name: 'MAI', faturamento: 1890, custos: 4800 },
  { name: 'JUN', faturamento: 2390, custos: 3800 },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({ obrasAtivas: 0, totalFuncionarios: 0, saldoMensal: 0 });
  const [contas, setContas] = useState<any[]>([]);
  const [titulos, setTitulos] = useState<any[]>([]);
  const [pendingSolicitations, setPendingSolicitations] = useState(0);

  const [modulosPermitidos, setModulosPermitidos] = useState<string[]>([]);

  useEffect(() => {
    const userDataStr = localStorage.getItem('user');
    if (userDataStr) {
      const userData = JSON.parse(userDataStr);
      setUser(userData);
    }

    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        
        // Fetch allowed modules
        const resEmpresa = await fetch(`/api/empresa?userId=${userData.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resEmpresa.ok) {
          const data = await resEmpresa.json();
          const cleaned = cleanData(data);
          setModulosPermitidos(cleaned.modulos_permitidos || []);
        }

        const res = await fetch('/api/dashboard', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
        
        const resContas = await fetch('/api/contas-bancarias', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resContas.ok) {
          const dataContas = await resContas.json();
          setContas(dataContas);
        }

        const resTitulos = await fetch('/api/financeiro', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resTitulos.ok) {
          const dataTitulos = await resTitulos.json();
          setTitulos(dataTitulos);
        }

        // Fetch pending solicitations count
        const resSolicitacoes = await fetch('/api/solicitacoes-materiais', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resSolicitacoes.ok) {
          const data = await resSolicitacoes.json();
          const pending = data.filter((s: any) => s.status === 'Pendente').length;
          setPendingSolicitations(pending);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchStats();
  }, []);

  const hasFinanceiro = modulosPermitidos.includes('Financeiro') || modulosPermitidos.includes('Caixa');
  const hasCompras = modulosPermitidos.includes('Compras');

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

  const saldoAtual = contas.reduce((acc, current) => acc + Number(current.saldo_atual || 0), 0);

  // Financial Calculations
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const firstDayOfWeek = new Date(today);
  firstDayOfWeek.setDate(today.getDate() - today.getDay());
  const lastDayOfWeek = new Date(firstDayOfWeek);
  lastDayOfWeek.setDate(firstDayOfWeek.getDate() + 6);

  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  const isToday = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toDateString() === today.toDateString();
  };

  const isThisWeek = (dateStr: string) => {
    const d = new Date(dateStr);
    return d >= firstDayOfWeek && d <= lastDayOfWeek;
  };

  const isThisMonth = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  };

  const calcMetrics = (tipo: 'pagar' | 'receber') => {
    const pendentes = titulos.filter(t => t.tipo === tipo && t.status !== 'Pago');
    
    return {
      dia: pendentes.filter(t => isToday(t.vencimento)).reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0),
      semana: pendentes.filter(t => isThisWeek(t.vencimento)).reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0),
      mes: pendentes.filter(t => isThisMonth(t.vencimento)).reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0),
    };
  };

  const pagarMetrics = calcMetrics('pagar');
  const receberMetrics = calcMetrics('receber');

  const previsaoFimMes = saldoAtual + receberMetrics.mes - pagarMetrics.mes;

  // Chart Data Calculations
  const getMonthlyData = () => {
    const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
    const currentYear = new Date().getFullYear();
    
    const monthlyData = months.map(month => ({ name: month, faturamento: 0, custos: 0 }));
    
    titulos.forEach(t => {
      if (!t.vencimento) return;
      const date = new Date(t.vencimento);
      if (date.getFullYear() === currentYear) {
        const monthIndex = date.getMonth();
        const valor = Number(t.valor_atualizado || t.valor_original || 0);
        if (t.tipo === 'receber' && t.status === 'Pago') {
          monthlyData[monthIndex].faturamento += valor;
        } else if (t.tipo === 'pagar' && t.status === 'Pago') {
          monthlyData[monthIndex].custos += valor;
        }
      }
    });
    
    return monthlyData.filter(m => m.faturamento > 0 || m.custos > 0).length > 0 
      ? monthlyData 
      : [{ name: 'Sem Dados', faturamento: 0, custos: 0 }];
  };

  const getCategoryData = () => {
    const despesas = titulos.filter(t => t.tipo === 'pagar' && t.status === 'Pago');
    const total = despesas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
    
    if (total === 0) return [];

    const grouped = despesas.reduce((acc: any, t) => {
      const cat = t.categoria || 'Outros';
      acc[cat] = (acc[cat] || 0) + Number(t.valor_atualizado || t.valor_original || 0);
      return acc;
    }, {});

    const colors = ['#f97316', '#fb923c', '#334155', '#ef4444', '#10b981', '#3b82f6', '#8b5cf6'];
    
    return Object.entries(grouped)
      .map(([name, value]: [string, any], index) => ({
        name,
        value,
        percentage: Math.round((value / total) * 100),
        color: colors[index % colors.length]
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5); // Top 5
  };

  const chartData = getMonthlyData();
  const categoryData = getCategoryData();

  return (
    <div className="p-4 sm:p-8 space-y-4 sm:space-y-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Visão Geral</h1>
        <p className="text-sm sm:text-base text-slate-500">Acompanhamento em tempo real das suas operações e métricas financeiras.</p>
      </div>

      {/* Financial Position Overview */}
      {hasFinanceiro && (
        <div className="bg-slate-900 rounded-2xl p-4 sm:p-6 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -translate-x-1/2 translate-y-1/2"></div>
          
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="flex flex-col gap-2 border-b md:border-b-0 md:border-r border-slate-700 pb-4 sm:pb-6 md:pb-0 md:pr-6">
              <div className="flex items-center gap-2 text-slate-400">
                <Wallet className="w-5 h-5" />
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">Saldo em Contas</span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tight truncate" title={formatCurrency(saldoAtual)}>{formatCurrency(saldoAtual)}</h3>
              <p className="text-xs text-slate-400 mt-1">Disponível hoje</p>
            </div>

            <div className="flex flex-col gap-2 border-b md:border-b-0 md:border-r border-slate-700 pb-4 sm:pb-6 md:pb-0 md:px-6">
              <div className="flex items-center gap-2 text-slate-400">
                <Calendar className="w-5 h-5" />
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">Previsão Fim do Mês</span>
              </div>
              <h3 className={`text-3xl sm:text-4xl font-black tracking-tight truncate ${previsaoFimMes >= 0 ? 'text-emerald-400' : 'text-red-400'}`} title={formatCurrency(previsaoFimMes)}>
                {formatCurrency(previsaoFimMes)}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Considerando recebimentos e pagamentos do mês</p>
            </div>

            <div className="flex flex-col gap-4 md:pl-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-red-400">
                  <ArrowDownRight className="w-4 h-4" />
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Provisão a Pagar (Mês)</span>
                </div>
                <span className="font-mono font-bold text-sm sm:text-base truncate max-w-[120px] sm:max-w-none text-right" title={formatCurrency(pagarMetrics.mes)}>{formatCurrency(pagarMetrics.mes)}</span>
              </div>
              <div className="w-full h-px bg-slate-700"></div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-emerald-400">
                  <ArrowUpRight className="w-4 h-4" />
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider">Provisão a Receber (Mês)</span>
                </div>
                <span className="font-mono font-bold text-sm sm:text-base truncate max-w-[120px] sm:max-w-none text-right" title={formatCurrency(receberMetrics.mes)}>{formatCurrency(receberMetrics.mes)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Daily/Weekly/Monthly Breakdown */}
      {hasFinanceiro && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Contas a Pagar */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-red-50 px-6 py-4 border-b border-red-100 flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-lg text-red-600">
                <TrendingDown className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-red-900 uppercase tracking-wide">Débitos a Pagar</h3>
            </div>
            <div className="p-4 sm:p-6 grid grid-cols-3 gap-2 sm:gap-4 divide-x divide-slate-100">
              <div className="flex flex-col gap-1 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">Hoje</span>
                <span className="text-sm sm:text-lg font-black text-slate-800 truncate" title={formatCurrency(pagarMetrics.dia)}>{formatCurrency(pagarMetrics.dia)}</span>
              </div>
              <div className="flex flex-col gap-1 pl-2 sm:pl-4 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">Na Semana</span>
                <span className="text-sm sm:text-lg font-black text-slate-800 truncate" title={formatCurrency(pagarMetrics.semana)}>{formatCurrency(pagarMetrics.semana)}</span>
              </div>
              <div className="flex flex-col gap-1 pl-2 sm:pl-4 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">No Mês</span>
                <span className="text-sm sm:text-lg font-black text-red-600 truncate" title={formatCurrency(pagarMetrics.mes)}>{formatCurrency(pagarMetrics.mes)}</span>
              </div>
            </div>
          </div>

          {/* Contas a Receber */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-emerald-50 px-6 py-4 border-b border-emerald-100 flex items-center gap-3">
              <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-emerald-900 uppercase tracking-wide">Títulos a Receber</h3>
            </div>
            <div className="p-4 sm:p-6 grid grid-cols-3 gap-2 sm:gap-4 divide-x divide-slate-100">
              <div className="flex flex-col gap-1 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">Hoje</span>
                <span className="text-sm sm:text-lg font-black text-slate-800 truncate" title={formatCurrency(receberMetrics.dia)}>{formatCurrency(receberMetrics.dia)}</span>
              </div>
              <div className="flex flex-col gap-1 pl-2 sm:pl-4 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">Na Semana</span>
                <span className="text-sm sm:text-lg font-black text-slate-800 truncate" title={formatCurrency(receberMetrics.semana)}>{formatCurrency(receberMetrics.semana)}</span>
              </div>
              <div className="flex flex-col gap-1 pl-2 sm:pl-4 overflow-hidden">
                <span className="text-[9px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate">No Mês</span>
                <span className="text-sm sm:text-lg font-black text-emerald-600 truncate" title={formatCurrency(receberMetrics.mes)}>{formatCurrency(receberMetrics.mes)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Obras Ativas */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-blue-50 px-6 py-4 border-b border-blue-100 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-blue-900 uppercase tracking-wide text-xs">Obras Ativas</h3>
          </div>
          <div className="p-6">
            <h3 className="text-3xl font-bold">{stats.obrasAtivas}</h3>
            <p className="text-xs text-slate-400 mt-2">Obras em andamento</p>
          </div>
        </div>

        {/* Total de Funcionários */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-indigo-50 px-6 py-4 border-b border-indigo-100 flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-indigo-900 uppercase tracking-wide text-xs">Funcionários</h3>
          </div>
          <div className="p-6">
            <h3 className="text-3xl font-bold">{stats.totalFuncionarios}</h3>
            <p className="text-xs text-slate-400 mt-2">Quadro técnico atual</p>
          </div>
        </div>

        {/* Solicitações Pendentes */}
        {hasCompras && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-amber-50 px-6 py-4 border-b border-amber-100 flex items-center gap-3">
              <div className="bg-amber-100 p-2 rounded-lg text-amber-600">
                <Package className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-amber-900 uppercase tracking-wide text-xs">Solicitações</h3>
            </div>
            <div className="p-6">
              <div className="flex items-baseline justify-between">
                <h3 className="text-3xl font-bold">{pendingSolicitations}</h3>
                <button 
                  onClick={() => navigate('/compras/solicitacoes-pendentes')}
                  className="text-xs font-bold text-amber-600 hover:text-amber-800 flex items-center gap-1 transition-colors"
                >
                  Ver todas
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">Aguardando cotação ou aprovação</p>
            </div>
          </div>
        )}
      </div>

      {hasFinanceiro && contas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {contas.map((conta: any) => (
            <div key={conta.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-slate-500 font-medium text-xs uppercase tracking-wider">{conta.nome}</p>
                <h4 className={`text-lg font-bold mt-1 ${conta.saldo_atual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(conta.saldo_atual || 0)}
                </h4>
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <Building2 className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      )}

      {hasFinanceiro && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-6">
            <h4 className="font-bold text-lg">Faturamento vs Custo Mensal</h4>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip cursor={{ fill: '#f1f5f9' }} formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)} />
                  <Legend iconType="circle" />
                  <Bar dataKey="faturamento" name="Receitas" fill="#10b981" radius={[4, 4, 0, 0]} barSize={12} />
                  <Bar dataKey="custos" name="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-6">
            <h4 className="font-bold text-lg">Distribuição de Despesas (Top 5)</h4>
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              {categoryData.length === 0 ? (
                <div className="text-slate-400 text-sm">Nenhuma despesa registrada.</div>
              ) : (
                <>
                  <div className="relative w-40 h-40">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.9" fill="transparent" stroke="#f1f5f9" strokeWidth="3"></circle>
                      {categoryData.map((cat, index) => {
                        const previousPercentage = categoryData.slice(0, index).reduce((acc, c) => acc + c.percentage, 0);
                        const dashArray = `${cat.percentage}, 100`;
                        const dashOffset = `-${previousPercentage}`;
                        return (
                          <circle 
                            key={cat.name}
                            cx="18" cy="18" r="15.9" 
                            fill="transparent" 
                            stroke={cat.color} 
                            strokeWidth="3" 
                            strokeDasharray={dashArray} 
                            strokeDashoffset={dashOffset} 
                            strokeLinecap="round"
                          ></circle>
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold">100%</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Total</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-y-2 w-full max-h-32 overflow-y-auto pr-2">
                    {categoryData.map(cat => (
                      <div key={cat.name} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 truncate">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: cat.color }}></div>
                          <span className="text-xs text-slate-600 font-medium truncate" title={cat.name}>{cat.name}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-800">{cat.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
