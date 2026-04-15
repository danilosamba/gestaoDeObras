import React, { useState, useEffect } from 'react';
import { Save, Shield, CheckSquare, Square } from 'lucide-react';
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
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-orange-500" />
            Acesso por Setor
          </h3>
          <p className="text-sm text-slate-500">Defina quais setores têm acesso a cada módulo do sistema.</p>
        </div>
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Acessos'}
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-4 font-bold text-slate-700 text-sm sticky left-0 bg-slate-50 z-10 border-r border-slate-200">Módulo</th>
                {SETORES.map(setor => (
                  <th key={setor} className="p-4 font-bold text-slate-700 text-xs text-center min-w-[120px] whitespace-nowrap">
                    {setor}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {modulosParaExibir.map(modulo => (
                <tr key={modulo} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 text-sm font-bold text-slate-800 sticky left-0 bg-white z-10 border-r border-slate-200">
                    {modulo}
                  </td>
                  {SETORES.map(setor => {
                    const level = acessos[modulo]?.[setor] || 'Nenhum';
                    return (
                      <td key={setor} className="p-2 text-center min-w-[140px]">
                        <select
                          value={level}
                          disabled={!canEdit}
                          onChange={(e) => handleSetLevel(modulo, setor, e.target.value as any)}
                          className={`text-[10px] font-bold px-2 py-1 rounded-lg border outline-none transition-all w-full ${
                            level === 'Total' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                            level === 'Consulta' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                            'bg-slate-100 text-slate-500 border-slate-200'
                          } ${!canEdit ? 'cursor-not-allowed opacity-80' : ''}`}
                        >
                          <option value="Nenhum">Nenhum</option>
                          <option value="Consulta">Consulta</option>
                          <option value="Total">Total</option>
                        </select>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
