import React, { useState, useEffect } from 'react';
import { Search, Filter, MessageCircle, Eye, CheckCircle, Clock, AlertCircle, Building2, User, Send, Paperclip, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SuperAdminSuporte() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'Todos' | 'Por Empresa' | 'Por Tópico'>('Todos');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // Sort by date (closest first)
        data.sort((a: any, b: any) => new Date(b.data_criacao).getTime() - new Date(a.data_criacao).getTime());
        setTickets(data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (ticket: any) => {
    setSelectedTicket(ticket);
    setNewStatus(ticket.status);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTicket(null);
    setReplyMessage('');
  };

  const handleReply = async () => {
    if (!replyMessage.trim() && newStatus === selectedTicket.status) {
      toast.error('Nenhuma alteração realizada');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      // Update status if changed
      if (newStatus !== selectedTicket.status) {
        await fetch(`/api/tickets/${selectedTicket.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ status: newStatus })
        });
      }

      // Send message if exists
      if (replyMessage.trim()) {
        await fetch(`/api/tickets/${selectedTicket.id}/mensagens`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ mensagem: replyMessage, anexos: [] })
        });
      }

      toast.success('Ticket atualizado com sucesso!');
      window.dispatchEvent(new Event('document-updated'));
      setReplyMessage('');
      fetchData();
      handleCloseModal();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar ticket');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Rascunho': return 'bg-gray-100 text-gray-800';
      case 'Em análise': return 'bg-blue-100 text-blue-800';
      case 'Visualizado': return 'bg-purple-100 text-purple-800';
      case 'Aguardando resposta do usuário': return 'bg-yellow-100 text-yellow-800';
      case 'Concluído': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredTickets = tickets.filter(t => {
    const matchSearch = (t.titulo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || 
                        (t.codigo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
                        (t.empresa_nome?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter ? t.status === statusFilter : true;
    return matchSearch && matchStatus && t.status !== 'Rascunho'; // Admin doesn't see drafts
  });

  // Calculate SLA (48h)
  const ticketsNearSLA = filteredTickets.filter(t => {
    if (t.status === 'Concluído' || t.status === 'Aguardando resposta do usuário') return false;
    const created = new Date(t.data_criacao).getTime();
    const now = new Date().getTime();
    const hoursPassed = (now - created) / (1000 * 60 * 60);
    return hoursPassed > 24 && hoursPassed <= 48;
  });

  const ticketsOverdue = filteredTickets.filter(t => {
    if (t.status === 'Concluído' || t.status === 'Aguardando resposta do usuário') return false;
    const created = new Date(t.data_criacao).getTime();
    const now = new Date().getTime();
    const hoursPassed = (now - created) / (1000 * 60 * 60);
    return hoursPassed > 48;
  });

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Central de Suporte</h2>
          <p className="text-gray-500">Gestão de tickets de atendimento aos clientes</p>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <MessageCircle className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Tickets Ativos</p>
              <h3 className="text-2xl font-bold text-gray-800">
                {filteredTickets.filter(t => t.status !== 'Concluído').length}
              </h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="bg-yellow-100 p-3 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Próximos do Prazo (24h+)</p>
              <h3 className="text-2xl font-bold text-gray-800">{ticketsNearSLA.length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="bg-red-100 p-3 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Atrasados (48h+)</p>
              <h3 className="text-2xl font-bold text-gray-800">{ticketsOverdue.length}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Concluídos</p>
              <h3 className="text-2xl font-bold text-gray-800">
                {filteredTickets.filter(t => t.status === 'Concluído').length}
              </h3>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="flex gap-2">
          {['Todos', 'Por Empresa', 'Por Tópico'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab ? 'bg-orange-100 text-orange-700' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar ticket, empresa..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
          >
            <option value="">Todos os Status</option>
            <option value="Em análise">Em análise</option>
            <option value="Visualizado">Visualizado</option>
            <option value="Aguardando resposta do usuário">Aguardando resposta</option>
            <option value="Concluído">Concluído</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Ticket</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Empresa / Usuário</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Tópico</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Data</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-500">Carregando...</td></tr>
            ) : filteredTickets.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-500">Nenhum ticket encontrado.</td></tr>
            ) : (
              filteredTickets.map((ticket) => {
                const created = new Date(ticket.data_criacao).getTime();
                const now = new Date().getTime();
                const hoursPassed = (now - created) / (1000 * 60 * 60);
                const isOverdue = hoursPassed > 48 && ticket.status !== 'Concluído' && ticket.status !== 'Aguardando resposta do usuário';
                const isNearSLA = hoursPassed > 24 && hoursPassed <= 48 && ticket.status !== 'Concluído' && ticket.status !== 'Aguardando resposta do usuário';

                return (
                  <tr key={ticket.id} className={`hover:bg-gray-50 transition-colors ${isOverdue ? 'bg-red-50/30' : ''}`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {isOverdue && <div title="Atrasado (>48h)"><AlertCircle className="w-4 h-4 text-red-500" /></div>}
                        {isNearSLA && <div title="Próximo do prazo (>24h)"><Clock className="w-4 h-4 text-yellow-500" /></div>}
                        <span className="font-mono font-bold text-gray-700">{ticket.codigo}</span>
                      </div>
                      <p className="text-sm font-medium text-gray-800 mt-1 truncate max-w-[200px]">{ticket.titulo}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        <span className="text-sm font-bold text-gray-800">{ticket.empresa_nome}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-xs text-gray-500">{ticket.usuario_nome}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
                        {ticket.topico}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(ticket.data_criacao).toLocaleString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleOpenModal(ticket)} className="text-blue-600 hover:text-blue-800 bg-blue-50 p-2 rounded-lg" title="Responder">
                        <MessageCircle className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Responder Ticket */}
      {isModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-xl">
              <div>
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <span className="text-orange-500">{selectedTicket.codigo}</span>
                  {selectedTicket.titulo}
                </h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Building2 className="w-4 h-4" /> {selectedTicket.empresa_nome}</span>
                  <span className="flex items-center gap-1"><User className="w-4 h-4" /> {selectedTicket.usuario_nome}</span>
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {new Date(selectedTicket.data_criacao).toLocaleString('pt-BR')}</span>
                </div>
              </div>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/50 flex flex-col gap-6">
              {/* Ticket Original */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                  <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
                    {selectedTicket.topico}
                  </span>
                </div>
                <p className="text-gray-700 whitespace-pre-wrap text-sm">{selectedTicket.descricao}</p>
              </div>

              {/* Histórico de Mensagens */}
              <div className="space-y-4">
                {selectedTicket.mensagens?.map((msg: any) => (
                  <div key={msg.id} className={`flex ${msg.remetente_tipo === 'Suporte' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-4 rounded-xl ${msg.remetente_tipo === 'Suporte' ? 'bg-orange-500 text-white rounded-tr-none' : 'bg-white border border-gray-200 shadow-sm rounded-tl-none'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs font-bold ${msg.remetente_tipo === 'Suporte' ? 'text-orange-100' : 'text-gray-800'}`}>
                          {msg.remetente_nome}
                        </span>
                        <span className={`text-[10px] ${msg.remetente_tipo === 'Suporte' ? 'text-orange-200' : 'text-gray-400'}`}>
                          {new Date(msg.data_criacao).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className={`text-sm whitespace-pre-wrap ${msg.remetente_tipo === 'Suporte' ? 'text-white' : 'text-gray-700'}`}>
                        {msg.mensagem}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Área de Resposta */}
            <div className="p-6 border-t border-gray-200 bg-white rounded-b-xl">
              <div className="flex gap-4 mb-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Alterar Status</label>
                  <select 
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="Em análise">Em análise</option>
                    <option value="Aguardando resposta do usuário">Aguardando resposta do usuário</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                </div>
              </div>

              <label className="block text-sm font-medium text-gray-700 mb-2">Sua Resposta (Opcional se apenas alterar status)</label>
              <textarea 
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                rows={4}
                placeholder="Digite sua resposta para o cliente..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none resize-none mb-3"
              />
              <div className="flex justify-between items-center">
                <button className="text-gray-500 hover:text-orange-500 flex items-center gap-2 text-sm font-medium transition-colors">
                  <Paperclip className="w-4 h-4" /> Anexar arquivo
                </button>
                <div className="flex gap-3">
                  <button 
                    onClick={handleCloseModal}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleReply}
                    className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    Atualizar Ticket
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
