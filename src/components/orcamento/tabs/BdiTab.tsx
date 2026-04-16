import React, { useState, useEffect } from 'react';
import { Save, Percent, Info, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../../hooks/usePermissions';

interface BdiTabProps {
  orcamento: any;
  onUpdate: () => void;
}

const DEFAULT_BDI = {
  ac: { taxa: 3.00, obs: '' },
  sg: { taxa: 0.80, obs: '' },
  r: { taxa: 0.97, obs: '' },
  df: { taxa: 0.59, obs: '' },
  l: { taxa: 6.16, obs: '' },
  i_pis: { taxa: 0.65, obs: '' },
  i_cofins: { taxa: 3.00, obs: '' },
  i_iss: { taxa: 2.00, obs: '' },
  i_cprb: { taxa: 3.60, obs: '' },
};

export default function BdiTab({ orcamento, onUpdate }: BdiTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Orçamento') === 'Total';
  const [saving, setSaving] = useState(false);
  const [bdiData, setBdiData] = useState(orcamento.parametros?.bdi_data || DEFAULT_BDI);
  const [totalCost, setTotalCost] = useState(0);

  useEffect(() => {
    // Calculate total cost (without BDI)
    if (orcamento.itens) {
      const total = orcamento.itens
        .filter((i: any) => !i.is_group)
        .reduce((acc: number, item: any) => acc + ((item.quantidade || 0) * (item.valor_unitario || 0)), 0);
      setTotalCost(total);
    }
  }, [orcamento.itens]);

  const handleChange = (key: string, field: 'taxa' | 'obs', value: any) => {
    setBdiData((prev: any) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: field === 'taxa' ? Number(value) : value
      }
    }));
  };

  const calculateBDI = () => {
    const ac = (bdiData.ac?.taxa || 0) / 100;
    const sg = (bdiData.sg?.taxa || 0) / 100;
    const r = (bdiData.r?.taxa || 0) / 100;
    const df = (bdiData.df?.taxa || 0) / 100;
    const l = (bdiData.l?.taxa || 0) / 100;
    
    const i_pis = (bdiData.i_pis?.taxa || 0) / 100;
    const i_cofins = (bdiData.i_cofins?.taxa || 0) / 100;
    const i_iss = (bdiData.i_iss?.taxa || 0) / 100;
    const i_cprb = (bdiData.i_cprb?.taxa || 0) / 100;
    const i = i_pis + i_cofins + i_iss + i_cprb;

    // BDI = [ ( (1 + (AC + S + R + G)) * (1 + DF) * (1 + L) ) / (1 - I) - 1 ] * 100
    // S + G is combined into SG
    const numerator = (1 + (ac + sg + r)) * (1 + df) * (1 + l);
    const denominator = 1 - i;
    
    if (denominator === 0) return 0;
    
    const bdi = ((numerator / denominator) - 1) * 100;
    return bdi;
  };

  const bdiCalculado = calculateBDI();

  const handleSave = async () => {
    setSaving(true);
    try {
      const updatedParametros = {
        ...orcamento.parametros,
        bdi_data: bdiData,
        bdi_calculado: Number(bdiCalculado.toFixed(2))
      };

      const res = await fetch(`/api/orcamentos/${orcamento.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parametros: updatedParametros })
      });

      if (res.ok) {
        toast.success('BDI salvo com sucesso!');
        onUpdate();
      } else {
        toast.error('Erro ao salvar BDI');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar BDI');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Permita popups para imprimir o BDI');
      return;
    }

    const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    
    const renderPrintRow = (item: string, desc: string, key: string, quartiles: number[] | null = null) => {
      const taxa = bdiData[key]?.taxa || 0;
      const valor = totalCost * (taxa / 100);
      const obs = bdiData[key]?.obs || '';
      
      let status = '-';
      if (quartiles) {
        if (taxa >= quartiles[0] && taxa <= quartiles[2]) {
          status = 'OK';
        } else {
          status = 'ALERTA';
        }
      }

      return `
        <tr>
          <td class="text-center">${item}</td>
          <td>${desc}</td>
          <td class="text-right">${formatCurrency(valor)}</td>
          <td class="text-center">${taxa.toFixed(2)}%</td>
          <td>${obs}</td>
          <td class="text-center ${status === 'ALERTA' ? 'alert' : ''}">${status}</td>
          <td class="text-center">${quartiles ? quartiles[0].toFixed(2) + '%' : '-'}</td>
          <td class="text-center">${quartiles ? quartiles[1].toFixed(2) + '%' : '-'}</td>
          <td class="text-center">${quartiles ? quartiles[2].toFixed(2) + '%' : '-'}</td>
        </tr>
      `;
    };

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Composição do BDI</title>
        <style>
          @page { size: landscape; margin: 10mm; }
          body { font-family: Arial, sans-serif; font-size: 10px; margin: 0; padding: 0; color: #000; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th, td { border: 1px solid #000; padding: 4px; text-align: left; vertical-align: top; }
          tr { page-break-inside: avoid; }
          th { background-color: #f0f0f0; font-weight: bold; text-align: center; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .header-table { width: 100%; border: none; margin-bottom: 20px; }
          .header-table td { border: none; padding: 5px; vertical-align: top; }
          .title { text-align: center; font-size: 14px; font-weight: bold; margin: 10px 0; background-color: #1e293b; color: white; padding: 5px; }
          .subtitle { font-weight: bold; background-color: #f8fafc; padding: 5px; border: 1px solid #000; }
          .alert { color: red; font-weight: bold; }
          .footer-row { font-weight: bold; }
          .formula-box { border: 1px solid #000; padding: 10px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <table class="header-table">
          <tr>
            <td width="15%"><strong>Logo da empresa</strong></td>
            <td width="40%">
              <strong>Obra</strong><br/>
              ${orcamento?.obra?.nome || ''}<br/>
              ${orcamento?.obra?.endereco || ''}
            </td>
            <td width="15%">
              <strong>Base de dados</strong><br/>
              ${orcamento?.parametros?.bases?.join(', ') || '-'}
            </td>
            <td width="15%">
              <strong>B.D.I.</strong><br/>
              ${bdiCalculado.toFixed(2)}%
            </td>
            <td width="15%">
              <strong>Encargos Sociais</strong><br/>
              Horista: ${orcamento?.parametros?.encargos_sociais?.horista || 0}%<br/>
              Mensalista: ${orcamento?.parametros?.encargos_sociais?.mensalista || 0}%
            </td>
          </tr>
        </table>

        <div class="title">COMPOSIÇÃO DO BDI</div>
        <div class="subtitle text-center">CUSTO TOTAL DO SERVIÇO (R$): ${formatCurrency(totalCost)}</div>

        <table>
          <thead>
            <tr>
              <th rowspan="2" width="5%">ITEM</th>
              <th rowspan="2" width="25%">DISCRIMINAÇÃO</th>
              <th rowspan="2" width="10%">VALOR</th>
              <th rowspan="2" width="8%">TAXA (%)</th>
              <th rowspan="2" width="15%">OBSERVAÇÃO</th>
              <th rowspan="2" width="10%">SITUAÇÃO DO INTERVALO ADMISSÍVEL</th>
              <th colspan="3">PARCELAS DO BDI (%)</th>
            </tr>
            <tr>
              <th width="9%">1 QUARTIL</th>
              <th width="9%">MÉDIO</th>
              <th width="9%">3 QUARTIL</th>
            </tr>
          </thead>
          <tbody>
            ${renderPrintRow('1', 'AC - ADMINISTRAÇÃO CENTRAL', 'ac', [3.00, 4.00, 5.50])}
            ${renderPrintRow('2', 'SG - SEGUROS + GARANTIA', 'sg', [0.80, 0.80, 1.00])}
            ${renderPrintRow('3', 'R - RISCOS', 'r', [0.97, 1.27, 1.27])}
            ${renderPrintRow('4', 'DF - DESPESAS FINANCEIRAS', 'df', [0.59, 1.23, 1.39])}
            ${renderPrintRow('5', 'L - LUCRO BRUTO', 'l', [6.16, 7.40, 8.96])}
            
            <tr style="background-color: #f8fafc;">
              <td class="text-center font-bold">6</td>
              <td colspan="8" class="font-bold">I - IMPOSTOS</td>
            </tr>
            
            ${renderPrintRow('6.1', 'PIS', 'i_pis')}
            ${renderPrintRow('6.2', 'COFINS', 'i_cofins')}
            ${renderPrintRow('6.3', 'ISS (CONFORME LEGISLAÇÃO MUNICIPAL)', 'i_iss')}
            ${renderPrintRow('6.4', 'CONTRIB. PREVIDÊNCIA SOBRE RECEITA BRUTA - CPRB', 'i_cprb')}
            
            <tr class="footer-row">
              <td colspan="2" class="text-right">TOTAL DO BDI (R$)</td>
              <td class="text-right">${formatCurrency(totalCost * (bdiCalculado / 100))}</td>
              <td colspan="6"></td>
            </tr>
            <tr class="footer-row" style="background-color: #fff7ed;">
              <td colspan="2" class="text-right" style="color: #9a3412;">BDI (%)</td>
              <td colspan="2" class="text-right" style="color: #9a3412;">${bdiCalculado.toFixed(2)}%</td>
              <td colspan="5"></td>
            </tr>
          </tbody>
        </table>

        <div class="formula-box">
          <strong>FÓRMULA DO BDI DE ACORDO COM ACÓRDÃO 2.369/2011-TCU- PLENÁRIO</strong><br/><br/>
          <div style="text-align: center; font-size: 14px; font-weight: bold; margin-bottom: 20px;">
            BDI = [ ( (1 + (AC + S + R + G)) * (1 + DF) * (1 + L) ) / (1 - I) - 1 ] x 100
          </div>
          <table style="border: none; margin-top: 0;">
            <tr>
              <td style="border: none; width: 50%;"><strong>AC:</strong> TAXA DE ADMINISTRAÇÃO CENTRAL</td>
              <td style="border: none; width: 50%;"><strong>S:</strong> TAXA DE SEGURO</td>
            </tr>
            <tr>
              <td style="border: none;"><strong>G:</strong> TAXA DE GARANTIAS</td>
              <td style="border: none;"><strong>R:</strong> TAXA DE RISCOS</td>
            </tr>
            <tr>
              <td style="border: none;"><strong>DF:</strong> TAXA DE DESPESAS</td>
              <td style="border: none;"><strong>L:</strong> TAXA DE LUCRO</td>
            </tr>
            <tr>
              <td style="border: none;" colspan="2"><strong>I:</strong> TAXA DE INCIDÊNCIA DE IMPOSTOS (PIS, COFINS, ISS, CPRB)</td>
            </tr>
          </table>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const renderRow = (item: string, desc: string, key: string, quartiles: number[] | null = null) => {
    const taxa = bdiData[key]?.taxa || 0;
    const valor = totalCost * (taxa / 100);
    
    let status = '-';
    let statusColor = 'text-slate-600';
    if (quartiles) {
      if (taxa >= quartiles[0] && taxa <= quartiles[2]) {
        status = 'OK';
        statusColor = 'text-green-600 font-bold';
      } else {
        status = 'ALERTA';
        statusColor = 'text-red-600 font-bold';
      }
    }
    
    return (
      <tr className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
        <td className="px-4 py-3 text-xs text-slate-600 text-center">{item}</td>
        <td className="px-4 py-3 text-xs font-medium text-slate-800">{desc}</td>
        <td className="px-4 py-3 text-xs text-slate-600 text-right">{formatCurrency(valor)}</td>
        <td className="px-4 py-3">
          <div className="flex items-center justify-end gap-1">
            <input
              type="number"
              value={bdiData[key]?.taxa}
              onChange={(e) => handleChange(key, 'taxa', e.target.value)}
              disabled={!canEdit}
              step="0.01"
              className="w-20 px-2 py-1 text-right text-xs border border-slate-300 rounded focus:ring-1 focus:ring-orange-500 outline-none disabled:opacity-50"
            />
            <span className="text-xs text-slate-500">%</span>
          </div>
        </td>
        <td className="px-4 py-3">
          <input
            type="text"
            value={bdiData[key]?.obs || ''}
            onChange={(e) => handleChange(key, 'obs', e.target.value)}
            disabled={!canEdit}
            className="w-full px-2 py-1 text-xs border border-slate-300 rounded focus:ring-1 focus:ring-orange-500 outline-none disabled:opacity-50"
            placeholder="Observação..."
          />
        </td>
        <td className={`px-4 py-3 text-xs text-center ${statusColor}`}>
          {status}
        </td>
        <td className="px-4 py-3 text-xs text-center text-slate-600">{quartiles ? `${quartiles[0].toFixed(2)}%` : '-'}</td>
        <td className="px-4 py-3 text-xs text-center text-slate-600">{quartiles ? `${quartiles[1].toFixed(2)}%` : '-'}</td>
        <td className="px-4 py-3 text-xs text-center text-slate-600">{quartiles ? `${quartiles[2].toFixed(2)}%` : '-'}</td>
      </tr>
    );
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
            <Percent className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Composição do BDI</h3>
            <p className="text-slate-500 text-xs mt-0.5">Cálculo do BDI de acordo com Acórdão 2.369/2011-TCU-Plenário</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handlePrint}
            className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 font-bold hover:bg-slate-200 transition-all shadow-sm text-xs active:scale-95 border border-slate-300"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
          {canEdit && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-bold hover:bg-orange-600 transition-all shadow-sm disabled:opacity-50 text-xs active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Salvando...' : 'Salvar BDI'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-800 text-white flex justify-between items-center">
          <h4 className="font-bold text-sm uppercase tracking-wider">Composição do BDI</h4>
          <div className="text-sm">
            <span className="text-slate-300 mr-2">Custo Total do Serviço:</span>
            <span className="font-bold">{formatCurrency(totalCost)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200">
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase text-center w-12" rowSpan={2}>Item</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase" rowSpan={2}>Discriminação</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase text-right w-32" rowSpan={2}>Valor</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase text-center w-28" rowSpan={2}>Taxa (%)</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase w-48" rowSpan={2}>Observação</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-600 uppercase text-center w-24" rowSpan={2}>Situação do Intervalo Admissível</th>
                <th className="px-4 py-2 text-[10px] font-bold text-slate-600 uppercase text-center border-b border-slate-200" colSpan={3}>Parcelas do BDI (%)</th>
              </tr>
              <tr className="bg-slate-100 border-b border-slate-200">
                <th className="px-4 py-2 text-[10px] font-bold text-slate-600 uppercase text-center w-20">1 Quartil</th>
                <th className="px-4 py-2 text-[10px] font-bold text-slate-600 uppercase text-center w-20">Médio</th>
                <th className="px-4 py-2 text-[10px] font-bold text-slate-600 uppercase text-center w-20">3 Quartil</th>
              </tr>
            </thead>
            <tbody>
              {renderRow('1', 'AC - ADMINISTRAÇÃO CENTRAL', 'ac', [3.00, 4.00, 5.50])}
              {renderRow('2', 'SG - SEGUROS + GARANTIA', 'sg', [0.80, 0.80, 1.00])}
              {renderRow('3', 'R - RISCOS', 'r', [0.97, 1.27, 1.27])}
              {renderRow('4', 'DF - DESPESAS FINANCEIRAS', 'df', [0.59, 1.23, 1.39])}
              {renderRow('5', 'L - LUCRO BRUTO', 'l', [6.16, 7.40, 8.96])}
              
              <tr className="bg-slate-50 border-b border-slate-200">
                <td className="px-4 py-3 text-xs text-slate-600 text-center font-bold">6</td>
                <td className="px-4 py-3 text-xs font-bold text-slate-800" colSpan={8}>I - IMPOSTOS</td>
              </tr>
              
              {renderRow('6.1', 'PIS', 'i_pis')}
              {renderRow('6.2', 'COFINS', 'i_cofins')}
              {renderRow('6.3', 'ISS (CONFORME LEGISLAÇÃO MUNICIPAL)', 'i_iss')}
              {renderRow('6.4', 'CONTRIB. PREVIDÊNCIA SOBRE RECEITA BRUTA - CPRB', 'i_cprb')}
              
              <tr className="bg-slate-100 border-t-2 border-slate-300">
                <td colSpan={2} className="px-4 py-4 text-xs font-bold text-slate-800 text-right uppercase">Total do BDI (R$)</td>
                <td className="px-4 py-4 text-xs font-bold text-slate-800 text-right">{formatCurrency(totalCost * (bdiCalculado / 100))}</td>
                <td colSpan={6}></td>
              </tr>
              <tr className="bg-orange-50 border-b-2 border-orange-200">
                <td colSpan={2} className="px-4 py-4 text-sm font-black text-orange-800 text-right uppercase">BDI (%)</td>
                <td className="px-4 py-4 text-sm font-black text-orange-800 text-right" colSpan={2}>
                  <div className="flex justify-end pr-6">
                    {bdiCalculado.toFixed(2)}%
                  </div>
                </td>
                <td colSpan={5}></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600">
        <div className="font-bold mb-2">FÓRMULA DO BDI DE ACORDO COM ACÓRDÃO 2.369/2011-TCU- PLENÁRIO</div>
        <div className="flex items-center gap-4 mb-4 bg-white p-4 rounded border border-slate-200 inline-block">
          <span className="font-mono text-sm font-bold text-slate-800">
            BDI = [ ( (1 + (AC + S + R + G)) * (1 + DF) * (1 + L) ) / (1 - I) - 1 ] x 100
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
          <div><strong>AC:</strong> TAXA DE ADMINISTRAÇÃO CENTRAL</div>
          <div><strong>S:</strong> TAXA DE SEGURO</div>
          <div><strong>G:</strong> TAXA DE GARANTIAS</div>
          <div><strong>R:</strong> TAXA DE RISCOS</div>
          <div><strong>DF:</strong> TAXA DE DESPESAS</div>
          <div><strong>L:</strong> TAXA DE LUCRO</div>
          <div className="md:col-span-2"><strong>I:</strong> TAXA DE INCIDÊNCIA DE IMPOSTOS (PIS, COFINS, ISS, CPRB)</div>
        </div>
      </div>
    </div>
  );
}
