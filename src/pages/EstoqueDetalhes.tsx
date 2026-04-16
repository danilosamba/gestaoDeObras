import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Package, Search, Plus, ArrowLeft, ArrowRight, Building2, AlertTriangle, TrendingUp, TrendingDown, History, BarChart3, FileText, Upload, Settings2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';

// Import sub-components (we'll create these next)
import DashboardTab from '../components/estoque/DashboardTab';
import CadastroProdutoTab from '../components/estoque/CadastroProdutoTab';
import ImportarNfTab from '../components/estoque/ImportarNfTab';
import ExpedicaoTab from '../components/estoque/ExpedicaoTab';
import AjusteEstoqueTab from '../components/estoque/AjusteEstoqueTab';
import ListagemMateriaisTab from '../components/estoque/ListagemMateriaisTab';
import HistoricoExpedicoesTab from '../components/estoque/HistoricoExpedicoesTab';

export default function EstoqueDetalhes() {
  const { obraId } = useParams<{ obraId: string }>();
  const navigate = useNavigate();
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Estoque') === 'Total';

  const [activeTab, setActiveTab] = useState('dashboard');
  const [obra, setObra] = useState<any>(null);
  const [estoque, setEstoque] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);

        const [obraRes, estoqueRes] = await Promise.all([
          fetch(`/api/obras/${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoques?obra_id=${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (obraRes.ok && estoqueRes.ok) {
          const obraData = await obraRes.json();
          const estoquesData = await estoqueRes.json();
          setObra(obraData);
          setEstoque(estoquesData[0]); // Assuming one estoque per obra
        } else {
          toast.error('Erro ao carregar dados da obra ou estoque');
          navigate('/estoque');
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    };

    if (obraId) {
      fetchData();
    }
  }, [obraId, navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (!estoque) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <Package className="w-16 h-16 text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-2">Estoque não encontrado</h2>
        <p className="text-slate-500 mb-6">Esta obra ainda não possui um estoque cadastrado.</p>
        <button
          onClick={() => navigate('/estoque')}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Visão Geral
        </button>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'listagem', label: 'Materiais', icon: Package },
    { id: 'cadastro', label: 'Cadastrar Produto', icon: Plus, adminOnly: true },
    { id: 'importar', label: 'Importar NF (XML)', icon: Upload, adminOnly: true },
    { id: 'expedicao', label: 'Expedição', icon: ArrowRight, adminOnly: true },
    { id: 'ajuste', label: 'Ajuste Manual', icon: Settings2, adminOnly: true },
    { id: 'historico', label: 'Histórico', icon: History },
  ].filter(tab => !tab.adminOnly || canEdit);

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-8 py-6 flex-shrink-0">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={() => navigate('/estoque')}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-800">Estoque: {obra?.nome}</h1>
                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-md">
                  Ativo
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-1">Gerenciamento de materiais e movimentações</p>
            </div>
          </div>

          <div className="flex overflow-x-auto hide-scrollbar gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'dashboard' && <DashboardTab estoqueId={estoque.id} obraId={Number(obraId)} />}
          {activeTab === 'cadastro' && <CadastroProdutoTab estoqueId={estoque.id} />}
          {activeTab === 'importar' && <ImportarNfTab estoqueId={estoque.id} obraId={Number(obraId)} />}
          {activeTab === 'expedicao' && <ExpedicaoTab estoqueId={estoque.id} obraId={Number(obraId)} />}
          {activeTab === 'ajuste' && <AjusteEstoqueTab estoqueId={estoque.id} />}
          {activeTab === 'listagem' && <ListagemMateriaisTab estoqueId={estoque.id} />}
          {activeTab === 'historico' && <HistoricoExpedicoesTab estoqueId={estoque.id} />}
        </div>
      </div>
    </div>
  );
}
