import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Calendar, Building, UserPlus, ClipboardList, X, Save, Upload, Eye, FileText as FileIcon, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Tarefas() {
  const [tarefas, setTarefas] = useState([]);
  const [obras, setObras] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('Todas Tarefas');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const [viewingFile, setViewingFile] = useState<{name: string, type: string, data: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    prioridade: 'NORMAL',
    obra_id: '',
    data_limite: '',
    responsavel_id: '',
    status: 'Pendente',
    banner: '',
    arquivos: [] as { name: string, type: string, data: string }[]
  });

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resTarefas, resObras, resUsuarios] = await Promise.all([
        fetch('/api/tarefas', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (resTarefas.ok) setTarefas(await resTarefas.json());
      if (resObras.ok) setObras(await resObras.json());
      if (resUsuarios.ok) setUsuarios(await resUsuarios.json());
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

  const handleOpenModal = async (tarefa?: any) => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (tarefa) {
      // Mark as read if responsible and unread
      if (tarefa.responsavel_id == user.id && !tarefa.lido_pelo_responsavel) {
        try {
          const token = localStorage.getItem('token');
          await fetch(`/api/tarefas/${tarefa.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ lido_pelo_responsavel: 1 })
          });
          // Update local state to reflect read status
          setTarefas((prev: any) => prev.map((t: any) => 
            t.id === tarefa.id ? { ...t, lido_pelo_responsavel: 1 } : t
          ));
        } catch (err) {
          console.error('Erro ao marcar tarefa como lida:', err);
        }
      }

      setEditingId(tarefa.id);
      setIsViewOnly(tarefa.criado_por != user.id);
      setFormData({
        titulo: tarefa.titulo || '',
        descricao: tarefa.descricao || '',
        prioridade: tarefa.prioridade || 'NORMAL',
        obra_id: tarefa.obra_id?.toString() || '',
        data_limite: tarefa.data_limite || '',
        responsavel_id: tarefa.responsavel_id?.toString() || '',
        status: tarefa.status || 'Pendente',
        banner: tarefa.banner || '',
        arquivos: tarefa.arquivos || []
      });
    } else {
      setEditingId(null);
      setIsViewOnly(false);
      setFormData({
        titulo: '',
        descricao: '',
        prioridade: 'NORMAL',
        obra_id: '',
        data_limite: '',
        responsavel_id: '',
        status: 'Pendente',
        banner: '',
        arquivos: []
      });
    }
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsUploading(true);

    const newAnexos = await Promise.all(
      Array.from(files).map((file: File) => {
        return new Promise<any>((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            if (event.target?.result) {
              const result = event.target.result as string;
              
              if (file.type.startsWith('image/')) {
                const img = new Image();
                img.onload = () => {
                  const canvas = document.createElement('canvas');
                  const MAX_WIDTH = 800;
                  const MAX_HEIGHT = 800;
                  let width = img.width;
                  let height = img.height;

                  if (width > height) {
                    if (width > MAX_WIDTH) {
                      height *= MAX_WIDTH / width;
                      width = MAX_WIDTH;
                    }
                  } else {
                    if (height > MAX_HEIGHT) {
                      width *= MAX_HEIGHT / height;
                      height = MAX_HEIGHT;
                    }
                  }

                  canvas.width = width;
                  canvas.height = height;
                  const ctx = canvas.getContext('2d');
                  ctx?.drawImage(img, 0, 0, width, height);
                  
                  const compressedData = canvas.toDataURL('image/jpeg', 0.6);
                  
                  resolve({
                    name: file.name,
                    type: file.type,
                    data: compressedData
                  });
                };
                img.src = result;
              } else {
                if (result.length > 2000000) {
                  toast.error(`O arquivo ${file.name} é muito grande. Limite de 1.5MB.`);
                  resolve(null);
                  return;
                }
                resolve({
                  name: file.name,
                  type: file.type,
                  data: result
                });
              }
            } else {
              resolve(null);
            }
          };
          reader.readAsDataURL(file);
        });
      })
    );

    const validAnexos = newAnexos.filter(a => a !== null);

    if (validAnexos.length > 0) {
      setFormData(prev => ({
        ...prev,
        arquivos: [...prev.arquivos, ...validAnexos]
      }));
    }

    setIsUploading(false);
  };

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const result = event.target.result as string;
        
        if (file.type.startsWith('image/')) {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 600;
            let width = img.width;
            let height = img.height;

            if (width > height) {
              if (width > MAX_WIDTH) {
                height *= MAX_WIDTH / width;
                width = MAX_WIDTH;
              }
            } else {
              if (height > MAX_HEIGHT) {
                width *= MAX_HEIGHT / height;
                height = MAX_HEIGHT;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx?.drawImage(img, 0, 0, width, height);
            
            const compressedData = canvas.toDataURL('image/jpeg', 0.7);
            
            setFormData(prev => ({
              ...prev,
              banner: compressedData
            }));
            setIsUploading(false);
          };
          img.src = result;
        } else {
          toast.error('O banner deve ser uma imagem.');
          setIsUploading(false);
        }
      } else {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeArquivo = (index: number) => {
    setFormData(prev => ({
      ...prev,
      arquivos: prev.arquivos.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/tarefas/${editingId}` : '/api/tarefas';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setIsModalOpen(false);
        toast.success(editingId ? 'Tarefa atualizada com sucesso!' : 'Tarefa cadastrada com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao salvar tarefa');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar tarefa');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/tarefas/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Tarefa excluída com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir tarefa');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir tarefa');
    }
  };

  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

  const handleUpdateStatus = async (tarefaId: number, newStatus: string) => {
    setIsUpdatingStatus(tarefaId);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/tarefas/${tarefaId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        toast.success('Status atualizado!');
        fetchData();
      } else {
        const errData = await res.json();
        toast.error(errData.error || 'Erro ao atualizar status');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar status');
    } finally {
      setIsUpdatingStatus(null);
    }
  };

  const filteredTarefas = tarefas.filter((tarefa: any) => {
    if (activeTab === 'Todas Tarefas') return true;
    if (activeTab === 'Pendentes') return tarefa.status === 'Pendente';
    if (activeTab === 'Em Execução') return tarefa.status === 'Em Execução';
    if (activeTab === 'Concluídas') return tarefa.status === 'Concluída';
    return true;
  });

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Sistema de Tarefas</h2>
        <div className="flex gap-4">
          <button 
            onClick={() => handleOpenModal()}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nova Tarefa
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-gray-200 mb-6">
        {['Todas Tarefas', 'Pendentes', 'Em Execução', 'Concluídas'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-4 font-medium text-sm transition-colors border-b-2 ${
              activeTab === tab 
                ? 'text-orange-600 border-orange-600 font-bold' 
                : 'text-slate-500 hover:text-slate-800 border-transparent'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="text-center py-8 text-slate-500">Carregando...</div>
        ) : filteredTarefas.length === 0 ? (
          <div className="text-center py-8 text-slate-500">Nenhuma tarefa encontrada.</div>
        ) : (
          filteredTarefas.map((tarefa: any) => (
            <article key={tarefa.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row hover:shadow-md transition-shadow">
              <div className="w-full md:w-72 relative flex-shrink-0 bg-slate-100 h-48 md:h-auto flex items-center justify-center overflow-hidden">
                {tarefa.banner ? (
                  <img src={tarefa.banner} alt="Banner da tarefa" className="w-full h-full object-cover" />
                ) : (
                  <ClipboardList className="w-16 h-16 text-slate-300" />
                )}
                <span className={`absolute top-4 left-4 text-white text-[10px] font-bold px-3 py-1 rounded-full tracking-wider ${
                  tarefa.prioridade === 'ALTA' ? 'bg-red-500' :
                  tarefa.prioridade === 'MÉDIA' ? 'bg-amber-500' : 'bg-teal-500'
                }`}>
                  PRIORIDADE: {tarefa.prioridade || 'NORMAL'}
                </span>
              </div>
              <div className="flex-1 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-slate-800">{tarefa.titulo}</h3>
                    <div className="flex gap-3 text-slate-400">
                      {tarefa.criado_por == currentUser.id ? (
                        <>
                          <button onClick={() => handleOpenModal(tarefa)} title="Editar" className="hover:text-blue-600 transition-colors"><Edit className="w-5 h-5" /></button>
                          <button onClick={() => handleDelete(tarefa.id)} title="Excluir" className="hover:text-red-600 transition-colors"><Trash2 className="w-5 h-5" /></button>
                        </>
                      ) : (
                        <button onClick={() => handleOpenModal(tarefa)} title="Visualizar" className="hover:text-blue-600 transition-colors"><Eye className="w-5 h-5" /></button>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed mb-6">{tarefa.descricao}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-slate-100 p-2 rounded-lg">
                        <Building className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Obra Vinculada</p>
                        <p className="text-sm font-semibold text-slate-700">{tarefa.obra_nome || 'Não vinculada'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="bg-slate-100 p-2 rounded-lg">
                        <Calendar className="w-4 h-4 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Data Limite</p>
                        <p className="text-sm font-bold text-slate-700">{tarefa.data_limite ? new Date(tarefa.data_limite).toLocaleDateString('pt-BR') : '-'}</p>
                      </div>
                    </div>
                  </div>

                  {tarefa.arquivos && tarefa.arquivos.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {tarefa.arquivos.map((arq: any, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => setViewingFile(arq)}
                          className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          {arq.type.startsWith('image/') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileIcon className="w-3.5 h-3.5" />}
                          <span className="truncate max-w-[150px]">{arq.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                      {tarefa.responsavel_nome ? (
                        <span className="font-bold text-slate-600">{tarefa.responsavel_nome.substring(0, 2).toUpperCase()}</span>
                      ) : (
                        <span className="text-slate-400">?</span>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">Responsável</p>
                      <p className="text-sm font-semibold text-slate-700">{tarefa.responsavel_nome || 'Não atribuído'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {(tarefa.criado_por == currentUser.id || tarefa.responsavel_id == currentUser.id) && (
                      <select
                        value={tarefa.status || 'Pendente'}
                        disabled={isUpdatingStatus === tarefa.id}
                        onChange={(e) => handleUpdateStatus(tarefa.id, e.target.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border-none focus:ring-2 focus:ring-orange-500 outline-none cursor-pointer transition-colors ${
                          tarefa.status === 'Concluída' ? 'bg-green-100 text-green-700' :
                          tarefa.status === 'Em Execução' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Em Execução">Em Execução</option>
                        <option value="Concluída">Concluída</option>
                      </select>
                    )}

                    {!(tarefa.criado_por == currentUser.id || tarefa.responsavel_id == currentUser.id) && (
                      <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
                        tarefa.status === 'Concluída' ? 'bg-green-100 text-green-700' :
                        tarefa.status === 'Em Execução' ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {tarefa.status || 'Pendente'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Modal Nova/Editar Tarefa */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {isViewOnly ? 'Visualizar Tarefa' : editingId ? 'Editar Tarefa' : 'Nova Tarefa'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col">
              <div className="max-h-[70vh] overflow-y-auto px-6 py-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Título da Tarefa *</label>
                  <input 
                    type="text" 
                    value={formData.titulo}
                    onChange={e => setFormData({...formData, titulo: e.target.value})}
                    required
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                  />
                </div>

                {!isViewOnly && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Banner da Tarefa</label>
                    <div className="flex items-center gap-4">
                      {formData.banner && (
                        <div className="w-24 h-16 rounded-lg overflow-hidden border border-slate-200">
                          <img src={formData.banner} alt="Banner" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => bannerInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
                      >
                        <ImageIcon className="w-4 h-4" />
                        {formData.banner ? 'Trocar Banner' : 'Adicionar Banner'}
                      </button>
                      {formData.banner && (
                        <button
                          type="button"
                          onClick={() => setFormData({...formData, banner: ''})}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                      <input
                        type="file"
                        ref={bannerInputRef}
                        onChange={handleBannerUpload}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
                  <textarea 
                    value={formData.descricao}
                    onChange={e => setFormData({...formData, descricao: e.target.value})}
                    rows={3}
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none resize-none disabled:opacity-75"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Obra Vinculada *</label>
                  <select 
                    value={formData.obra_id}
                    onChange={e => setFormData({...formData, obra_id: e.target.value})}
                    required
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                  >
                    <option value="">Selecione uma obra...</option>
                    {obras.map((obra: any) => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Responsável *</label>
                  <select 
                    value={formData.responsavel_id}
                    onChange={e => setFormData({...formData, responsavel_id: e.target.value})}
                    required
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                  >
                    <option value="">Selecione um responsável...</option>
                    {usuarios.map((user: any) => (
                      <option key={user.id} value={user.id}>{user.nome}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Prioridade *</label>
                  <select 
                    value={formData.prioridade}
                    onChange={e => setFormData({...formData, prioridade: e.target.value})}
                    required
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                  >
                    <option value="BAIXA">Baixa</option>
                    <option value="NORMAL">Normal</option>
                    <option value="MÉDIA">Média</option>
                    <option value="ALTA">Alta</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data Limite *</label>
                  <input 
                    type="date" 
                    value={formData.data_limite}
                    onChange={e => setFormData({...formData, data_limite: e.target.value})}
                    required
                    disabled={isViewOnly}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                  />
                </div>

                {editingId && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value})}
                      disabled={isViewOnly && formData.responsavel_id != currentUser.id}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-75"
                    >
                      <option value="Pendente">Pendente</option>
                      <option value="Em Execução">Em Execução</option>
                      <option value="Concluída">Concluída</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Arquivos Anexos</label>
                <div className="space-y-3">
                  {!isViewOnly && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        Adicionar Arquivos
                      </button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        multiple
                        accept="image/*,application/pdf"
                        className="hidden"
                      />
                    </div>
                  )}
                  
                  {formData.arquivos.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {formData.arquivos.map((arq, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <div className="flex items-center gap-2 overflow-hidden">
                            {arq.type.startsWith('image/') ? <ImageIcon className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <FileIcon className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                            <span className="text-sm text-slate-600 truncate">{arq.name}</span>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => setViewingFile(arq)}
                              className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {!isViewOnly && (
                              <button
                                type="button"
                                onClick={() => removeArquivo(idx)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-2xl">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
                >
                  {isViewOnly ? 'Fechar' : 'Cancelar'}
                </button>
                {(!isViewOnly || (editingId && formData.responsavel_id == currentUser.id)) && (
                  <button
                    type="submit"
                    disabled={isUploading}
                    className={`flex items-center gap-2 px-6 py-2 rounded-xl font-bold transition-colors ${
                      isUploading
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                        : 'bg-orange-600 text-white hover:bg-orange-700'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    {isUploading ? 'Enviando arquivos...' : 'Salvar'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* File Viewer Modal */}
      {viewingFile && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                {viewingFile.type.startsWith('image/') ? <ImageIcon className="w-5 h-5 text-slate-500" /> : <FileIcon className="w-5 h-5 text-slate-500" />}
                <span className="truncate max-w-[300px]">{viewingFile.name}</span>
              </h3>
              <button 
                onClick={() => setViewingFile(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 p-4 flex items-center justify-center overflow-auto">
              {viewingFile.type.startsWith('image/') ? (
                <img src={viewingFile.data} alt={viewingFile.name} className="max-w-full max-h-full object-contain shadow-sm" />
              ) : viewingFile.type === 'application/pdf' ? (
                <iframe src={viewingFile.data} className="w-full h-full rounded-lg shadow-sm bg-white" title={viewingFile.name} />
              ) : (
                <div className="text-slate-500 flex flex-col items-center gap-2">
                  <FileIcon className="w-12 h-12 text-slate-300" />
                  <p>Visualização não disponível para este tipo de arquivo.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo(s)...</p>
          </div>
        </div>
      )}
    </div>
  );
}
