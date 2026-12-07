import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, FileText, Printer, Trash2, X, Camera, Upload, Image as ImageIcon, ChevronLeft, ChevronRight, GripVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { usePermissions } from '../hooks/usePermissions';
import { cleanData } from '../lib/utils';

interface SortablePhotoProps {
  foto: any;
  canEdit: boolean;
  removePhoto: (id: number) => void;
  updatePhotoField: (id: number, field: string, value: string) => void;
  key?: any;
}

function SortablePhoto({ foto, canEdit, removePhoto, updatePhotoField }: SortablePhotoProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: foto.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : 0,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className="border border-slate-200 rounded-xl overflow-hidden shadow-sm group relative bg-white"
    >
      {canEdit && (
        <div className="absolute top-2 left-2 z-10 flex gap-2">
          <button 
            {...attributes}
            {...listeners}
            className="p-1.5 bg-white/90 text-slate-400 rounded-lg shadow-sm cursor-grab active:cursor-grabbing hover:text-indigo-600 transition-colors"
            title="Arrastar para reordenar"
          >
            <GripVertical className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {canEdit && (
        <button 
          onClick={() => removePhoto(foto.id)}
          className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-red-600 shadow-sm"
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
  );
}

export default function RelatorioFotosDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Relatório Fotográfico') === 'Total';

  const [relatorios, setRelatorios] = useState<any[]>([]);
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState<any>({});
  const [obra, setObra] = useState<any>({});
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [novaData, setNovaData] = useState(new Date().toISOString().split('T')[0]);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setFormData((prev: any) => {
        const oldIndex = prev.fotos.findIndex((f: any) => f.id === active.id);
        const newIndex = prev.fotos.findIndex((f: any) => f.id === over.id);

        return {
          ...prev,
          fotos: arrayMove(prev.fotos, oldIndex, newIndex),
        };
      });
    }
  };

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const resEmpresa = await fetch('/api/empresa', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resEmpresa.ok) {
        const empresaData = await resEmpresa.json();
        setEmpresa(cleanData(empresaData));
      }

      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resObra.ok) {
        const obraData = await resObra.json();
        setObra(cleanData(obraData));
      }

      const res = await fetch(`/api/fotos/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRelatorios(data);
      
      if (data.length > 0) {
        if (!activeTabId || !data.find((d: any) => d.id === activeTabId)) {
          setActiveTabId(data[0].id);
        }
      } else {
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
    const current = relatorios.find(r => r.id === activeTabId);
    if (current) {
      let parsedFotos = current.fotos;
      try {
        while (typeof parsedFotos === 'string') {
          parsedFotos = JSON.parse(parsedFotos);
        }
      } catch (e) {
        parsedFotos = [];
      }

      setFormData({
        data: current.data,
        n_medicao: current.n_medicao || '',
        observacao_geral: current.observacao_geral || '',
        fotos: Array.isArray(parsedFotos) ? parsedFotos : []
      });
    }
  }, [activeTabId, relatorios]);

  const handleSave = async () => {
    if (!activeTabId) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/fotos/${activeTabId}`, {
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
    if (deleteConfirmText.toLowerCase() !== 'confirmar' || !activeTabId) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/fotos/${activeTabId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setIsDeleteModalOpen(false);
        setDeleteConfirmText('');
        toast.success('Dia excluído com sucesso!');
        
        const remainingRelatorios = relatorios.filter(r => r.id !== activeTabId);
        if (remainingRelatorios.length === 0) {
          navigate('/fotos');
        } else {
          setActiveTabId(remainingRelatorios[0].id);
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

  const handlePrint = () => {
    if (activeTabId) {
      window.open(`/fotos-print/${obraId}/${activeTabId}`, '_blank');
    }
  };

  const filteredRelatorios = relatorios.filter(relatorio => {
    const [ano, mes, dia] = relatorio.data.split('-').map(Number);
    const dataFormatada = new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
    return dataFormatada.includes(searchTerm) || relatorio.data.includes(searchTerm);
  });

  const groupedRelatorios = filteredRelatorios.reduce((acc: any, relatorio: any) => {
    const [year, month] = relatorio.data.split('-');
    const monthYear = `${month}/${year}`;
    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }
    acc[monthYear].push(relatorio);
    return acc;
  }, {});

  const sortedMonths = Object.keys(groupedRelatorios).sort((a, b) => {
    const [mA, yA] = a.split('/').map(Number);
    const [mB, yB] = b.split('/').map(Number);
    if (yA !== yB) return yB - yA;
    return mB - mA;
  });

  sortedMonths.forEach(month => {
    groupedRelatorios[month].sort((a: any, b: any) => b.data.localeCompare(a.data));
  });

  if (loading || permissionsLoading) return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  if (relatorios.length === 0) return null;

  const activeRelatorio = relatorios.find(r => r.id === activeTabId);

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

      {/* Main Layout */}
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden relative">

        {/* Sidebar Toggle Button (Desktop) */}
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          title={isSidebarOpen ? "Recolher menu" : "Expandir menu"}
          className={`hidden md:flex absolute top-1/2 -translate-y-1/2 z-20 w-6 h-12 border rounded-full items-center justify-center transition-all hover:scale-110 group ${
            isSidebarOpen
              ? 'bg-white border-slate-200 text-slate-400 hover:text-indigo-600 shadow-sm'
              : 'bg-indigo-600 border-indigo-700 text-white shadow-md'
          }`}
          style={{
            left: isSidebarOpen ? '244px' : '4px'
          } as any}
        >
          {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {/* Navigation Sidebar */}
        <div
          className={`w-full border-b md:border-b-0 md:border-r border-slate-200 bg-white flex flex-col shrink-0 transition-all duration-300 ease-in-out ${
            isSidebarOpen ? 'md:w-64 opacity-100' : 'md:w-0 md:opacity-0'
          } h-48 md:h-auto overflow-hidden`}
        >
          <div className="p-4 border-b border-slate-200 space-y-3">
            {canEdit && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Novo Dia
              </button>
            )}
            <div className="relative">
              <input
                type="text"
                placeholder="Pesquisar data..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-3 pr-8 py-1.5 bg-slate-100 border-none rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
              />
              <X
                className={`w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer hover:text-slate-600 transition-colors ${!searchTerm && 'hidden'}`}
                onClick={() => setSearchTerm('')}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-4 min-w-[256px]">
            {sortedMonths.map(month => (
              <div key={month} className="space-y-1">
                <h4 className="px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">{month}</h4>
                <div className="space-y-0.5">
                  {groupedRelatorios[month].map((relatorio: any) => (
                    <button
                      key={relatorio.id}
                      onClick={() => setActiveTabId(relatorio.id)}
                      className={`w-full px-3 py-2 text-left text-xs sm:text-sm font-bold rounded-lg transition-all ${
                        activeTabId === relatorio.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-indigo-600'
                      }`}
                    >
                      {(() => {
                        const [ano, mes, dia] = relatorio.data.split('-').map(Number);
                        return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
                      })()}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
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
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={formData.fotos.map((f: any) => f.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {formData.fotos.map((foto: any) => (
                      <SortablePhoto
                        key={foto.id}
                        foto={foto}
                        canEdit={canEdit}
                        removePhoto={removePhoto}
                        updatePhotoField={updatePhotoField}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </div>

        </div>
      </div></div>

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
