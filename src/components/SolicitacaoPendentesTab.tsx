import React, { useState, useEffect } from 'react';
import { Search, Filter, Eye, ShoppingCart, CheckSquare, Square, Building2, User, Calendar, Package, ChevronRight, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import SolicitacaoDetalhesModal from './SolicitacaoDetalhesModal';
import { usePermissions } from '../hooks/usePermissions';

interface SupplierSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (supplier: any) => void;
  suppliers: any[];
}

function SupplierSelectionModal({ isOpen, onClose, onSelect, suppliers }: SupplierSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filteredSuppliers = suppliers.filter(s => 
    s.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-lg font-bold text-slate-800">Selecionar Fornecedor</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Buscar fornecedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
            {filteredSuppliers.length > 0 ? (
              filteredSuppliers.map(s => (
                <button
                  key={s.id}
                  onClick={() => onSelect(s)}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group"
                >
                  <p className="font-bold text-slate-800 group-hover:text-indigo-700">{s.nome}</p>
                  <p className="text-xs text-slate-500">{s.uf} • {s.telefone || s.email}</p>
                </button>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 text-sm">Nenhum fornecedor encontrado</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SolicitacaoPendentesTab() {
  const navigate = useNavigate();
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Compras - Mapas de Cotação') === 'Total';
  const [solicitacoes, setSolicitacoes] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Selection state
  const [selectedItems, setSelectedItems] = useState<{ [solicitacaoId: number]: string[] }>({});
  const [selectedSolicitacaoForImport, setSelectedSolicitacaoForImport] = useState<any>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [selectedSolicitacaoDetails, setSelectedSolicitacaoDetails] = useState<any>(null);

  // Filters
  const [filterObra, setFilterObra] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) setUser(JSON.parse(userData));
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resSolicitacoes, resObras, resFornecedores] = await Promise.all([
        fetch('/api/solicitacoes-materiais', { headers }),
        fetch('/api/obras', { headers }),
        fetch('/api/fornecedores', { headers })
      ]);

      if (resSolicitacoes.ok) {
        const data = await resSolicitacoes.json();
        // Only show "Pendente" or "Em cotação" solicitations
        setSolicitacoes(data.filter((s: any) => s.status === 'Pendente' || s.status === 'Em cotação'));
      }
      if (resObras.ok) setObras(await resObras.json());
      if (resFornecedores.ok) setFornecedores(await resFornecedores.json());
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const toggleItemSelection = (solicitacaoId: number, itemId: string) => {
    setSelectedItems(prev => {
      const current = prev[solicitacaoId] || [];
      if (current.includes(itemId)) {
        return { ...prev, [solicitacaoId]: current.filter(id => id !== itemId) };
      } else {
        return { ...prev, [solicitacaoId]: [...current, itemId] };
      }
    });
  };

  const toggleAllItems = (solicitacao: any) => {
    const allItemIds = solicitacao.itens.map((i: any) => i.id);
    const current = selectedItems[solicitacao.id] || [];
    
    if (current.length === allItemIds.length) {
      setSelectedItems({ ...selectedItems, [solicitacao.id]: [] });
    } else {
      setSelectedItems({ ...selectedItems, [solicitacao.id]: allItemIds });
    }
  };

  const handleStartImport = (solicitacao: any) => {
    const items = selectedItems[solicitacao.id] || [];
    if (items.length === 0) {
      toast.error('Selecione ao menos um item para importar');
      return;
    }
    setSelectedSolicitacaoForImport(solicitacao);
    setIsSupplierModalOpen(true);
  };

  const handleSupplierSelect = async (supplier: any) => {
    if (!selectedSolicitacaoForImport) return;

    const solicitacao = selectedSolicitacaoForImport;
    const itemIds = selectedItems[solicitacao.id];
    const selectedItensData = solicitacao.itens.filter((i: any) => itemIds.includes(i.id));

    // Format requester name for title
    const solicitationTitle = solicitacao.titulo || solicitacao.numero;
    const requesterName = solicitacao.requisitante_nome || 'Requisitante';
    const obraName = solicitacao.obra_nome || 'Obra';
    const mapTitle = `${solicitationTitle} - ${obraName} - ${requesterName}`;

    navigate('/compras/mapa/novo', {
      state: {
        initialItems: selectedItensData.map((i: any) => ({
          produto: i.nome,
          quantidade: i.quantidade,
          unidade: i.unidade,
          fornecedor_nome: supplier.nome,
          fornecedor_id: supplier.id
        })),
        obraId: solicitacao.obra_id,
        titulo: mapTitle,
        responsavel: user?.nome || requesterName,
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
      toast.success('Solicitação importada para o mapa de cotação!');
      fetchData();
    } catch (error) {
      console.error('Error updating status:', error);
    }

    setIsSupplierModalOpen(false);
    setSelectedSolicitacaoForImport(null);
  };

  const filteredList = solicitacoes.filter(s => {
    const matchesObra = !filterObra || s.obra_id === parseInt(filterObra);
    const matchesSearch = !searchTerm || 
      s.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.obra_nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.requisitante_nome.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesObra && matchesSearch;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Solicitações Pendentes</h3>
          <p className="text-sm text-slate-500">Gerencie e importe solicitações para mapas de cotação</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Buscar solicitação..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select 
            value={filterObra}
            onChange={(e) => setFilterObra(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Todas as Obras</option>
            {obras.map(o => (
              <option key={o.id} value={o.id}>{o.nome}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 pendentes-print-list">
        {loading ? (
          <div className="text-center py-12 text-slate-400">Carregando solicitações...</div>
        ) : filteredList.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400">
            Nenhuma solicitação pendente encontrada.
          </div>
        ) : (
          filteredList.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="bg-white p-2 rounded-lg border border-slate-200 shrink-0">
                    <Package className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-indigo-600 truncate">{s.numero}</span>
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase shrink-0 ${
                        s.status === 'Pendente' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {s.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1 shrink-0"><Building2 className="w-3 h-3 shrink-0" /> <span className="truncate">{s.obra_nome}</span></span>
                      <span className="flex items-center gap-1 shrink-0"><User className="w-3 h-3 shrink-0" /> <span className="truncate">{s.requisitante_nome}</span></span>
                      <span className="flex items-center gap-1 shrink-0"><Calendar className="w-3 h-3 shrink-0" /> {new Date(s.data_solicitacao).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => setSelectedSolicitacaoDetails(s)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all"
                  >
                    Ver Detalhes
                  </button>
                  {canEdit && (
                    <button 
                      onClick={() => handleStartImport(s)}
                      className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-sm"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Importar para Cotação
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Itens da Solicitação</h4>
                  <button 
                    onClick={() => toggleAllItems(s)}
                    className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    { (selectedItems[s.id]?.length || 0) === s.itens.length ? <CheckSquare className="w-3 h-3" /> : <Square className="w-3 h-3" /> }
                    { (selectedItems[s.id]?.length || 0) === s.itens.length ? 'Desmarcar Todos' : 'Selecionar Todos' }
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {s.itens.map((item: any) => (
                    <button
                      key={item.id}
                      onClick={() => toggleItemSelection(s.id, item.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                        (selectedItems[s.id] || []).includes(item.id)
                          ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200'
                          : 'bg-slate-50 border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors shrink-0 ${
                        (selectedItems[s.id] || []).includes(item.id) ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-transparent'
                      }`}>
                        <CheckSquare className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{item.nome}</p>
                        <p className="text-xs text-slate-500 truncate">{item.quantidade} {item.unidade}</p>
                      </div>
                      {item.imagem && (
                        <img src={item.imagem} alt="" className="w-8 h-8 rounded object-cover border border-slate-200 shrink-0" referrerPolicy="no-referrer" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedSolicitacaoDetails && (
        <SolicitacaoDetalhesModal 
          solicitacao={selectedSolicitacaoDetails}
          onClose={() => setSelectedSolicitacaoDetails(null)}
          onUpdateStatus={async (id, status) => {
            const token = localStorage.getItem('token');
            const res = await fetch(`/api/solicitacoes-materiais/${id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ status })
            });
            if (res.ok) {
              toast.success('Status atualizado!');
              fetchData();
              setSelectedSolicitacaoDetails(null);
            }
          }}
          onImportToQuotation={() => {
            const s = selectedSolicitacaoDetails;
            setSelectedItems({ ...selectedItems, [s.id]: s.itens.map((i: any) => i.id) });
            handleStartImport(s);
            setSelectedSolicitacaoDetails(null);
          }}
          canManage={canEdit && (user?.perfil === 'Administrador' || user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Engenheiro')}
        />
      )}

      <SupplierSelectionModal 
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onSelect={handleSupplierSelect}
        suppliers={fornecedores}
      />
    </div>
  );
}
