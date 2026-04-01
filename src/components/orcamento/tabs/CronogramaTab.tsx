import React, { useState, useEffect } from 'react';
import { Save, MinusCircle, PlusCircle, ChevronUp, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

interface CronogramaTabProps {
  orcamento: any;
  obra: any;
}

export default function CronogramaTab({ orcamento, obra }: CronogramaTabProps) {
  const [periodoDias, setPeriodoDias] = useState(30);
  const [numParcelas, setNumParcelas] = useState(1);
  const [cronogramaData, setCronogramaData] = useState<Record<string, number[]>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const itens = orcamento?.itens || [];

  useEffect(() => {
    fetchCronograma();
  }, [obra.id]);

  const fetchCronograma = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/cronogramas/obra/${obra.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.dados) {
          setPeriodoDias(Number(data.periodo_dias) || 30);
          setNumParcelas(Number(data.num_parcelas) || 1);
          setCronogramaData(data.dados);
        } else {
          initializeCronogramaData(1);
        }
      } else {
        initializeCronogramaData(1);
      }
    } catch (error) {
      console.error(error);
      initializeCronogramaData(1);
    } finally {
      setLoading(false);
    }
  };

  const initializeCronogramaData = (parcelas: number) => {
    const initialData: Record<string, number[]> = {};
    itens.forEach((item: any) => {
      if (!item.is_group) {
        initialData[item.id] = Array(parcelas).fill(0);
      }
    });
    setCronogramaData(initialData);
    
    // Collapse all groups initially
    const allGroupIds = itens.filter((i: any) => i.is_group).map((i: any) => String(i.id));
    setCollapsedGroups(allGroupIds);
  };

  const getGroupTotalValue = (groupItem: string): number => {
    if (!groupItem) return 0;
    return itens
      .filter((i: any) => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`))
      .reduce((acc: number, i: any) => acc + ((i.quantidade || 0) * (i.valor_unitario_bdi || 0)), 0);
  };

  const getItemTotalPercentage = (itemId: string): number => {
    return (cronogramaData[itemId] || []).reduce((acc, val) => acc + (val || 0), 0);
  };

  const getGroupTotalPercentage = (groupItem: string): number => {
    if (!groupItem) return 0;
    const itemsInGroup = itens.filter((i: any) => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`));
    if (itemsInGroup.length === 0) return 0;
    
    const totalGroupValue = getGroupTotalValue(groupItem);
    if (totalGroupValue === 0) return 0;

    const totalPercentageValue = itemsInGroup.reduce((acc: number, i: any) => {
      const percentage = getItemTotalPercentage(i.id);
      const itemValue = (i.quantidade || 0) * (i.valor_unitario_bdi || 0);
      return acc + (itemValue * (percentage / 100));
    }, 0);

    return (totalPercentageValue / totalGroupValue) * 100;
  };

  const getGroupParcelaPercentage = (groupItem: string, pIdx: number): number => {
    if (!groupItem) return 0;
    const itemsInGroup = itens.filter((i: any) => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`));
    if (itemsInGroup.length === 0) return 0;
    
    const totalGroupValue = getGroupTotalValue(groupItem);
    if (totalGroupValue === 0) return 0;

    const parcelaValue = itemsInGroup.reduce((acc: number, i: any) => {
      const percentage = cronogramaData[i.id]?.[pIdx] || 0;
      const itemValue = (i.quantidade || 0) * (i.valor_unitario_bdi || 0);
      return acc + (itemValue * (percentage / 100));
    }, 0);

    return (parcelaValue / totalGroupValue) * 100;
  };

  const getGroupParcelaValue = (groupItem: string, pIdx: number): number => {
    if (!groupItem) return 0;
    const itemsInGroup = itens.filter((i: any) => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`));
    return itemsInGroup.reduce((acc: number, i: any) => {
      const percentage = cronogramaData[i.id]?.[pIdx] || 0;
      const itemValue = (i.quantidade || 0) * (i.valor_unitario_bdi || 0);
      return acc + (itemValue * (percentage / 100));
    }, 0);
  };

  const handleAddParcela = () => {
    setNumParcelas(prev => {
      const next = prev + 1;
      setCronogramaData(current => {
        const newData = { ...current };
        Object.keys(newData).forEach(key => {
          newData[key] = [...newData[key], 0];
        });
        return newData;
      });
      return next;
    });
  };

  const handleRemoveParcela = () => {
    if (numParcelas <= 1) return;
    setNumParcelas(prev => {
      const next = prev - 1;
      setCronogramaData(current => {
        const newData = { ...current };
        Object.keys(newData).forEach(key => {
          newData[key] = newData[key].slice(0, -1);
        });
        return newData;
      });
      return next;
    });
  };

  const handleSaveCronograma = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/cronogramas/obra/${obra.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          periodo_dias: periodoDias,
          num_parcelas: numParcelas,
          data: cronogramaData
        })
      });

      if (res.ok) {
        toast.success('Cronograma salvo com sucesso!');
      } else {
        toast.error('Erro ao salvar cronograma');
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao salvar cronograma');
    }
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups(prev => 
      prev.includes(String(groupId)) 
        ? prev.filter(id => id !== String(groupId))
        : [...prev, String(groupId)]
    );
  };

  const visibleItens = itens.filter((item: any) => {
    return !collapsedGroups.some(collapsedId => {
      const collapsedGroup = itens.find((p: any) => String(p.id) === collapsedId);
      if (!collapsedGroup) return false;
      return String(item.id) !== collapsedId && String(item.item || '').startsWith(`${collapsedGroup.item}.`);
    });
  });

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando cronograma...</div>;
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 shrink-0">
        <div className="flex flex-wrap gap-4 items-center w-full sm:w-auto">
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg p-1">
            <button 
              onClick={handleRemoveParcela}
              className="p-2 hover:bg-slate-100 rounded-md text-slate-600 transition-colors"
              title="Remover Parcela"
            >
              <MinusCircle className="w-5 h-5" />
            </button>
            <div className="px-3 text-center min-w-[80px]">
              <span className="block text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Parcelas</span>
              <span className="text-lg font-bold text-slate-700 leading-none">{numParcelas}</span>
            </div>
            <button 
              onClick={handleAddParcela}
              className="p-2 hover:bg-slate-100 rounded-md text-slate-600 transition-colors"
              title="Adicionar Parcela"
            >
              <PlusCircle className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg p-1">
            <div className="px-3 py-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase leading-none mb-1">Período (Dias)</label>
              <input 
                type="number" 
                value={periodoDias}
                onChange={(e) => setPeriodoDias(Math.max(1, Number(e.target.value)))}
                className="w-16 text-center font-bold text-slate-700 outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 w-full sm:w-auto">
          <button 
            onClick={handleSaveCronograma}
            className="flex-1 sm:flex-none justify-center bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
          >
            <Save className="w-4 h-4" />
            Salvar Cronograma
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="min-w-max">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-y border-slate-200">
                <th className="px-3 py-3 text-xs font-bold text-slate-600 uppercase w-16 sticky left-0 bg-slate-100 z-20">Item</th>
                <th className="px-3 py-3 text-xs font-bold text-slate-600 uppercase w-64 sticky left-16 bg-slate-100 z-20">Descrição</th>
                <th className="px-3 py-3 text-xs font-bold text-slate-600 uppercase text-right w-32 sticky left-80 bg-slate-100 z-20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Valor Total</th>
                {Array.from({ length: numParcelas }).map((_, i) => (
                  <th key={i} className="px-3 py-3 text-xs font-bold text-slate-600 uppercase text-center min-w-[120px] border-l border-slate-200">
                    <div>P{i + 1}</div>
                    <div className="text-[10px] font-normal text-slate-400 mt-1">
                      {periodoDias * (i + 1)} dias
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItens.length === 0 ? (
                <tr>
                  <td colSpan={3 + numParcelas} className="px-4 py-8 text-center text-slate-500">
                    Nenhum item no orçamento.
                  </td>
                </tr>
              ) : (
                visibleItens.map((item: any) => {
                  const isGroup = item.is_group;
                  const isCollapsed = collapsedGroups.includes(String(item.id));
                  const totalValue = isGroup ? getGroupTotalValue(item.item) : ((item.quantidade || 0) * (item.valor_unitario_bdi || 0));
                  const totalPercentage = isGroup ? getGroupTotalPercentage(item.item) : getItemTotalPercentage(item.id);
                  
                  // Determine border color based on total percentage
                  let borderColorClass = "border-transparent";
                  if (totalPercentage > 100) {
                    borderColorClass = "border-red-500";
                  } else if (totalPercentage < 100 && totalPercentage > 0) {
                    borderColorClass = "border-blue-500";
                  } else if (totalPercentage === 100) {
                    borderColorClass = "border-emerald-500";
                  }

                  return (
                    <tr 
                      key={item.id} 
                      className={`hover:bg-slate-50 transition-colors ${isGroup ? 'bg-slate-50/50' : ''}`}
                    >
                      <td className="px-3 py-2 sticky left-0 z-10 bg-inherit">
                        <div className="flex items-center gap-1">
                          {isGroup && (
                            <button 
                              onClick={() => toggleGroup(item.id)}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500"
                            >
                              {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                            </button>
                          )}
                          <span className={`text-sm ${isGroup ? 'font-bold text-slate-800' : 'text-slate-600 ml-6'}`}>
                            {item.item}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 sticky left-16 z-10 bg-inherit">
                        <div className={`text-sm whitespace-normal break-words min-w-[300px] ${isGroup ? 'font-bold text-slate-800' : 'text-slate-600'}`}>
                          {item.descricao}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right sticky left-80 z-10 bg-inherit shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        <div className={`text-sm ${isGroup ? 'font-bold text-slate-800' : 'text-slate-600'}`}>
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalValue)}
                        </div>
                        <div className={`text-[10px] font-bold mt-0.5 ${
                          totalPercentage > 100 ? 'text-red-500' : 
                          totalPercentage === 100 ? 'text-emerald-500' : 
                          totalPercentage > 0 ? 'text-blue-500' : 'text-slate-400'
                        }`}>
                          {totalPercentage.toFixed(2)}%
                        </div>
                      </td>
                      
                      {Array.from({ length: numParcelas }).map((_, pIdx) => {
                        const percentage = isGroup ? getGroupParcelaPercentage(item.item, pIdx) : (cronogramaData[item.id]?.[pIdx] || 0);
                        const value = isGroup ? getGroupParcelaValue(item.item, pIdx) : (totalValue * percentage / 100);
                        
                        return (
                          <td key={pIdx} className="px-3 py-2 border-l border-slate-100 bg-inherit">
                            <div className="flex flex-col items-center gap-1">
                              {isGroup ? (
                                isCollapsed ? (
                                  <div className="relative">
                                    <input
                                      type="number"
                                      min="0"
                                      max="100"
                                      step="0.01"
                                      value={percentage > 0 ? Number(percentage.toFixed(2)) : ''}
                                      onChange={(e) => {
                                        const val = Math.max(0, Number(e.target.value));
                                        setCronogramaData(prev => {
                                          const newData = { ...prev };
                                          const itemsInGroup = itens.filter((i: any) => !i.is_group && String(i.item || '').startsWith(`${item.item}.`));
                                          itemsInGroup.forEach((i: any) => {
                                            if (!newData[i.id]) newData[i.id] = Array(numParcelas).fill(0);
                                            newData[i.id] = [...newData[i.id]];
                                            newData[i.id][pIdx] = val;
                                          });
                                          return newData;
                                        });
                                      }}
                                      className={`w-20 text-center text-sm border-2 rounded p-1 outline-none focus:ring-2 focus:ring-orange-500/20 transition-colors ${borderColorClass}`}
                                      placeholder="0%"
                                    />
                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">%</span>
                                  </div>
                                ) : (
                                  <div className={`w-20 text-center text-sm font-bold text-slate-700 bg-slate-100 py-1.5 border-2 rounded ${borderColorClass}`}>
                                    {percentage.toFixed(2)}%
                                  </div>
                                )
                              ) : (
                                <div className="relative">
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={percentage > 0 ? Number(percentage.toFixed(2)) : ''}
                                    onChange={(e) => {
                                      const val = Math.max(0, Number(e.target.value));
                                      setCronogramaData(prev => {
                                        const newData = { ...prev };
                                        if (!newData[item.id]) newData[item.id] = Array(numParcelas).fill(0);
                                        newData[item.id] = [...newData[item.id]];
                                        newData[item.id][pIdx] = val;
                                        return newData;
                                      });
                                    }}
                                    className={`w-20 text-center text-sm border-2 rounded p-1 outline-none focus:ring-2 focus:ring-orange-500/20 transition-colors ${borderColorClass}`}
                                    placeholder="0%"
                                  />
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">%</span>
                                </div>
                              )}
                              <div className="text-[10px] text-slate-500 font-medium">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                              </div>
                            </div>
                          </td>
                        );
                      })}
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
