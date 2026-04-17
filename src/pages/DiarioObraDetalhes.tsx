import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, FileText, Download, Printer, Trash2, X } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);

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
          mao_de_obra: {},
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

  const createPDFDoc = async () => {
    if (!activeDiario) return null;
    
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    
    let logoEmpresaData: { format: string, w: number, h: number } | null = null;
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
          logoEmpresaData = { format: validFormat, w: dims.width * ratio, h: dims.height * ratio };
        }
      } catch (e) {}
    }

    let logoOrgaoData: { format: string, w: number, h: number } | null = null;
    if (activeDiario.logo_orgao) {
      try {
        const startIdx = activeDiario.logo_orgao.indexOf("data:image/") + "data:image/".length;
        const endIdx = activeDiario.logo_orgao.indexOf(";base64");
        const format = (startIdx > 10 && endIdx > startIdx)
          ? activeDiario.logo_orgao.substring(startIdx, endIdx).toUpperCase()
          : 'PNG';
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'PNG';
        const dims = await getImageDimensions(activeDiario.logo_orgao);
        if (dims.width > 0 && dims.height > 0) {
          const maxWidth = 30;
          const maxHeight = 15;
          const ratio = Math.min(maxWidth / dims.width, maxHeight / dims.height);
          logoOrgaoData = { format: validFormat, w: dims.width * ratio, h: dims.height * ratio };
        }
      } catch (e) {}
    }

    const drawHeader = () => {
      // Header
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('DIÁRIO DE OBRAS', pageWidth / 2, 20, { align: 'center' });
      
      // Logos
      if (logoEmpresaData && empresa.logo) {
        doc.addImage(empresa.logo, logoEmpresaData.format, 14, 10, logoEmpresaData.w, logoEmpresaData.h);
      } else {
        doc.setFontSize(10);
        doc.text(empresa.nome_fantasia || 'Sua Empresa', 14, 20);
      }

      if (logoOrgaoData && activeDiario.logo_orgao) {
        doc.addImage(activeDiario.logo_orgao, logoOrgaoData.format, pageWidth - 14 - logoOrgaoData.w, 10, logoOrgaoData.w, logoOrgaoData.h);
      }
      
      // Company Info
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      const companyInfo = [
        empresa.nome_fantasia || empresa.razao_social || '',
        empresa.cnpj ? `CNPJ: ${empresa.cnpj}` : ''
      ].filter(Boolean).join(' - ');
      if (companyInfo) {
        doc.text(companyInfo, pageWidth / 2, 26, { align: 'center' });
      }

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      // Obra Info Box
      const objetoLines = doc.splitTextToSize(activeDiario.objeto_contrato || '-', pageWidth - 32);
      const objetoHeight = (objetoLines.length - 1) * 5;
      const boxHeight = 58 + objetoHeight;
      
      doc.rect(14, 30, pageWidth - 28, boxHeight);
      
      doc.setFont('helvetica', 'bold');
      doc.text('OBRA:', 16, 35);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.obra_nome || '', 16, 40);
      
      doc.setFont('helvetica', 'bold');
      doc.text('Nº CONTRATO:', 140, 35);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.n_contrato || '', 140, 40);
      
      doc.line(14, 43, pageWidth - 14, 43);
      
      doc.setFont('helvetica', 'bold');
      doc.text('OBJETO DO CONTRATO:', 16, 48);
      doc.setFont('helvetica', 'normal');
      doc.text(objetoLines, 16, 53);
      
      const line3Y = 58 + objetoHeight;
      doc.line(14, line3Y, pageWidth - 14, line3Y);

      doc.setFont('helvetica', 'bold');
      doc.text('CONTRATADA:', 16, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(empresa.nome_fantasia || empresa.razao_social || '', 16, line3Y + 10);

      doc.setFont('helvetica', 'bold');
      doc.text('CONTRATANTE:', 100, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.contratante || '', 100, line3Y + 10);
      
      doc.setFont('helvetica', 'bold');
      doc.text('DATA DE INÍCIO:', 160, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      if (activeDiario.data_inicio) {
        const [ano, mes, dia] = activeDiario.data_inicio.split('-').map(Number);
        doc.text(new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR'), 160, line3Y + 10);
      } else {
        doc.text('', 160, line3Y + 10);
      }
      
      const line4Y = line3Y + 13;
      doc.line(14, line4Y, pageWidth - 14, line4Y);
      
      doc.setFont('helvetica', 'bold');
      doc.text('FISCAL:', 16, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.fiscal || '', 35, line4Y + 5);

      doc.setFont('helvetica', 'bold');
      doc.text('ART:', 100, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.n_art || '', 112, line4Y + 5);

      doc.setFont('helvetica', 'bold');
      doc.text('CNO:', 150, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeDiario.cno || '', 162, line4Y + 5);
      
      return boxHeight;
    };

    const headerBoxHeight = drawHeader();
    
    // Date and Weather
    const dateWeatherY = 30 + headerBoxHeight + 5;
    doc.rect(14, dateWeatherY, pageWidth - 28, 22);
    
    doc.setFont('helvetica', 'bold');
    doc.text('DATA:', 16, dateWeatherY + 6);
    doc.setFont('helvetica', 'normal');
    if (activeDiario.data) {
      const [ano, mes, dia] = activeDiario.data.split('-').map(Number);
      const dataObj = new Date(ano, mes - 1, dia);
      doc.text(dataObj.toLocaleDateString('pt-BR'), 16, dateWeatherY + 11);
      
      const days = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];
      const dayOfWeek = dataObj.getDay();
      const dayStr = days.map((d, i) => `(${i === dayOfWeek ? 'X' : ' '}) ${d}`).join('  ');
      doc.text(`DIA DA SEMANA: ${dayStr}`, 70, dateWeatherY + 6);
    }
    
    doc.line(14, dateWeatherY + 14, pageWidth - 14, dateWeatherY + 14);
    
    doc.setFont('helvetica', 'bold');
    doc.text('SITUAÇÃO DA OBRA', 16, dateWeatherY + 19);
    doc.text('CLIMA:', 60, dateWeatherY + 19);
    doc.setFont('helvetica', 'normal');
    doc.text(formData.condicao_climatica || 'BOM', 75, dateWeatherY + 19);
    
    doc.setFont('helvetica', 'bold');
    doc.text('MANHÃ:', 110, dateWeatherY + 19);
    doc.setFont('helvetica', 'normal');
    doc.text(formData.clima_manha, 125, dateWeatherY + 19);
    
    doc.setFont('helvetica', 'bold');
    doc.text('TARDE:', 160, dateWeatherY + 19);
    doc.setFont('helvetica', 'normal');
    doc.text(formData.clima_tarde, 175, dateWeatherY + 19);

    // Mão de Obra Table
    let currentY = dateWeatherY + 28;
    const maoDeObraData = MAO_DE_OBRA_ROLES.map(role => [
      role,
      formData.mao_de_obra?.[role] || '0'
    ]);
    maoDeObraData.push(['TOTAL', calculateTotalMaoDeObra().toString()]);

    const handleDidDrawPage = (data: any) => {
      if (data.pageNumber > 1) {
        drawHeader();
      }
    };

    const topMargin = 30 + headerBoxHeight + 5;

    autoTable(doc, {
      startY: currentY,
      head: [['MÃO DE OBRA', 'QTD']],
      body: maoDeObraData,
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { cellWidth: 50 }, 1: { cellWidth: 20, halign: 'center' } },
      margin: { left: 14, top: topMargin },
      didDrawPage: handleDidDrawPage
    });

    const finalY = (doc as any).lastAutoTable.finalY;

    // Descrição dos Serviços
    autoTable(doc, {
      startY: currentY,
      head: [['DESCRIÇÃO DOS SERVIÇOS']],
      body: [[formData.descricao_servicos || ' ']],
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      bodyStyles: { minCellHeight: Math.max(15, finalY - currentY - 7) },
      margin: { left: 90, right: 14, top: topMargin },
      didDrawPage: handleDidDrawPage
    });

    currentY = Math.max(finalY, (doc as any).lastAutoTable.finalY) + 2;

    // Entrega de Materiais
    autoTable(doc, {
      startY: currentY,
      head: [['ENTREGA DE MATERIAIS']],
      body: [[formData.entrega_materiais || ' ']],
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      bodyStyles: { minCellHeight: 12 },
      margin: { left: 14, right: 14, top: topMargin },
      didDrawPage: handleDidDrawPage
    });

    currentY = (doc as any).lastAutoTable.finalY + 2;

    // Ocorrências
    autoTable(doc, {
      startY: currentY,
      head: [['OCORRÊNCIAS']],
      body: [[formData.ocorrencias || ' ']],
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      bodyStyles: { minCellHeight: 12 },
      margin: { left: 14, right: 14, top: topMargin },
      didDrawPage: handleDidDrawPage
    });

    currentY = (doc as any).lastAutoTable.finalY + 2;

    // Observações
    autoTable(doc, {
      startY: currentY,
      head: [['OBSERVAÇÕES E RECOMENDAÇÕES DA FISCALIZAÇÃO']],
      body: [[formData.observacoes_fiscalizacao || ' ']],
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      bodyStyles: { minCellHeight: 12 },
      margin: { left: 14, right: 14, top: topMargin },
      didDrawPage: handleDidDrawPage
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;

    // Signatures
    if (currentY > 280) {
      doc.addPage();
      drawHeader();
      currentY = topMargin + 15;
    }

    doc.line(20, currentY, 70, currentY);
    doc.text('ENCARREGADO / MESTRE', 45, currentY + 5, { align: 'center' });

    doc.line(80, currentY, 130, currentY);
    doc.text('RESPONSÁVEL TÉCNICO', 105, currentY + 5, { align: 'center' });

    doc.line(140, currentY, 190, currentY);
    doc.text('FISCAL DA OBRA', 165, currentY + 5, { align: 'center' });

    return doc;
  };

  const generatePDF = async () => {
    const toastId = toast.loading('Gerando PDF...');
    const doc = await createPDFDoc();
    if (doc) {
      doc.save(`Diario_Obra_${activeDiario.data}.pdf`);
      toast.success('PDF gerado com sucesso!', { id: toastId });
    } else {
      toast.error('Erro ao gerar PDF', { id: toastId });
    }
  };

  const handlePrint = () => {
    if (activeDiario) {
      window.open(`/diario-print/${obraId}/${activeDiario.id}`, '_blank');
    }
  };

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
              onClick={generatePDF}
              className="flex-1 sm:flex-none justify-center items-center gap-2 px-3 sm:px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs sm:text-sm font-bold hover:bg-slate-200 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Baixar PDF</span>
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

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-180px)] sm:h-[calc(100vh-200px)]">
        
        {/* Tabs Header */}
        <div className="flex items-center border-b border-slate-200 bg-slate-50 overflow-x-auto scrollbar-hide">
          {diarios.map(diario => (
            <button
              key={diario.id}
              onClick={() => setActiveTabId(diario.id)}
              className={`px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition-colors shrink-0 ${
                activeTabId === diario.id 
                  ? 'border-orange-500 text-orange-600 bg-white' 
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              {(() => {
                const [ano, mes, dia] = diario.data.split('-').map(Number);
                return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
              })()}
            </button>
          ))}
          {canEdit && (
            <button
              onClick={handleNewTab}
              className="px-4 py-3 sm:py-4 text-xs sm:text-sm font-bold text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition-colors flex items-center gap-2 border-b-2 border-transparent shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nova Guia
            </button>
          )}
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
