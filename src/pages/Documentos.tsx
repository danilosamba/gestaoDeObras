import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter, Calendar, Building2, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import PageTour from '../components/PageTour';

export default function Documentos() {
  const navigate = useNavigate();
  const [obrasComDocumentos, setObrasComDocumentos] = useState<any[]>([]);
  const [todasObras, setTodasObras] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [obraSelecionada, setObraSelecionada] = useState('');

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch all obras
      const resObras = await fetch('/api/obras', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const obras = resObras.ok ? await resObras.json() : [];
      setTodasObras(obras);

      // Fetch all cards to see which obras have documents
      const resCards = await fetch('/api/documentos-cards', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const cards = resCards.ok ? await resCards.json() : [];

      // Fetch all lists to see which obras have lists
      const resListas = await fetch('/api/documentos-listas', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const listas = resListas.ok ? await resListas.json() : [];

      // Group by obra
      const grouped: any = {};
      
      // Add obras from lists
      listas.forEach((lista: any) => {
        if (!grouped[lista.obra_id]) {
          const obra = obras.find((o: any) => o.id === Number(lista.obra_id));
          grouped[lista.obra_id] = {
            obra_id: lista.obra_id,
            obra_nome: obra ? obra.nome : 'Obra Desconhecida',
            total_cards: 0,
            ultimo_card: lista.created_at || new Date().toISOString()
          };
        }
      });

      // Add/update obras from cards
      cards.forEach((card: any) => {
        if (!grouped[card.obra_id]) {
          const obra = obras.find((o: any) => o.id === Number(card.obra_id));
          grouped[card.obra_id] = {
            obra_id: card.obra_id,
            obra_nome: obra ? obra.nome : 'Obra Desconhecida',
            total_cards: 0,
            ultimo_card: card.created_at || new Date().toISOString()
          };
        }
        grouped[card.obra_id].total_cards += 1;
        if (card.created_at && card.created_at > grouped[card.obra_id].ultimo_card) {
          grouped[card.obra_id].ultimo_card = card.created_at;
        }
      });

      setObrasComDocumentos(Object.values(grouped));
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar documentos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateGerenciamento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!obraSelecionada) return;

    // We don't need to create anything here, just redirect to the board.
    // The board will fetch its lists and cards, and if empty, the user can create them.
    setIsModalOpen(false);
    navigate(`/documentos/${obraSelecionada}`);
  };

  const tourSteps = [
    {
      target: '#btn-novo-documento',
      content: 'Clique aqui para iniciar o gerenciamento de documentos e arquivos de uma obra.',
      disableBeacon: true,
    }
  ];

  return (
    <div className="p-8 flex flex-col gap-6">
      <PageTour tourKey="documentos" steps={tourSteps} />
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gerenciamento de Documentos</h2>
        <div className="flex gap-4">
          <button 
            id="btn-novo-documento"
            onClick={() => setIsModalOpen(true)}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Iniciar novo gerenciamento
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
        <div className="relative w-64">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            placeholder="Buscar obra..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-slate-500">Carregando...</div>
      ) : obrasComDocumentos.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">Nenhum gerenciamento de documentos iniciado</h3>
          <p className="text-slate-500 mb-6">Clique em "Iniciar novo gerenciamento" para começar a organizar os documentos das suas obras.</p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg inline-flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Iniciar novo gerenciamento
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {obrasComDocumentos.map((item: any) => (
            <div 
              key={item.obra_id} 
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group relative cursor-pointer"
              onClick={() => navigate(`/documentos/${item.obra_id}`)}
            >
              <div className="flex justify-between items-start mb-4 pr-10">
                <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  <Building2 className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-700 truncate max-w-[150px]">
                  {item.total_cards} {item.total_cards === 1 ? 'documento' : 'documentos'}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">{item.obra_nome}</h3>
              <div className="flex items-center gap-2 text-sm text-slate-500 mt-4 pt-4 border-t border-slate-100">
                <Calendar className="w-4 h-4" />
                <span>Última atualização: {new Date(item.ultimo_card).toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Novo Gerenciamento */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Iniciar Gerenciamento de Documentos</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateGerenciamento} className="p-6">
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selecione a Obra *</label>
                  <select 
                    value={obraSelecionada}
                    onChange={(e) => setObraSelecionada(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                  >
                    <option value="">Selecione...</option>
                    {todasObras.map(obra => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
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
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                >
                  Iniciar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
