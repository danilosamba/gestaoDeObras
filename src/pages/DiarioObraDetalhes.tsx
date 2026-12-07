import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, FileText, Printer, Trash2, X, CheckSquare, Square, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';
import { cleanData } from '../lib/utils';

const MAO_DE_OBRA_ROLES = [
  'Engenheiro Civil',
  'Arquiteto',
  'Encarregado',
  'Mestre de Obras',
  'Contra Mestre',
  'Pedreiro',
  'Servente',
  'Carpinteiro',
  'Armador',
  'Eletricista',
  'Encanador',
  'Pintor'
];

const getImageDimensions = (src: string): Promise<{ width: number, height: number }> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = src;
  });
};

export default function DiarioObraDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Diário de Obra') === 'Total';

  const [diarios, setDiarios] = useState<any[]>([]);
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState<any>({});
  const [obra, setObra] = useState<any>({});
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [repetirEquipe, setRepetirEquipe] = useState(true);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [isBatchPrintModalOpen, setIsBatchPrintModalOpen] = useState(false);
  const [selectedDiarios, setSelectedDiarios] = useState<number[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const getTodayFormatted = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [novaData, setNovaData] = useState(getTodayFormatted());
  
  // Current form state
  const [formData, setFormData] = useState<any>({});

  const fetchDiarios = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/diarios/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resEmpresa = await fetch('/api/empresa', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (resEmpresa.ok) {
        const empresaData = await resEmpresa.json();
        setEmpresa(cleanData(empresaData));
      }
      if (resObra.ok) {
        const obraData = await resObra.json();
        setObra(cleanData(obraData));
      }

      if (res.ok) {
        const data = await res.json();
        setDiarios(data);
        if (data.length > 0 && !activeTabId) {
          setActiveTabId(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar diários');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiarios();
  }, [obraId]);

  useEffect(() => {
    if (activeTabId && diarios.length > 0) {
      const diario = diarios.find(d => d.id === activeTabId);
      if (diario) {
        let maoDeObra = {};
        try {
          maoDeObra = typeof diario.mao_de_obra === 'string' ? JSON.parse(diario.mao_de_obra || '{}') : (diario.mao_de_obra || {});
        } catch (e) {}

        setFormData({
          condicao_climatica: diario.condicao_climatica || 'BOM',
          clima_manha: diario.clima_manha || 'OPERACIONAL',
          clima_tarde: diario.clima_tarde || 'OPERACIONAL',
          mao_de_obra: maoDeObra,
          descricao_servicos: diario.descricao_servicos || '',
          entrega_materiais: diario.entrega_materiais || '',
          ocorrencias: diario.ocorrencias || '',
          observacoes_fiscalizacao: diario.observacoes_fiscalizacao || ''
        });
      }
    }
  }, [activeTabId, diarios]);

  const handleMaoDeObraChange = (role: string, value: string) => {
    setFormData((prev: any) => ({
      ...prev,
      mao_de_obra: {
        ...prev.mao_de_obra,
        [role]: value
      }
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!activeTabId) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/diarios/${activeTabId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        toast.success('Diário salvo com sucesso!');
        fetchDiarios();
      } else {
        toast.error('Erro ao salvar diário');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar diário');
    } finally {
      setSaving(false);
    }
  };

  const handleNewTab = () => {
    setIsModalOpen(true);
  };

  const handleCreateTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaData) return;

    // Verificar localmente se já existe a data
    const dataExiste = diarios.some(d => d.data === novaData);
    if (dataExiste) {
      setIsDuplicateModalOpen(true);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      
      // Get team from last diary if requested
      let lastTeam = {};
      if (repetirEquipe && diarios.length > 0) {
        lastTeam = typeof diarios[0].mao_de_obra === 'string' 
          ? JSON.parse(diarios[0].mao_de_obra || '{}') 
          : (diarios[0].mao_de_obra || {});
      }

      const res = await fetch('/api/diarios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          obra_id: obraId,
          data: novaData,
          clima_manha: 'OPERACIONAL',
          clima_tarde: 'OPERACIONAL',
          mao_de_obra: lastTeam,
          descricao_servicos: '',
          entrega_materiais: '',
          ocorrencias: '',
          observacoes_fiscalizacao: ''
        })
      });

      if (res.ok) {
        const data = await res.json();
        await fetchDiarios();
        setActiveTabId(Number(data.id));
        setIsModalOpen(false);
        toast.success('Nova guia criada!');
      } else if (res.status === 409) {
        setIsDuplicateModalOpen(true);
      } else {
        toast.error('Erro ao criar nova guia');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar nova guia');
    }
  };

  const handleDeleteTab = async () => {
    if (deleteConfirmText.toLowerCase() !== 'confirmar' || !activeTabId) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/diarios/${activeTabId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setIsDeleteModalOpen(false);
        setDeleteConfirmText('');
        toast.success('Diário excluído com sucesso!');
        
        // Remove the deleted tab from state to avoid fetching again immediately
        const remainingDiarios = diarios.filter(d => d.id !== activeTabId);
        setDiarios(remainingDiarios);
        
        if (remainingDiarios.length > 0) {
          setActiveTabId(remainingDiarios[remainingDiarios.length - 1].id);
        } else {
          // If no more tabs, go back to list
          navigate('/diario');
        }
      } else {
        toast.error('Erro ao excluir diário');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir diário');
    }
  };

  const activeDiario = diarios.find(d => d.id === activeTabId);

  const calculateTotalMaoDeObra = () => {
    if (!formData.mao_de_obra) return 0;
    return Object.values(formData.mao_de_obra).reduce((acc: number, val: any) => acc + (parseInt(val) || 0), 0);
  };

  const handlePrint = () => {
    if (activeDiario) {
      window.open(`/diario-print/${obraId}/${activeDiario.id}`, '_blank');
    }
  };

  const handleBatchPrint = () => {
    if (selectedDiarios.length === 0) {
      toast.error('Selecione pelo menos um diário');
      return;
    }
    window.open(`/diario-print-lote/${obraId}?ids=${selectedDiarios.join(',')}`, '_blank');
    setIsBatchPrintModalOpen(false);
  };

  const toggleDiarioSelection = (id: number) => {
    setSelectedDiarios(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedDiarios.length === diarios.length) {
      setSelectedDiarios([]);
    } else {
      setSelectedDiarios(diarios.map(d => d.id));
    }
  };

  const filteredDiarios = diarios.filter(diario => {
    const [ano, mes, dia] = diario.data.split('-').map(Number);
    const dataFormatada = new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
    return dataFormatada.includes(searchTerm) || diario.data.includes(searchTerm);
  });

  const groupedDiarios = filteredDiarios.reduce((acc: any, diario: any) => {
    const [year, month] = diario.data.split('-');
    const monthYear = `${month}/${year}`;
    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }
    acc[monthYear].push(diario);
    return acc;
  }, {});

  // Ordenar meses (decrescente) e dias dentro dos meses (decrescente)
  const sortedMonths = Object.keys(groupedDiarios).sort((a, b) => {
    const [mA, yA] = a.split('/').map(Number);
    const [mB, yB] = b.split('/').map(Number);
    if (yA !== yB) return yB - yA;
    return mB - mA;
  });

  sortedMonths.forEach(month => {
    groupedDiarios[month].sort((a: any, b: any) => b.data.localeCompare(a.data));
  });

  if (loading || permissionsLoading) return <div className="p-4 sm:p-8 text-center text-slate-500">Carregando diários...</div>;

  return (
    <div className="p-4 sm:p-8 flex flex-col gap-4 sm:gap-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/diario')}
            className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors shrink-0"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500" />
              Diários de Obra
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              {obra.nome || 'Carregando...'}
            </p>
          </div>
        </div>
        
        {activeDiario && (
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            {canEdit && (
              <button 
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex-1 sm:flex-none justify-center items-center gap-2 px-3 sm:px-4 py-2 bg-red-50 text-red-600 rounded-lg text-xs sm:text-sm font-bold hover:bg-red-100 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Excluir Dia</span>
              </button>
            )}
            <button 
              onClick={handlePrint}
              className="flex-1 sm:flex-none justify-center items-center gap-2 px-3 sm:px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-200 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
            <button 
              onClick={() => {
                setSelectedDiarios([]);
                setIsBatchPrintModalOpen(true);
              }}
              className="flex-1 sm:flex-none justify-center items-center gap-2 px-3 sm:px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-200 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Imprimir em Lote</span>
            </button>
            {canEdit && (
              <button 
                onClick={handleSave}
                disabled={saving}
                className="flex-1 sm:flex-none justify-center items-center gap-2 px-4 sm:px-6 py-2 bg-orange-500 text-white rounded-lg text-xs sm:text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-70"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col md:flex-row h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)] relative">
        
        {/* Sidebar Toggle Button (Desktop) */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          title={isSidebarOpen ? "Recolher menu" : "Expandir menu"}
          className={`hidden md:flex absolute top-1/2 -translate-y-1/2 z-20 w-6 h-12 border rounded-full items-center justify-center transition-all hover:scale-110 group ${
            isSidebarOpen
              ? 'bg-white border-slate-200 text-slate-400 hover:text-orange-500 shadow-sm'
              : 'bg-orange-500 border-orange-600 text-white shadow-md'
          }`}
          style={{
            left: isSidebarOpen ? '244px' : '4px'
          } as any}
        >
          {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {/* Navigation Sidebar */}
        <div
          className={`w-full border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50 flex flex-col transition-all duration-300 ease-in-out ${
            isSidebarOpen ? 'md:w-64 opacity-100' : 'md:w-0 md:opacity-0'
          } h-48 md:h-auto overflow-hidden`}
        >
          <div className="p-4 border-b border-slate-200 bg-white sticky top-0 z-10 space-y-3">
            {canEdit && (
              <button
                onClick={handleNewTab}
                className="w-full py-2.5 px-4 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Nova Guia
              </button>
            )}
            <div className="relative">
              <input
                type="text"
                placeholder="Pesquisar data..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 bg-slate-100 border-none rounded-lg text-xs focus:ring-1 focus:ring-orange-500 outline-none"
              />
              <X
                className={`w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer hover:text-slate-600 transition-colors ${!searchTerm && 'hidden'}`}
                onClick={() => setSearchTerm('')}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-hide p-2 space-y-4 min-w-[256px]">
            {sortedMonths.map(month => (
              <div key={month} className="space-y-1">
                <h4 className="px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">{month}</h4>
                <div className="space-y-0.5">
                  {groupedDiarios[month].map((diario: any) => (
                    <button
                      key={diario.id}
                      onClick={() => setActiveTabId(diario.id)}
                      className={`w-full px-3 py-2 text-left text-xs sm:text-sm font-bold rounded-lg transition-all ${
                        activeTabId === diario.id
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white hover:text-orange-600'
                      }`}
                    >
                      {(() => {
                        const [ano, mes, dia] = diario.data.split('-').map(Number);
                        return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
                      })()}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeDiario ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="max-w-5xl mx-auto space-y-8">
              
              {/* Situação da Obra */}
              <section className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider">Situação da Obra</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Clima</label>
                    <select 
                      name="condicao_climatica"
                      value={formData.condicao_climatica}
                      disabled={!canEdit}
                      onChange={handleChange}
                      className={`w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                    >
                      <option value="BOM">Bom</option>
                      <option value="CHUVOSO">Chuvoso</option>
                      <option value="INSTÁVEL">Instável</option>
                      <option value="NUBLADO">Nublado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Manhã</label>
                    <select 
                      name="clima_manha"
                      value={formData.clima_manha}
                      disabled={!canEdit}
                      onChange={handleChange}
                      className={`w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                    >
                      <option value="OPERACIONAL">Operacional</option>
                      <option value="NÃO OPERACIONAL">Não Operacional</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Tarde</label>
                    <select 
                      name="clima_tarde"
                      value={formData.clima_tarde}
                      disabled={!canEdit}
                      onChange={handleChange}
                      className={`w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                    >
                      <option value="OPERACIONAL">Operacional</option>
                      <option value="NÃO OPERACIONAL">Não Operacional</option>
                    </select>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Mão de Obra */}
                <section className="lg:col-span-1 bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Mão de Obra</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {MAO_DE_OBRA_ROLES.map(role => (
                      <div key={role} className="flex items-center justify-between">
                        <label className="text-sm text-slate-600">{role}</label>
                        <input 
                          type="number" 
                          min="0"
                          disabled={!canEdit}
                          value={formData.mao_de_obra?.[role] || ''}
                          onChange={(e) => handleMaoDeObraChange(role, e.target.value)}
                          onWheel={(e) => (e.target as HTMLInputElement).blur()}
                          className={`w-20 px-3 py-1.5 text-right border border-slate-300 rounded-md focus:ring-2 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                        />
                      </div>
                    ))}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-bold text-slate-800">
                      <span>TOTAL</span>
                      <span className="px-3 py-1.5 bg-slate-100 rounded-md w-20 text-right">{String(calculateTotalMaoDeObra())}</span>
                    </div>
                  </div>
                </section>

                {/* Text Areas */}
                <div className="lg:col-span-2 space-y-6">
                  <section>
                    <label className="block text-sm font-bold text-slate-800 mb-2 uppercase tracking-wider">Descrição dos Serviços</label>
                    <textarea 
                      name="descricao_servicos"
                      value={formData.descricao_servicos}
                      disabled={!canEdit}
                      onChange={handleChange}
                      rows={6}
                      className={`w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                      placeholder="Descreva os serviços executados no dia..."
                    />
                  </section>

                  <section>
                    <label className="block text-sm font-bold text-slate-800 mb-2 uppercase tracking-wider">Entrega de Materiais</label>
                    <textarea 
                      name="entrega_materiais"
                      value={formData.entrega_materiais}
                      disabled={!canEdit}
                      onChange={handleChange}
                      rows={3}
                      className={`w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                      placeholder="Registre os materiais entregues..."
                    />
                  </section>

                  <section>
                    <label className="block text-sm font-bold text-slate-800 mb-2 uppercase tracking-wider">Ocorrências</label>
                    <textarea 
                      name="ocorrencias"
                      value={formData.ocorrencias}
                      disabled={!canEdit}
                      onChange={handleChange}
                      rows={3}
                      className={`w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                      placeholder="Registre acidentes, atrasos, visitas, etc..."
                    />
                  </section>

                  <section>
                    <label className="block text-sm font-bold text-slate-800 mb-2 uppercase tracking-wider">Observações e Recomendações da Fiscalização</label>
                    <textarea 
                      name="observacoes_fiscalizacao"
                      value={formData.observacoes_fiscalizacao}
                      disabled={!canEdit}
                      onChange={handleChange}
                      rows={3}
                      className={`w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                      placeholder="Observações do fiscal da obra..."
                    />
                  </section>
                </div>
              </div>

            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            Nenhum diário selecionado. Clique em "Nova Guia" para criar um.
          </div>
        )}
      </div>

      {/* Modal Novo Dia */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Adicionar Novo Dia</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateTab} className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-1">Data *</label>
                <input 
                  type="date" 
                  value={novaData}
                  onChange={(e) => setNovaData(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>

              <div className="flex items-center justify-between py-2 mb-6 border-t border-slate-100 pt-4">
                <label htmlFor="repetir" className="text-sm text-slate-500 font-medium cursor-pointer italic">
                  Repetir equipe do diário anterior?
                </label>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    id="repetir"
                    type="checkbox"
                    checked={repetirEquipe}
                    onChange={(e) => setRepetirEquipe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500"></div>
                </label>
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Guia Já Existe */}
      {isDuplicateModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden text-center p-8">
            <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Guia já existe</h3>
            <p className="text-slate-600 mb-6">
              Já existe um diário de obra registrado para a data selecionada. Por favor, escolha outra data ou edite a guia existente.
            </p>
            <button
              onClick={() => setIsDuplicateModalOpen(false)}
              className="w-full py-3 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-900 transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {/* Modal Imprimir em Lote */}
      {isBatchPrintModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Imprimir Diários em Lote</h3>
              <button onClick={() => setIsBatchPrintModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <button
                  onClick={toggleSelectAll}
                  className="text-sm font-medium text-orange-600 hover:text-orange-700 flex items-center gap-2"
                >
                  {selectedDiarios.length === diarios.length ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                  {selectedDiarios.length === diarios.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </button>
                <span className="text-xs text-slate-500 font-medium">
                  {selectedDiarios.length} selecionado(s)
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 mb-6 pr-2">
                {diarios.map(diario => (
                  <label
                    key={diario.id}
                    className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDiarios.includes(diario.id)}
                      onChange={() => toggleDiarioSelection(diario.id)}
                      className="w-4 h-4 text-orange-500 border-slate-300 rounded focus:ring-orange-500"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-700">
                        {(() => {
                          const [ano, mes, dia] = diario.data.split('-').map(Number);
                          return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
                        })()}
                      </p>
                    </div>
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsBatchPrintModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleBatchPrint}
                  disabled={selectedDiarios.length === 0}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Imprimir Selecionados
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Excluir Dia */}
      {isDeleteModalOpen && activeDiario && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                Excluir Dia
              </h3>
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmText('');
                }} 
                className="text-red-400 hover:text-red-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                Tem certeza que deseja excluir o diário do dia <strong>{new Date(activeDiario.data).toLocaleDateString('pt-BR')}</strong>? Esta ação não pode ser desfeita.
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Digite <span className="font-bold text-red-600">confirmar</span> para excluir:
                </label>
                <input 
                  type="text" 
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                  placeholder="confirmar"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeleteConfirmText('');
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={handleDeleteTab}
                  disabled={deleteConfirmText.toLowerCase() !== 'confirmar'}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Excluir Dia
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
