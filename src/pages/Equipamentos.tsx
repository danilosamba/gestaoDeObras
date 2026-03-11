import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Truck, MapPin, User, Settings, Edit, Trash2, X, Save, ArrowRightLeft, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Equipamentos() {
  const [equipamentos, setEquipamentos] = useState([]);
  const [obras, setObras] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'todos' | 'por_obra'>('todos');
  const [selectedObraId, setSelectedObraId] = useState<number | null>(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMovimentarModalOpen, setIsMovimentarModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'Máquina',
    patrimonio: '',
    status: 'Disponível',
    obra_id: '',
    responsavel_id: ''
  });

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resEquipamentos, resObras, resUsuarios] = await Promise.all([
        fetch('/api/equipamentos', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (resEquipamentos.ok) setEquipamentos(await resEquipamentos.json());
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

  const handleOpenModal = (equipamento?: any) => {
    if (equipamento) {
      setEditingId(equipamento.id);
      setFormData({
        nome: equipamento.nome || '',
        tipo: equipamento.tipo || 'Máquina',
        patrimonio: equipamento.patrimonio || '',
        status: equipamento.status || 'Disponível',
        obra_id: equipamento.obra_id?.toString() || '',
        responsavel_id: equipamento.responsavel_id?.toString() || ''
      });
    } else {
      setEditingId(null);
      setFormData({
        nome: '',
        tipo: 'Máquina',
        patrimonio: '',
        status: 'Disponível',
        obra_id: '',
        responsavel_id: ''
      });
    }
    setIsModalOpen(true);
  };

  const handleOpenMovimentarModal = (equipamento: any) => {
    setEditingId(equipamento.id);
    setFormData({
      nome: equipamento.nome || '',
      tipo: equipamento.tipo || 'Máquina',
      patrimonio: equipamento.patrimonio || '',
      status: equipamento.status || 'Disponível',
      obra_id: equipamento.obra_id?.toString() || '',
      responsavel_id: equipamento.responsavel_id?.toString() || ''
    });
    setIsMovimentarModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingId ? `/api/equipamentos/${editingId}` : '/api/equipamentos';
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
        setIsMovimentarModalOpen(false);
        toast.success(editingId ? 'Equipamento atualizado com sucesso!' : 'Equipamento cadastrado com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao salvar equipamento');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar equipamento');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir este equipamento?')) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/equipamentos/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Equipamento excluído com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir equipamento');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir equipamento');
    }
  };

  const obrasComEquipamentos = obras.filter((obra: any) => 
    equipamentos.some((eq: any) => eq.obra_id === obra.id)
  );
  
  const equipamentosSede = equipamentos.filter((eq: any) => !eq.obra_id);

  const renderEquipamentosTable = (equipamentosList: any[]) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Equipamento</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Patrimônio</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Responsável</th>
            <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {loading ? (
            <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
          ) : equipamentosList.length === 0 ? (
            <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhum equipamento encontrado.</td></tr>
          ) : (
            equipamentosList.map((eq: any) => (
              <tr key={eq.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-bold text-gray-900">{eq.nome}</div>
                      <div className="text-xs text-gray-500">{eq.tipo}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">{eq.patrimonio}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="w-4 h-4 mr-1 text-slate-400" />
                    {eq.obra_nome || 'Sede / Almoxarifado'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="w-4 h-4 mr-1 text-slate-400" />
                    {eq.responsavel_nome || '-'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    eq.status === 'Em Uso' ? 'bg-blue-100 text-blue-800' :
                    eq.status === 'Disponível' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {eq.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end gap-3 text-gray-400">
                    <button onClick={() => handleOpenMovimentarModal(eq)} className="hover:text-orange-500" title="Movimentar"><ArrowRightLeft className="w-5 h-5" /></button>
                    <button onClick={() => handleOpenModal(eq)} className="hover:text-blue-500" title="Editar"><Edit className="w-5 h-5" /></button>
                    <button onClick={() => handleDelete(eq.id)} className="hover:text-red-500" title="Excluir"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-2xl font-bold text-gray-800">Gestão de Equipamentos</h2>
        <div className="flex gap-4">
          <button 
            onClick={() => handleOpenModal()}
            className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Equipamento
          </button>
        </div>
      </div>

      <div className="flex border-b border-gray-200 mb-4">
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'todos'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          onClick={() => setActiveTab('todos')}
        >
          Todos os Equipamentos
        </button>
        <button
          className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'por_obra'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
          onClick={() => {
            setActiveTab('por_obra');
            setSelectedObraId(null);
          }}
        >
          Por Obra
        </button>
      </div>

      {activeTab === 'todos' && (
        <>
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-2">
              <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2 hover:bg-gray-50">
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
                placeholder="Buscar equipamento..." 
                className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
              />
            </div>
          </div>
          {renderEquipamentosTable(equipamentos)}
        </>
      )}

      {activeTab === 'por_obra' && (
        <div className="flex gap-6">
          <div className="w-1/4 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-fit">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-gray-700">Obras com Equipamentos</h3>
            </div>
            <div className="divide-y divide-gray-100">
              <button
                onClick={() => setSelectedObraId(null)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  selectedObraId === null ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                }`}
              >
                <Building2 className={`w-5 h-5 ${selectedObraId === null ? 'text-orange-500' : 'text-gray-400'}`} />
                <div>
                  <div className={`text-sm font-medium ${selectedObraId === null ? 'text-orange-700' : 'text-gray-700'}`}>Sede / Almoxarifado</div>
                  <div className="text-xs text-gray-500">{equipamentosSede.length} equipamentos</div>
                </div>
              </button>
              {obrasComEquipamentos.map((obra: any) => {
                const count = equipamentos.filter((eq: any) => eq.obra_id === obra.id).length;
                const isSelected = selectedObraId === obra.id;
                return (
                  <button
                    key={obra.id}
                    onClick={() => setSelectedObraId(obra.id)}
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                      isSelected ? 'bg-orange-50 border-l-4 border-orange-500' : 'hover:bg-gray-50 border-l-4 border-transparent'
                    }`}
                  >
                    <Building2 className={`w-5 h-5 ${isSelected ? 'text-orange-500' : 'text-gray-400'}`} />
                    <div>
                      <div className={`text-sm font-medium ${isSelected ? 'text-orange-700' : 'text-gray-700'}`}>{obra.nome}</div>
                      <div className="text-xs text-gray-500">{count} equipamentos</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="w-3/4">
            {renderEquipamentosTable(
              selectedObraId === null 
                ? equipamentosSede 
                : equipamentos.filter((eq: any) => eq.obra_id === selectedObraId)
            )}
          </div>
        </div>
      )}

      {/* Modal Novo/Editar Equipamento */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? 'Editar Equipamento' : 'Novo Equipamento'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Equipamento *</label>
                  <input 
                    type="text" 
                    value={formData.nome}
                    onChange={e => setFormData({...formData, nome: e.target.value})}
                    required
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                  <select 
                    value={formData.tipo}
                    onChange={e => setFormData({...formData, tipo: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="Máquina">Máquina</option>
                    <option value="Ferramenta">Ferramenta</option>
                    <option value="Estrutura">Estrutura</option>
                    <option value="Veículo">Veículo</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Patrimônio / Placa</label>
                  <input 
                    type="text" 
                    value={formData.patrimonio}
                    onChange={e => setFormData({...formData, patrimonio: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Obra / Localização</label>
                  <select 
                    value={formData.obra_id}
                    onChange={e => setFormData({...formData, obra_id: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Sede / Almoxarifado</option>
                    {obras.map((obra: any) => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Responsável</label>
                  <select 
                    value={formData.responsavel_id}
                    onChange={e => setFormData({...formData, responsavel_id: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Selecione um responsável...</option>
                    {usuarios.map((user: any) => (
                      <option key={user.id} value={user.id}>{user.nome}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                  <select 
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="Disponível">Disponível</option>
                    <option value="Em Uso">Em Uso</option>
                    <option value="Manutenção">Manutenção</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Movimentar Equipamento */}
      {isMovimentarModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                Movimentar Equipamento
              </h3>
              <button 
                onClick={() => setIsMovimentarModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="mb-4">
                <p className="text-sm text-gray-500">Equipamento</p>
                <p className="font-bold text-gray-800">{formData.nome} <span className="text-gray-400 font-normal text-sm">({formData.patrimonio})</span></p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nova Obra / Localização</label>
                <select 
                  value={formData.obra_id}
                  onChange={e => setFormData({...formData, obra_id: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="">Sede / Almoxarifado</option>
                  {obras.map((obra: any) => (
                    <option key={obra.id} value={obra.id}>{obra.nome}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Novo Responsável</label>
                <select 
                  value={formData.responsavel_id}
                  onChange={e => setFormData({...formData, responsavel_id: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="">Selecione um responsável...</option>
                  {usuarios.map((user: any) => (
                    <option key={user.id} value={user.id}>{user.nome}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select 
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                >
                  <option value="Disponível">Disponível</option>
                  <option value="Em Uso">Em Uso</option>
                  <option value="Manutenção">Manutenção</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsMovimentarModalOpen(false)}
                  className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  Movimentar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
