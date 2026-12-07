import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Plus, MoreVertical, Calendar, Paperclip, 
  MessageSquare, CheckSquare, Clock, Tag as TagIcon, X,
  Trash2, Edit2, Search, Filter, Eye, Download
} from 'lucide-react';
import toast from 'react-hot-toast';
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// --- Types ---
type Tag = {
  id: string;
  nome: string;
  cor: string;
};

type Card = {
  id: number;
  lista_id: number;
  obra_id: number;
  ordem: number;
  titulo: string;
  descricao: string;
  observacoes: string;
  possui_validade: boolean;
  data_validade: string | null;
  tags: Tag[];
  anexos: any[];
  comentarios: any[];
  checklist: any[];
  created_at: string;
};

type List = {
  id: number;
  obra_id: number;
  ordem: number;
  titulo: string;
};

// --- Components ---

// Sortable Card Component
function SortableCard({ card, onClick }: { card: Card, onClick: () => void, key?: React.Key }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: `card-${card.id}`, data: { type: 'Card', card } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isExpired = (() => {
    if (!card.possui_validade || !card.data_validade) return false;
    const now = new Date();
    const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let validadeDate: Date;
    if (card.data_validade.includes('T')) {
      const v = new Date(card.data_validade);
      validadeDate = new Date(v.getFullYear(), v.getMonth(), v.getDate());
    } else {
      const [y, m, d] = card.data_validade.split('-').map(Number);
      validadeDate = new Date(y, m - 1, d);
    }
    return validadeDate < nowDate;
  })();

  const isExpiringSoon = (() => {
    if (!card.possui_validade || !card.data_validade || isExpired) return false;
    const now = new Date();
    const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let validadeDate: Date;
    if (card.data_validade.includes('T')) {
      const v = new Date(card.data_validade);
      validadeDate = new Date(v.getFullYear(), v.getMonth(), v.getDate());
    } else {
      const [y, m, d] = card.data_validade.split('-').map(Number);
      validadeDate = new Date(y, m - 1, d);
    }
    const diffDays = (validadeDate.getTime() - nowDate.getTime()) / (1000 * 3600 * 24);
    return diffDays <= 7;
  })();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 cursor-grab active:cursor-grabbing hover:border-orange-300 transition-colors group"
    >
      {/* Tags */}
      {card.tags && Array.isArray(card.tags) && card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {card.tags.map(tag => (
            <span key={tag.id} className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${tag.cor}`}>
              {tag.nome}
            </span>
          ))}
        </div>
      )}

      <h4 className="text-sm font-bold text-slate-800 mb-2 break-words">{card.titulo}</h4>
      
      {/* Badges */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        {card.possui_validade && card.data_validade && (
          <div className={`flex items-center gap-1 ${isExpired ? 'text-red-600 font-bold' : isExpiringSoon ? 'text-orange-500 font-bold' : ''}`}>
            <Clock className="w-3 h-3" />
            <span>{new Date(card.data_validade).toLocaleDateString('pt-BR')}</span>
          </div>
        )}
        {card.descricao && (
          <div className="flex items-center gap-1" title="Possui descrição">
            <MenuIcon className="w-3 h-3" />
          </div>
        )}
        {card.anexos && Array.isArray(card.anexos) && card.anexos.length > 0 && (
          <div className="flex items-center gap-1">
            <Paperclip className="w-3 h-3" />
            <span>{card.anexos.length}</span>
          </div>
        )}
        {card.comentarios && Array.isArray(card.comentarios) && card.comentarios.length > 0 && (
          <div className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" />
            <span>{card.comentarios.length}</span>
          </div>
        )}
        {card.checklist && Array.isArray(card.checklist) && card.checklist.length > 0 && (
          <div className="flex items-center gap-1">
            <CheckSquare className="w-3 h-3" />
            <span>{card.checklist.filter((c: any) => c.concluido).length}/{card.checklist.length}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Simple Menu Icon for description badge
function MenuIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

// Sortable List Component
function SortableList({ 
  list, 
  cards, 
  onAddCard, 
  onEditList, 
  onDeleteList,
  onCardClick
}: { 
  list: List, 
  cards: Card[], 
  onAddCard: (listId: number) => void,
  onEditList: (list: List) => void,
  onDeleteList: (listId: number) => void,
  onCardClick: (card: Card) => void,
  key?: React.Key
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: `list-${list.id}`, data: { type: 'List', list } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const [showMenu, setShowMenu] = useState(false);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-slate-100 rounded-xl w-72 shrink-0 flex flex-col max-h-full"
    >
      {/* List Header */}
      <div 
        {...attributes}
        {...listeners}
        className="p-3 flex justify-between items-center cursor-grab active:cursor-grabbing group"
      >
        <h3 className="font-bold text-slate-800 text-sm truncate flex-1 mr-2" title={list.titulo}>{list.titulo}</h3>
        <div className="relative">
          <button 
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={(e) => { e.stopPropagation(); setShowMenu(false); }} />
              <div className="absolute top-full right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-slate-100 py-1 z-20">
                <button 
                  onClick={(e) => { e.stopPropagation(); setShowMenu(false); onEditList(list); }}
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Edit2 className="w-4 h-4" /> Editar Lista
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); setShowMenu(false); onDeleteList(list.id); }}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Excluir Lista
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Cards Container */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[50px]">
        <SortableContext items={cards.map(c => `card-${c.id}`)} strategy={verticalListSortingStrategy}>
          {cards.map(card => (
            <SortableCard key={card.id} card={card} onClick={() => onCardClick(card)} />
          ))}
        </SortableContext>
      </div>

      {/* Add Card Button */}
      <div className="p-2">
        <button 
          onClick={() => onAddCard(list.id)}
          className="w-full py-2 px-3 flex items-center gap-2 text-sm font-medium text-slate-600 hover:bg-slate-200 hover:text-slate-800 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar um cartão
        </button>
      </div>
    </div>
  );
}

// --- Main Component ---
export default function DocumentosDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const [obra, setObra] = useState<any>(null);
  const [listas, setListas] = useState<List[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Modals state
  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [editingList, setEditingList] = useState<List | null>(null);
  const [listTitle, setListTitle] = useState('');

  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [activeListIdForNewCard, setActiveListIdForNewCard] = useState<number | null>(null);
  
  // Card form state
  const [cardForm, setCardForm] = useState<Partial<Card>>({
    titulo: '',
    descricao: '',
    observacoes: '',
    possui_validade: false,
    data_validade: '',
    tags: [],
    anexos: [],
    comentarios: [],
    checklist: []
  });

  // Drag and drop state
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeData, setActiveData] = useState<any>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch obra
      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resObra.ok) {
        setObra(await resObra.json());
      }

      // Fetch listas
      const resListas = await fetch(`/api/documentos-listas/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resListas.ok) {
        setListas(await resListas.json());
      }

      // Fetch cards
      const resCards = await fetch(`/api/documentos-cards/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resCards.ok) {
        const cardsData = await resCards.json();
        setCards(cardsData.sort((a: any, b: any) => a.ordem - b.ordem));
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
  }, [obraId]);

  // --- List Actions ---
  const handleSaveList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listTitle.trim() || isSaving) return;

    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      const method = editingList ? 'PUT' : 'POST';
      const url = editingList ? `/api/documentos-listas/${editingList.id}` : '/api/documentos-listas';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          obra_id: Number(obraId),
          titulo: listTitle,
          ordem: editingList ? editingList.ordem : listas.length
        })
      });

      if (res.ok) {
        toast.success(`Lista ${editingList ? 'atualizada' : 'criada'} com sucesso!`);
        setIsListModalOpen(false);
        setListTitle('');
        setEditingList(null);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar lista');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteList = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir esta lista e todos os seus cartões?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/documentos-listas/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Lista excluída com sucesso!');
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir lista');
    }
  };

  // --- Card Actions ---
  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardForm.titulo?.trim() || isSaving) return;

    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      const method = editingCard ? 'PUT' : 'POST';
      const url = editingCard ? `/api/documentos-cards/${editingCard.id}` : '/api/documentos-cards';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...cardForm,
          obra_id: Number(obraId),
          lista_id: editingCard ? editingCard.lista_id : activeListIdForNewCard,
          ordem: editingCard ? editingCard.ordem : cards.filter(c => c.lista_id === activeListIdForNewCard).length
        })
      });

      if (res.ok) {
        toast.success(`Cartão ${editingCard ? 'atualizado' : 'criado'} com sucesso!`);
        setIsCardModalOpen(false);
        setEditingCard(null);
        setActiveListIdForNewCard(null);
        // Reset form
        setCardForm({
          titulo: '', descricao: '', observacoes: '', possui_validade: false,
          data_validade: '', tags: [], anexos: [], comentarios: [], checklist: []
        });
        fetchData();
        window.dispatchEvent(new CustomEvent('document-updated'));
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar cartão');
    } finally {
      setIsSaving(false);
    }
  };

  const [showTagsDropdown, setShowTagsDropdown] = useState(false);
  const [viewingFile, setViewingFile] = useState<any>(null);

  const availableTags: Tag[] = [
    { id: '1', nome: 'Urgente', cor: 'bg-red-500' },
    { id: '2', nome: 'Revisão', cor: 'bg-yellow-500' },
    { id: '3', nome: 'Aprovado', cor: 'bg-emerald-500' },
    { id: '4', nome: 'Projeto', cor: 'bg-blue-500' },
    { id: '5', nome: 'Financeiro', cor: 'bg-purple-500' },
  ];

  const [isUploading, setIsUploading] = useState(false);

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
                    id: Math.random().toString(36).substring(7),
                    name: file.name,
                    type: file.type,
                    data: compressedData
                  });
                };
                img.src = result;
              } else {
                // PDFs or other files
                if (result.length > 2000000) { // ~1.5MB limit for non-images
                  toast.error(`O arquivo ${file.name} é muito grande. Limite de 1.5MB.`);
                  resolve(null);
                  return;
                }
                resolve({
                  id: Math.random().toString(36).substring(7),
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
      setCardForm(prev => ({
        ...prev,
        anexos: [...(Array.isArray(prev.anexos) ? prev.anexos : []), ...validAnexos]
      }));
    }

    setIsUploading(false);
  };

  const handleRemoveFile = (id: string) => {
    setCardForm(prev => ({
      ...prev,
      anexos: Array.isArray(prev.anexos) ? prev.anexos.filter((a: any) => a.id !== id) : []
    }));
  };

  const handleViewFile = (anexo: any) => {
    if (anexo.type.startsWith('image/') || anexo.type === 'application/pdf') {
      setViewingFile(anexo);
    } else {
      toast.error('Formato não suportado para visualização.');
    }
  };

  const handleDownloadFile = (anexo: any) => {
    const link = document.createElement('a');
    link.href = anexo.data;
    link.download = anexo.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleTag = (tag: Tag) => {
    setCardForm(prev => {
      const currentTags = Array.isArray(prev.tags) ? prev.tags : [];
      const hasTag = currentTags.some(t => t.id === tag.id);
      if (hasTag) {
        return { ...prev, tags: currentTags.filter(t => t.id !== tag.id) };
      } else {
        return { ...prev, tags: [...currentTags, tag] };
      }
    });
  };

  const handleDeleteCard = async () => {
    if (!editingCard) return;
    if (!window.confirm('Tem certeza que deseja excluir este cartão?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/documentos-cards/${editingCard.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Cartão excluído com sucesso!');
        setIsCardModalOpen(false);
        setEditingCard(null);
        fetchData();
        window.dispatchEvent(new CustomEvent('document-updated'));
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir cartão');
    }
  };

  // --- Drag and Drop Handlers ---
  const handleDragStart = (event: any) => {
    const { active } = event;
    setActiveId(active.id);
    setActiveData(active.data.current);
  };

  const handleDragOver = (event: any) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveCard = active.data.current?.type === 'Card';
    const isOverCard = over.data.current?.type === 'Card';
    const isOverList = over.data.current?.type === 'List';

    if (!isActiveCard) return;

    // Dropping a card over another card
    if (isActiveCard && isOverCard) {
      setCards((prev) => {
        const activeIndex = prev.findIndex((t) => `card-${t.id}` === activeId);
        const overIndex = prev.findIndex((t) => `card-${t.id}` === overId);

        if (activeIndex === -1 || overIndex === -1) return prev;

        if (prev[activeIndex].lista_id !== prev[overIndex].lista_id) {
          // Move to different list
          const newCards = [...prev];
          newCards[activeIndex] = { ...newCards[activeIndex], lista_id: newCards[overIndex].lista_id };
          return arrayMove(newCards, activeIndex, overIndex) as Card[];
        }

        // Move within same list
        return arrayMove(prev, activeIndex, overIndex) as Card[];
      });
    }

    // Dropping a card over an empty list
    if (isActiveCard && isOverList) {
      setCards((prev) => {
        const activeIndex = prev.findIndex((t) => `card-${t.id}` === activeId);
        if (activeIndex === -1) return prev;
        
        const newCards = [...prev];
        newCards[activeIndex] = { ...newCards[activeIndex], lista_id: over.data.current.list.id };
        return arrayMove(newCards, activeIndex, activeIndex) as Card[]; // Just update list_id
      });
    }
  };

  const handleDragEnd = async (event: any) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveData(null);

    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    const isActiveList = active.data.current?.type === 'List';
    const isActiveCard = active.data.current?.type === 'Card';

    if (isActiveList) {
      if (activeId === overId) return;
      const activeIndex = listas.findIndex((l) => `list-${l.id}` === activeId);
      const overIndex = listas.findIndex((l) => `list-${l.id}` === overId);
      
      const newListas = arrayMove(listas, activeIndex, overIndex) as List[];
      setListas(newListas);

      // Save new order to backend
      try {
        const token = localStorage.getItem('token');
        await fetch('/api/documentos-listas/reorder', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ items: newListas.map((l, index) => ({ id: l.id, ordem: index })) })
        });
      } catch (err) {
        console.error('Failed to save list order', err);
      }
    }

    if (isActiveCard) {
      setCards((prevCards) => {
        const newCards = prevCards.map(c => ({...c}));
        
        // Re-calculate order for all cards
        const cardsByList: Record<number, Card[]> = {};
        newCards.forEach(c => {
          if (!cardsByList[c.lista_id]) cardsByList[c.lista_id] = [];
          cardsByList[c.lista_id].push(c);
        });

        const updates: any[] = [];
        Object.keys(cardsByList).forEach(listId => {
          cardsByList[Number(listId)].forEach((c, index) => {
            c.ordem = index;
            updates.push({ id: c.id, lista_id: c.lista_id, ordem: index });
          });
        });

        // Save to backend asynchronously
        const token = localStorage.getItem('token');
        fetch('/api/documentos-cards/reorder', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ items: updates })
        }).catch(err => console.error('Failed to save card order', err));

        return newCards;
      });
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="h-full flex flex-col bg-orange-50/30">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/documentos')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {obra?.nome || 'Gerenciamento de Documentos'}
            </h2>
            <p className="text-sm text-slate-500">Quadro Kanban</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Buscar cartões..."
              className="pl-9 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-200 rounded-lg text-sm transition-all outline-none w-64"
            />
          </div>
          <button className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium">
            <Filter className="w-4 h-4" />
            <span>Filtros</span>
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-6 h-full items-start">
            <SortableContext items={listas.map(l => `list-${l.id}`)} strategy={horizontalListSortingStrategy}>
              {listas.map(list => (
                <SortableList 
                  key={list.id} 
                  list={list} 
                  cards={cards.filter(c => c.lista_id === list.id)}
                  onAddCard={(listId) => {
                    setActiveListIdForNewCard(listId);
                    setEditingCard(null);
                    setCardForm({
                      titulo: '', descricao: '', observacoes: '', possui_validade: false,
                      data_validade: '', tags: [], anexos: [], comentarios: [], checklist: []
                    });
                    setIsCardModalOpen(true);
                  }}
                  onEditList={(list) => {
                    setEditingList(list);
                    setListTitle(list.titulo);
                    setIsListModalOpen(true);
                  }}
                  onDeleteList={handleDeleteList}
                  onCardClick={(card) => {
                    setEditingCard(card);
                    setCardForm(card);
                    setIsCardModalOpen(true);
                  }}
                />
              ))}
            </SortableContext>

            {/* Add List Button */}
            <button 
              onClick={() => {
                setEditingList(null);
                setListTitle('');
                setIsListModalOpen(true);
              }}
              className="bg-white/50 hover:bg-white border border-dashed border-slate-300 hover:border-orange-400 text-slate-600 hover:text-orange-600 rounded-xl w-72 shrink-0 p-4 flex items-center justify-center gap-2 font-medium transition-all"
            >
              <Plus className="w-5 h-5" />
              Adicionar outra lista
            </button>
          </div>

          <DragOverlay dropAnimation={{
            duration: 250,
            easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)',
          }}>
            {activeId && activeData?.type === 'List' ? (
              <div className="bg-slate-100 rounded-xl w-72 shrink-0 p-3 opacity-80 shadow-xl">
                <h3 className="font-bold text-slate-800 text-sm truncate flex-1 mr-2">{activeData.list.titulo}</h3>
              </div>
            ) : null}
            {activeId && activeData?.type === 'Card' ? (
              <div className="bg-white p-3 rounded-lg shadow-xl border border-orange-300 opacity-90 w-64">
                {activeData.card.tags && Array.isArray(activeData.card.tags) && activeData.card.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {activeData.card.tags.map((tag: Tag) => (
                      <span key={tag.id} className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${tag.cor}`}>
                        {tag.nome}
                      </span>
                    ))}
                  </div>
                )}
                <h4 className="text-sm font-bold text-slate-800 break-words">{activeData.card.titulo}</h4>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* List Modal */}
      {isListModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingList ? 'Editar Lista' : 'Nova Lista'}</h3>
              <button onClick={() => setIsListModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveList} className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-1">Título da Lista *</label>
                <input 
                  type="text" 
                  value={listTitle}
                  onChange={(e) => setListTitle(e.target.value)}
                  required
                  autoFocus
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  placeholder="Ex: Documentos Pendentes"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsListModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Salvando...
                    </>
                  ) : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Card Modal */}
      {isCardModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0 rounded-t-2xl">
              <h3 className="text-lg font-bold text-slate-800">{editingCard ? 'Editar Cartão' : 'Novo Cartão'}</h3>
              <div className="flex items-center gap-2">
                {editingCard && (
                  <button 
                    onClick={handleDeleteCard}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Excluir Cartão"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
                <button onClick={() => setIsCardModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <form onSubmit={handleSaveCard} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 overflow-y-auto flex-1 space-y-6">
                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Título do Documento *</label>
                  <input 
                    type="text" 
                    value={cardForm.titulo}
                    onChange={(e) => setCardForm({...cardForm, titulo: e.target.value})}
                    required
                    autoFocus
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none font-medium text-lg"
                    placeholder="Ex: Alvará de Construção"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Left Column (Main Content) */}
                  <div className="md:col-span-2 space-y-6">
                    {/* Description */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                        <MenuIcon className="w-4 h-4" /> Descrição
                      </label>
                      <textarea 
                        value={cardForm.descricao}
                        onChange={(e) => setCardForm({...cardForm, descricao: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none min-h-[100px] resize-y"
                        placeholder="Adicione uma descrição mais detalhada..."
                      />
                    </div>

                    {/* Observations */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
                      <textarea 
                        value={cardForm.observacoes}
                        onChange={(e) => setCardForm({...cardForm, observacoes: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none min-h-[80px] resize-y"
                        placeholder="Observações adicionais..."
                      />
                    </div>

                    {/* Checklist */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <CheckSquare className="w-4 h-4" /> Checklist
                      </label>
                      <div className="space-y-2 mb-2">
                        {cardForm.checklist && Array.isArray(cardForm.checklist) && cardForm.checklist.map((item: any, index: number) => (
                          <div key={index} className="flex items-center gap-2">
                            <input 
                              type="checkbox" 
                              checked={item.concluido}
                              onChange={(e) => {
                                const newChecklist = [...(cardForm.checklist || [])];
                                newChecklist[index].concluido = e.target.checked;
                                setCardForm({...cardForm, checklist: newChecklist});
                              }}
                              className="rounded text-orange-500 focus:ring-orange-500 w-4 h-4"
                            />
                            <input 
                              type="text"
                              value={item.texto}
                              onChange={(e) => {
                                const newChecklist = [...(cardForm.checklist || [])];
                                newChecklist[index].texto = e.target.value;
                                setCardForm({...cardForm, checklist: newChecklist});
                              }}
                              className={`flex-1 px-2 py-1 text-sm border-b border-transparent hover:border-slate-300 focus:border-orange-500 outline-none bg-transparent transition-colors ${item.concluido ? 'line-through text-slate-400' : 'text-slate-700'}`}
                            />
                            <button 
                              type="button"
                              onClick={() => {
                                const newChecklist = cardForm.checklist?.filter((_, i) => i !== index);
                                setCardForm({...cardForm, checklist: newChecklist});
                              }}
                              className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setCardForm({...cardForm, checklist: [...(Array.isArray(cardForm.checklist) ? cardForm.checklist : []), { texto: 'Novo item', concluido: false }]})}
                        className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-sm font-medium transition-colors"
                      >
                        Adicionar item
                      </button>
                    </div>

                    {/* Comments */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" /> Comentários
                      </label>
                      <div className="flex gap-2 mb-4">
                        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold border border-orange-200 shrink-0 text-xs">
                          EU
                        </div>
                        <div className="flex-1">
                          <textarea 
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none min-h-[60px] resize-y text-sm"
                            placeholder="Escreva um comentário..."
                            id="new-comment-input"
                          />
                          <div className="mt-2 flex justify-end">
                            <button 
                              type="button"
                              onClick={() => {
                                const input = document.getElementById('new-comment-input') as HTMLTextAreaElement;
                                if (input && input.value.trim()) {
                                  const currentComments = Array.isArray(cardForm.comentarios) ? cardForm.comentarios : [];
                                  setCardForm({
                                    ...cardForm, 
                                    comentarios: [...currentComments, {
                                      id: Date.now(), 
                                      texto: input.value, 
                                      autor: 'Usuário Atual', 
                                      data: new Date().toISOString() 
                                    }]
                                  });
                                  input.value = '';
                                }
                              }}
                              className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-medium hover:bg-slate-700 transition-colors"
                            >
                              Comentar
                            </button>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        {cardForm.comentarios && Array.isArray(cardForm.comentarios) && cardForm.comentarios.map((comentario: any) => (
                          <div key={comentario.id} className="flex gap-2">
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold border border-slate-300 shrink-0 text-xs">
                              {comentario.autor.substring(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-baseline gap-2 mb-1">
                                <span className="font-bold text-sm text-slate-800">{comentario.autor}</span>
                                <span className="text-xs text-slate-500">{new Date(comentario.data).toLocaleString('pt-BR')}</span>
                              </div>
                              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-700">
                                {comentario.texto}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column (Sidebar) */}
                  <div className="space-y-6">
                    {/* Validity */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <label className="flex items-center gap-2 cursor-pointer mb-3">
                        <input 
                          type="checkbox" 
                          checked={cardForm.possui_validade}
                          onChange={(e) => setCardForm({...cardForm, possui_validade: e.target.checked})}
                          className="rounded text-orange-500 focus:ring-orange-500"
                        />
                        <span className="text-sm font-medium text-slate-700">Possui validade?</span>
                      </label>
                      
                      {cardForm.possui_validade && (
                        <div className="mt-2">
                          <label className="block text-xs font-medium text-slate-500 mb-1">Data de Validade</label>
                          <input 
                            type="date" 
                            value={cardForm.data_validade || ''}
                            onChange={(e) => setCardForm({...cardForm, data_validade: e.target.value})}
                            required={cardForm.possui_validade}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                          />
                        </div>
                      )}
                    </div>

                    {/* Tags */}
                    <div className="relative">
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <TagIcon className="w-4 h-4" /> Etiquetas
                      </label>
                      
                      {cardForm.tags && Array.isArray(cardForm.tags) && cardForm.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {cardForm.tags.map((tag: Tag) => (
                            <span key={tag.id} className={`px-2 py-1 rounded text-xs font-bold text-white flex items-center gap-1 ${tag.cor}`}>
                              {tag.nome}
                              <button type="button" onClick={() => toggleTag(tag)} className="hover:text-black/50">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <button 
                        type="button" 
                        onClick={() => setShowTagsDropdown(!showTagsDropdown)}
                        className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors text-left"
                      >
                        Adicionar etiqueta...
                      </button>

                      {showTagsDropdown && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setShowTagsDropdown(false)} />
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-100 p-2 z-20">
                            <div className="space-y-1">
                              {availableTags.map(tag => {
                                const currentTags = Array.isArray(cardForm.tags) ? cardForm.tags : [];
                                const isSelected = currentTags.some((t: Tag) => t.id === tag.id);
                                return (
                                  <button
                                    key={tag.id}
                                    type="button"
                                    onClick={() => {
                                      toggleTag(tag);
                                      setShowTagsDropdown(false);
                                    }}
                                    className="w-full text-left px-3 py-2 rounded hover:bg-slate-50 flex items-center justify-between"
                                  >
                                    <span className={`px-2 py-1 rounded text-xs font-bold text-white ${tag.cor}`}>
                                      {tag.nome}
                                    </span>
                                    {isSelected && <CheckSquare className="w-4 h-4 text-emerald-500" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Attachments */}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <Paperclip className="w-4 h-4" /> Anexos
                      </label>
                      
                      {cardForm.anexos && Array.isArray(cardForm.anexos) && cardForm.anexos.length > 0 && (
                        <div className="space-y-2 mb-3">
                          {cardForm.anexos.map((anexo: any) => (
                            <div key={anexo.id} className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg">
                              <span className="text-xs font-medium text-slate-700 truncate max-w-[120px]" title={anexo.name}>
                                {anexo.name}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleViewFile(anexo)}
                                  className="p-1 text-slate-400 hover:text-blue-500 rounded transition-colors"
                                  title="Visualizar"
                                >
                                  <Eye className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFile(anexo)}
                                  className="p-1 text-slate-400 hover:text-emerald-500 rounded transition-colors"
                                  title="Baixar"
                                >
                                  <Download className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFile(anexo.id)}
                                  className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                                  title="Remover"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="relative">
                        <input
                          type="file"
                          id="file-upload"
                          multiple
                          className="hidden"
                          onChange={handleFileUpload}
                          accept="image/*,application/pdf"
                        />
                        <label 
                          htmlFor="file-upload"
                          className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors text-left block cursor-pointer text-center"
                        >
                          Adicionar anexo...
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-white shrink-0 rounded-b-2xl">
                <button 
                  type="button"
                  onClick={() => setIsCardModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Salvando...
                    </>
                  ) : 'Salvar Cartão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* File Viewer Modal */}
      {viewingFile && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
              <h3 className="text-lg font-bold text-slate-800 truncate pr-4">{viewingFile.name}</h3>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleDownloadFile(viewingFile)} 
                  className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                  title="Baixar"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setViewingFile(null)} 
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
                  title="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-4">
              {viewingFile.type.startsWith('image/') ? (
                <img src={viewingFile.data} alt={viewingFile.name} className="max-w-full max-h-full object-contain rounded shadow-sm" />
              ) : viewingFile.type === 'application/pdf' ? (
                <iframe src={viewingFile.data} className="w-full h-full rounded shadow-sm bg-white" title={viewingFile.name} />
              ) : null}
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
