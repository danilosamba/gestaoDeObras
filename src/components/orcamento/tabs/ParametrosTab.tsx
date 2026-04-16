import React, { useState } from 'react';
import { Save, Database, Percent, BarChart3, Building2, Settings, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../../hooks/usePermissions';

interface ParametrosTabProps {
  orcamento: any;
  obra: any;
  onUpdate: () => void;
}

const BASES_DADOS = ['SINAPI', 'SICRO', 'SEINFRA', 'ORSE'];

const TIPOS_CONSTRUCAO = [
  'Construção de Edifícios',
  'Construção de Rodovias e Ferrovias',
  'Construção de Redes de Abastecimento de Água, Coleta de Esgoto e Construções Correlatas',
  'Manutenção e Conservação de Rodovias',
  'Obras Portuárias, Marítimas e Fluviais',
  'Obras de Energia Elétrica',
  'Outras Obras de Engenharia Civil'
];

export default function ParametrosTab({ orcamento, obra, onUpdate }: ParametrosTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Orçamento') === 'Total';
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    bases: orcamento.parametros?.bases || [],
    bdi_adotado: orcamento.parametros?.bdi_adotado || 0,
    bdi_diferenciado: orcamento.parametros?.bdi_diferenciado || 0,
    curva_abc: orcamento.parametros?.curva_abc || { a: 80, b: 15, c: 5 },
    tipo_construcao: orcamento.parametros?.tipo_construcao || '',
    encargos_sociais: orcamento.parametros?.encargos_sociais || {
      tipo: 'Onerado',
      horista: 0,
      mensalista: 0,
      incidir_mao_obra: 'incidir'
    }
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (name.startsWith('curva_abc.')) {
      const key = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        curva_abc: {
          ...prev.curva_abc,
          [key]: Number(value)
        }
      }));
    } else if (name.startsWith('encargos_sociais.')) {
      const key = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        encargos_sociais: {
          ...prev.encargos_sociais,
          [key]: type === 'number' ? Number(value) : value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? Number(value) : value
      }));
    }
  };

  const handleEncargosToggle = () => {
    setFormData(prev => ({
      ...prev,
      encargos_sociais: {
        ...prev.encargos_sociais,
        tipo: prev.encargos_sociais.tipo === 'Onerado' ? 'Desonerado' : 'Onerado'
      }
    }));
  };

  const handleBaseToggle = (base: string) => {
    setFormData(prev => {
      const bases = prev.bases.includes(base)
        ? prev.bases.filter((b: string) => b !== base)
        : [...prev.bases, base];
      return { ...prev, bases };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/orcamentos/${orcamento.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parametros: formData })
      });

      if (res.ok) {
        toast.success('Parâmetros salvos com sucesso!');
        onUpdate();
      } else {
        toast.error('Erro ao salvar parâmetros');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar parâmetros');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
            <Settings className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Parâmetros do Orçamento</h3>
            <p className="text-slate-500 text-xs mt-0.5">Configurações de bases, BDI e regras de cálculo.</p>
          </div>
        </div>
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-bold hover:bg-orange-600 transition-all shadow-sm disabled:opacity-50 text-xs active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bases de Dados */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-2 h-full flex flex-col">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-orange-500" />
              <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Bases de Dados</h4>
            </div>
            <span className="text-[10px] text-slate-400 italic">* Integração via API em breve.</span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 items-center">
            {BASES_DADOS.map(base => (
              <label key={base} className={`flex items-center gap-2 p-2.5 rounded-lg border ${canEdit ? 'cursor-pointer' : 'cursor-default'} transition-all ${formData.bases.includes(base) ? 'border-orange-500 bg-orange-50/50 ring-1 ring-orange-500/20' : 'border-slate-200 hover:border-orange-200 hover:bg-slate-50'}`}>
                <input
                  type="checkbox"
                  checked={formData.bases.includes(base)}
                  onChange={() => canEdit && handleBaseToggle(base)}
                  disabled={!canEdit}
                  className="w-3.5 h-3.5 text-orange-500 rounded border-slate-300 focus:ring-orange-500 disabled:opacity-50"
                />
                <span className="font-bold text-slate-700 text-xs">{base}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Tipo de Construção */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-1 h-full flex flex-col">
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <Building2 className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Tipo de Construção</h4>
          </div>
          
          <div className="flex-1 flex flex-col justify-center">
            <select
              name="tipo_construcao"
              value={formData.tipo_construcao}
              onChange={handleChange}
              disabled={!canEdit}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none transition-all disabled:opacity-50"
            >
              <option value="">Selecione o tipo...</option>
              {TIPOS_CONSTRUCAO.map(tipo => (
                <option key={tipo} value={tipo}>{tipo}</option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-2 italic text-center">Baseado no Acórdão TCU 2622/2013.</p>
          </div>
        </div>

        {/* Encargos Sociais */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-2 h-full flex flex-col">
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <Users className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Encargos Sociais</h4>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
            <div className="flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Regime</span>
                <button
                  type="button"
                  onClick={() => canEdit && handleEncargosToggle()}
                  disabled={!canEdit}
                  className={`relative inline-flex h-6 w-32 items-center rounded-full transition-colors focus:outline-none ring-1 ring-slate-200 disabled:opacity-50 ${
                    formData.encargos_sociais.tipo === 'Onerado' ? 'bg-slate-100' : 'bg-orange-100'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-14 transform rounded-full bg-white shadow-sm transition-transform flex items-center justify-center text-[8px] font-black uppercase ${
                      formData.encargos_sociais.tipo === 'Onerado' ? 'translate-x-1 text-slate-600' : 'translate-x-[68px] text-orange-600'
                    }`}
                  >
                    {formData.encargos_sociais.tipo}
                  </span>
                  <span className={`absolute left-2 text-[8px] font-black uppercase transition-opacity ${formData.encargos_sociais.tipo === 'Onerado' ? 'opacity-0' : 'opacity-100 text-orange-600'}`}>
                    Onerado
                  </span>
                  <span className={`absolute right-2 text-[8px] font-black uppercase transition-opacity ${formData.encargos_sociais.tipo === 'Onerado' ? 'opacity-100 text-slate-600' : 'opacity-0'}`}>
                    Deson.
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Horista %</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="encargos_sociais.horista"
                      value={formData.encargos_sociais.horista}
                      onChange={handleChange}
                      disabled={!canEdit}
                      step="0.01"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold">%</span>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Mensalista %</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="encargos_sociais.mensalista"
                      value={formData.encargos_sociais.mensalista}
                      onChange={handleChange}
                      disabled={!canEdit}
                      step="0.01"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 justify-center">
              <label className={`flex items-start gap-3 p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 ${canEdit ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'} transition-colors`}>
                <input
                  type="radio"
                  name="encargos_sociais.incidir_mao_obra"
                  value="incidir"
                  checked={formData.encargos_sociais.incidir_mao_obra === 'incidir'}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="mt-1 w-3.5 h-3.5 text-orange-500 focus:ring-orange-500 border-slate-300 shrink-0 disabled:opacity-50"
                />
                <span className="text-[10px] font-medium text-slate-600 leading-tight mt-0.5">
                  Incidir as Porcentagens dos Encargos Sociais sobre os insumos do tipo Mão de Obra
                </span>
              </label>

              <label className={`flex items-start gap-3 p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 ${canEdit ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'} transition-colors`}>
                <input
                  type="radio"
                  name="encargos_sociais.incidir_mao_obra"
                  value="nao_incidir"
                  checked={formData.encargos_sociais.incidir_mao_obra === 'nao_incidir'}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className="mt-1 w-3.5 h-3.5 text-orange-500 focus:ring-orange-500 border-slate-300 shrink-0 disabled:opacity-50"
                />
                <span className="text-[10px] font-medium text-slate-600 leading-tight mt-0.5">
                  Não incidir as Porcentagens dos Encargos Sociais sobre os insumos do tipo Mão de Obra, somente mostrá-la nos relatórios
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Configuração de BDI */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-1 h-full flex flex-col">
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <Percent className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configuração de BDI</h4>
          </div>
          
          <div className="flex-1 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
              <span className="text-[10px] font-bold text-slate-500 uppercase">BDI Calculado</span>
              <span className="text-xs font-black text-slate-700">{orcamento.parametros?.bdi_calculado?.toFixed(2) || '0.00'}%</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Adotado (%)</label>
                <input
                  type="number"
                  name="bdi_adotado"
                  value={formData.bdi_adotado}
                  onChange={handleChange}
                  disabled={!canEdit}
                  step="0.01"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Diferenc. (%)</label>
                <input
                  type="number"
                  name="bdi_diferenciado"
                  value={formData.bdi_diferenciado}
                  onChange={handleChange}
                  disabled={!canEdit}
                  step="0.01"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Curva ABC Config */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-3 h-full flex flex-col">
          <div className="flex items-center gap-2 mb-4 shrink-0">
            <BarChart3 className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Faixas Curva ABC</h4>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center flex-1">
            <div className="grid grid-cols-3 gap-4 lg:col-span-2">
              {['a', 'b', 'c'].map(cls => (
                <div key={cls} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold text-white shrink-0 ${cls === 'a' ? 'bg-emerald-500' : cls === 'b' ? 'bg-orange-500' : 'bg-slate-400'}`}>
                    {cls.toUpperCase()}
                  </div>
                  <div className="relative flex-1">
                    <input
                      type="number"
                      name={`curva_abc.${cls}`}
                      value={(formData.curva_abc as any)[cls]}
                      onChange={handleChange}
                      disabled={!canEdit}
                      className="w-full px-2 py-1.5 pr-6 bg-slate-50 border border-slate-200 rounded text-slate-700 text-xs font-bold focus:ring-2 focus:ring-orange-500 outline-none disabled:opacity-50"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-[10px] font-bold">%</span>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="p-3 bg-orange-50 text-orange-800 rounded-lg text-[10px] flex gap-3 items-center border border-orange-100 lg:col-span-1 h-full">
              <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse shrink-0" />
              <div className="flex flex-col gap-1 font-medium justify-center">
                <span>Classe A: até <strong>{formData.curva_abc.a}%</strong></span>
                <span>Classe B: próximos <strong>{formData.curva_abc.b}%</strong></span>
                <span>Classe C: restante (<strong>{formData.curva_abc.c}%</strong>)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
