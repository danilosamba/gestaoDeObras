import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Send, Save, Package, Image as ImageIcon, X, Search, Filter, FileText, Eye, Printer, ShoppingCart, AlertCircle, Building2, User, Calendar, Clock, CheckCircle, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import SolicitacaoDetalhesModal from './SolicitacaoDetalhesModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import SupplierSelectionModal from './SupplierSelectionModal';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../hooks/usePermissions';

interface ItemSolicitacao {
  id: string;
  nome: string;
  quantidade: number;
  unidade: string;
  imagem?: string;
}

const UNIDADES = ['UN', 'KG', 'TON', 'M', 'M²', 'M³', 'L', 'CX', 'SC', 'PÇ'];

export default function SolicitarMaterialTab() {
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Compras - Solicitar Material') === 'Total';
  const canViewAll = getPermission('Compras - Mapas de Cotação') !== 'Nenhum' ||
                    getPermission('Compras - Pedidos de Compra') !== 'Nenhum';

  const [user, setUser] = useState<any>(null);
  const [obras, setObras] = useState<any[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection state for import
  const [selectedSolicitacaoForImport, setSelectedSolicitacaoForImport] = useState<any>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);

  // Form state
  const [obraId, setObraId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [observacao, setObservacao] = useState('');
  const [itens, setItens] = useState<ItemSolicitacao[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  
  // View state
  const [selectedSolicitacao, setSelectedSolicitacao] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterObra, setFilterObra] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [solicitacaoToDelete, setSolicitacaoToDelete] = useState<number | null>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsed = JSON.parse(userData);
      setUser(parsed);
      // Fetch latest user data to get up-to-date obra_id
      const token = localStorage.getItem('token');
      fetch('/api/usuarios', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(users => {
          const currentUser = users.find((u: any) => u.id === parsed.id);
          if (currentUser && currentUser.obra_id) {
            setObraId(currentUser.obra_id.toString());
            // Update local storage to keep it fresh
            localStorage.setItem('user', JSON.stringify(currentUser));
            setUser(currentUser);
          }
        })
        .catch(console.error);
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resObras, resSolicitacoes, resFornecedores] = await Promise.all([
        fetch('/api/obras', { headers }),
        fetch('/api/solicitacoes-materiais', { headers }),
        fetch('/api/fornecedores', { headers })
      ]);
      
      if (resObras.ok) setObras(await resObras.json());
      if (resSolicitacoes.ok) setSolicitacoes(await resSolicitacoes.json());
      if (resFornecedores.ok) setFornecedores(await resFornecedores.json());
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = () => {
    const newItem: ItemSolicitacao = {
      id: Math.random().toString(36).substr(2, 9),
      nome: '',
      quantidade: 1,
      unidade: 'UN'
    };
    setItens([...itens, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    setItens(itens.filter(item => item.id !== id));
  };

  const handleUpdateItem = (id: string, field: keyof ItemSolicitacao, value: any) => {
    setItens(itens.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleImageUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleUpdateItem(id, 'imagem', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    if (!obraId) {
      toast.error('Selecione uma obra');
      return false;
    }
    if (itens.length === 0) {
      toast.error('Adicione ao menos um item');
      return false;
    }
    for (const item of itens) {
      if (!item.nome.trim()) {
        toast.error('Preencha o nome de todos os itens');
        return false;
      }
      if (item.quantidade <= 0) {
        toast.error('A quantidade deve ser maior que zero');
        return false;
      }
    }
    return true;
  };

  const handleEditDraft = (solicitacao: any) => {
    if (solicitacao.status !== 'Rascunho') {
      toast.error('Apenas rascunhos podem ser editados');
      return;
    }
    
    setEditingId(solicitacao.id);
    setObraId(solicitacao.obra_id.toString());
    setTitulo(solicitacao.titulo || '');
    setObservacao(solicitacao.observacao || '');
    setItens(solicitacao.itens.map((item: any) => ({
      ...item,
      id: item.id || Math.random().toString(36).substr(2, 9)
    })));
    
    // Scroll to top to show the form
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast.success('Rascunho carregado para edição');
  };

  const handleSave = async (status: 'Pendente' | 'Rascunho') => {
    if (status === 'Pendente' && !validateForm()) return;
    
    setIsSaving(true);
    try {
      const payload = {
        obra_id: parseInt(obraId),
        titulo,
        requisitante_id: user.id,
        observacao,
        itens,
        status,
        data_solicitacao: new Date().toISOString()
      };

      const token = localStorage.getItem('token');
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `/api/solicitacoes-materiais/${editingId}` : '/api/solicitacoes-materiais';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(editingId ? 'Solicitação atualizada!' : (status === 'Pendente' ? 'Solicitação enviada com sucesso!' : 'Rascunho salvo!'));
        setItens([]);
        setTitulo('');
        setObservacao('');
        setEditingId(null);
        fetchData();
      } else {
        const errorText = await res.text().catch(() => '');
        let errorData = {};
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          console.error('Resposta do servidor não é JSON:', errorText);
        }
        console.error('Erro ao salvar solicitação:', errorData || errorText);
        toast.error((errorData as any)?.error || (errorData as any)?.message || 'Erro ao salvar solicitação');
      }
    } catch (error) {
      console.error('Erro na requisição de salvar solicitação:', error);
      toast.error('Erro de conexão ao salvar');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImportToQuotation = (solicitacao: any) => {
    setSelectedSolicitacaoForImport(solicitacao);
    setIsSupplierModalOpen(true);
  };

  const handleSupplierSelect = async (supplier: any) => {
    if (!selectedSolicitacaoForImport) return;

    const solicitacao = selectedSolicitacaoForImport;

    // Redirect to Mapa de Cotação with state
    navigate('/compras/mapa/novo', {
      state: {
        initialItems: solicitacao.itens.map((i: any) => ({
          produto: i.nome,
          quantidade: i.quantidade,
          unidade: i.unidade,
          fornecedor_nome: supplier.nome,
          fornecedor_id: supplier.id
        })),
        obraId: solicitacao.obra_id,
        titulo: solicitacao.titulo || solicitacao.numero,
        responsavel: user.nome,
        solicitacaoId: solicitacao.id
      }
    });

    // Update status to "Em cotação"
    try {
      const token = localStorage.getItem('token');
      await fetch(`/api/solicitacoes-materiais/${solicitacao.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'Em cotação' })
      });
      fetchData();
    } catch (error) {
      console.error('Error updating status:', error);
    }

    setIsSupplierModalOpen(false);
    setSelectedSolicitacaoForImport(null);
  };

  const handleDeleteSolicitacao = async (id: number) => {
    setSolicitacaoToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!solicitacaoToDelete) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/solicitacoes-materiais/${solicitacaoToDelete}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Solicitação excluída com sucesso!');
        fetchData();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao excluir solicitação');
      }
    } catch (error) {
      toast.error('Erro ao excluir solicitação');
    } finally {
      setSolicitacaoToDelete(null);
    }
  };

  const filteredSolicitacoes = solicitacoes.filter(s => {
    const matchesStatus = !filterStatus || s.status === filterStatus;
    const matchesObra = !filterObra || s.obra_id === parseInt(filterObra);
    const isOwner = Number(s.requisitante_id) === Number(user?.id);

    if (canViewAll) {
      // For rascunhos, only show if owner
      if (s.status === 'Rascunho') return matchesStatus && matchesObra && isOwner;
      return matchesStatus && matchesObra;
    }

    return matchesStatus && matchesObra && isOwner;
  });

  const canManage = canEdit && (user?.perfil === 'Administrador' || user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Engenheiro');

  if (loading || permissionsLoading) {
    return <div className="text-center py-12 text-slate-500">Carregando...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Form Section */}
      {canEdit && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden no-print">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2 rounded-lg text-white">
                <Plus className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Nova Solicitação de Material</h3>
            </div>
          </div>
          
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                  <FileText className="w-3 h-3" />
                  Título da Solicitação
                </label>
                <input 
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Materiais para fundação"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                  <Building2 className="w-3 h-3" />
                  Obra
                </label>
                <select 
                  value={obraId}
                  onChange={(e) => setObraId(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                >
                  <option value="">Selecione a obra</option>
                  {obras.map(o => (
                    <option key={o.id} value={o.id}>{o.nome}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                  <User className="w-3 h-3" />
                  Requisitante
                </label>
                <input 
                  type="text" 
                  value={user?.nome || ''} 
                  disabled 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                  <Calendar className="w-3 h-3" />
                  Data da Solicitação
                </label>
                <input 
                  type="text" 
                  value={new Date().toLocaleDateString('pt-BR')} 
                  disabled 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Observação</label>
              <textarea 
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Detalhes adicionais sobre a solicitação..."
                className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all h-20 resize-none"
              />
            </div>

            {/* Items List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Package className="w-4 h-4 text-indigo-600" />
                  Itens da Solicitação
                </h4>
              </div>

              <div className="space-y-3">
                {itens.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed border-slate-100 rounded-xl text-slate-400 text-sm">
                    Nenhum item adicionado. Clique em "Adicionar Item" para começar.
                  </div>
                ) : (
                  itens.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 group relative">
                      <div className="flex-1 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Nome do Material</label>
                        <input 
                          type="text"
                          value={item.nome}
                          onChange={(e) => handleUpdateItem(item.id, 'nome', e.target.value)}
                          placeholder="Ex: Cimento CP-II"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>
                      <div className="w-full sm:w-24 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Qtd</label>
                        <input 
                          type="number"
                          value={item.quantidade}
                          onChange={(e) => handleUpdateItem(item.id, 'quantidade', parseFloat(e.target.value))}
                          min="1"
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>
                      <div className="w-full sm:w-32 space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Unidade</label>
                        <select 
                          value={item.unidade}
                          onChange={(e) => handleUpdateItem(item.id, 'unidade', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                        >
                          {UNIDADES.map(un => (
                            <option key={un} value={un}>{un}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-end gap-2">
                          <div className="relative group/img">
                            <label className="cursor-pointer p-2 bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all flex items-center justify-center">
                              <ImageIcon className="w-5 h-5" />
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => handleImageUpload(item.id, e)}
                              />
                            </label>
                            {item.imagem && (
                              <div className="fixed hidden group-hover/img:block z-[9999] p-2 bg-white border-2 border-slate-200 rounded-xl shadow-2xl pointer-events-none transform -translate-x-1/2 -translate-y-full mt-[-10px]">
                                <img 
                                  src={item.imagem} 
                                  alt="Preview" 
                                  className="max-w-[300px] max-h-[300px] object-contain rounded-lg" 
                                  referrerPolicy="no-referrer" 
                                />
                                <div className="mt-2 text-center text-[10px] font-bold text-slate-400 uppercase">Miniatura do Anexo</div>
                              </div>
                            )}
                            {item.imagem && (
                              <button 
                                onClick={() => handleUpdateItem(item.id, 'imagem', undefined)}
                                className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg z-20"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        <button 
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
                <div className="pt-2">
                  <button 
                    onClick={handleAddItem}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Adicionar Item
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => handleSave('Rascunho')}
                disabled={isSaving}
                className="px-6 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Salvar Rascunho
              </button>
              <button 
                onClick={() => handleSave('Pendente')}
                disabled={isSaving}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-200"
              >
                <Send className="w-4 h-4" />
                Enviar Solicitação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List Section */}
      <div className="space-y-4 solicitacoes-print-list">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
          <h3 className="text-lg font-bold text-slate-800">
            {canViewAll ? 'Todas as Solicitações' : 'Minhas Solicitações'}
          </h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <select 
              value={filterObra}
              onChange={(e) => setFilterObra(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none"
            >
              <option value="">Todas as Obras</option>
              {obras.map(o => (
                <option key={o.id} value={o.id}>{o.nome}</option>
              ))}
            </select>
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none"
            >
              <option value="">Todos os Status</option>
              <option value="Pendente">Pendente</option>
              <option value="Em cotação">Em cotação</option>
              <option value="Aprovado">Aprovado</option>
              <option value="Cancelado">Cancelado</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto print:border-none print:shadow-none print:rounded-none">
          <table className="w-full text-left min-w-[800px] border-collapse print:min-w-0">
            <thead className="bg-slate-50/50 border-b border-slate-200 print:bg-transparent print:border-slate-800">
              <tr>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider print:px-2 print:py-2 print:text-[10px] print:text-slate-800">Data</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider print:px-2 print:py-2 print:text-[10px] print:text-slate-800">Número / Obra</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider print:px-2 print:py-2 print:text-[10px] print:text-slate-800">Requisitante</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center print:px-2 print:py-2 print:text-[10px] print:text-slate-800">Itens</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider print:px-2 print:py-2 print:text-[10px] print:text-slate-800">Status</th>
                <th className="px-6 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right no-print">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 print:divide-slate-300">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">Carregando...</td></tr>
              ) : filteredSolicitacoes.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-medium">Nenhuma solicitação encontrada</td></tr>
              ) : (
                filteredSolicitacoes.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group print:break-inside-avoid">
                    <td className="px-6 py-4 print:px-2 print:py-2">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-700 print:text-xs">
                          {new Date(s.data_solicitacao).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase print:text-[8px]">
                          {new Date(s.data_solicitacao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 print:px-2 print:py-2">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-slate-900 print:text-xs">#{s.numero}</span>
                        <span className="text-xs text-slate-500 font-medium print:text-[10px]">{s.obra_nome}</span>
                        {s.status === 'Cancelado' && s.motivo_cancelamento && (
                          <div className="text-[10px] text-red-500 mt-0.5 italic flex items-center gap-1 print:text-[7px]">
                            <AlertCircle className="w-3 h-3 print:w-2 print:h-2" />
                            Motivo: {s.motivo_cancelamento}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 print:px-2 print:py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600 border border-slate-200 print:hidden">
                          {s.requisitante_nome?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-sm text-slate-600 font-medium print:text-xs">{s.requisitante_nome}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center print:px-2 print:py-2">
                      <span className="inline-flex items-center justify-center px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold border border-slate-200 print:bg-transparent print:border-none print:p-0 print:text-xs">
                        {s.itens.length} {s.itens.length === 1 ? 'item' : 'itens'}
                      </span>
                    </td>
                    <td className="px-6 py-4 print:px-2 print:py-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider print:bg-transparent print:border print:border-slate-300 print:text-slate-800 print:px-1.5 print:py-0.5 ${
                        s.status === 'Pendente' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                        s.status === 'Em cotação' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                        s.status === 'Aprovado' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                        'bg-red-100 text-red-700 border border-red-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full print:hidden ${
                          s.status === 'Pendente' ? 'bg-amber-500' :
                          s.status === 'Em cotação' ? 'bg-blue-500' :
                          s.status === 'Aprovado' ? 'bg-emerald-500' :
                          'bg-red-500'
                        }`} />
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right no-print">
                      <div className="flex justify-end gap-2">
                        {s.status === 'Rascunho' && canEdit && (
                          <button 
                            onClick={() => handleEditDraft(s)}
                            className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Editar Rascunho"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => setSelectedSolicitacao(s)}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Ver Detalhes"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(s.status === 'Pendente' || s.status === 'Rascunho') && canEdit && (
                          <button 
                            onClick={() => handleDeleteSolicitacao(s.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir Solicitação"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSolicitacao && (
        <SolicitacaoDetalhesModal 
          solicitacao={selectedSolicitacao}
          onClose={() => setSelectedSolicitacao(null)}
          onUpdateStatus={async (id, status, motivo) => {
            const token = localStorage.getItem('token');
            const res = await fetch(`/api/solicitacoes-materiais/${id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ status, motivo_cancelamento: motivo })
            });
            if (res.ok) {
              toast.success('Status atualizado!');
              fetchData();
              setSelectedSolicitacao(null);
            }
          }}
          onImportToQuotation={handleImportToQuotation}
          canManage={canManage}
        />
      )}

      <ConfirmDeleteModal 
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Solicitação"
        message="Tem certeza que deseja excluir esta solicitação? Esta ação não poderá ser desfeita e todos os itens vinculados serão removidos."
      />

      <SupplierSelectionModal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onSelect={handleSupplierSelect}
        suppliers={fornecedores}
      />
    </div>
  );
}
