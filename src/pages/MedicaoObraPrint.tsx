import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function MedicaoObraPrint() {
  const { obraId, medicaoId } = useParams();
  const [obra, setObra] = useState<any>(null);
  const [medicao, setMedicao] = useState<any>(null);
  const [todasMedicoes, setTodasMedicoes] = useState<any[]>([]);
  const [planilhaItems, setPlanilhaItems] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const [obraRes, medicaoRes, planilhaRes, empresaRes] = await Promise.all([
          fetch(`/api/obras/${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/medicoes/obra/${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/planilhas/obra/${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (obraRes.ok && medicaoRes.ok && planilhaRes.ok && empresaRes.ok) {
          const obraData = await obraRes.json();
          let medicoesData = await medicaoRes.json();
          const planilhaData = await planilhaRes.json();
          const empresaData = await empresaRes.json();

          // Garantir que numero seja tratado como número para comparações corretas
          medicoesData = medicoesData.map((m: any) => ({
            ...m,
            numero: !isNaN(Number(m.numero)) ? Number(m.numero) : m.numero
          }));
          
          const activeMedicao = medicoesData.find((m: any) => m.id === Number(medicaoId));
          const planilha = Array.isArray(planilhaData)
            ? planilhaData.reduce((latest: any, p: any) => (!latest || Number(p?.id) > Number(latest?.id) ? p : latest), null)
            : planilhaData;
          
          setObra(cleanData(obraData));
          setMedicao(activeMedicao);
          setTodasMedicoes(medicoesData);
          setPlanilhaItems(planilha?.itens || []);
          setEmpresa(cleanData(empresaData));
        }
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [obraId, medicaoId]);

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        if (!hasPrinted.current) {
          hasPrinted.current = true;
          window.print();
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  }

  if (!medicao || !obra) {
    return <div className="p-8 text-center text-red-500">Medição não encontrada.</div>;
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const dateString = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`;
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  const getQuantidadeMedida = (planilhaItemId: any) => {
    if (!medicao || !medicao.itens) return 0;
    const item = medicao.itens.find((i: any) => String(i.planilha_item_id) === String(planilhaItemId));
    return item?.quantidade_medida || 0;
  };

  const calculateSaldo = (planilhaItemId: any) => {
    const planilhaItem = planilhaItems.find(i => String(i.id) === String(planilhaItemId));
    if (!planilhaItem) return 0;
    
    // Calculate total measured up to THIS medicao
    const totalMeasured = todasMedicoes
      .filter(m => m.numero <= medicao.numero)
      .reduce((acc, m) => {
        const item = (m.itens || []).find((i: any) => String(i.planilha_item_id) === String(planilhaItemId));
        return acc + (item?.quantidade_medida || 0);
      }, 0);

    return planilhaItem.quantidade - totalMeasured;
  };

  // Calculate totals
  const valorTotalContrato = planilhaItems.reduce((acc, item) => {
    if (item.is_group) return acc;
    return acc + (item.quantidade * item.valor_unitario_bdi);
  }, 0);

  const valorAcumuladoMedido = todasMedicoes.reduce((acc, m) => {
    if (m.numero > (medicao?.numero || 0)) return acc;
    
    const valorMedicao = planilhaItems.reduce((itemAcc, item) => {
      if (item.is_group) return itemAcc;
      const medicaoItem = (m.itens || []).find((i: any) => String(i.planilha_item_id) === String(item.id));
      const qtd = medicaoItem?.quantidade_medida || 0;
      return itemAcc + (qtd * item.valor_unitario_bdi);
    }, 0);
    
    return acc + valorMedicao;
  }, 0);

  const saldoContrato = valorTotalContrato - valorAcumuladoMedido;
  const valorMedicaoAtual = planilhaItems.reduce((acc, item) => {
    if (item.is_group) return acc;
    const qtd = getQuantidadeMedida(item.id);
    return acc + (qtd * item.valor_unitario_bdi);
  }, 0);

  // Itens de um título/grupo: pela numeração ("1" -> "1.1", "1.2") ou, sem numeração,
  // pelas linhas seguintes até o próximo título (mesma regra da tela de medição).
  const getGroupValorMedido = (groupId: string) => {
    const groupIndex = planilhaItems.findIndex(p => p.id === groupId);
    if (groupIndex < 0) return 0;
    const groupNum = String(planilhaItems[groupIndex].item || '').trim();
    let children = groupNum
      ? planilhaItems.filter(p => !p.is_group && p.id !== groupId && String(p.item || '').trim().startsWith(`${groupNum}.`))
      : [];
    if (children.length === 0) {
      children = [];
      for (let i = groupIndex + 1; i < planilhaItems.length; i++) {
        if (planilhaItems[i].is_group) break;
        children.push(planilhaItems[i]);
      }
    }
    return children.reduce((acc, child) => acc + getQuantidadeMedida(child.id) * (Number(child.valor_unitario_bdi) || 0), 0);
  };

  const percentualExecutado = valorTotalContrato > 0 ? (valorAcumuladoMedido / valorTotalContrato) * 100 : 0;

  return (
    <div className="bg-white min-h-screen p-8 print:p-4 text-slate-800 font-sans max-w-5xl mx-auto print:text-xs">
      <style>{`
        @media print {
          @page {
            margin: 10mm 8mm 12mm 8mm;
          }
          tr, td, th {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          thead {
            display: table-header-group;
          }
          tbody {
            display: table-row-group;
          }
          /* Espaço reservado em cada página para o rodapé fixo não cobrir as linhas */
          tfoot.print-footer-spacer {
            display: table-footer-group;
          }
          tfoot.print-footer-spacer td {
            height: 60px;
            border: none !important;
            padding: 0 !important;
          }
        }
      `}</style>
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-2 mb-4 flex justify-between items-start">
        <div className="flex items-center gap-3">
          {empresa?.logo ? (
            <div className="h-14 w-32 flex items-center justify-start overflow-hidden">
              <img src={empresa.logo} alt="Logo Empresa" className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-slate-400" />
            </div>
          )}
          <div>
            <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight">{empresa?.nome_fantasia || 'Empresa'}</h1>
            <p className="text-[10px] text-slate-500">{empresa?.cnpj}</p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider">{medicao.numero}º Medição</h2>
          <p className="text-[10px] text-slate-500 mt-0.5">Período: {formatDate(medicao.data_inicio)} a {formatDate(medicao.data_fim)}</p>
        </div>
      </div>

      {/* Obra Info */}
      <div className="bg-slate-50 rounded-lg p-3 mb-4 border border-slate-200">
        <div className="flex items-center gap-2 mb-2">
          <div className="bg-orange-100 p-1.5 rounded-md">
            <Building2 className="w-4 h-4 text-orange-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 leading-tight">{obra.nome}</h3>
            <p className="text-[10px] text-slate-500">{obra.contratante}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Contrato</p>
            <p className="text-[11px] font-medium text-slate-700">{obra.n_contrato || '-'}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Endereço</p>
            <p className="text-[11px] font-medium text-slate-700">{obra.endereco || '-'}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Fiscal</p>
            <p className="text-[11px] font-medium text-slate-700">{obra.fiscal || '-'}</p>
          </div>
          <div>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Resp. Técnico</p>
            <p className="text-[11px] font-bold text-slate-800">{empresa?.nome_fantasia || '-'}</p>
          </div>
        </div>
      </div>

      {/* Resumo Financeiro */}
      <div className="mb-4">
        <h4 className="text-xs font-bold text-slate-800 border-b border-orange-500 pb-1 mb-2">Resumo Financeiro</h4>
        <div className="grid grid-cols-4 gap-3">
          <div className="border border-slate-200 rounded-md p-2 bg-white">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Valor Contrato</p>
            <p className="text-sm font-bold text-slate-800">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorTotalContrato)}</p>
          </div>
          <div className="border border-slate-200 rounded-md p-2 bg-orange-50">
            <p className="text-[9px] font-bold text-orange-500 uppercase tracking-wider mb-0.5">Valor da Medição</p>
            <p className="text-sm font-bold text-orange-700">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorMedicaoAtual)}</p>
          </div>
          <div className="border border-slate-200 rounded-md p-2 bg-white">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Saldo Contrato</p>
            <p className="text-sm font-bold text-slate-700">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(saldoContrato)}</p>
          </div>
          <div className="border border-slate-200 rounded-md p-2 bg-emerald-50">
            <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">% Executado do contrato</p>
            <p className="text-sm font-bold text-emerald-700">{percentualExecutado.toFixed(2)}%</p>
          </div>
        </div>
      </div>

      {/* Planilha de Medição */}
      <div className="mb-4">
        <h4 className="text-xs font-bold text-slate-800 border-b border-slate-500 pb-1 mb-2">Planilha de Medição</h4>
        <table className="w-full text-[10px] text-left border-collapse">
          <thead className="bg-slate-100 text-slate-700 uppercase">
            <tr>
              <th className="px-2 py-1.5 border border-slate-200 w-12">Item</th>
              <th className="px-2 py-1.5 border border-slate-200 w-16">Código</th>
              <th className="px-2 py-1.5 border border-slate-200">Descrição</th>
              <th className="px-2 py-1.5 border border-slate-200 w-10">Unid</th>
              <th className="px-2 py-1.5 border border-slate-200 w-16 text-right">Qtd Cont.</th>
              <th className="px-2 py-1.5 border border-slate-200 w-16 text-right">Qtd Med.</th>
              <th className="px-2 py-1.5 border border-slate-200 w-20 text-right">V. Unit</th>
              <th className="px-2 py-1.5 border border-slate-200 w-24 text-right">V. Medido</th>
              <th className="px-2 py-1.5 border border-slate-200 w-20 text-right">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {planilhaItems.filter(item => {
              if (item.is_group) return true;
              return getQuantidadeMedida(item.id) > 0;
            }).map((item, index, filteredList) => {
              // Filtrar grupos vazios (grupos que não tem nenhum item com quantidade > 0 abaixo deles até o próximo grupo)
              if (item.is_group) {
                const nextGroupIndex = filteredList.slice(index + 1).findIndex(i => i.is_group);
                const itemsInGroup = nextGroupIndex === -1 
                  ? filteredList.slice(index + 1) 
                  : filteredList.slice(index + 1, index + 1 + nextGroupIndex);
                
                if (itemsInGroup.length === 0) return null;
                
                return (
                  <tr key={item.id} className="bg-slate-50 font-bold print:break-inside-avoid">
                    <td className="px-2 py-1.5 border border-slate-200">{item.item}</td>
                    <td className="px-2 py-1.5 border border-slate-200" colSpan={6}>{item.descricao}</td>
                    <td className="px-2 py-1.5 border border-slate-200 text-right whitespace-nowrap">
                      <span className="font-semibold italic text-blue-800">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(getGroupValorMedido(item.id))}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 border border-slate-200"></td>
                  </tr>
                );
              }

              const qtdMedida = getQuantidadeMedida(item.id);
              const valorMedido = qtdMedida * item.valor_unitario_bdi;
              const saldo = calculateSaldo(item.id);

              return (
                <tr key={item.id} className="hover:bg-slate-50 print:break-inside-avoid">
                  <td className="px-2 py-1 border border-slate-200 text-slate-500">{item.item}</td>
                  <td className="px-2 py-1 border border-slate-200 text-slate-500">{item.codigo}</td>
                  <td className="px-2 py-1 border border-slate-200">{item.descricao}</td>
                  <td className="px-2 py-1 border border-slate-200 text-slate-500">{item.unidade}</td>
                  <td className="px-2 py-1 border border-slate-200 text-right">{item.quantidade.toFixed(2)}</td>
                  <td className="px-2 py-1 border border-slate-200 text-right font-bold text-orange-700 bg-orange-50/30">{qtdMedida.toFixed(2)}</td>
                  <td className="px-2 py-1 border border-slate-200 text-right text-slate-500">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_unitario_bdi)}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 text-right font-bold text-orange-700 bg-orange-50/30">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorMedido)}
                  </td>
                  <td className="px-2 py-1 border border-slate-200 text-right text-slate-500">
                    {saldo.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {/* Observações e assinaturas dentro da tabela: assim respeitam o espaço reservado ao rodapé em cada página */}
          <tbody>
            <tr className="print:break-inside-avoid">
              <td colSpan={9} className="border-none p-0 pt-4">
                  {/* Observações */}
                  {medicao.observacoes && (
                    <div className="mb-6 p-3 border border-slate-200 rounded-lg bg-slate-50 print:break-inside-avoid">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Observações</h4>
                      <p className="text-[11px] text-slate-700 whitespace-pre-wrap">{medicao.observacoes}</p>
                    </div>
                  )}

                  {/* Assinaturas */}
                  <div className="mt-12 grid grid-cols-3 gap-8 shrink-0 print:break-inside-avoid">
                    <div className="text-center">
                      <div className="border-t border-slate-400 pt-1">
                        <p className="font-bold text-slate-800 text-[11px]">Responsável Técnico</p>
                        <p className="text-[9px] text-slate-500 mt-0.5">{empresa?.responsavel_tecnico || 'Responsável Técnico'}</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="border-t border-slate-400 pt-1">
                        <p className="font-bold text-slate-800 text-[11px]">Diretoria</p>
                        <p className="text-[9px] text-slate-500 mt-0.5">{empresa?.nome_fantasia || 'Empresa'}</p>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="border-t border-slate-400 pt-1">
                        <p className="font-bold text-slate-800 text-[11px]">Fiscal da Obra</p>
                        <p className="text-[9px] text-slate-500 mt-0.5">{obra.fiscal || obra.contratante}</p>
                      </div>
                    </div>
                  </div>
              </td>
            </tr>
          </tbody>
          <tfoot className="print-footer-spacer hidden">
            <tr><td colSpan={9}></td></tr>
          </tfoot>
        </table>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-2 border-t border-slate-200 text-center text-[9px] text-slate-400 shrink-0 print:fixed print:bottom-0 print:left-0 print:w-full print:bg-white print:pt-2 print:mt-0 print:border-t">
        <p className="font-bold text-slate-600">{empresa?.nome_fantasia || 'Empresa'} - CNPJ: {empresa?.cnpj || '-'}</p>
        <p className="mt-0.5">Contrato: {obra.n_contrato || '-'} | {medicao.numero}º Medição</p>
        <p className="mt-1 text-[8px]">Este relatório é um documento oficial da obra. Sistema de Gestão de Obras</p>
      </div>
    </div>
  );
}
