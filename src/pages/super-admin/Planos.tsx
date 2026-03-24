import React, { useState, useEffect } from 'react';
import { 
  Save, Shield, User, Building2, Search, CheckCircle2, 
  LayoutDashboard, Construction, BookOpen, Camera, Ruler, 
  DollarSign, ShoppingCart, Package, FileText, CheckSquare, 
  Users, UserCheck, Truck, Wallet, BarChart3, Settings,
  Info, HelpCircle, X
} from 'lucide-react';
import toast from 'react-hot-toast';

const MODULO_ICONS: Record<string, any> = {
  'Dashboard': LayoutDashboard,
  'Obras': Construction,
  'Diário de Obra': BookOpen,
  'Relatório Fotográfico': Camera,
  'Medição de Obra': Ruler,
  'Orçamento': DollarSign,
  'Compras': ShoppingCart,
  'Estoque': Package,
  'Documentos': FileText,
  'Tarefas': CheckSquare,
  'Equipe': Users,
  'Gestão de Equipe': UserCheck,
  'Equipamentos': Truck,
  'Caixa': Wallet,
  'Financeiro': BarChart3,
  'Configurações': Settings
};

const PLAN_LABELS: Record<string, string> = {
  'Starter': 'Básico',
  'Profissional': 'Avançado',
  'Enterprise': 'Completo'
};

const TODOS_MODULOS = [
  'Dashboard',
  'Obras',
  'Diário de Obra',
  'Relatório Fotográfico',
  'Medição de Obra',
  'Orçamento',
  'Compras',
  'Estoque',
  'Documentos',
  'Tarefas',
  'Equipe',
  'Gestão de Equipe',
  'Equipamentos',
  'Caixa',
  'Financeiro',
  'Configurações'
];

export default function SuperAdminPlanos() {
  const [activeTab, setActiveTab] = useState<'planos' | 'clientes'>('planos');
  const [planos, setPlanos] = useState<any[]>([]);
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [selectedEmpresaId, setSelectedEmpresaId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [resPlanos, resEmpresas] = await Promise.all([
        fetch('/api/super-admin/planos'),
        fetch('/api/super-admin/empresas')
      ]);
      
      if (resPlanos.ok) {
        const data = await resPlanos.json();
        setPlanos(data);
      }
      if (resEmpresas.ok) {
        const data = await resEmpresas.json();
        setEmpresas(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleModuloPlano = (planoId: number, modulo: string) => {
    setPlanos(prev => prev.map(p => {
      if (p.id === planoId) {
        const modulos = p.modulos.includes(modulo)
          ? p.modulos.filter((m: string) => m !== modulo)
          : [...p.modulos, modulo];
        return { ...p, modulos };
      }
      return p;
    }));
  };

  const handleToggleModuloCliente = (empresaId: number, modulo: string) => {
    setEmpresas(prev => prev.map(e => {
      if (e.id === empresaId) {
        // If modulos_personalizados is null, initialize it with the modules from their plan
        let currentModulos = e.modulos_personalizados;
        if (!currentModulos) {
          const plano = planos.find(p => p.id === e.plano_id);
          currentModulos = plano ? [...plano.modulos] : [];
        }
        
        const modulos = currentModulos.includes(modulo)
          ? currentModulos.filter((m: string) => m !== modulo)
          : [...currentModulos, modulo];
        return { ...e, modulos_personalizados: modulos };
      }
      return e;
    }));
  };

  const handleResetCliente = (empresaId: number) => {
    setEmpresas(prev => prev.map(e => {
      if (e.id === empresaId) {
        return { ...e, modulos_personalizados: null };
      }
      return e;
    }));
  };

  const handleSavePlanos = async () => {
    try {
      const res = await fetch('/api/super-admin/planos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(planos)
      });
      if (res.ok) {
        toast.success('Planos atualizados com sucesso!');
      } else {
        toast.error('Erro ao salvar planos');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar planos');
    }
  };

  const handleSaveCliente = async () => {
    if (!selectedEmpresaId) return;
    const empresa = empresas.find(e => e.id === selectedEmpresaId);
    if (!empresa) return;

    try {
      const res = await fetch(`/api/super-admin/empresas/${selectedEmpresaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(empresa)
      });
      if (res.ok) {
        toast.success('Acessos do cliente atualizados com sucesso!');
      } else {
        toast.error('Erro ao salvar acessos do cliente');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar acessos do cliente');
    }
  };

  const handleUpdateEmpresaPlano = (empresaId: number, planoId: number) => {
    setEmpresas(prev => prev.map(e => {
      if (e.id === empresaId) {
        return { ...e, plano_id: planoId, modulos_personalizados: null };
      }
      return e;
    }));
  };

  if (loading) return <div className="p-8">Carregando...</div>;

  const selectedEmpresa = empresas.find(e => e.id === selectedEmpresaId);
  const selectedEmpresaPlano = selectedEmpresa ? planos.find(p => p.id === selectedEmpresa.plano_id) : null;
  const selectedEmpresaModulos = selectedEmpresa?.modulos_personalizados || 
    (selectedEmpresaPlano?.modulos || []);

  const filteredEmpresas = empresas.filter(e => 
    (e.nome_fantasia || e.razao_social || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f5f6f7] text-slate-900 font-inter">
      {/* Header */}
      <header className="bg-white sticky top-0 z-40 px-6 lg:px-12 py-6 flex justify-between items-center w-full shadow-sm border-b border-slate-200">
        <div className="flex items-center space-x-4 lg:space-x-6">
          <div className="bg-orange-500 p-2 rounded-lg">
            <Shield className="text-white w-6 h-6 lg:w-8 lg:h-8" />
          </div>
          <div>
            <h2 className="text-xl lg:text-2xl font-black font-manrope text-slate-900">Configuração de Acessos</h2>
            <p className="text-xs lg:text-sm font-medium text-slate-500">Defina quais planos têm acesso a cada módulo do sistema.</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4 lg:space-x-6">
          <button 
            onClick={activeTab === 'planos' ? handleSavePlanos : handleSaveCliente}
            className="bg-[#FF5722] hover:bg-[#e64a19] text-white px-4 lg:px-8 py-2 lg:py-3 rounded-xl font-bold flex items-center space-x-2 shadow-lg shadow-orange-500/20 transform transition-all active:scale-95"
          >
            <Save className="w-5 h-5" />
            <span className="hidden sm:inline">Salvar Acessos</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 lg:p-12">
        {/* Tab Switcher */}
        <div className="flex gap-2 mb-8">
          <button
            onClick={() => setActiveTab('planos')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'planos'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            Acesso por Plano
          </button>
          <button
            onClick={() => setActiveTab('clientes')}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${
              activeTab === 'clientes'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            Acesso por Cliente
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
          </div>
        ) : activeTab === 'planos' && (
          <div className="flex flex-col gap-8">
            {/* Bento Grid Section */}
            <div className="grid grid-cols-12 gap-6">
              {/* Info Card */}
              <div className="col-span-12 lg:col-span-4 bg-white p-8 rounded-2xl shadow-sm border-l-8 border-[#FF5722] flex items-start space-x-5">
                <div className="bg-orange-50 p-4 rounded-xl text-[#FF5722]">
                  <Info className="w-8 h-8 lg:w-10 lg:h-10" />
                </div>
                <div>
                  <h3 className="font-manrope font-extrabold text-xl text-slate-900">Configuração Global</h3>
                  <p className="text-sm text-slate-500 mt-2 leading-relaxed">As alterações aqui aplicadas afetarão todos os usuários vinculados aos respectivos planos instantaneamente.</p>
                </div>
              </div>

              {/* Stats Card */}
              <div className="col-span-12 lg:col-span-8 bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-around">
                <div className="text-center px-4">
                  <p className="text-slate-400 text-[10px] uppercase font-black tracking-[0.2em] mb-3">MÓDULOS ATIVOS</p>
                  <p className="text-4xl lg:text-5xl font-manrope font-black text-slate-900 leading-none">{TODOS_MODULOS.length}</p>
                </div>
                <div className="h-16 w-px bg-slate-100"></div>
                <div className="text-center px-4">
                  <p className="text-slate-400 text-[10px] uppercase font-black tracking-[0.2em] mb-3">PLANOS GERENCIADOS</p>
                  <p className="text-4xl lg:text-5xl font-manrope font-black text-slate-900 leading-none">03</p>
                </div>
                <div className="h-16 w-px bg-slate-100"></div>
                <div className="text-center px-4">
                  <p className="text-slate-400 text-[10px] uppercase font-black tracking-[0.2em] mb-3">ÚLTIMA EDIÇÃO</p>
                  <p className="text-2xl lg:text-3xl font-manrope font-black text-[#FF5722] leading-none">Hoje, 14:32</p>
                </div>
              </div>
            </div>

            {/* Main Permissions Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="px-8 py-10">
                        <div className="flex items-center gap-5">
                          <button
                            onClick={() => {
                              const targetPlans = ['Starter', 'Profissional', 'Enterprise'];
                              const allSelected = targetPlans.every(name => {
                                const p = planos.find(pl => pl.nome === name);
                                return p && TODOS_MODULOS.every(m => p.modulos.includes(m));
                              });

                              setPlanos(prev => prev.map(p => {
                                if (targetPlans.includes(p.nome)) {
                                  return { ...p, modulos: allSelected ? [] : [...TODOS_MODULOS] };
                                }
                                return p;
                              }));
                            }}
                            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                              ['Starter', 'Profissional', 'Enterprise'].every(name => {
                                const p = planos.find(pl => pl.nome === name);
                                return p && TODOS_MODULOS.every(m => p.modulos.includes(m));
                              })
                                ? 'bg-orange-500 border-orange-500 text-white'
                                : 'bg-white border-slate-200 text-transparent hover:border-orange-500'
                            }`}
                            title="Marcar/Desmarcar Todos"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <span className="font-manrope font-black text-slate-900 text-xl">Módulos</span>
                        </div>
                      </th>
                      {[
                        { key: 'Starter', label: 'BÁSICO', color: 'text-slate-400' },
                        { key: 'Profissional', label: 'AVANÇADO', color: 'text-slate-400' },
                        { key: 'Enterprise', label: 'COMPLETO', color: 'text-[#FF5722]' }
                      ].map(planInfo => {
                        const plano = planos.find(p => p.nome === planInfo.key);
                        const allSelected = plano && TODOS_MODULOS.every(m => plano.modulos.includes(m));

                        return (
                          <th key={planInfo.key} className="px-8 py-10 text-center">
                            <div className="flex flex-col items-center gap-4">
                              <div className="flex flex-col items-center gap-1">
                                <span className={`${planInfo.color} text-[10px] font-black uppercase tracking-[0.2em]`}>
                                  {planInfo.label}
                                </span>
                                <span className="text-slate-900 text-xl font-black font-manrope">
                                  {planInfo.key}
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  if (!plano) return;
                                  setPlanos(prev => prev.map(p => {
                                    if (p.id === plano.id) {
                                      return { ...p, modulos: allSelected ? [] : [...TODOS_MODULOS] };
                                    }
                                    return p;
                                  }));
                                }}
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                  allSelected
                                    ? 'bg-orange-500 border-orange-500 text-white'
                                    : 'bg-white border-slate-200 text-transparent hover:border-orange-500'
                                }`}
                                title={`Marcar todos para ${planInfo.key}`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {TODOS_MODULOS.map(modulo => {
                      const Icon = MODULO_ICONS[modulo] || Shield;
                      return (
                        <tr key={modulo} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-8 py-6">
                            <div className="flex items-center space-x-5">
                              <button
                                onClick={() => {
                                  const targetPlans = ['Starter', 'Profissional', 'Enterprise'];
                                  const allSelected = targetPlans.every(name => {
                                    const p = planos.find(pl => pl.nome === name);
                                    return p && p.modulos.includes(modulo);
                                  });

                                  setPlanos(prev => prev.map(p => {
                                    if (targetPlans.includes(p.nome)) {
                                      const modulos = allSelected
                                        ? p.modulos.filter((m: string) => m !== modulo)
                                        : p.modulos.includes(modulo) ? p.modulos : [...p.modulos, modulo];
                                      return { ...p, modulos };
                                    }
                                    return p;
                                  }));
                                }}
                                className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                                  ['Starter', 'Profissional', 'Enterprise'].every(name => {
                                    const p = planos.find(pl => pl.nome === name);
                                    return p && p.modulos.includes(modulo);
                                  })
                                    ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/10'
                                    : 'bg-white border-slate-200 text-transparent hover:border-orange-500'
                                }`}
                                title="Selecionar para todos os planos"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <div className="bg-slate-100 p-2.5 rounded-xl text-slate-500 group-hover:bg-orange-50 group-hover:text-[#FF5722] transition-colors">
                                <Icon className="w-5 h-5" />
                              </div>
                              <span className="font-manrope font-bold text-slate-700 text-base">{modulo}</span>
                            </div>
                          </td>
                          {['Starter', 'Profissional', 'Enterprise'].map(planName => {
                            const plano = planos.find(p => p.nome === planName);
                            const hasModule = plano?.modulos.includes(modulo);
                            return (
                              <td key={planName} className="px-8 py-5 text-center">
                                <button
                                  onClick={() => plano && handleToggleModuloPlano(plano.id, modulo)}
                                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center mx-auto transition-all transform active:scale-90 ${
                                    hasModule
                                      ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/20'
                                      : 'bg-white border-slate-200 text-transparent hover:border-orange-200'
                                  }`}
                                >
                                  <CheckCircle2 className="w-5 h-5" />
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer Help/Actions */}
            <div className="flex flex-col md:flex-row justify-between items-center bg-white p-8 rounded-3xl shadow-sm border border-slate-200 gap-6">
              <div className="flex items-center space-x-3 text-slate-600">
                <HelpCircle className="text-[#FF5722] w-6 h-6" />
                <span className="font-medium">
                  Precisa de ajuda para configurar permissões customizadas? <a className="text-[#FF5722] font-bold hover:underline" href="#">Contate o suporte</a>.
                </span>
              </div>
              <div className="flex items-center space-x-6">
                <button 
                  onClick={() => fetchData()}
                  className="px-8 py-3 text-slate-500 font-bold hover:text-slate-900 transition-colors"
                >
                  Descartar Alterações
                </button>
                <button 
                  onClick={handleSavePlanos}
                  className="bg-[#FF5722] text-white px-10 py-4 rounded-2xl font-black flex items-center space-x-3 shadow-2xl shadow-orange-500/20 transform transition-all hover:scale-105 active:scale-95"
                >
                  <Save className="w-5 h-5" />
                  <span>Salvar Todos os Acessos</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'clientes' && (
          <div className="flex flex-col gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border-l-8 border-[#FF5722] flex items-start space-x-5">
              <div className="bg-orange-50 p-4 rounded-xl text-[#FF5722]">
                <User className="w-10 h-10" />
              </div>
              <div>
                <h3 className="font-manrope font-extrabold text-xl text-slate-900">Acesso por Cliente Individual</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">Defina permissões específicas para clientes selecionados, sobrescrevendo as configurações do plano padrão.</p>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-6">
              {/* Left Column: Client List */}
              <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Buscar cliente pelo nome..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none shadow-sm"
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                  <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      CLIENTES ({filteredEmpresas.length})
                    </span>
                  </div>
                  <div className="max-h-[600px] overflow-y-auto">
                    {filteredEmpresas.length > 0 ? (
                      filteredEmpresas.map(empresa => {
                        const isSelected = selectedEmpresaId === empresa.id;
                        const plano = planos.find(p => p.id === empresa.plano_id);
                        return (
                          <button
                            key={empresa.id}
                            onClick={() => setSelectedEmpresaId(empresa.id)}
                            className={`w-full px-6 py-5 text-left transition-all border-b border-slate-50 last:border-0 flex items-center justify-between group ${
                              isSelected ? 'bg-orange-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex flex-col gap-1">
                              <span className={`text-base font-bold ${isSelected ? 'text-orange-600' : 'text-slate-700'}`}>
                                {empresa.nome_fantasia || empresa.razao_social}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">
                                Plano: {plano?.nome || 'N/A'}
                              </span>
                            </div>
                            {isSelected && <CheckCircle2 className="w-5 h-5 text-orange-500" />}
                          </button>
                        );
                      })
                    ) : (
                      <div className="p-12 text-center text-slate-400 text-sm italic">
                        Nenhum cliente encontrado.
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Module Grid */}
              <div className="col-span-12 lg:col-span-8">
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden min-h-[500px]">
                  <div className="px-8 py-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-50/50 gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">Atribuir Acessos</h3>
                      <p className="text-sm text-slate-500">
                        {selectedEmpresaId 
                          ? `Configure os módulos liberados para ${selectedEmpresa?.nome_fantasia || selectedEmpresa?.razao_social}`
                          : 'Selecione um cliente ao lado para configurar seus acessos.'}
                      </p>
                    </div>
                    {selectedEmpresaId && (
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-sm">
                          <span className="text-xs font-bold text-slate-400 uppercase">Plano:</span>
                          <select 
                            value={selectedEmpresa?.plano_id}
                            onChange={(e) => handleUpdateEmpresaPlano(selectedEmpresaId, Number(e.target.value))}
                            className="text-sm font-bold text-slate-700 bg-transparent border-none focus:ring-0 cursor-pointer"
                          >
                            {planos.map(p => (
                              <option key={p.id} value={p.id}>{p.nome}</option>
                            ))}
                          </select>
                        </div>
                        {selectedEmpresa?.modulos_personalizados && (
                          <button 
                            onClick={() => handleResetCliente(selectedEmpresaId)}
                            className="text-slate-500 px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-100 transition-colors flex items-center gap-2"
                          >
                            <X className="w-4 h-4" />
                            Restaurar Padrão
                          </button>
                        )}
                        <button 
                          onClick={handleSaveCliente}
                          className="bg-orange-500 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 text-sm font-bold hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/20"
                        >
                          <Save className="w-4 h-4" />
                          Salvar
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="p-0">
                    {selectedEmpresaId ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-100">
                              <th className="px-8 py-4 font-manrope font-bold text-slate-900">Módulo</th>
                              <th className="px-8 py-4 font-manrope font-bold text-center">Padrão do Plano</th>
                              <th className="px-8 py-4 font-manrope font-bold text-center">Acesso Liberado</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                            {TODOS_MODULOS.map(modulo => {
                              const planHasModule = selectedEmpresaPlano?.modulos.includes(modulo);
                              const isChecked = selectedEmpresaModulos.includes(modulo);
                              const Icon = MODULO_ICONS[modulo] || Shield;
                              return (
                                <tr key={modulo} className="hover:bg-slate-50 transition-colors group">
                                  <td className="px-8 py-4">
                                    <div className="flex items-center space-x-4">
                                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isChecked ? 'bg-orange-50 text-orange-500' : 'bg-slate-50 text-slate-400'}`}>
                                        <Icon className="w-5 h-5" />
                                      </div>
                                      <span className="font-inter font-bold text-slate-700">{modulo}</span>
                                    </div>
                                  </td>
                                  <td className="px-8 py-4 text-center">
                                    <div className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${planHasModule ? 'text-green-500 bg-green-50' : 'text-slate-300 bg-slate-50'}`}>
                                      {planHasModule ? <CheckCircle2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                                    </div>
                                  </td>
                                  <td className="px-8 py-4 text-center">
                                    <button
                                      onClick={() => handleToggleModuloCliente(selectedEmpresaId, modulo)}
                                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all mx-auto ${
                                        isChecked 
                                          ? 'bg-orange-500 border-orange-500 text-white' 
                                          : 'bg-white border-slate-200 text-transparent'
                                      }`}
                                    >
                                      <CheckCircle2 className="w-5 h-5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full py-32 text-slate-400 gap-4">
                        <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center">
                          <User className="w-10 h-10 opacity-20" />
                        </div>
                        <p className="text-lg font-medium italic">Selecione um cliente na lista à esquerda para gerenciar suas permissões.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
