import React, { useState, useEffect } from 'react';
import { Save, Calculator, Search, Filter, PlusCircle, MinusCircle, Box } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../../hooks/usePermissions';

interface MemoriaCalculoTabProps {
  orcamento: any;
  onUpdate: () => void;
}

export default function MemoriaCalculoTab({ orcamento, onUpdate }: MemoriaCalculoTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Orçamento') === 'Total';
  const [itens, setItens] = useState<any[]>(orcamento.itens || []);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);

  // Sync state if orcamento props change
  useEffect(() => {
    setItens(orcamento.itens || []);
  }, [orcamento.itens]);

  const handleInputChange = (id: number, field: string, value: string | number) => {
    setItens(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const toggleGroupCollapse = (itemId: string | number) => {
    setCollapsedGroups(prev => 
      prev.includes(String(itemId)) 
        ? prev.filter(id => id !== String(itemId))
        : [...prev, String(itemId)]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/orcamentos/${orcamento.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itens })
      });

      if (res.ok) {
        toast.success('Memória de cálculo salva com sucesso!');
        onUpdate();
      } else {
        toast.error('Erro ao salvar memória de cálculo');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar memória de cálculo');
    } finally {
      setSaving(false);
    }
  };

  const visiblePlanilhaItems = itens.filter(item => {
    return !collapsedGroups.some(collapsedId => {
      const collapsedGroup = itens.find(p => String(p.id) === collapsedId);
      if (!collapsedGroup) return false;
      return String(item.id) !== collapsedId && String(item.item || '').startsWith(`${collapsedGroup.item}.`);
    });
  });

  const filteredItens = visiblePlanilhaItems.filter(item => 
    String(item.descricao || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(item.item || '').includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-6 h-6 text-orange-500" />
            Memória de Cálculo
          </h3>
          <p className="text-slate-500 text-sm mt-1">Edite as quantidades e o memorial descritivo dos itens do orçamento.</p>
        </div>
        
        {canEdit && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-orange-500 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 font-bold hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="relative w-72">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Buscar item ou descrição..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-3 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-10"></th>
                <th className="px-3 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-24">Item</th>
                <th className="px-3 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-1/4">Descrição</th>
                <th className="px-3 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-20">Unid.</th>
                <th className="px-3 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Memorial de Cálculo</th>
                <th className="px-3 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider w-32">Quantidade</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredItens.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center">
                      <Calculator className="w-12 h-12 text-slate-300 mb-3" />
                      <p className="text-lg font-medium">Nenhum item no orçamento</p>
                      <p className="text-sm mt-1">Adicione itens na guia "Orçamento" primeiro.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItens.map((item) => {
                  const isGroup = item.is_group;
                  const isCollapsed = collapsedGroups.includes(String(item.id));

                  return (
                    <tr 
                      key={item.id} 
                      className={`transition-colors ${
                        isGroup 
                          ? 'bg-blue-50/80 hover:bg-blue-100/90' 
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-4 text-center align-top">
                        {isGroup ? (
                          <button 
                            onClick={() => toggleGroupCollapse(item.id)}
                            className="focus:outline-none hover:text-blue-800 transition-colors"
                            title={isCollapsed ? "Expandir grupo" : "Retrair grupo"}
                          >
                            {isCollapsed ? (
                              <PlusCircle className="w-5 h-5 text-blue-600 mx-auto" />
                            ) : (
                              <MinusCircle className="w-5 h-5 text-blue-600 mx-auto" />
                            )}
                          </button>
                        ) : (
                          <Box className="w-4 h-4 text-slate-400 mx-auto" />
                        )}
                      </td>
                      <td className={`px-3 py-4 whitespace-nowrap text-sm align-top ${isGroup ? 'font-bold text-slate-900' : 'font-bold text-slate-700'}`}>
                        {item.item}
                      </td>
                      
                      {isGroup ? (
                        <td className="px-3 py-4 text-sm align-top" colSpan={4}>
                          <div className="font-bold uppercase tracking-wider text-blue-900" title={item.descricao}>
                            {item.descricao}
                          </div>
                        </td>
                      ) : (
                        <>
                          <td className="px-3 py-4 text-sm text-slate-600 align-top">
                            <div className="max-w-xs truncate" title={item.descricao}>{item.descricao}</div>
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap text-sm text-center text-slate-500 font-medium align-top">
                            {item.unidade}
                          </td>
                          <td className="px-3 py-4 text-sm align-top">
                            <textarea
                              value={item.memoria_calculo || ''}
                              onChange={(e) => handleInputChange(item.id, 'memoria_calculo', e.target.value)}
                              disabled={!canEdit}
                              placeholder="Ex: 2 * 3.5 * 1.2"
                              className="w-full min-h-[60px] p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none resize-y text-sm disabled:opacity-50"
                            />
                          </td>
                          <td className="px-3 py-4 whitespace-nowrap text-sm text-right align-top">
                            <input
                              type="number"
                              value={item.quantidade}
                              onChange={(e) => handleInputChange(item.id, 'quantidade', Number(e.target.value))}
                              disabled={!canEdit}
                              step="0.01"
                              className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none text-right font-bold text-slate-700 disabled:opacity-50"
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
