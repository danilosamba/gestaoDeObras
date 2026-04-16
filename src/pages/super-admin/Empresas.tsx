import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Building2, X, KeyRound, Eye, ShieldAlert, Trash } from 'lucide-react';
import toast from 'react-hot-toast';
import { maskCNPJ, maskPhone } from '../../lib/masks';

export default function SuperAdminEmpresas() {
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [planos, setPlanos] = useState<any[]>([
    { id: 1, nome: 'Starter' },
    { id: 2, nome: 'Profissional' },
    { id: 3, nome: 'Enterprise' }
  ]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroPlano, setFiltroPlano] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [empresaToDelete, setEmpresaToDelete] = useState<any>(null);
  const [editingEmpresa, setEditingEmpresa] = useState<any>(null);
  const [formData, setFormData] = useState({
    cnpj: '',
    razao_social: '',
    nome_fantasia: '',
    cnae: '',
    endereco: '',
    email: '',
    telefone: '',
    responsavel_tecnico: '',
    registro_responsavel_tecnico: '',
    tipo_documento: 'CREA',
    numero_registro: '',
    plano_id: 1,
    data_inicio: '',
    data_termino: '',
    modalidade: 'Mensal',
    status: 'Ativo'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resEmpresas, resPlanos] = await Promise.all([
        fetch('/api/super-admin/empresas', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/super-admin/planos', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      if (resEmpresas.ok && resPlanos.ok) {
        const empresas = await resEmpresas.json();
        const planos = await resPlanos.json();
        setEmpresas(empresas);
        setPlanos(planos);
      } else {
        console.error('Failed to fetch data');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (empresa: any = null) => {
    if (empresa) {
      setEditingEmpresa(empresa);
      setFormData({
        cnpj: empresa.cnpj || '',
        razao_social: empresa.razao_social || '',
        nome_fantasia: empresa.nome_fantasia || '',
        cnae: empresa.cnae || '',
        endereco: empresa.endereco || '',
        email: empresa.email || '',
        telefone: empresa.telefone || '',
        responsavel_tecnico: empresa.responsavel_tecnico || '',
        registro_responsavel_tecnico: empresa.registro_responsavel_tecnico || '',
        tipo_documento: empresa.tipo_documento || 'CREA',
        numero_registro: empresa.numero_registro || '',
        plano_id: empresa.plano_id || 1,
        data_inicio: empresa.data_inicio ? new Date(empresa.data_inicio).toISOString().split('T')[0] : '',
        data_termino: empresa.data_termino ? new Date(empresa.data_termino).toISOString().split('T')[0] : '',
        modalidade: empresa.modalidade || 'Mensal',
        status: empresa.status || 'Ativo'
      });
    } else {
      setEditingEmpresa(null);
      const today = new Date();
      const endDate = new Date(today);
      endDate.setDate(endDate.getDate() + 31); // Mensal default
      
      setFormData({
        cnpj: '',
        razao_social: '',
        nome_fantasia: '',
        cnae: '',
        endereco: '',
        email: '',
        telefone: '',
        responsavel_tecnico: '',
        registro_responsavel_tecnico: '',
        tipo_documento: 'CREA',
        numero_registro: '',
        plano_id: 1,
        data_inicio: today.toISOString().split('T')[0],
        data_termino: endDate.toISOString().split('T')[0],
        modalidade: 'Mensal',
        status: 'Ativo'
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingEmpresa(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    let { name, value } = e.target;
    
    if (name === 'cnpj') {
      value = maskCNPJ(value);
    } else if (name === 'telefone') {
      value = maskPhone(value);
    }
    
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      
      if (name === 'data_inicio' || name === 'modalidade') {
        if (newData.modalidade !== 'Personalizado' && newData.data_inicio) {
          const startDate = new Date(newData.data_inicio);
          // Add timezone offset to prevent date shifting
          startDate.setMinutes(startDate.getMinutes() + startDate.getTimezoneOffset());
          
          if (!isNaN(startDate.getTime())) {
            const endDate = new Date(startDate);
            if (newData.modalidade === 'Mensal') {
              endDate.setDate(endDate.getDate() + 31);
            } else if (newData.modalidade === 'Anual') {
              endDate.setDate(endDate.getDate() + 366);
            }
            newData.data_termino = endDate.toISOString().split('T')[0];
          }
        }
      }
      
      return newData;
    });
  };

  const handleDeleteEmpresa = async () => {
    if (!empresaToDelete) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/super-admin/empresas/${empresaToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Cliente excluído permanentemente!');
        fetchData();
        setIsDeleteModalOpen(false);
        setEmpresaToDelete(null);
      } else {
        toast.error('Erro ao excluir cliente');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir cliente');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingEmpresa ? `/api/super-admin/empresas/${editingEmpresa.id}` : '/api/super-admin/empresas';
      const method = editingEmpresa ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        toast.success(editingEmpresa ? 'Empresa atualizada com sucesso!' : 'Empresa cadastrada com sucesso!');
        fetchData();
        handleCloseModal();
      } else {
        toast.error('Erro ao salvar empresa');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar empresa');
    }
  };

  const handleToggleStatus = async (empresa: any) => {
    const newStatus = empresa.status === 'Ativo' ? 'Suspenso' : 'Ativo';
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/super-admin/empresas/${empresa.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        toast.success(`Cliente ${newStatus.toLowerCase()} com sucesso!`);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao alterar status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Ativo': return 'bg-green-100 text-green-800';
      case 'Expirando': return 'bg-yellow-100 text-yellow-800';
      case 'Expirado': return 'bg-orange-100 text-orange-800';
      case 'Suspenso': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredEmpresas = empresas.filter((empresa: any) => {
    const matchSearch = empresa.nome_fantasia?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        empresa.cnpj?.includes(searchTerm) ||
                        empresa.id?.toString() === searchTerm;
    const matchPlano = filtroPlano ? empresa.plano_id?.toString() === filtroPlano : true;
    return matchSearch && matchPlano;
  });

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gestão de Clientes (Empresas)</h2>
        <div className="flex gap-4 items-center">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar por nome, CNPJ ou ID..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none w-64"
            />
          </div>
          <select
            value={filtroPlano}
            onChange={(e) => setFiltroPlano(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
          >
            <option value="">Todos os Planos</option>
            {planos.map(p => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>
          <button 
            onClick={() => handleOpenModal()}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Cliente
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">ID / Cliente</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Plano</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Início / Término</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="text-center py-8 text-slate-500">Carregando...</td></tr>
            ) : filteredEmpresas.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-8 text-slate-500">Nenhum cliente encontrado.</td></tr>
            ) : (
              filteredEmpresas.map((empresa: any) => {
                const plano = planos.find(p => p.id === Number(empresa.plano_id));
                return (
                  <tr key={empresa.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                            {empresa.nome_fantasia?.substring(0, 2).toUpperCase() || 'EM'}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-bold text-gray-900">#{empresa.id} - {empresa.nome_fantasia}</div>
                          <div className="text-sm text-gray-500">{empresa.cnpj}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{plano?.nome || 'Sem plano'}</div>
                      <div className="text-xs text-gray-500">{empresa.modalidade}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{empresa.data_inicio ? new Date(empresa.data_inicio).toLocaleDateString('pt-BR') : '-'}</div>
                      <div className="text-xs text-gray-500">até {empresa.data_termino ? new Date(empresa.data_termino).toLocaleDateString('pt-BR') : '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(empresa.status)}`}>
                        {empresa.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-3 text-gray-400 items-center">
                        <button onClick={() => handleOpenModal(empresa)} className="hover:text-blue-500" title="Ver / Editar">
                          <Eye className="w-5 h-5" />
                        </button>
                        <button onClick={() => {
                          setEmpresaToDelete(empresa);
                          setIsDeleteModalOpen(true);
                        }} className="hover:text-red-500" title="Excluir Permanentemente">
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <label className="relative inline-flex items-center cursor-pointer" title="Ativar / Desativar">
                          <input 
                            type="checkbox" 
                            checked={empresa.status === 'Ativo'}
                            onChange={() => handleToggleStatus(empresa)}
                            className="sr-only peer" 
                          />
                          <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                        </label>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-10">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-orange-500" />
                {editingEmpresa ? 'Editar Cliente' : 'Novo Cliente'}
              </h3>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="md:col-span-2">
                  <h4 className="text-sm font-bold text-gray-800 mb-3 border-b pb-2">Dados da Empresa</h4>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CNPJ *</label>
                  <input type="text" name="cnpj" value={formData.cnpj} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CNAE Principal</label>
                  <input type="text" name="cnae" value={formData.cnae} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Razão Social *</label>
                  <input type="text" name="razao_social" value={formData.razao_social} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome Fantasia *</label>
                  <input type="text" name="nome_fantasia" value={formData.nome_fantasia} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Endereço Completo</label>
                  <input type="text" name="endereco" value={formData.endereco} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">E-mail (Login do Admin) *</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp *</label>
                  <input type="text" name="telefone" value={formData.telefone} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>

                <div className="md:col-span-2 mt-4">
                  <h4 className="text-sm font-bold text-gray-800 mb-3 border-b pb-2">Responsável Técnico</h4>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Responsável Técnico</label>
                  <input type="text" name="responsavel_tecnico" value={formData.responsavel_tecnico} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nº do Registro do Resp. Técnico</label>
                  <input type="text" name="registro_responsavel_tecnico" value={formData.registro_responsavel_tecnico} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo do Documento</label>
                  <select name="tipo_documento" value={formData.tipo_documento} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none">
                    <option value="CREA">CREA</option>
                    <option value="CAU">CAU</option>
                    <option value="CFT">CFT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nº do Registro</label>
                  <input type="text" name="numero_registro" value={formData.numero_registro} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>

                <div className="md:col-span-2 mt-4">
                  <h4 className="text-sm font-bold text-gray-800 mb-3 border-b pb-2">Dados do Plano</h4>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Plano de Acesso *</label>
                  <select name="plano_id" value={formData.plano_id} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none">
                    <option value="">Selecione um plano</option>
                    {planos.map(p => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Modalidade *</label>
                  <select name="modalidade" value={formData.modalidade} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none">
                    <option value="Mensal">Mensal</option>
                    <option value="Anual">Anual</option>
                    <option value="Personalizado">Personalizado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Início *</label>
                  <input type="date" name="data_inicio" value={formData.data_inicio} onChange={handleChange} required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data de Término *</label>
                  <input 
                    type="date" 
                    name="data_termino" 
                    value={formData.data_termino} 
                    onChange={handleChange} 
                    required 
                    disabled={formData.modalidade !== 'Personalizado'}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${formData.modalidade !== 'Personalizado' ? 'bg-gray-100 cursor-not-allowed' : ''}`} 
                  />
                </div>
              </div>

              {!editingEmpresa && (
                <div className="bg-blue-50 text-blue-800 p-4 rounded-lg mb-6 flex gap-3 items-start">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold mb-1">Atenção!</p>
                    <p>Ao cadastrar este cliente, um usuário administrador será criado automaticamente com o e-mail informado e a senha padrão <strong>142536</strong>.</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 transition-colors">
                  {editingEmpresa ? 'Salvar Alterações' : 'Cadastrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden p-6">
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <ShieldAlert className="w-8 h-8" />
              <h3 className="text-xl font-bold">Confirmar Exclusão</h3>
            </div>
            
            <p className="text-gray-600 mb-6">
              Tem certeza que deseja excluir o cliente <span className="font-bold text-gray-800">{empresaToDelete?.nome_fantasia}</span> permanentemente? 
              <br /><br />
              Esta ação <span className="text-red-600 font-bold">não pode ser desfeita</span> e todos os dados associados (obras, usuários, etc) serão perdidos.
            </p>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setEmpresaToDelete(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleDeleteEmpresa}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
              >
                Sim, Excluir Permanentemente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
