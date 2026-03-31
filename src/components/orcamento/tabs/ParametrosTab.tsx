import React, { useState } from 'react';
import { Save, Database, Percent, BarChart3, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';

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
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    bases: orcamento.parametros?.bases || [],
    bdi_adotado: orcamento.parametros?.bdi_adotado || 0,
    bdi_diferenciado: orcamento.parametros?.bdi_diferenciado || 0,
    curva_abc: orcamento.parametros?.curva_abc || { a: 80, b: 15, c: 5 },
    tipo_construcao: orcamento.parametros?.tipo_construcao || ''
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
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'number' ? Number(value) : value
      }));
    }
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
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-800">Parâmetros do Orçamento</h3>
          <p className="text-slate-500 text-sm mt-1">Configure as bases, BDI e regras de cálculo para este orçamento.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-orange-500 text-white px-5 py-2 rounded-lg flex items-center gap-2 font-bold hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-50 text-sm"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Salvando...' : 'Salvar Alterações'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Bases de Dados */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-2">
          <h4 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Database className="w-4 h-4 text-orange-500" />
            Bases de Dados
          </h4>
          <p className="text-xs text-slate-500 mb-3">Selecione as bases de referência para os insumos e composições.</p>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {BASES_DADOS.map(base => (
              <label key={base} className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${formData.bases.includes(base) ? 'border-orange-500 bg-orange-50/50' : 'border-slate-200 hover:border-orange-300'}`}>
                <input
                  type="checkbox"
                  checked={formData.bases.includes(base)}
                  onChange={() => handleBaseToggle(base)}
                  className="w-4 h-4 text-orange-500 rounded border-slate-300 focus:ring-orange-500"
                />
                <span className="font-bold text-slate-700 text-sm">{base}</span>
              </label>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-3 italic">* A integração via API com estas bases será disponibilizada em breve.</p>
        </div>

        {/* Tipo de Construção */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <h4 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-orange-500" />
            Tipo de Construção
          </h4>
          <p className="text-xs text-slate-500 mb-3">Selecione o tipo de obra baseado no Acórdão nº 2622/2013 do TCU.</p>
          
          <div>
            <select
              name="tipo_construcao"
              value={formData.tipo_construcao}
              onChange={handleChange}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
            >
              <option value="">Selecione o tipo...</option>
              {TIPOS_CONSTRUCAO.map(tipo => (
                <option key={tipo} value={tipo}>{tipo}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Configuração de BDI */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <h4 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
            <Percent className="w-4 h-4 text-orange-500" />
            Configuração de BDI
          </h4>
          
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">BDI Calculado (%)</label>
              <input
                type="text"
                value="25.00" // Placeholder for calculated BDI
                disabled
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg text-slate-500 text-sm font-medium cursor-not-allowed"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">BDI Adotado (%)</label>
              <input
                type="number"
                name="bdi_adotado"
                value={formData.bdi_adotado}
                onChange={handleChange}
                step="0.01"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">BDI Diferenciado (%)</label>
              <input
                type="number"
                name="bdi_diferenciado"
                value={formData.bdi_diferenciado}
                onChange={handleChange}
                step="0.01"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Curva ABC */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 lg:col-span-2">
          <h4 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-orange-500" />
            Curva ABC de Serviços
          </h4>
          <p className="text-xs text-slate-500 mb-3">Defina as faixas percentuais para a classificação automática.</p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 text-xs font-bold text-slate-700">Classe A</div>
              <div className="relative flex-1">
                <input
                  type="number"
                  name="curva_abc.a"
                  value={formData.curva_abc.a}
                  onChange={handleChange}
                  className="w-full px-3 py-2 pr-8 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">%</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-16 text-xs font-bold text-slate-700">Classe B</div>
              <div className="relative flex-1">
                <input
                  type="number"
                  name="curva_abc.b"
                  value={formData.curva_abc.b}
                  onChange={handleChange}
                  className="w-full px-3 py-2 pr-8 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">%</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-16 text-xs font-bold text-slate-700">Classe C</div>
              <div className="relative flex-1">
                <input
                  type="number"
                  name="curva_abc.c"
                  value={formData.curva_abc.c}
                  onChange={handleChange}
                  className="w-full px-3 py-2 pr-8 bg-white border border-slate-200 rounded-lg text-slate-700 text-sm font-medium focus:ring-2 focus:ring-orange-500 outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">%</span>
              </div>
            </div>
          </div>
          <div className="mt-4 p-3 bg-blue-50 text-blue-800 rounded-lg text-xs flex gap-4 items-center">
            <strong className="whitespace-nowrap">Regra:</strong>
            <div className="flex gap-4 flex-wrap">
              <span>Até {formData.curva_abc.a}% &rarr; <strong>A</strong></span>
              <span>Próximos {formData.curva_abc.b}% &rarr; <strong>B</strong></span>
              <span>Restante ({formData.curva_abc.c}%) &rarr; <strong>C</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
