import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Search, Filter, Users, Edit2, Trash2, Mail, Phone, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import FornecedorModal from '../components/FornecedorModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { usePermissions } from '../hooks/usePermissions';

export default function Fornecedores() {
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Compras') === 'Total';

  const [fornecedores, setFornecedores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFornecedor, setEditingFornecedor] = useState<any>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [idToDelete, setIdToDelete] = useState<number | null>(null);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/fornecedores', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setFornecedores(await res.json());
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar fornecedores');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = (id: number) => {
    setIdToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!idToDelete) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/fornecedores/${idToDelete}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Fornecedor excluído!');
        fetchData();
      }
    } catch (error) {
      toast.error('Erro ao excluir');
    } finally {
      setIsDeleteModalOpen(false);
      setIdToDelete(null);
    }
  };

  const handleEdit = (fornecedor: any) => {
    setEditingFornecedor(fornecedor);
    setIsModalOpen(true);
  };

  const filteredFornecedores = fornecedores.filter(f => 
    (f.nome?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (f.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  if (loading || permissionsLoading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/compras')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Cadastro de Fornecedores</h2>
            <p className="text-slate-500">Gerencie sua base de parceiros e fornecedores</p>
          </div>
        </div>
        {canEdit && (
          <button 
            onClick={() => {
              setEditingFornecedor(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Novo Fornecedor
          </button>
        )}
      </div>

      {/* Search and Filter */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome ou e-mail..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Fornecedores Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Carregando fornecedores...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFornecedores.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-400">Nenhum fornecedor encontrado</div>
          ) : (
            filteredFornecedores.map((f) => (
              <div key={f.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 font-bold text-xl">
                    {f.nome.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(f)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      {canEdit ? <Edit2 className="w-4 h-4" /> : <Search className="w-4 h-4" />}
                    </button>
                    {canEdit && (
                      <button 
                        onClick={() => handleDelete(f.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-4">{f.nome}</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <Mail className="w-4 h-4 text-slate-400" />
                    {f.email || 'N/A'}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <Phone className="w-4 h-4 text-slate-400" />
                    {f.telefone || 'N/A'}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {f.endereco ? `${f.endereco}, ${f.uf}` : f.uf}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <FornecedorModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchData}
        fornecedorToEdit={editingFornecedor}
      />

      <ConfirmDeleteModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Fornecedor"
        message="Tem certeza que deseja excluir este fornecedor? Esta ação não poderá ser desfeita."
      />
    </div>
  );
}
