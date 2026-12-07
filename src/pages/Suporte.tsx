import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, MessageCircle, FileText, X, Send, Paperclip, Clock, CheckCircle, AlertCircle, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';

export default function Suporte() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isReopening, setIsReopening] = useState(false);
  
  const [formData, setFormData] = useState({
    topico: '',
    titulo: '',
    descricao: '',
    status: 'Rascunho'
  });

  const [user, setUser] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resTickets, resEmpresa] = await Promise.all([
        fetch('/api/tickets', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/empresa', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      
      if (resTickets.ok) {
        const data = await resTickets.json();
        setTickets(data);
      }
      
      if (resEmpresa.ok) {
        const data = await resEmpresa.json();
        setEmpresa(cleanData(data));
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDrawer = () => {
    setFormData({
      topico: '',
      titulo: '',
      descricao: '',
      status: 'Rascunho'
    });
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleOpenModal = async (ticket: any) => {
    setSelectedTicket(ticket);
    setIsModalOpen(true);
    
    if (!ticket.lido_pelo_usuario) {
      try {
        const token = localStorage.getItem('token');
        await fetch(`/api/tickets/${ticket.id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ lido_pelo_usuario: true })
        });
        
        // Update local state
        setTickets(prev => prev.map(t => t.id === ticket.id ? { ...t, lido_pelo_usuario: true } : t));
        setSelectedTicket((prev: any) => ({ ...prev, lido_pelo_usuario: true }));
        
        // Trigger notification update
        window.dispatchEvent(new Event('document-updated'));
      } catch (err) {
        console.error('Erro ao marcar ticket como lido', err);
      }
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTicket(null);
    setReplyMessage('');
    setIsReopening(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (status: 'Rascunho' | 'Em análise') => {
    if (!formData.topico || !formData.titulo || !formData.descricao) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...formData, status })
      });

      if (res.ok) {
        toast.success(status === 'Rascunho' ? 'Rascunho salvo com sucesso!' : 'Ticket enviado com sucesso!');
        if (status === 'Em análise') {
          toast('Seu ticket será respondido em até 48h.', { icon: '⏱️' });
        }
        window.dispatchEvent(new Event('document-updated'));
        fetchData();
        handleCloseDrawer();
      } else {
        toast.error('Erro ao salvar ticket');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar ticket');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este rascunho?')) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/tickets/${id}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Rascunho excluído!');
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir rascunho');
    }
  };

  const handleReply = async () => {
    if (!replyMessage.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/tickets/${selectedTicket.id}/mensagens`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mensagem: replyMessage, anexos: [] })
      });

      if (res.ok) {
        toast.success(isReopening ? 'Ticket reaberto com sucesso!' : 'Resposta enviada!');
        window.dispatchEvent(new Event('document-updated'));
        setReplyMessage('');
        setIsReopening(false);
        fetchData();
        
        // Update local selected ticket
        const newMessage = await res.json();
        setSelectedTicket((prev: any) => ({
          ...prev,
          status: 'Em análise',
          mensagens: [...(prev.mensagens || []), newMessage]
        }));
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao enviar resposta');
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

  const getTopicDescription = (topic: string) => {
    switch (topic) {
      case 'Dúvida': return 'Encontrar soluções ou tirar dúvidas sobre o sistema';
      case 'Mau funcionamento': return 'Reportar comportamento inesperado';
      case 'Gestão de conta': return 'Assuntos relacionados à mensalidade, armazenamento, etc.';
      case 'Sugestão': return 'Ideias de melhoria (sugestões válidas podem gerar recompensa de 3 meses gratuitos após implementação em uma grande atualização que ocorre entre as estações do ano (Primavera, Verão, Outono e Inverno)';
      case 'Atualização Cadastral': return 'Solicitar alteração de dados da empresa ou usuários';
      case 'Implementação Personalizada': return 'Solicitação de orçamento para novas funcionalidades ou módulos';
      default: return '';
    }
  };

  const filteredTickets = tickets.filter(t => {
    const matchSearch = (t.titulo?.toLowerCase() || '').includes(searchTerm.toLowerCase()) || 
                        (t.codigo?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter ? t.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Suporte ao Cliente</h2>
          <p className="text-slate-500">Gerencie seus tickets de atendimento</p>
        </div>
        <button 
          onClick={handleOpenDrawer}
          className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Novo Ticket
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por código ou título..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none bg-white"
        >
          <option value="">Todos os Status</option>
          <option value="Rascunho">Rascunho</option>
          <option value="Em análise">Em análise</option>
          <option value="Visualizado">Visualizado</option>
          <option value="Aguardando resposta do usuário">Aguardando resposta</option>
          <option value="Concluído">Concluído</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Ticket</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Título</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Data</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="text-center py-8 text-slate-500">Carregando...</td></tr>
            ) : filteredTickets.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-8 text-slate-500">Nenhum ticket encontrado.</td></tr>
            ) : (
              filteredTickets.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-mono font-medium text-slate-700">{ticket.codigo}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-800">{ticket.titulo}</p>
                      {!ticket.lido_pelo_usuario && (ticket.status === 'Concluído' || ticket.status === 'Aguardando resposta do usuário') && (
                        <span className="w-2 h-2 rounded-full bg-red-500" title="Atualização não lida"></span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate max-w-xs">{ticket.descricao}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                    {new Date(ticket.data_criacao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(ticket.status)}`}>
                      {ticket.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-3">
                      <button onClick={() => handleOpenModal(ticket)} className="text-blue-600 hover:text-blue-800" title="Visualizar">
                        <Eye className="w-5 h-5" />
                      </button>
                      {ticket.status === 'Rascunho' && (
                        <button onClick={() => handleDelete(ticket.id)} className="text-red-600 hover:text-red-800" title="Excluir">
                          <Trash2 className="w-5 h-5" />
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

      {/* Drawer Novo Ticket */}
      {isDrawerOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col animate-slide-left">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-orange-500" />
                Novo Ticket
              </h3>
              <button onClick={handleCloseDrawer} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 text-sm text-slate-600 space-y-2">
                <p><strong>Empresa:</strong> {empresa?.nome_fantasia || 'Carregando...'}</p>
                <p><strong>Usuário:</strong> {user?.nome || 'Carregando...'}</p>
                <p><strong>Data:</strong> {new Date().toLocaleDateString('pt-BR')}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tópico *</label>
                <select 
                  name="topico" 
                  value={formData.topico} 
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="">Selecione o tópico que melhor atende a sua solicitação</option>
                  <option value="Dúvida">Dúvida</option>
                  <option value="Mau funcionamento">Mau funcionamento/Reclamação</option>
                  <option value="Gestão de conta">Gestão da conta</option>
                  <option value="Atualização Cadastral">Atualização Cadastral</option>
                  <option value="Sugestão">Sugestão</option>
                  <option value="Implementação Personalizada">Implementação Personalizada</option>
                </select>
                {formData.topico && (
                  <p className="mt-2 text-xs text-slate-500 bg-blue-50 p-2 rounded border border-blue-100">
                    {getTopicDescription(formData.topico)}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                  Título *
                  <span className="text-slate-400 cursor-help" title="Descreva de forma clara e objetiva para agilizar o seu atendimento">
                    <AlertCircle className="w-4 h-4" />
                  </span>
                </label>
                <input 
                  type="text" 
                  name="titulo" 
                  value={formData.titulo} 
                  onChange={handleChange}
                  placeholder="Ex: Erro ao gerar relatório"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descrição *</label>
                <textarea 
                  name="descricao" 
                  value={formData.descricao} 
                  onChange={handleChange}
                  rows={5}
                  placeholder="Detalhe sua solicitação..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Anexos</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-orange-300 transition-colors cursor-pointer">
                  <Paperclip className="w-8 h-8 mb-2 text-slate-400" />
                  <p className="text-sm font-medium text-slate-700">Fazer upload</p>
                  <p className="text-xs mt-1">PNG, JPG, PDF (Max 5MB)</p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 flex gap-3 bg-slate-50">
              <button 
                onClick={() => handleSubmit('Rascunho')}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-white transition-colors"
              >
                Salvar Rascunho
              </button>
              <button 
                onClick={() => handleSubmit('Em análise')}
                className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
              >
                Enviar Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visualizar Ticket */}
      {isModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-xl">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <span className="text-orange-500">{selectedTicket.codigo}</span>
                  {selectedTicket.titulo}
                </h3>
                <p className="text-sm text-slate-500 mt-1">Criado em {new Date(selectedTicket.data_criacao).toLocaleString('pt-BR')}</p>
              </div>
              <button onClick={handleCloseModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
              <div className="flex items-center gap-4 mb-6">
                <span className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(selectedTicket.status)}`}>
                  {selectedTicket.status}
                </span>
                <span className="text-sm font-medium text-slate-600 bg-white px-3 py-1 rounded-full border border-slate-200">
                  {selectedTicket.topico}
                </span>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm mb-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-sm">
                    {selectedTicket.usuario_nome.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{selectedTicket.usuario_nome}</p>
                    <p className="text-xs text-slate-500">Você</p>
                  </div>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap text-sm">{selectedTicket.descricao}</p>
              </div>

              {/* Mensagens (Chat) */}
              <div className="space-y-4">
                {selectedTicket.mensagens?.map((msg: any) => (
                  <div key={msg.id} className={`flex ${msg.remetente_tipo === 'Usuario' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-4 rounded-xl ${msg.remetente_tipo === 'Usuario' ? 'bg-orange-500 text-white rounded-tr-none' : 'bg-white border border-slate-200 shadow-sm rounded-tl-none'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs font-bold ${msg.remetente_tipo === 'Usuario' ? 'text-orange-100' : 'text-slate-800'}`}>
                          {msg.remetente_nome}
                        </span>
                        <span className={`text-[10px] ${msg.remetente_tipo === 'Usuario' ? 'text-orange-200' : 'text-slate-400'}`}>
                          {new Date(msg.data_criacao).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className={`text-sm whitespace-pre-wrap ${msg.remetente_tipo === 'Usuario' ? 'text-white' : 'text-slate-700'}`}>
                        {msg.mensagem}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {(selectedTicket.status === 'Aguardando resposta do usuário' || isReopening) && (
              <div className="p-6 border-t border-slate-200 bg-white rounded-b-xl">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {isReopening ? 'Motivo da Reabertura' : 'Sua Resposta'}
                </label>
                <textarea 
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  rows={3}
                  placeholder={isReopening ? "Descreva por que o problema ainda não foi resolvido..." : "Digite sua resposta aqui..."}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none resize-none mb-3"
                />
                <div className="flex justify-between items-center">
                  <button className="text-slate-500 hover:text-orange-500 flex items-center gap-2 text-sm font-medium transition-colors">
                    <Paperclip className="w-4 h-4" /> Anexar arquivo
                  </button>
                  <div className="flex gap-2">
                    {isReopening && (
                      <button 
                        onClick={() => {
                          setIsReopening(false);
                          setReplyMessage('');
                        }}
                        className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
                      >
                        Cancelar
                      </button>
                    )}
                    <button 
                      onClick={handleReply}
                      disabled={!replyMessage.trim()}
                      className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="w-4 h-4" />
                      {isReopening ? 'Reabrir Ticket' : 'Enviar Resposta'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {selectedTicket.status === 'Concluído' && !isReopening && (
              <div className="p-6 border-t border-slate-200 bg-slate-50 rounded-b-xl flex flex-col items-center justify-center text-center">
                <CheckCircle className="w-12 h-12 text-green-500 mb-3" />
                <h4 className="text-lg font-bold text-slate-800 mb-1">Ticket Concluído</h4>
                <p className="text-sm text-slate-500 mb-4 max-w-md">
                  Este ticket foi marcado como concluído pelo suporte. Se o seu problema ainda não foi resolvido, você pode reabrir este ticket.
                </p>
                <button 
                  onClick={() => setIsReopening(true)}
                  className="bg-white border border-slate-300 text-slate-700 px-6 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Reabrir Ticket
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
