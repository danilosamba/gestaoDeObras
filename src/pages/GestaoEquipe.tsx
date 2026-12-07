import React, { useState, useEffect } from 'react';
import { Search, Filter, Plus, FileText, Printer, Building, Users as UsersIcon, X, Check, ArrowRightLeft, Building2, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import { maskCPF } from '../lib/masks';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function GestaoEquipe() {
  const [obras, setObras] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'todos' | 'por_obra'>('todos');
  const [selectedObraTabId, setSelectedObraTabId] = useState<number | null>(null);
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const [obraSearchTerm, setObraSearchTerm] = useState('');
  const [modalSearchTerm, setModalSearchTerm] = useState('');
  
  const [isAlocacaoModalOpen, setIsAlocacaoModalOpen] = useState(false);
  const [selectedObraId, setSelectedObraId] = useState('');
  const [isSelectingEmployees, setIsSelectingEmployees] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  
  const [isConfirmTransferModalOpen, setIsConfirmTransferModalOpen] = useState(false);
  const [migratingEmployees, setMigratingEmployees] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resObras, resUsuarios, resEmpresa] = await Promise.all([
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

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
    setSelectedObraId('');
    setIsSelectingEmployees(false);
    setSelectedEmployees([]);
    setModalSearchTerm('');
    setIsAlocacaoModalOpen(true);
  };

  const handleSelectObra = () => {
    if (!selectedObraId) {
      toast.error('Selecione uma obra');
      return;
    }
    // Pre-select employees already in this obra
    const alreadyInObra = usuarios.filter(u => u.obra_id === Number(selectedObraId)).map(u => u.id);
    setSelectedEmployees(alreadyInObra);
    setModalSearchTerm('');
    setIsSelectingEmployees(true);
  };

  const toggleEmployee = (id: number) => {
    setSelectedEmployees(prev => 
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  const handleSaveAlocacao = () => {
    const destinationObraId = Number(selectedObraId);
    
    // Find employees that are being transferred from another obra
    const migrating = selectedEmployees.map(id => {
      const user = usuarios.find(u => u.id === id);
      return user;
    }).filter(user => user && user.obra_id && user.obra_id !== destinationObraId);

    if (migrating.length > 0) {
      setMigratingEmployees(migrating);
      setIsConfirmTransferModalOpen(true);
    } else {
      executeAlocacao();
    }
  };

  const executeAlocacao = async () => {
    try {
      const token = localStorage.getItem('token');
      const destinationObraId = Number(selectedObraId);
      
      // We also need to remove employees that were unselected from this obra
      const originallyInObra = usuarios.filter(u => u.obra_id === destinationObraId).map(u => u.id);
      const toRemove = originallyInObra.filter(id => !selectedEmployees.includes(id));
      const toAdd = selectedEmployees.filter(id => !originallyInObra.includes(id));
      
      const updates = [];
      
      for (const id of toAdd) {
        const user = usuarios.find(u => u.id === id);
        if (user) {
          updates.push(
            fetch(`/api/usuarios/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ ...user, obra_id: destinationObraId })
            })
          );
        }
      }
      
      for (const id of toRemove) {
        const user = usuarios.find(u => u.id === id);
        if (user) {
          updates.push(
            fetch(`/api/usuarios/${id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ ...user, obra_id: null })
            })
          );
        }
      }

      await Promise.all(updates);
      
      toast.success('Alocação salva com sucesso!');
      setIsAlocacaoModalOpen(false);
      setIsConfirmTransferModalOpen(false);
      fetchData();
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

    const employees = usuarios.filter((u: any) => u.obra_id === obraIdToPrint);
    
    if (employees.length === 0) {
      toast.error('Nenhum funcionário alocado nesta obra');
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ALOCAÇÃO DE OBRA', pageWidth / 2, 20, { align: 'center' });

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
    doc.text('DATA DA ALOCAÇÃO:', 16, 61);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleDateString('pt-BR'), 55, 61);

    autoTable(doc, {
      startY: 70,
      head: [['NOME', 'CPF', 'CARGO/FUNÇÃO', 'SETOR']],
      body: employees.map((e: any) => [
        e.nome, 
        maskCPF(e.cpf || ''),
        e.funcao || '-', 
        e.setor || '-'
      ]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const printEPI = async (employee: any) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    const drawEPISection = async (isCompanyCopy: boolean, startY: number) => {
      // Header
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('FICHA DE CONTROLE DE EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL - EPI', pageWidth / 2, startY + 10, { align: 'center' });
      
      doc.setFontSize(9);
      doc.text(isCompanyCopy ? 'VIA DA EMPRESA' : 'VIA DO FUNCIONÁRIO', pageWidth / 2, startY + 15, { align: 'center' });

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
            const maxWidth = 25;
            const maxHeight = 12;
            const ratio = Math.min(maxWidth / dims.width, maxHeight / dims.height);
            const w = dims.width * ratio;
            const h = dims.height * ratio;
            doc.addImage(empresa.logo, validFormat, 14, startY + 5, w, h);
          }
        } catch (e) {}
      }

      // Company Info
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      const companyInfo = [
        empresa.razao_social || empresa.nome_fantasia || '',
        empresa.cnpj ? `CNPJ: ${empresa.cnpj}` : '',
        empresa.telefone ? `Tel: ${empresa.telefone}` : '',
        empresa.endereco || ''
      ].filter(Boolean).join(' | ');
      if (companyInfo) {
        doc.text(companyInfo, pageWidth / 2, startY + 19, { align: 'center' });
      }

      // Employee Info
      doc.rect(14, startY + 22, pageWidth - 28, 15);
      doc.setFont('helvetica', 'bold');
      doc.text('NOME DO FUNCIONÁRIO:', 16, startY + 27);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.nome || '', 60, startY + 27);

      doc.setFont('helvetica', 'bold');
      doc.text('CPF:', 140, startY + 27);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.cpf || '-', 150, startY + 27);

      doc.setFont('helvetica', 'bold');
      doc.text('FUNÇÃO:', 16, startY + 33);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.funcao || '', 35, startY + 33);

      doc.setFont('helvetica', 'bold');
      doc.text('DATA DE ADMISSÃO:', 100, startY + 33);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.data_admissao ? new Date(employee.data_admissao).toLocaleDateString('pt-BR') : '-', 140, startY + 33);

      // Legal Text
      doc.setFontSize(6);
      const legalText = `Declaro para os devidos fins que recebi da empresa ${empresa.razao_social || empresa.nome_fantasia || '___________________________'}, os Equipamentos de Proteção Individual (EPIs) abaixo relacionados, comprometendo-me a:
1. Usá-los apenas para a finalidade a que se destinam; 2. Responsabilizar-me por sua guarda e conservação; 3. Comunicar ao empregador qualquer alteração que os torne impróprios para uso; 4. Cumprir as determinações do empregador sobre o uso adequado.
Estou ciente de que o uso é obrigatório e que o descumprimento constitui ato faltoso, sujeito a sanções disciplinares conforme NR 01, NR 06 e Artigos 158 e 482 da CLT.`;
      
      const splitLegalText = doc.splitTextToSize(legalText, pageWidth - 28);
      doc.text(splitLegalText, 14, startY + 40);

      // EPI Table
      const epis = [
        'Capacete de Segurança',
        'Óculos de Segurança',
        'Protetor Auricular',
        'Máscara de Proteção',
        'Luva de Couro',
        'Luva de Vaqueta',
        'Talabarte',
        'Calçado de Segurança',
        'Uniforme (Camisa/Calça)'
      ];

      autoTable(doc, {
        startY: startY + 50,
        head: [['EPI', 'CA', 'DATA ENTREGA', 'ASSINATURA', 'DATA DEVOLUÇÃO']],
        body: epis.map(epi => [epi, '', '', '', '']),
        theme: 'grid',
        styles: { fontSize: 6, cellPadding: 1.5 },
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
        margin: { left: 14, right: 14 }
      });

      const finalY = (doc as any).lastAutoTable.finalY;

      // Signature
      doc.line(pageWidth / 2 - 40, finalY + 12, pageWidth / 2 + 40, finalY + 12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text('Assinatura do Funcionário', pageWidth / 2, finalY + 16, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text(`Data: ____/____/______`, pageWidth / 2, finalY + 20, { align: 'center' });
    };

    await drawEPISection(true, 0); // Company Copy
    
    // Cut line
    doc.setLineDashPattern([2, 2], 0);
    doc.line(10, 148, pageWidth - 10, 148);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(8);
    doc.text('--------------------------------------------------------- CORTAR AQUI ---------------------------------------------------------', pageWidth / 2, 147, { align: 'center' });

    await drawEPISection(false, 150); // Employee Copy

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const getObraName = (obraId: number | null) => {
    if (!obraId) return 'Sede / Não Alocado';
    const obra = obras.find(o => o.id === obraId);
    return obra ? obra.nome : 'Sede / Não Alocado';
  };

  const filteredUsuarios = usuarios.filter(u => {
    if (activeTab === 'todos') {
      return u.nome.toLowerCase().includes(employeeSearchTerm.toLowerCase());
    }
    if (activeTab === 'por_obra') {
      if (selectedObraTabId === null) {
        return !u.obra_id;
      }
      return u.obra_id === selectedObraTabId;
    }
    return true;
  });

  const obrasComFuncionarios = obras.filter((obra: any) => 
    usuarios.some((u: any) => u.obra_id === obra.id)
  );
  
  const funcionariosSede = usuarios.filter((u: any) => !u.obra_id);

  const renderUsuariosTable = (usuariosList: any[]) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Funcionário</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Função</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {loading ? (
            <tr><td colSpan={4} className="text-center py-8 text-slate-500">Carregando...</td></tr>
          ) : usuariosList.length === 0 ? (
            <tr><td colSpan={4} className="text-center py-8 text-slate-500">Nenhum funcionário encontrado.</td></tr>
          ) : (
            usuariosList.map((user: any) => (
              <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                      {user.nome.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{user.nome}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{user.funcao || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-slate-600">
                    <Building className="w-4 h-4 mr-1 text-slate-400" />
                    {getObraName(user.obra_id)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button 
                    onClick={() => printEPI(user)}
                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Imprimir Ficha de EPI"
                  >
                    <Printer className="w-5 h-5" />
                  </button>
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
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <UsersIcon className="w-6 h-6 text-orange-500" />
          Gestão de Equipe
        </h2>
        <div className="flex gap-4">
          <button 
            onClick={handleOpenAlocacao}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nova Alocação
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
            setEmployeeSearchTerm('');
          }}
        >
          Todos os Funcionários
        </button>
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'por_obra'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          onClick={() => {
            setActiveTab('por_obra');
            setSelectedObraTabId(null);
            setObraSearchTerm('');
          }}
        >
          Por Obra
        </button>
      </div>

      {activeTab === 'todos' && (
        <>
          <div className="flex justify-end mb-4">
            <div className="relative w-64">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input 
                type="text" 
                placeholder="Buscar funcionário..." 
                value={employeeSearchTerm}
                onChange={e => setEmployeeSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
              />
            </div>
          </div>
          {renderUsuariosTable(filteredUsuarios)}
        </>
      )}

      {activeTab === 'por_obra' && (
        <div className="flex gap-6">
          <div className="w-1/4 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-fit">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-gray-700">Obras com Funcionários</h3>
            </div>
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  placeholder="Buscar obra..." 
                  value={obraSearchTerm}
                  onChange={e => setObraSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 bg-slate-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
                />
              </div>
            </div>
            <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
              <button
                onClick={() => setSelectedObraTabId(null)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  selectedObraTabId === null ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                }`}
              >
                <Building2 className={`w-5 h-5 ${selectedObraTabId === null ? 'text-orange-500' : 'text-gray-400'}`} />
                <div>
                  <div className={`text-sm font-medium ${selectedObraTabId === null ? 'text-orange-700' : 'text-gray-700'}`}>Sede / Não Alocado</div>
                  <div className="text-xs text-gray-500">{funcionariosSede.length} funcionários</div>
                </div>
              </button>
              {obrasComFuncionarios.filter(o => o.nome.toLowerCase().includes(obraSearchTerm.toLowerCase())).map((obra: any) => {
                const count = usuarios.filter((u: any) => u.obra_id === obra.id).length;
                const isSelected = selectedObraTabId === obra.id;
                return (
                  <button
                    key={obra.id}
                    onClick={() => setSelectedObraTabId(obra.id)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                      isSelected ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                    }`}
                  >
                    <Building2 className={`w-5 h-5 ${isSelected ? 'text-orange-500' : 'text-gray-400'}`} />
                    <div>
                      <div className={`text-sm font-medium ${isSelected ? 'text-orange-700' : 'text-gray-700'}`}>{obra.nome}</div>
                      <div className="text-xs text-gray-500">{count} funcionários</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="w-3/4 flex flex-col gap-4">
            {selectedObraTabId !== null && (
              <div className="flex justify-end">
                <button 
                  onClick={() => printAlocacao(selectedObraTabId)}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-50 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Alocação
                </button>
              </div>
            )}
            {renderUsuariosTable(filteredUsuarios)}
          </div>
        </div>
      )}

      {/* Alocação Modal */}
      {isAlocacaoModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
              <h3 className="text-lg font-bold text-slate-800">
                {isSelectingEmployees ? 'Selecionar Funcionários' : 'Nova Alocação - Selecionar Obra'}
              </h3>
              <button 
                onClick={() => setIsAlocacaoModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {!isSelectingEmployees ? (
                <div className="space-y-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selecione a Obra para Alocação</label>
                  <select 
                    value={selectedObraId}
                    onChange={e => setSelectedObraId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Selecione uma obra...</option>
                    {obras.map((obra: any) => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-sm text-slate-600">
                      Selecione os funcionários para alocar em: 
                      <span className="font-bold text-slate-800 ml-1">
                        {obras.find((o: any) => o.id === Number(selectedObraId))?.nome}
                      </span>
                    </p>
                    <span className="text-sm font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
                      {selectedEmployees.length} selecionados
                    </span>
                  </div>

                  <div className="relative mb-4">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Search className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Buscar funcionário..."
                      value={modalSearchTerm}
                      onChange={e => setModalSearchTerm(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {usuarios.filter(u =>
                      u.nome.toLowerCase().includes(modalSearchTerm.toLowerCase()) ||
                      (u.funcao && u.funcao.toLowerCase().includes(modalSearchTerm.toLowerCase()))
                    ).map((user: any) => {
                      const isSelected = selectedEmployees.includes(user.id);
                      const isAllocatedElsewhere = user.obra_id && user.obra_id !== Number(selectedObraId);
                      
                      return (
                        <div 
                          key={user.id}
                          onClick={() => toggleEmployee(user.id)}
                          className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between ${
                            isSelected ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-orange-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                              isSelected ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {user.nome.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className={`font-bold ${isSelected ? 'text-orange-900' : 'text-slate-800'}`}>{user.nome}</p>
                              <p className={`text-xs ${isSelected ? 'text-orange-700' : 'text-slate-500'}`}>{user.funcao || 'Sem função'}</p>
                              {isAllocatedElsewhere && (
                                <p className="text-[10px] font-bold text-red-500 mt-1 uppercase">
                                  Alocado: {getObraName(user.obra_id)}
                                </p>
                              )}
                            </div>
                          </div>
                          {isSelected && <Check className="w-5 h-5 text-orange-500" />}
                        </div>
                      );
                    })}
                    {usuarios.length === 0 && (
                      <div className="col-span-full text-center py-8 text-slate-500">
                        Nenhum funcionário encontrado.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 flex-shrink-0">
              <button 
                type="button"
                onClick={() => isSelectingEmployees ? setIsSelectingEmployees(false) : setIsAlocacaoModalOpen(false)}
                className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
              >
                {isSelectingEmployees ? 'Voltar' : 'Cancelar'}
              </button>
              
              {!isSelectingEmployees ? (
                <button 
                  onClick={handleSelectObra}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-colors"
                >
                  Continuar
                </button>
              ) : (
                <button 
                  onClick={handleSaveAlocacao}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-colors"
                >
                  Salvar Alocação
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Transfer Modal */}
      {isConfirmTransferModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col">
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
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <p className="text-slate-700 mb-4">
                Os seguintes funcionários já estão alocados em outras obras e serão transferidos para <strong>{obras.find((o: any) => o.id === Number(selectedObraId))?.nome}</strong>:
              </p>
              
              <div className="space-y-3">
                {migratingEmployees.map(user => (
                  <div key={user.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800">{user.nome}</p>
                      <p className="text-xs text-slate-500">De: {getObraName(user.obra_id)}</p>
                    </div>
                    <ArrowRightLeft className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                type="button"
                onClick={() => setIsConfirmTransferModalOpen(false)}
                className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={executeAlocacao}
                className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors"
              >
                Confirmar Transferência
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

