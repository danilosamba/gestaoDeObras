import React, { useState, useEffect } from 'react';
import { Save, User, Search, CheckSquare, Square, Users, X, Shield, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../hooks/usePermissions';

const MODULOS = [
  'Dashboard',
  'Obras',
  'Diário de Obra',
  'Relatório Fotográfico',
  'Medição de Obra',
  'Orçamento',
  'Compras - Solicitar Material',
  'Compras - Mapas de Cotação',
  'Compras - Pedidos de Compra',
  'Estoque',
  'Documentos',
  'Tarefas',
  'Equipe',
  'Gestão de Equipe',
  'Equipamentos',
  'Caixa',
  'Financeiro',
  'Configurações'
];

interface AcessoIndividualTabProps {
  modulosPermitidos?: string[];
}

export default function AcessoIndividualTab({ modulosPermitidos = [] }: AcessoIndividualTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Configurações') === 'Total';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [acessosIndividuais, setAcessosIndividuais] = useState<Record<number, Record<string, 'Total' | 'Consulta' | 'Nenhum'>>>({});
  const [bulkAcessos, setBulkAcessos] = useState<Record<string, 'Total' | 'Consulta' | 'Nenhum'>>({});

  const modulosParaExibir = modulosPermitidos.length > 0 
    ? MODULOS.filter(m => {
        if (m.startsWith('Compras - ')) return modulosPermitidos.includes('Compras');
        return modulosPermitidos.includes(m);
      })
    : MODULOS;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const [resUsers, resAcessos] = await Promise.all([
          fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-individual', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (resUsers.ok) {
          const data = await resUsers.json();
          setUsuarios(data);
        }
        if (resAcessos.ok) {
          const data = await resAcessos.json();
          // Migration: if data is old format (Record<number, string[]>), convert it
          const migrated: Record<number, Record<string, 'Total' | 'Consulta' | 'Nenhum'>> = {};
          
          const firstKey = Object.keys(data)[0];
          const isOldFormat = firstKey && Array.isArray(data[firstKey]);

          if (isOldFormat) {
            Object.keys(data).forEach(userId => {
              const uId = Number(userId);
              migrated[uId] = {};
              MODULOS.forEach(m => {
                const oldModuleKey = m.startsWith('Compras - ') ? 'Compras' : m;
                if (data[userId]?.includes(oldModuleKey)) {
                  migrated[uId][m] = 'Total';
                } else {
                  migrated[uId][m] = 'Nenhum';
                }
              });
            });
            setAcessosIndividuais(migrated);
          } else {
            setAcessosIndividuais(data);
          }
        }
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredUsuarios = usuarios.filter(u => 
    u.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleUserSelection = (userId: number) => {
    setSelectedUsers(prev => {
      const isSelected = prev.includes(userId);
      if (isSelected) {
        return prev.filter(id => id !== userId);
      } else {
        // If selecting a single user, load their current access into bulkAcessos
        if (prev.length === 0) {
          setBulkAcessos(acessosIndividuais[userId] || {});
        } else {
          // If selecting multiple, maybe clear bulkAcessos or keep current
        }
        return [...prev, userId];
      }
    });
  };

  const handleSetBulkLevel = (modulo: string, level: 'Total' | 'Consulta' | 'Nenhum') => {
    setBulkAcessos(prev => ({
      ...prev,
      [modulo]: level
    }));
  };

  const handleClearIndividualAccess = async () => {
    if (selectedUsers.length === 0) return;
    
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const newAcessos = { ...acessosIndividuais };
      selectedUsers.forEach(userId => {
        delete newAcessos[userId];
      });

      const res = await fetch('/api/configuracao-acesso-individual', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newAcessos)
      });

      if (res.ok) {
        setAcessosIndividuais(newAcessos);
        toast.success('Acessos individuais removidos com sucesso!');
        setSelectedUsers([]);
        setBulkAcessos({});
      } else {
        toast.error('Erro ao remover acessos');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao remover acessos');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBulk = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Selecione ao menos um usuário');
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const newAcessos = { ...acessosIndividuais };
      selectedUsers.forEach(userId => {
        newAcessos[userId] = bulkAcessos;
      });

      const res = await fetch('/api/configuracao-acesso-individual', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newAcessos)
      });

      if (res.ok) {
        setAcessosIndividuais(newAcessos);
        toast.success('Acessos individuais atualizados com sucesso!');
        setSelectedUsers([]);
        setBulkAcessos({});
      } else {
        toast.error('Erro ao salvar acessos');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar acessos');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <User className="w-5 h-5 text-orange-500" />
            Acesso Individual Personalizado
          </h3>
          <p className="text-sm text-slate-500">Defina permissões específicas para usuários selecionados.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Usuários */}
        <div className="lg:col-span-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Buscar funcionário pelo nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm max-h-[600px] overflow-y-auto">
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Funcionários ({filteredUsuarios.length})</span>
              {selectedUsers.length > 0 && (
                <button 
                  onClick={() => setSelectedUsers([])}
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  Limpar Seleção
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-100">
              {filteredUsuarios.map(u => (
                <button
                  key={u.id}
                  onClick={() => toggleUserSelection(u.id)}
                  className={`w-full text-left p-4 flex items-center gap-3 transition-colors ${
                    selectedUsers.includes(u.id) ? 'bg-orange-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                    selectedUsers.includes(u.id) ? 'bg-orange-600 text-white' : 'bg-white border border-slate-200 text-transparent'
                  }`}>
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-800 text-sm truncate">{u.nome}</p>
                      {acessosIndividuais[u.id] && (
                        <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full ml-2">
                          Personalizado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{u.setor} • {u.perfil}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Atribuição de Acesso */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800">Atribuir Acessos</h4>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedUsers.length === 0 
                    ? 'Selecione um ou mais usuários ao lado para configurar seus acessos.' 
                    : `${selectedUsers.length} usuário(s) selecionado(s). Marque os módulos abaixo.`}
                </p>
              </div>
              <div className="flex gap-2">
                {canEdit && (
                  <>
                    <button
                      onClick={handleClearIndividualAccess}
                      disabled={saving || selectedUsers.length === 0}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold hover:bg-slate-200 transition-all disabled:opacity-50"
                      title="Remover acesso individual e usar acesso do setor"
                    >
                      <X className="w-4 h-4" />
                      Remover
                    </button>
                    <button
                      onClick={handleSaveBulk}
                      disabled={saving || selectedUsers.length === 0}
                      className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-all disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      {saving ? 'Salvando...' : 'Salvar Acessos'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {modulosParaExibir.map(modulo => {
                const level = bulkAcessos[modulo] || 'Nenhum';
                return (
                  <div
                    key={modulo}
                    className={`flex flex-col gap-2 p-4 rounded-xl border transition-all ${
                      selectedUsers.length === 0 ? 'opacity-50 cursor-not-allowed' :
                      level !== 'Nenhum' ? 'bg-orange-50 border-orange-200 ring-1 ring-orange-200' : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <span className="text-sm font-bold text-slate-800">{modulo}</span>
                    <select
                      disabled={selectedUsers.length === 0 || !canEdit}
                      value={level}
                      onChange={(e) => handleSetBulkLevel(modulo, e.target.value as any)}
                      className={`text-xs font-bold px-2 py-1.5 rounded-lg border outline-none transition-all w-full ${
                        level === 'Total' ? 'bg-orange-600 text-white border-orange-700' :
                        level === 'Consulta' ? 'bg-blue-600 text-white border-blue-700' :
                        'bg-white text-slate-500 border-slate-200'
                      } ${!canEdit ? 'cursor-not-allowed opacity-80' : ''}`}
                    >
                      <option value="Nenhum">Nenhum Acesso</option>
                      <option value="Consulta">Apenas Consulta</option>
                      <option value="Total">Acesso Total</option>
                    </select>
                  </div>
                );
              })}
            </div>

            {selectedUsers.length > 0 && (
              <div className="p-4 bg-orange-50 border-t border-orange-100">
                <p className="text-xs text-orange-700 font-medium flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Atenção: Ao salvar, as permissões acima substituirão as configurações atuais de todos os usuários selecionados.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
