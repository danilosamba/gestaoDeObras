import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, FileText, Download, Printer, Trash2, X, Camera, Upload, Image as ImageIcon } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';
import { usePermissions } from '../hooks/usePermissions';

const getImageDimensions = (src: string): Promise<{ width: number, height: number }> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = src;
  });
};

export default function RelatorioFotosDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Relatório Fotográfico') === 'Total';

  const [relatorios, setRelatorios] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState<any>({});
  const [obra, setObra] = useState<any>({});
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [novaData, setNovaData] = useState(new Date().toISOString().split('T')[0]);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [formData, setFormData] = useState<any>({
    observacao_geral: '',
    n_medicao: '',
    fotos: []
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isWebcamOpen, setIsWebcamOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const resEmpresa = await fetch('/api/empresa', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const empresaData = await resEmpresa.json();
      setEmpresa(empresaData);

      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resObra.ok) {
        setObra(await resObra.json());
      }

      const res = await fetch(`/api/fotos/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRelatorios(data);
      
      // If we just created a new tab, we might want to select it.
      // But for now, just ensure activeTab is within bounds.
      const newActiveTab = activeTab >= data.length ? Math.max(0, data.length - 1) : activeTab;
      setActiveTab(newActiveTab);
      
      if (data.length > 0 && data[newActiveTab]) {
        let parsedFotos = data[newActiveTab].fotos;
        try {
          while (typeof parsedFotos === 'string') {
            parsedFotos = JSON.parse(parsedFotos);
          }
        } catch (e) {
          parsedFotos = [];
        }

        setFormData({
          data: data[newActiveTab].data,
          n_medicao: data[newActiveTab].n_medicao || '',
          observacao_geral: data[newActiveTab].observacao_geral || '',
          fotos: Array.isArray(parsedFotos) ? parsedFotos : []
        });
      } else if (data.length === 0) {
        navigate('/fotos');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar relatórios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [obraId]);

  useEffect(() => {
    if (relatorios.length > 0 && relatorios[activeTab]) {
      let parsedFotos = relatorios[activeTab].fotos;
      try {
        while (typeof parsedFotos === 'string') {
          parsedFotos = JSON.parse(parsedFotos);
        }
      } catch (e) {
        parsedFotos = [];
      }

      setFormData({
        data: relatorios[activeTab].data,
        n_medicao: relatorios[activeTab].n_medicao || '',
        observacao_geral: relatorios[activeTab].observacao_geral || '',
        fotos: Array.isArray(parsedFotos) ? parsedFotos : []
      });
    }
  }, [activeTab, relatorios]);

  const handleSave = async () => {
    if (!relatorios[activeTab]) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/fotos/${relatorios[activeTab].id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        toast.success('Relatório salvo com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao salvar relatório');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar relatório');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaData) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/fotos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          obra_id: obraId,
          data: novaData,
          observacao_geral: '',
          n_medicao: '',
          fotos: []
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        const data = await res.json();
        await fetchData();
        toast.success('Novo dia criado!');
        // The new tab will be the last one since it's sorted by date, or we can just find its index later.
        // For now, just setting it to the end is a good approximation, but better to rely on fetchData to update state.
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao criar novo dia');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar novo dia');
    }
  };

  const handleDeleteTab = async () => {
    if (deleteConfirmText.toLowerCase() !== 'confirmar' || !relatorios[activeTab]) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/fotos/${relatorios[activeTab].id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setIsDeleteModalOpen(false);
        setDeleteConfirmText('');
        toast.success('Dia excluído com sucesso!');
        
        if (relatorios.length === 1) {
          navigate('/fotos');
        } else {
          setActiveTab(Math.max(0, activeTab - 1));
          fetchData();
        }
      } else {
        toast.error('Erro ao excluir dia');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir dia');
    }
  };

  const [isUploading, setIsUploading] = useState(false);

  // --- Photo Handling ---
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsUploading(true);

    const newPhotos = await Promise.all(
      Array.from(files as FileList).map((file: File) => {
        return new Promise<any>((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            if (event.target?.result) {
              resolve({
                id: Date.now() + Math.random(),
                url: event.target!.result as string,
                legenda: '',
                observacao: ''
              });
            } else {
              resolve(null);
            }
          };
          reader.readAsDataURL(file);
        });
      })
    );

    const validPhotos = newPhotos.filter(p => p !== null);

    if (validPhotos.length > 0) {
      setFormData((prev: any) => ({
        ...prev,
        fotos: [...prev.fotos, ...validPhotos]
      }));
    }

    setIsUploading(false);
  };

  const openWebcam = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      setStream(mediaStream);
      setIsWebcamOpen(true);
    } catch (err) {
      console.error("Error accessing webcam:", err);
      toast.error("Não foi possível acessar a câmera.");
    }
  };

  useEffect(() => {
    if (isWebcamOpen && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [isWebcamOpen, stream]);

  const closeWebcam = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
    setIsWebcamOpen(false);
  };

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setFormData((prev: any) => ({
          ...prev,
          fotos: [
            ...prev.fotos,
            {
              id: Date.now() + Math.random(),
              url: dataUrl,
              legenda: '',
              observacao: ''
            }
          ]
        }));
        closeWebcam();
      }
    }
  };

  const removePhoto = (id: number) => {
    setFormData((prev: any) => ({
      ...prev,
      fotos: prev.fotos.filter((f: any) => f.id !== id)
    }));
  };

  const updatePhotoField = (id: number, field: string, value: string) => {
    setFormData((prev: any) => ({
      ...prev,
      fotos: prev.fotos.map((f: any) => f.id === id ? { ...f, [field]: value } : f)
    }));
  };

  // --- PDF Generation ---
  const createPDFDoc = async () => {
    const activeRelatorio = relatorios[activeTab];
    if (!activeRelatorio) return null;
    
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    
    let logoEmpresaData: { format: string, w: number, h: number } | null = null;
    if (empresa.logo) {
      try {
        const format = empresa.logo.substring("data:image/".length, empresa.logo.indexOf(";base64")).toUpperCase();
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'JPEG';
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
    if (activeRelatorio.logo_orgao) {
      try {
        const format = activeRelatorio.logo_orgao.substring("data:image/".length, activeRelatorio.logo_orgao.indexOf(";base64")).toUpperCase();
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'JPEG';
        const dims = await getImageDimensions(activeRelatorio.logo_orgao);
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
      doc.text('RELATÓRIO FOTOGRÁFICO', pageWidth / 2, 20, { align: 'center' });
      
      // Logos
      if (logoEmpresaData && empresa.logo) {
        doc.addImage(empresa.logo, logoEmpresaData.format, 14, 10, logoEmpresaData.w, logoEmpresaData.h);
      } else {
        doc.setFontSize(10);
        doc.text(empresa.nome_fantasia || 'Sua Empresa', 14, 20);
      }

      if (logoOrgaoData && activeRelatorio.logo_orgao) {
        doc.addImage(activeRelatorio.logo_orgao, logoOrgaoData.format, pageWidth - 14 - logoOrgaoData.w, 10, logoOrgaoData.w, logoOrgaoData.h);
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
      const objetoLines = doc.splitTextToSize(activeRelatorio.objeto_contrato || '-', pageWidth - 32);
      const objetoHeight = (objetoLines.length - 1) * 5;
      const boxHeight = 55 + objetoHeight;
      
      doc.rect(14, 30, pageWidth - 28, boxHeight);
      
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
      doc.text('OBJETO DO CONTRATO:', 16, 48);
      doc.setFont('helvetica', 'normal');
      doc.text(objetoLines, 16, 53);
      
      const line3Y = 63 + objetoHeight;
      doc.line(14, line3Y, pageWidth - 14, line3Y);

      doc.setFont('helvetica', 'bold');
      doc.text('CONTRATADA:', 16, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(empresa.nome_fantasia || empresa.razao_social || '', 16, line3Y + 10);

      doc.setFont('helvetica', 'bold');
      doc.text('CONTRATANTE:', 100, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeRelatorio.contratante || '', 100, line3Y + 10);

      doc.setFont('helvetica', 'bold');
      doc.text('Nº CONTRATO:', 160, line3Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeRelatorio.n_contrato || '', 160, line3Y + 10);

      const line4Y = line3Y + 13;
      doc.line(14, line4Y, pageWidth - 14, line4Y);
      
      doc.setFont('helvetica', 'bold');
      doc.text('DATA:', 16, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      if (activeRelatorio.data) {
        const [ano, mes, dia] = activeRelatorio.data.split('-').map(Number);
        doc.text(new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR'), 30, line4Y + 5);
      }

      doc.setFont('helvetica', 'bold');
      doc.text('FISCAL:', 60, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeRelatorio.fiscal || '', 75, line4Y + 5);

      doc.setFont('helvetica', 'bold');
      doc.text('ART:', 100, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeRelatorio.art || '', 110, line4Y + 5);

      doc.setFont('helvetica', 'bold');
      doc.text('CNO:', 135, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(activeRelatorio.cno || '', 145, line4Y + 5);

      doc.setFont('helvetica', 'bold');
      doc.text('Nº MEDIÇÃO:', 170, line4Y + 5);
      doc.setFont('helvetica', 'normal');
      doc.text(formData.n_medicao || '', 195, line4Y + 5);
      
      return boxHeight;
    };

    const headerBoxHeight = drawHeader();

    let currentY = 30 + headerBoxHeight + 5;

    // Observação Geral
    if (formData.observacao_geral) {
      autoTable(doc, {
        startY: currentY,
        head: [['OBSERVAÇÃO GERAL']],
        body: [[formData.observacao_geral]],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
        margin: { left: 14, right: 14 }
      });
      currentY = (doc as any).lastAutoTable.finalY + 10;
    }

    // Photos (2 per row, 4 per page)
    const photos = formData.fotos || [];
    const photoWidth = 85;
    const photoHeight = 60;
    const marginX = 14;
    const gapX = 10;
    const gapY = 40; // Space for text below photo

    let photosOnCurrentPage = 0;

    for (let i = 0; i < photos.length; i++) {
      // Check if we need a new page (after 4 photos)
      if (i > 0 && photosOnCurrentPage === 4) {
        doc.addPage();
        drawHeader();
        currentY = 30 + headerBoxHeight + 5;
        photosOnCurrentPage = 0;
      }

      const col = photosOnCurrentPage % 2;
      const row = Math.floor(photosOnCurrentPage / 2);
      
      const x = marginX + col * (photoWidth + gapX);
      
      // Calculate Y position based on row
      const y = currentY + row * (photoHeight + gapY);

      try {
        const imgData = photos[i].url;
        const format = imgData.substring("data:image/".length, imgData.indexOf(";base64")).toUpperCase();
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'JPEG';

        const dims = await getImageDimensions(imgData);
        if (dims.width > 0 && dims.height > 0) {
          const ratio = Math.min(photoWidth / dims.width, photoHeight / dims.height);
          const w = dims.width * ratio;
          const h = dims.height * ratio;
          const offsetX = x + (photoWidth - w) / 2;
          const offsetY = y + (photoHeight - h) / 2;
          
          doc.addImage(imgData, validFormat, offsetX, offsetY, w, h);
        }
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('Legenda:', x, y + photoHeight + 5);
        doc.setFont('helvetica', 'normal');
        
        // Split text to fit width
        const legendaLines = doc.splitTextToSize(photos[i].legenda || '-', photoWidth - 15);
        doc.text(legendaLines, x + 15, y + photoHeight + 5);
        
        const legendaHeight = legendaLines.length * 4;

        doc.setFont('helvetica', 'bold');
        doc.text('Obs:', x, y + photoHeight + 5 + legendaHeight);
        doc.setFont('helvetica', 'normal');
        const obsLines = doc.splitTextToSize(photos[i].observacao || '-', photoWidth - 10);
        doc.text(obsLines, x + 10, y + photoHeight + 5 + legendaHeight);

      } catch (e) {
        console.error("Error adding image to PDF", e);
      }

      photosOnCurrentPage++;
    }

    return doc;
  };

  const generatePDF = async () => {
    const toastId = toast.loading('Gerando PDF...');
    const doc = await createPDFDoc();
    if (doc) {
      doc.save(`Relatorio_Fotos_${relatorios[activeTab]?.data}.pdf`);
      toast.success('PDF gerado com sucesso!', { id: toastId });
    } else {
      toast.error('Erro ao gerar PDF', { id: toastId });
    }
  };

  const handlePrint = () => {
    if (relatorios[activeTab]) {
      window.open(`/fotos-print/${obraId}/${relatorios[activeTab].id}`, '_blank');
    }
  };

  if (loading || permissionsLoading) return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  if (relatorios.length === 0) return null;

  const activeRelatorio = relatorios[activeTab];

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/fotos')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Relatório Fotográfico</h2>
            <p className="text-sm text-slate-500">{obra?.nome}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {canEdit && (
            <button 
              onClick={() => setIsDeleteModalOpen(true)}
              className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Excluir Dia
            </button>
          )}
          <button 
            onClick={handlePrint}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          <button 
            onClick={generatePDF}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Baixar PDF
          </button>
          {canEdit && (
            <button 
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar Relatório'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-2 overflow-x-auto shrink-0">
        {relatorios.map((relatorio, index) => (
          <button
            key={relatorio.id}
            onClick={() => setActiveTab(index)}
            className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === index 
                ? 'border-indigo-600 text-indigo-600' 
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            {(() => {
              const [ano, mes, dia] = relatorio.data.split('-').map(Number);
              return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
            })()}
          </button>
        ))}
        {canEdit && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-3 text-sm font-medium text-slate-500 hover:text-indigo-600 flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Novo Dia
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Informações */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Informações do Relatório</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nº da Medição</label>
                <input
                  type="text"
                  value={formData.n_medicao || ''}
                  disabled={!canEdit}
                  onChange={(e) => setFormData({...formData, n_medicao: e.target.value})}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: 01/2026"
                />
              </div>
            </div>
          </div>

          {/* Observação Geral */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Observação Geral</h3>
            <textarea
              value={formData.observacao_geral}
              disabled={!canEdit}
              onChange={(e) => setFormData({...formData, observacao_geral: e.target.value})}
              className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none h-24 ${!canEdit ? 'cursor-default opacity-80' : ''}`}
              placeholder="Digite uma observação geral para o relatório deste dia..."
            />
          </div>

          {/* Fotos */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-800">Fotos</h3>
              {canEdit && (
                <div className="flex gap-3">
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Fazer Upload
                  </button>
                  <button 
                    onClick={openWebcam}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Usar Câmera
                  </button>
                </div>
              )}
            </div>

            {formData.fotos.length === 0 ? (
              <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl">
                <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">Nenhuma foto adicionada neste dia.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {formData.fotos.map((foto: any) => (
                  <div key={foto.id} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm group relative">
                    {canEdit && (
                      <button 
                        onClick={() => removePhoto(foto.id)}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-red-600"
                        title="Remover foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <div className="aspect-[4/3] bg-slate-100 relative">
                      <img src={foto.url} alt="Foto da obra" className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 space-y-3 bg-slate-50">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Legenda</label>
                        <input 
                          type="text" 
                          value={foto.legenda}
                          disabled={!canEdit}
                          onChange={(e) => updatePhotoField(foto.id, 'legenda', e.target.value)}
                          className={`w-full px-2 py-1.5 text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                          placeholder="Ex: Concretagem da laje"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Observação</label>
                        <textarea 
                          value={foto.observacao}
                          disabled={!canEdit}
                          onChange={(e) => updatePhotoField(foto.id, 'observacao', e.target.value)}
                          className={`w-full px-2 py-1.5 text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none h-16 ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                          placeholder="Detalhes adicionais..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Webcam Modal */}
      {isWebcamOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl overflow-hidden w-full max-w-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Tirar Foto</h3>
              <button onClick={closeWebcam} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-black relative">
              <video ref={videoRef} autoPlay playsInline className="w-full h-auto max-h-[60vh] object-contain" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            <div className="p-4 flex justify-center bg-slate-50">
              <button 
                onClick={takePhoto}
                className="w-16 h-16 bg-indigo-600 rounded-full border-4 border-indigo-200 flex items-center justify-center hover:bg-indigo-700 transition-colors"
                title="Capturar"
              >
                <Camera className="w-6 h-6 text-white" />
              </button>
            </div>
          </div>
        </div>
      )}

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
                  Adicionar Dia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Excluir Dia */}
      {isDeleteModalOpen && (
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
                Tem certeza que deseja excluir o relatório do dia <strong>{new Date(activeRelatorio?.data).toLocaleDateString('pt-BR')}</strong>? Esta ação não pode ser desfeita.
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

      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo(s)...</p>
          </div>
        </div>
      )}
    </div>
  );
}
