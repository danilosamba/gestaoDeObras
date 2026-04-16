import React, { useState, useEffect } from 'react';
import { Save, Shield, CheckSquare, Square, Search, Filter, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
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

const SETORES = [
  'Administração Geral',
  'Almoxarife',
  'Atendimento ao Cliente',
  'Cliente',
  'Comercial',
  'Compras',
  'Corretor',
  'Diretoria',
  'Engenharia',
  'Engenharia de Campo',
  'Financeiro',
  'Fornecedor',
  'Logística',
  'Obras (Operacional)',
  'Orçamentista',
  'Orçamentos',
  'Planejamento',
  'Qualidade',
  'Recursos Humanos',
  'Segurança do Trabalho',
  'Suprimentos / Almoxarifado',
  'TI / Tecnologia'
];

interface AcessoSetoresTabProps {
  modulosPermitidos?: string[];
}

export default function AcessoSetoresTab({ modulosPermitidos = [] }: AcessoSetoresTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Configurações') === 'Total';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acessos, setAcessos] = useState<Record<string, Record<string, 'Total' | 'Consulta' | 'Nenhum'>>>({});
  const [selectedSetor, setSelectedSetor] = useState<string>('');

  const modulosParaExibir = modulosPermitidos.length > 0 
    ? MODULOS.filter(m => {
        if (m.startsWith('Compras - ')) return modulosPermitidos.includes('Compras');
        return modulosPermitidos.includes(m);
      })
    : MODULOS;

  useEffect(() => {
    const fetchAcessos = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/configuracao-acesso-setores', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          // Migration: if data is old format (Record<string, string[]>), convert it
          const migrated: Record<string, Record<string, 'Total' | 'Consulta' | 'Nenhum'>> = {};
          
          // Check if data is in the new format or old format
          const firstKey = Object.keys(data)[0];
          const isOldFormat = firstKey && Array.isArray(data[firstKey]);

          if (isOldFormat) {
            MODULOS.forEach(m => {
              migrated[m] = {};
              SETORES.forEach(s => {
                const oldModuleKey = m.startsWith('Compras - ') ? 'Compras' : m;
                if (data[oldModuleKey]?.includes(s)) {
                  migrated[m][s] = 'Total';
                } else {
                  migrated[m][s] = 'Nenhum';
                }
              });
            });
            setAcessos(migrated);
          } else {
            setAcessos(data);
          }
        } else {
          const initial: Record<string, Record<string, 'Total' | 'Consulta' | 'Nenhum'>> = {};
          MODULOS.forEach(m => {
            initial[m] = {};
            SETORES.forEach(s => initial[m][s] = 'Nenhum');
          });
          setAcessos(initial);
        }
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar configurações de acesso');
      } finally {
        setLoading(false);
      }
    };
    fetchAcessos();
  }, []);

  const handleSetLevel = (modulo: string, setor: string, level: 'Total' | 'Consulta' | 'Nenhum') => {
    setAcessos(prev => ({
      ...prev,
      [modulo]: {
        ...(prev[modulo] || {}),
        [setor]: level
      }
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      
      const res = await fetch('/api/configuracao-acesso-setores', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(acessos)
      });
      if (res.ok) {
        toast.success('Configurações de acesso salvas com sucesso!');
      } else {
        toast.error('Erro ao salvar configurações');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Shield className="w-5 h-5 text-orange-500" />
              Acesso por Setor
            </h3>
            <p className="text-sm text-slate-500">Defina quais setores têm acesso a cada módulo do sistema.</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={selectedSetor}
                onChange={(e) => setSelectedSetor(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-orange-500 transition-all appearance-none"
              >
                <option value="">Selecione um Departamento...</option>
                {SETORES.map(setor => (
                  <option key={setor} value={setor}>{setor}</option>
                ))}
              </select>
            </div>
            {selectedSetor && canEdit && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-all disabled:opacity-50 shadow-sm whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!selectedSetor ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center justify-center p-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200"
          >
            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
              <Users className="w-8 h-8 text-slate-300" />
            </div>
            <h4 className="text-lg font-bold text-slate-700 mb-1">Nenhum departamento selecionado</h4>
            <p className="text-slate-500 text-sm max-w-xs text-center">
              Selecione um departamento no menu acima para configurar as permissões de acesso.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={selectedSetor}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          >
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-orange-600" />
                </div>
                <span className="font-bold text-slate-800">Configurando: <span className="text-orange-600">{selectedSetor}</span></span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Módulos ({modulosParaExibir.length})</span>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {modulosParaExibir.map(modulo => {
                  const level = acessos[modulo]?.[selectedSetor] || 'Nenhum';
                  return (
                    <div
                      key={modulo}
                      className={`p-4 rounded-xl border transition-all flex flex-col gap-3 ${
                        level === 'Total' ? 'bg-orange-50 border-orange-200 ring-1 ring-orange-100' :
                        level === 'Consulta' ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-100' :
                        'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-800">{modulo}</span>
                        <div className={`w-2 h-2 rounded-full ${
                          level === 'Total' ? 'bg-orange-500 animate-pulse' :
                          level === 'Consulta' ? 'bg-blue-500' :
                          'bg-slate-300'
                        }`} />
                      </div>
                      
                      <select
                        value={level}
                        disabled={!canEdit}
                        onChange={(e) => handleSetLevel(modulo, selectedSetor, e.target.value as any)}
                        className={`text-xs font-bold px-3 py-2 rounded-lg border outline-none transition-all w-full ${
                          level === 'Total' ? 'bg-white text-orange-700 border-orange-200' :
                          level === 'Consulta' ? 'bg-white text-blue-700 border-blue-200' :
                          'bg-white text-slate-500 border-slate-200'
                        } ${!canEdit ? 'cursor-not-allowed opacity-80' : 'hover:border-orange-300'}`}
                      >
                        <option value="Nenhum">Sem Acesso</option>
                        <option value="Consulta">Apenas Consulta</option>
                        <option value="Total">Acesso Total</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
