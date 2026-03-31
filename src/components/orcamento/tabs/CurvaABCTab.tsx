import React, { useState, useMemo } from 'react';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';

interface CurvaABCTabProps {
  orcamento: any;
}

export default function CurvaABCTab({ orcamento }: CurvaABCTabProps) {
  const [openAccordions, setOpenAccordions] = useState<string[]>(['A']);

  const toggleAccordion = (id: string) => {
    setOpenAccordions(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const abcData = useMemo(() => {
    const itens = (orcamento.itens || []).filter((item: any) => !item.is_group);
    const totalBudget = itens.reduce((acc: number, item: any) => acc + (Number(item.total_bdi) || 0), 0);
    
    // Sort by total value descending
    const sortedItens = [...itens].sort((a, b) => (Number(b.total_bdi) || 0) - (Number(a.total_bdi) || 0));
    
    const curvaParams = orcamento.parametros?.curva_abc || { a: 80, b: 15, c: 5 };
    
    let cumulativeValue = 0;
    const classified = {
      A: [] as any[],
      B: [] as any[],
      C: [] as any[]
    };

    sortedItens.forEach(item => {
      const val = Number(item.total_bdi) || 0;
      cumulativeValue += val;
      const cumulativePercentage = totalBudget > 0 ? (cumulativeValue / totalBudget) * 100 : 0;

      if (cumulativePercentage <= curvaParams.a) {
        classified.A.push({ ...item, cumulativePercentage });
      } else if (cumulativePercentage <= (curvaParams.a + curvaParams.b)) {
        classified.B.push({ ...item, cumulativePercentage });
      } else {
        classified.C.push({ ...item, cumulativePercentage });
      }
    });

    return classified;
  }, [orcamento.itens, orcamento.parametros?.curva_abc]);

  const renderTable = (itens: any[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead className="text-[10px] text-slate-500 uppercase bg-slate-50 font-bold border-b border-slate-200">
          <tr>
            <th className="px-3 py-2 w-16">Item</th>
            <th className="px-3 py-2 w-24">Código</th>
            <th className="px-3 py-2 w-24">Base</th>
            <th className="px-3 py-2">Descrição</th>
            <th className="px-3 py-2 w-12 text-center">Und</th>
            <th className="px-3 py-2 w-20 text-right">Quant.</th>
            <th className="px-3 py-2 w-24 text-right">Valor Unit</th>
            <th className="px-3 py-2 w-28 text-right">Valor com BDI</th>
            <th className="px-3 py-2 w-28 text-right">Total</th>
            <th className="px-3 py-2 w-16 text-right">% Acum.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {itens.map((item) => (
            <tr key={item.id} className="hover:bg-slate-50 transition-colors">
              <td className="px-3 py-2 font-medium text-slate-500">{item.item}</td>
              <td className="px-3 py-2 text-slate-500">{item.codigo}</td>
              <td className="px-3 py-2 text-slate-500">{item.banco}</td>
              <td className="px-3 py-2 text-slate-700 font-medium">{item.descricao}</td>
              <td className="px-3 py-2 text-center text-slate-500">{item.unidade}</td>
              <td className="px-3 py-2 text-right text-slate-600">{item.quantidade}</td>
              <td className="px-3 py-2 text-right text-slate-600">
                {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(item.valor_unitario)}
              </td>
              <td className="px-3 py-2 text-right text-slate-600">
                {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(item.valor_unitario_bdi)}
              </td>
              <td className="px-3 py-2 text-right font-bold text-slate-800">
                {new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(item.total_bdi)}
              </td>
              <td className="px-3 py-2 text-right text-slate-400 font-mono">
                {item.cumulativePercentage.toFixed(2)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const sections = [
    { id: 'A', label: 'Curva A', color: 'bg-emerald-500', items: abcData.A, description: 'Itens de maior valor (Geralmente 80% do valor total)' },
    { id: 'B', label: 'Curva B', color: 'bg-orange-500', items: abcData.B, description: 'Itens de valor intermediário (Geralmente 15% do valor total)' },
    { id: 'C', label: 'Curva C', color: 'bg-slate-400', items: abcData.C, description: 'Itens de menor valor (Geralmente 5% do valor total)' },
  ];

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-orange-500" />
            Curva ABC de Serviços
          </h3>
          <p className="text-slate-500 text-sm mt-1">Classificação automática baseada no peso financeiro de cada item.</p>
        </div>
      </div>

      <div className="space-y-3">
        {sections.map(section => (
          <div key={section.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <button
              onClick={() => toggleAccordion(section.id)}
              className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg ${section.color} flex items-center justify-center text-white font-bold text-xl`}>
                  {section.id}
                </div>
                <div className="text-left">
                  <h4 className="font-bold text-slate-800">{section.label}</h4>
                  <p className="text-xs text-slate-500">{section.description}</p>
                </div>
                <div className="ml-4 px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-600">
                  {section.items.length} itens
                </div>
                <div className="px-3 py-1 bg-orange-50 rounded-full text-xs font-bold text-orange-600">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    section.items.reduce((acc, item) => acc + (Number(item.total_bdi) || 0), 0)
                  )}
                </div>
              </div>
              {openAccordions.includes(section.id) ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
            </button>

            {openAccordions.includes(section.id) && (
              <div className="p-4 border-t border-slate-100">
                {section.items.length > 0 ? (
                  renderTable(section.items)
                ) : (
                  <div className="py-8 text-center text-slate-400 italic text-sm">
                    Nenhum item nesta categoria.
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
