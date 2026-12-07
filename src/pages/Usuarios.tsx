import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Users, X, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { maskCPF, maskPhone } from '../lib/masks';
import { usePermissions } from '../hooks/usePermissions';

export default function Usuarios() {
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Configurações') === 'Total';

  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    cpf: '',
    telefone: '',
    data_admissao: '',
    funcao: '',
    setor: 'Administração Geral',
    perfil: 'Administrador do Sistema',
    acesso_sistema: true
  });

  const fetchUsuarios = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/usuarios', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsuarios(data);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsuarios();
  }, []);

  const handleOpenModal = (user: any = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        nome: user.nome,
        email: user.email,
        cpf: user.cpf,
        telefone: user.telefone || '',
        data_admissao: user.data_admissao ? new Date(user.data_admissao).toISOString().split('T')[0] : '',
        funcao: user.funcao || '',
        setor: user.setor || 'Administração Geral',
        perfil: user.perfil || 'Administrador do Sistema',
        acesso_sistema: user.acesso_sistema === 1 || user.acesso_sistema === true
      });
    } else {
      setEditingUser(null);
      setFormData({
        nome: '',
        email: '',
        cpf: '',
        telefone: '',
        data_admissao: '',
        funcao: '',
        setor: 'Administração Geral',
        perfil: 'Administrador do Sistema',
        acesso_sistema: true
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    let finalValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    
    if (name === 'cpf') {
      finalValue = maskCPF(value);
    } else if (name === 'telefone') {
      finalValue = maskPhone(value);
    }

    setFormData(prev => {
      const newData = { ...prev, [name]: finalValue };
      if (name === 'perfil' && finalValue === 'Operacional/Sem Acesso') {
        newData.acesso_sistema = false;
      }
      return newData;
    });
  };

  const handleNomeBlur = () => {
    if (!editingUser && !formData.email && formData.nome) {
      const firstName = formData.nome.trim().split(' ')[0]
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, '');
      
      if (firstName) {
        const randomDigits = Math.floor(1000 + Math.random() * 9000);
        setFormData(prev => ({
          ...prev,
          email: `${firstName}${randomDigits}@gestaopro.com.br`
        }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingUser ? `/api/usuarios/${editingUser.id}` : '/api/usuarios';
      const method = editingUser ? 'PUT' : 'POST';

      const payload = { ...formData } as any;

      if (!formData.acesso_sistema) {
        payload.status = 'SEM_ACESSO';
      } else if (editingUser && editingUser.status === 'SEM_ACESSO') {
        payload.status = 'PENDENTE';
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(editingUser ? 'Usuário atualizado com sucesso!' : 'Usuário cadastrado com sucesso!');
        fetchUsuarios();
        handleCloseModal();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao salvar usuário');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar usuário');
    }
  };

  const handleResetPassword = async () => {
    if (!editingUser) return;
    setIsResetPasswordModalOpen(true);
  };

  const confirmResetPassword = async () => {
    if (!editingUser) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/usuarios/${editingUser.id}/reset-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ senha: '142536' })
      });

      if (res.ok) {
        toast.success('Senha redefinida com sucesso!');
        fetchUsuarios();
        setIsResetPasswordModalOpen(false);
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao redefinir senha');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao redefinir senha');
    }
  };

  const filteredUsuarios = usuarios.filter((user: any) => 
    user.nome.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading || permissionsLoading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gestão de Usuários</h2>
        <div className="flex gap-4 items-center">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar por nome..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none w-64"
            />
          </div>
          {canEdit && (
            <button 
              onClick={() => handleOpenModal()}
              className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Novo Usuário
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Usuário</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Função</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Setor</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Perfil de Acesso</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
            ) : filteredUsuarios.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhum usuário encontrado.</td></tr>
            ) : (
              filteredUsuarios.map((user: any) => (
                <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                          {user.nome.substring(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-bold text-gray-900">{user.nome}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.funcao || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{user.setor || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-3 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700">
                      {user.perfil}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                      user.status === 'ATIVO' ? 'bg-green-100 text-green-800' :
                      user.status === 'PENDENTE' ? 'bg-yellow-100 text-yellow-800' :
                      (user.status === 'SEM_ACESSO' || user.status === 'Sem Acesso') ? 'bg-gray-100 text-gray-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {user.status === 'SEM_ACESSO' ? 'Sem Acesso' : user.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-3 text-gray-400">
                      <button onClick={() => handleOpenModal(user)} className="hover:text-orange-500">
                        {canEdit ? <Edit className="w-5 h-5" /> : <Search className="w-5 h-5" />}
                      </button>
                      {canEdit && <button className="hover:text-red-500"><Trash2 className="w-5 h-5" /></button>}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-gray-800">
                {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
              </h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo *</label>
                  <input 
                    type="text" 
                    name="nome"
                    value={formData.nome}
                    onChange={handleChange}
                    onBlur={handleNomeBlur}
                    disabled={!canEdit}
                    required
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">E-mail *</label>
                  <input 
                    type="email" 
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!canEdit}
                    required
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CPF *</label>
                  <input 
                    type="text" 
                    name="cpf"
                    value={formData.cpf}
                    onChange={handleChange}
                    disabled={!canEdit}
                    required
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                  <input 
                    type="text" 
                    name="telefone"
                    value={formData.telefone}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Admissão</label>
                  <input 
                    type="date" 
                    name="data_admissao"
                    value={formData.data_admissao}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Função</label>
                  <input 
                    type="text" 
                    name="funcao"
                    value={formData.funcao}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Setor</label>
                  <select 
                    name="setor"
                    value={formData.setor}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  >
                    <option value="Administração Geral">Administração Geral</option>
                    <option value="Almoxarife">Almoxarife</option>
                    <option value="Atendimento ao Cliente">Atendimento ao Cliente</option>
                    <option value="Cliente">Cliente</option>
                    <option value="Comercial">Comercial</option>
                    <option value="Compras">Compras</option>
                    <option value="Corretor">Corretor</option>
                    <option value="Diretoria">Diretoria</option>
                    <option value="Engenharia">Engenharia</option>
                    <option value="Engenharia de Campo">Engenharia de Campo</option>
                    <option value="Financeiro">Financeiro</option>
                    <option value="Fornecedor">Fornecedor</option>
                    <option value="Logística">Logística</option>
                    <option value="Obras (Operacional)">Obras (Operacional)</option>
                    <option value="Orçamentista">Orçamentista</option>
                    <option value="Orçamentos">Orçamentos</option>
                    <option value="Planejamento">Planejamento</option>
                    <option value="Qualidade">Qualidade</option>
                    <option value="Recursos Humanos">Recursos Humanos</option>
                    <option value="Segurança do Trabalho">Segurança do Trabalho</option>
                    <option value="Suprimentos / Almoxarifado">Suprimentos / Almoxarifado</option>
                    <option value="TI / Tecnologia">TI / Tecnologia</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Perfil de Acesso</label>
                  <select 
                    name="perfil"
                    value={formData.perfil}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none ${!canEdit ? 'bg-slate-50 cursor-default' : ''}`}
                  >
                    <option value="Administrador do Sistema">Administrador do Sistema</option>
                    <option value="Arquiteto(a)">Arquiteto(a)</option>
                    <option value="Compras">Compras</option>
                    <option value="Corretor">Corretor</option>
                    <option value="Diretor / Sócio">Diretor / Sócio</option>
                    <option value="Eng. Responsável Técnico">Eng. Responsável Técnico</option>
                    <option value="Engenheiro">Engenheiro</option>
                    <option value="Encarregado">Encarregado</option>
                    <option value="Financeiro">Financeiro</option>
                    <option value="Gerente de Projetos">Gerente de Projetos</option>
                    <option value="Mestre de Obras">Mestre de Obras</option>
                    <option value="Operacional/Sem Acesso">Operacional/Sem Acesso</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-6 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800">Acesso ao Sistema</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {formData.acesso_sistema 
                        ? 'O usuário terá acesso ao sistema. Uma senha padrão (142536) será gerada.' 
                        : 'O usuário não terá acesso ao sistema. Nenhuma senha será gerada.'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      name="acesso_sistema"
                      checked={formData.acesso_sistema}
                      onChange={handleChange}
                      disabled={!canEdit || formData.perfil === 'Operacional/Sem Acesso'}
                      className="sr-only peer" 
                    />
                    <div className={`w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500 ${(!canEdit || formData.perfil === 'Operacional/Sem Acesso') ? 'opacity-50 cursor-default' : ''}`}></div>
                  </label>
                </div>

                {editingUser && formData.acesso_sistema && (
                  <div className="mt-4 flex justify-end">
                    <button 
                      type="button"
                      onClick={handleResetPassword}
                      className="flex items-center gap-2 text-sm font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-4 py-2 rounded-lg transition-colors"
                    >
                      <KeyRound className="w-4 h-4" />
                      Redefinir Senha Padrão
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                {canEdit && (
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                  >
                    Salvar Usuário
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Confirmation Modal */}
      {isResetPasswordModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-gray-800">
                Redefinir Senha
              </h3>
              <button onClick={() => setIsResetPasswordModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-6">
                Tem certeza que deseja redefinir a senha deste usuário para o padrão <strong>(142536)</strong>?
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsResetPasswordModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={confirmResetPassword}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors"
                >
                  Confirmar Redefinição
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
