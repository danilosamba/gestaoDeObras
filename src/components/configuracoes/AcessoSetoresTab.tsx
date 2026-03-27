import React, { useState, useEffect } from 'react';
import { Save, Shield, CheckSquare, Square } from 'lucide-react';
import toast from 'react-hot-toast';

const MODULOS = [
  'Dashboard',
  'Obras',
  'Diário de Obra',
  'Relatório Fotográfico',
  'Medição de Obra',
  'Orçamento',
  'Compras',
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acessos, setAcessos] = useState<Record<string, string[]>>({});

  const modulosParaExibir = modulosPermitidos.length > 0 
    ? MODULOS.filter(m => modulosPermitidos.includes(m))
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
          setAcessos(data);
        } else {
          // Initialize with empty arrays if not found
          const initial: Record<string, string[]> = {};
          MODULOS.forEach(m => initial[m] = []);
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

  const handleToggle = (modulo: string, setor: string) => {
    setAcessos(prev => {
      const current = prev[modulo] || [];
      if (current.includes(setor)) {
        return { ...prev, [modulo]: current.filter(s => s !== setor) };
      } else {
        return { ...prev, [modulo]: [...current, setor] };
      }
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      
      // Ensure all modules are included in the saved data
      const dataToSave: Record<string, string[]> = { ...acessos };
      MODULOS.forEach(m => {
        if (!dataToSave[m]) dataToSave[m] = [];
      });

      const res = await fetch('/api/configuracao-acesso-setores', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(dataToSave)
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
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-all disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Salvando...' : 'Salvar Acessos'}
        </button>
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
                    const isChecked = acessos[modulo]?.includes(setor);
                    return (
                      <td key={setor} className="p-4 text-center">
                        <button
                          onClick={() => handleToggle(modulo, setor)}
                          className={`inline-flex items-center justify-center w-6 h-6 rounded transition-colors ${
                            isChecked ? 'text-orange-600' : 'text-slate-300 hover:text-slate-400'
                          }`}
                        >
                          {isChecked ? <CheckSquare className="w-6 h-6" /> : <Square className="w-6 h-6" />}
                        </button>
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
