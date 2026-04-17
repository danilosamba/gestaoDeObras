import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Truck, MapPin, User, Settings, Edit, Trash2, X, Save, ArrowRightLeft, Building2, Printer, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

export default function Equipamentos() {
  const [equipamentos, setEquipamentos] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'todos' | 'por_obra'>('todos');
  const [selectedObraId, setSelectedObraId] = useState<number | null>(null);
  const [equipmentSearchTerm, setEquipmentSearchTerm] = useState('');
  const [obraSearchTerm, setObraSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMovimentarModalOpen, setIsMovimentarModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'Máquina',
    patrimonio: '',
    status: 'Disponível',
    obra_id: '',
    responsavel_id: '',
    data_alocacao: new Date().toISOString().split('T')[0]
  });

  const [isAlocacaoModalOpen, setIsAlocacaoModalOpen] = useState(false);
  const [selectedAlocacaoObraId, setSelectedAlocacaoObraId] = useState('');
  const [dataAlocacaoLote, setDataAlocacaoLote] = useState(new Date().toISOString().split('T')[0]);
  const [isSelectingEquipamentos, setIsSelectingEquipamentos] = useState(false);
  const [selectedEquipamentos, setSelectedEquipamentos] = useState<number[]>([]);
  
  const [isConfirmTransferModalOpen, setIsConfirmTransferModalOpen] = useState(false);
  const [migratingEquipamentos, setMigratingEquipamentos] = useState<any[]>([]);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [idToDelete, setIdToDelete] = useState<number | null>(null);

  const [showReminder, setShowReminder] = useState(false);
  const [reminderObraId, setReminderObraId] = useState<number | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resEquipamentos, resObras, resUsuarios, resEmpresa] = await Promise.all([
        fetch('/api/equipamentos', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (resEquipamentos.ok) setEquipamentos(await resEquipamentos.json());
      if (resObras.ok) setObras(await resObras.json());
      if (resUsuarios.ok) setUsuarios(await resUsuarios.json());
      if (resEmpresa.ok) {
        const data = await resEmpresa.json();
        setEmpresa(cleanData(data));
      }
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

  const handleOpenAlocacao = () => {
    setSelectedAlocacaoObraId('');
    setDataAlocacaoLote(new Date().toISOString().split('T')[0]);
    setIsSelectingEquipamentos(false);
    setSelectedEquipamentos([]);
    setIsAlocacaoModalOpen(true);
  };

  const handleSelectAlocacaoObra = () => {
    if (!selectedAlocacaoObraId) {
      toast.error('Selecione uma obra');
      return;
    }
    const alreadyInObra = equipamentos.filter(e => e.obra_id === Number(selectedAlocacaoObraId)).map(e => e.id);
    setSelectedEquipamentos(alreadyInObra);
    setIsSelectingEquipamentos(true);
  };

  const toggleEquipamento = (id: number) => {
    setSelectedEquipamentos(prev => 
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  const handleSaveAlocacao = () => {
    const destinationObraId = Number(selectedAlocacaoObraId);
    
    const migrating = selectedEquipamentos.map(id => {
      const eq = equipamentos.find(e => Number(e.id) === id);
      return eq;
    }).filter(eq => eq && eq.obra_id && eq.obra_id !== destinationObraId);

    if (migrating.length > 0) {
      setMigratingEquipamentos(migrating);
      setIsConfirmTransferModalOpen(true);
    } else {
      executeAlocacao();
    }
  };

  const executeAlocacao = async () => {
    try {
      const token = localStorage.getItem('token');
      const destinationObraId = Number(selectedAlocacaoObraId);
      
      const originallyInObra = equipamentos.filter(e => e.obra_id === destinationObraId).map(e => Number(e.id));
      const toRemove = originallyInObra.filter(id => !selectedEquipamentos.includes(id));
      const toAdd = selectedEquipamentos.filter(id => !originallyInObra.includes(id));
      
      const updates = [];
      
      for (const id of toAdd) {
        const eq = equipamentos.find(e => Number(e.id) === id);
        if (eq) {
          updates.push(
            fetch(`/api/equipamentos/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ ...eq, obra_id: destinationObraId, data_alocacao: dataAlocacaoLote })
            })
          );
        }
      }
      
      for (const id of toRemove) {
        const eq = equipamentos.find(e => Number(e.id) === id);
        if (eq) {
          updates.push(
            fetch(`/api/equipamentos/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ ...eq, obra_id: null })
            })
          );
        }
      }

      await Promise.all(updates);
      
      toast.success('Alocação salva com sucesso!');
      setIsAlocacaoModalOpen(false);
      setIsConfirmTransferModalOpen(false);
      fetchData();
      
      setReminderObraId(destinationObraId);
      setShowReminder(true);
      setTimeout(() => setShowReminder(false), 10000);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar alocação');
    }
  };

  const getImageDimensions = (dataUrl: string): Promise<{width: number, height: number}> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.src = dataUrl;
    });
  };

  const printAlocacao = async (obraIdToPrint: number) => {
    const obra = obras.find((o: any) => o.id === obraIdToPrint);
    if (!obra) return;

    const eqs = equipamentos.filter((e: any) => e.obra_id === obraIdToPrint);
    
    if (eqs.length === 0) {
      toast.error('Nenhum equipamento alocado nesta obra');
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ALOCAÇÃO DE EQUIPAMENTOS', pageWidth / 2, 20, { align: 'center' });

    if (empresa.logo) {
      try {
        const startIdx = empresa.logo.indexOf("data:image/") + "data:image/".length;
        const endIdx = empresa.logo.indexOf(";base64");
        const format = (startIdx > 10 && endIdx > startIdx)
          ? empresa.logo.substring(startIdx, endIdx).toUpperCase()
          : 'PNG';
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'PNG';
        const dims = await getImageDimensions(empresa.logo);
        if (dims.width > 0 && dims.height > 0) {
          const maxWidth = 30;
          const maxHeight = 15;
          const ratio = Math.min(maxWidth / dims.width, maxHeight / dims.height);
          const w = dims.width * ratio;
          const h = dims.height * ratio;
          doc.addImage(empresa.logo, validFormat, 14, 10, w, h);
        }
      } catch (e) {}
    } else {
      doc.setFontSize(10);
      doc.text(empresa.nome_fantasia || 'Sua Empresa', 14, 20);
    }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    // Obra Info Box
    doc.rect(14, 30, pageWidth - 28, 34);
    
    doc.setFont('helvetica', 'bold');
    doc.text('OBRA:', 16, 35);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.nome || '', 16, 40);
    
    doc.setFont('helvetica', 'bold');
    doc.text('ENDEREÇO:', 100, 35);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.endereco || '', 100, 40);
    
    doc.line(14, 43, pageWidth - 14, 43);
    
    doc.setFont('helvetica', 'bold');
    doc.text('CONTRATADA:', 16, 48);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.contratante || '', 16, 53);
    
    doc.line(14, 56, pageWidth - 14, 56);
    
    doc.setFont('helvetica', 'bold');
    doc.text('DATA DA GERAÇÃO:', 16, 61);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR'), 55, 61);

    autoTable(doc, {
      startY: 70,
      head: [['EQUIPAMENTO', 'TIPO', 'PATRIMÔNIO', 'STATUS', 'DATA ALOCAÇÃO']],
      body: eqs.map((e: any) => [
        e.nome, 
        e.tipo || '-', 
        e.patrimonio || '-', 
        e.status || '-',
        e.data_alocacao ? new Date(e.data_alocacao).toLocaleDateString('pt-BR') : '-'
      ]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    const finalY = (doc as any).lastAutoTable.finalY || 70;
    
    if (finalY + 40 > doc.internal.pageSize.height) {
      doc.addPage();
    }
    
    doc.setFont('helvetica', 'bold');
    doc.text('ASSINATURA DO RESPONSÁVEL:', 14, finalY + 30);
    doc.line(14, finalY + 45, 100, finalY + 45);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('NOME E ASSINATURA', 14, finalY + 50);

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const handleOpenModal = (equipamento?: any) => {
    if (equipamento) {
      setEditingId(equipamento.id);
      setFormData({
        nome: equipamento.nome || '',
        tipo: equipamento.tipo || 'Máquina',
        patrimonio: equipamento.patrimonio || '',
        status: equipamento.status || 'Disponível',
        obra_id: equipamento.obra_id?.toString() || '',
        responsavel_id: equipamento.responsavel_id?.toString() || '',
        data_alocacao: equipamento.data_alocacao || new Date().toISOString().split('T')[0]
      });
    } else {
      setEditingId(null);
      setFormData({
        nome: '',
        tipo: 'Máquina',
        patrimonio: '',
        status: 'Disponível',
        obra_id: '',
        responsavel_id: '',
        data_alocacao: new Date().toISOString().split('T')[0]
      });
    }
    setIsModalOpen(true);
  };

  const handleOpenMovimentarModal = (equipamento: any) => {
    setEditingId(equipamento.id);
    setFormData({
      nome: equipamento.nome || '',
      tipo: equipamento.tipo || 'Máquina',
      patrimonio: equipamento.patrimonio || '',
      status: equipamento.status || 'Disponível',
      obra_id: equipamento.obra_id?.toString() || '',
      responsavel_id: equipamento.responsavel_id?.toString() || '',
      data_alocacao: new Date().toISOString().split('T')[0]
    });
    setIsMovimentarModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/equipamentos/${editingId}` : '/api/equipamentos';
      const method = editingId ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        obra_id: formData.obra_id ? Number(formData.obra_id) : null,
        responsavel_id: formData.responsavel_id ? Number(formData.responsavel_id) : null
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsModalOpen(false);
        setIsMovimentarModalOpen(false);
        toast.success(editingId ? 'Equipamento atualizado com sucesso!' : 'Equipamento cadastrado com sucesso!');
        fetchData();
        
        if (payload.obra_id) {
          setReminderObraId(payload.obra_id);
          setShowReminder(true);
          setTimeout(() => setShowReminder(false), 10000);
        }
      } else {
        toast.error('Erro ao salvar equipamento');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar equipamento');
    }
  };

  const handleDelete = (id: number) => {
    setIdToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!idToDelete) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/equipamentos/${idToDelete}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Equipamento excluído com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir equipamento');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir equipamento');
    } finally {
      setIsDeleteModalOpen(false);
      setIdToDelete(null);
    }
  };

  const obrasComEquipamentos = obras.filter((obra: any) => 
    equipamentos.some((eq: any) => eq.obra_id === obra.id)
  );
  
  const equipamentosSede = equipamentos.filter((eq: any) => !eq.obra_id);

  const renderEquipamentosTable = (equipamentosList: any[]) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Equipamento</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Patrimônio</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Responsável</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {loading ? (
            <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
          ) : equipamentosList.length === 0 ? (
            <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhum equipamento encontrado.</td></tr>
          ) : (
            equipamentosList.map((eq: any) => (
              <tr key={eq.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-bold text-gray-900">{eq.nome}</div>
                      <div className="text-xs text-gray-500">{eq.tipo}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">{eq.patrimonio}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="w-4 h-4 mr-1 text-slate-400" />
                    {eq.obra_nome || 'Sede / Almoxarifado'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="w-4 h-4 mr-1 text-slate-400" />
                    {usuarios.find((u: any) => u.id === eq.responsavel_id)?.nome || eq.responsavel_nome || '-'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    eq.status === 'Em Uso' ? 'bg-blue-100 text-blue-800' :
                    eq.status === 'Disponível' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {eq.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end gap-3 text-gray-400">
                    <button onClick={() => handleOpenMovimentarModal(eq)} className="hover:text-orange-500" title="Movimentar"><ArrowRightLeft className="w-5 h-5" /></button>
                    <button onClick={() => handleOpenModal(eq)} className="hover:text-blue-500" title="Editar"><Edit className="w-5 h-5" /></button>
                    <button onClick={() => handleDelete(eq.id)} className="hover:text-red-500" title="Excluir"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-2xl font-bold text-gray-800">Gestão de Equipamentos</h2>
        <div className="flex gap-4">
          <button 
            onClick={() => handleOpenAlocacao()}
            className="bg-white border border-gray-200 text-gray-700 px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            <Building2 className="w-5 h-5" />
            Nova Alocação
          </button>
          <button 
            onClick={() => handleOpenModal()}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Equipamento
          </button>
        </div>
      </div>

      <div className="flex border-b border-gray-200 mb-4">
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'todos'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          onClick={() => {
            setActiveTab('todos');
            setEquipmentSearchTerm('');
          }}
        >
          Todos os Equipamentos
        </button>
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'por_obra'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          onClick={() => {
            setActiveTab('por_obra');
            setSelectedObraId(null);
            setObraSearchTerm('');
          }}
        >
          Por Obra
        </button>
      </div>

      {activeTab === 'todos' && (
        <>
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-2 w-full max-w-md">
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nome ou patrimônio..."
                  value={equipmentSearchTerm}
                  onChange={(e) => setEquipmentSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>
          </div>
          {renderEquipamentosTable(
            equipamentos.filter((eq: any) => 
              eq.nome.toLowerCase().includes(equipmentSearchTerm.toLowerCase()) || 
              (eq.patrimonio && eq.patrimonio.toLowerCase().includes(equipmentSearchTerm.toLowerCase()))
            )
          )}
        </>
      )}

      {activeTab === 'por_obra' && (
        <div className="flex gap-6">
          <div className="w-1/4 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-fit">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-gray-700 mb-3">Obras com Equipamentos</h3>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar obra..."
                  value={obraSearchTerm}
                  onChange={(e) => setObraSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-100 overflow-y-auto max-h-[600px]">
              <button
                onClick={() => setSelectedObraId(null)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  selectedObraId === null ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                }`}
              >
                <Building2 className={`w-5 h-5 ${selectedObraId === null ? 'text-orange-500' : 'text-gray-400'}`} />
                <div>
                  <div className={`text-sm font-medium ${selectedObraId === null ? 'text-orange-700' : 'text-gray-700'}`}>Sede / Almoxarifado</div>
                  <div className="text-xs text-gray-500">{equipamentosSede.length} equipamentos</div>
                </div>
              </button>
              {obrasComEquipamentos
                .filter((obra: any) => obra.nome.toLowerCase().includes(obraSearchTerm.toLowerCase()))
                .map((obra: any) => {
                const count = equipamentos.filter((eq: any) => eq.obra_id === obra.id).length;
                const isSelected = selectedObraId === obra.id;
                return (
                  <button
                    key={obra.id}
                    onClick={() => setSelectedObraId(obra.id)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                      isSelected ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                    }`}
                  >
                    <Building2 className={`w-5 h-5 ${isSelected ? 'text-orange-500' : 'text-gray-400'}`} />
                    <div>
                      <div className={`text-sm font-medium ${isSelected ? 'text-orange-700' : 'text-gray-700'}`}>{obra.nome}</div>
                      <div className="text-xs text-gray-500">{count} equipamentos</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="w-3/4">
            {selectedObraId !== null && (
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => printAlocacao(selectedObraId)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-semibold"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Alocação
                </button>
              </div>
            )}
            {renderEquipamentosTable(
              selectedObraId === null 
                ? equipamentosSede 
                : equipamentos.filter((eq: any) => eq.obra_id === selectedObraId)
            )}
          </div>
        </div>
      )}

      {/* Modal Novo/Editar Equipamento */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? 'Editar Equipamento' : 'Novo Equipamento'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Equipamento *</label>
                  <input 
                    type="text" 
                    value={formData.nome}
                    onChange={e => setFormData({...formData, nome: e.target.value})}
                    required
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                  <select 
                    value={formData.tipo}
                    onChange={e => setFormData({...formData, tipo: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="Máquina">Máquina</option>
                    <option value="Ferramenta">Ferramenta</option>
                    <option value="Estrutura">Estrutura</option>
                    <option value="Veículo">Veículo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Patrimônio / Placa</label>
                  <input 
                    type="text" 
                    value={formData.patrimonio}
                    onChange={e => setFormData({...formData, patrimonio: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Obra / Localização</label>
                  <select 
                    value={formData.obra_id}
                    onChange={e => setFormData({...formData, obra_id: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Sede / Almoxarifado</option>
                    {obras.map((obra: any) => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Responsável</label>
                  <select 
                    value={formData.responsavel_id}
                    onChange={e => setFormData({...formData, responsavel_id: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Selecione um responsável...</option>
                    {usuarios.map((user: any) => (
                      <option key={user.id} value={user.id}>{user.nome}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data de Alocação</label>
                  <input 
                    type="date" 
                    value={formData.data_alocacao}
                    onChange={e => setFormData({...formData, data_alocacao: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                  <select 
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Em Uso">Em Uso</option>
                    <option value="Manutenção">Manutenção</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Movimentar Equipamento */}
      {isMovimentarModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                Movimentar Equipamento
              </h3>
              <button 
                onClick={() => setIsMovimentarModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="mb-4">
                <p className="text-sm text-gray-500">Equipamento</p>
                <p className="font-bold text-gray-800">{formData.nome} <span className="text-gray-400 font-normal text-sm">({formData.patrimonio})</span></p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nova Obra / Localização</label>
                <select 
                  value={formData.obra_id}
                  onChange={e => setFormData({...formData, obra_id: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="">Sede / Almoxarifado</option>
                  {obras.map((obra: any) => (
                    <option key={obra.id} value={obra.id}>{obra.nome}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Novo Responsável</label>
                <select 
                  value={formData.responsavel_id}
                  onChange={e => setFormData({...formData, responsavel_id: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="">Selecione um responsável...</option>
                  {usuarios.map((user: any) => (
                    <option key={user.id} value={user.id}>{user.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Data de Alocação</label>
                <input 
                  type="date" 
                  value={formData.data_alocacao}
                  onChange={e => setFormData({...formData, data_alocacao: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select 
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="Disponível">Disponível</option>
                  <option value="Em Uso">Em Uso</option>
                  <option value="Manutenção">Manutenção</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsMovimentarModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  Movimentar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Nova Alocação */}
      {isAlocacaoModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-orange-500" />
                Nova Alocação de Equipamentos
              </h3>
              <button 
                onClick={() => setIsAlocacaoModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 flex-1 overflow-y-auto">
              {!isSelectingEquipamentos ? (
                <div className="space-y-4">
                  <label className="block text-sm font-medium text-slate-700">Selecione a Obra de Destino</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {obras.map((obra: any) => (
                      <button
                        key={obra.id}
                        onClick={() => setSelectedAlocacaoObraId(obra.id.toString())}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          selectedAlocacaoObraId === obra.id.toString()
                            ? 'border-orange-500 bg-orange-50'
                            : 'border-slate-200 hover:border-orange-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold text-slate-800">{obra.nome}</div>
                        <div className="text-sm text-slate-500 mt-1">{obra.cidade} - {obra.estado}</div>
                      </button>
                    ))}
                  </div>
                  
                  <div className="mt-6">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Data de Alocação</label>
                    <input 
                      type="date" 
                      value={dataAlocacaoLote}
                      onChange={e => setDataAlocacaoLote(e.target.value)}
                      className="w-full max-w-md px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h4 className="font-bold text-slate-800">Selecione os Equipamentos</h4>
                      <p className="text-sm text-slate-500">
                        Destino: <span className="font-semibold text-orange-600">{obras.find((o: any) => o.id.toString() === selectedAlocacaoObraId)?.nome}</span>
                      </p>
                    </div>
                    <div className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-sm font-bold">
                      {selectedEquipamentos.length} selecionados
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-2">
                    {equipamentos.map((eq: any) => {
                      const isSelected = selectedEquipamentos.includes(eq.id);
                      const eqObra = obras.find((o: any) => o.id === eq.obra_id);
                      const isAllocatedElsewhere = eq.obra_id && eq.obra_id.toString() !== selectedAlocacaoObraId;
                      
                      return (
                        <button
                          key={eq.id}
                          onClick={() => toggleEquipamento(eq.id)}
                          className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                            isSelected
                              ? 'border-orange-500 bg-orange-50'
                              : 'border-slate-200 hover:border-orange-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-6 h-6 rounded border flex items-center justify-center ${
                              isSelected ? 'bg-orange-500 border-orange-500 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-4 h-4" />}
                            </div>
                            <div className="text-left">
                              <div className="font-semibold text-slate-800">{eq.nome} <span className="text-slate-400 font-normal text-sm">({eq.patrimonio})</span></div>
                              {isAllocatedElsewhere && (
                                <div className="text-xs text-red-500 font-medium mt-0.5">
                                  Atualmente em: {eqObra?.nome}
                                </div>
                              )}
                              {!isAllocatedElsewhere && eq.obra_id && (
                                <div className="text-xs text-green-600 font-medium mt-0.5">
                                  Já alocado nesta obra
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between">
              {isSelectingEquipamentos ? (
                <button 
                  onClick={() => setIsSelectingEquipamentos(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
                >
                  Voltar
                </button>
              ) : (
                <div></div>
              )}
              
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsAlocacaoModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancelar
                </button>
                {!isSelectingEquipamentos ? (
                  <button 
                    onClick={handleSelectAlocacaoObra}
                    className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                  >
                    Próximo
                  </button>
                ) : (
                  <button 
                    onClick={handleSaveAlocacao}
                    className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    Salvar Alocação
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmar Transferência */}
      {isConfirmTransferModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5" />
                Confirmar Transferência
              </h3>
              <button 
                onClick={() => setIsConfirmTransferModalOpen(false)}
                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                Os seguintes equipamentos já estão alocados em outras obras e serão transferidos para <span className="font-bold text-slate-800">{obras.find((o: any) => o.id.toString() === selectedAlocacaoObraId)?.nome}</span>:
              </p>
              
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 max-h-60 overflow-y-auto mb-6">
                <ul className="space-y-3">
                  {migratingEquipamentos.map(eq => {
                    const originObra = obras.find((o: any) => o.id === eq.obra_id);
                    return (
                      <li key={eq.id} className="flex flex-col text-sm">
                        <span className="font-bold text-slate-800">{eq.nome} <span className="font-normal text-slate-500">({eq.patrimonio})</span></span>
                        <span className="text-red-500 flex items-center gap-1 mt-0.5">
                          De: {originObra?.nome}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setIsConfirmTransferModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={executeAlocacao}
                  className="px-6 py-2 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors"
                >
                  Confirmar Transferência
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Equipamento"
        message="Tem certeza que deseja excluir este equipamento? Esta ação não poderá ser desfeita."
      />
      {/* Reminder Sidebar */}
      {showReminder && reminderObraId && (
        <div className="fixed right-4 top-24 w-80 bg-white rounded-xl shadow-2xl border-l-4 border-orange-500 p-4 z-50 animate-slide-in-right">
          <div className="flex justify-between items-start mb-2">
            <h4 className="font-bold text-slate-800 flex items-center gap-2">
              <Printer className="w-5 h-5 text-orange-500" />
              Lembrete de Impressão
            </h4>
            <button onClick={() => setShowReminder(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Não esqueça de imprimir o relatório de alocação para o responsável assinar.
          </p>
          <button
            onClick={() => {
              printAlocacao(reminderObraId);
              setShowReminder(false);
            }}
            className="w-full py-2 bg-orange-50 text-orange-600 font-bold rounded-lg hover:bg-orange-100 transition-colors"
          >
            Imprimir Relatório Agora
          </button>
        </div>
      )}
    </div>
  );
}
