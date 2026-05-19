import React, { useEffect, useState, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function DiarioObraLotePrint() {
  const { obraId } = useParams();
  const location = useLocation();
  const [diarios, setDiarios] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>(null);
  const [obra, setObra] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  const query = new URLSearchParams(location.search);
  const selectedIds = query.get('ids')?.split(',').map(Number) || [];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const [diariosRes, empresaRes, obraRes] = await Promise.all([
          fetch(`/api/diarios/obra/${obraId}`, { headers }),
          fetch('/api/empresa', { headers }),
          fetch(`/api/obras/${obraId}`, { headers })
        ]);

        if (diariosRes.ok && empresaRes.ok && obraRes.ok) {
          const diariosData = await diariosRes.json();
          const empresaData = await empresaRes.json();
          const obraData = await obraRes.json();

          const filteredDiarios = diariosData.filter((d: any) => selectedIds.includes(Number(d.id)));
          // Sort by date
          filteredDiarios.sort((a: any, b: any) => new Date(a.data).getTime() - new Date(b.data).getTime());

          setDiarios(filteredDiarios.map(cleanData));
          setEmpresa(cleanData(empresaData));
          setObra(cleanData(obraData));
        }
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [obraId]);

  useEffect(() => {
    if (!loading && diarios.length > 0) {
      const timer = setTimeout(() => {
        if (!hasPrinted.current) {
          hasPrinted.current = true;
          window.print();
        }
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [loading, diarios]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatórios...</div>;
  }

  if (diarios.length === 0) {
    return <div className="p-8 text-center text-red-500">Nenhum diário encontrado.</div>;
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const dateString = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`;
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  return (
    <div className="bg-white min-h-screen">
      <style>{`
        @media print {
          .diario-page {
            page-break-after: always;
            height: 100vh;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            padding: 1cm !important;
          }
          .diario-page:last-child {
            page-break-after: auto;
          }
        }
      `}</style>
      {diarios.map((diario, index) => {
        const maoDeObra = typeof diario.mao_de_obra === 'string' ? JSON.parse(diario.mao_de_obra) : (diario.mao_de_obra || {});
        const totalMaoDeObra = Object.values(maoDeObra).reduce((acc: number, val: any) => acc + (parseInt(val) || 0), 0);

        return (
          <div key={diario.id} className="diario-page p-8 text-slate-800 font-sans max-w-5xl mx-auto flex flex-col min-h-screen">
            {/* Header */}
            <div className="border-b-2 border-slate-800 pb-2 mb-3 flex justify-between items-start shrink-0">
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
                <h2 className="text-base font-bold text-slate-800 uppercase tracking-wider">Diário de Obra</h2>
                <p className="text-[10px] text-slate-500 mt-0.5">Data: {formatDate(diario.data)}</p>
              </div>
            </div>

            {/* Obra Info */}
            <div className="bg-slate-50 rounded-lg p-3 mb-3 border border-slate-200 shrink-0">
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-blue-100 p-1.5 rounded-md">
                  <Building2 className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800 leading-tight">{obra?.nome}</h3>
                  <p className="text-[10px] text-slate-500">{obra?.contratante}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Contrato</p>
                  <p className="text-[11px] font-medium text-slate-700">{obra?.n_contrato || '-'}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Início</p>
                  <p className="text-[11px] font-medium text-slate-700">{formatDate(obra?.data_inicio)}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Prazo</p>
                  <p className="text-[11px] font-medium text-slate-700">{obra?.prazo ? `${obra.prazo} dias` : '-'}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">CNO</p>
                  <p className="text-[11px] font-bold text-slate-800">{obra?.cno || '-'}</p>
                </div>
              </div>
            </div>

            {/* Condições Climáticas */}
            <div className="mb-3 shrink-0">
              <h4 className="text-xs font-bold text-slate-800 border-b border-blue-500 pb-1 mb-1.5">Condições Climáticas</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-md p-1.5 bg-white">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Manhã</p>
                  <p className="text-[11px] font-medium text-slate-700">{diario.clima_manha}</p>
                </div>
                <div className="border border-slate-200 rounded-md p-1.5 bg-white">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Tarde</p>
                  <p className="text-[11px] font-medium text-slate-700">{diario.clima_tarde}</p>
                </div>
              </div>
            </div>

            {/* Mão de Obra */}
            <div className="mb-3 shrink-0">
              <h4 className="text-xs font-bold text-slate-800 border-b border-orange-500 pb-1 mb-1.5">Mão de Obra (Total: {String(totalMaoDeObra)})</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {Object.entries(maoDeObra).filter(([_, val]) => Number(val) > 0).map(([key, val]) => (
                  <div key={key} className="border border-slate-200 rounded-md p-1.5 bg-white flex justify-between items-center">
                    <p className="text-[10px] font-medium text-slate-700 capitalize">{key.replace(/_/g, ' ')}</p>
                    <p className="text-[11px] font-bold text-slate-800">{String(val)}</p>
                  </div>
                ))}
                {totalMaoDeObra === 0 && (
                  <p className="text-[10px] text-slate-500 italic col-span-full">Nenhuma mão de obra registrada.</p>
                )}
              </div>
            </div>

            {/* Text Areas */}
            <div className="space-y-2 mb-3 flex-1 overflow-hidden flex flex-col">
              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-slate-800 border-b border-emerald-500 pb-0.5 mb-1 shrink-0">Descrição dos Serviços</h4>
                <div className="bg-slate-50 p-1.5 rounded-md border border-slate-200 flex-1 overflow-hidden whitespace-pre-wrap text-[10px] text-slate-700">
                  {diario.descricao_servicos || <span className="text-slate-400 italic">Nenhum serviço registrado.</span>}
                </div>
              </div>

              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-slate-800 border-b border-purple-500 pb-0.5 mb-1 shrink-0">Entrega de Materiais</h4>
                <div className="bg-slate-50 p-1.5 rounded-md border border-slate-200 flex-1 overflow-hidden whitespace-pre-wrap text-[10px] text-slate-700">
                  {diario.entrega_materiais || <span className="text-slate-400 italic">Nenhum material registrado.</span>}
                </div>
              </div>

              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-slate-800 border-b border-red-500 pb-0.5 mb-1 shrink-0">Ocorrências</h4>
                <div className="bg-slate-50 p-1.5 rounded-md border border-slate-200 flex-1 overflow-hidden whitespace-pre-wrap text-[10px] text-slate-700">
                  {diario.ocorrencias || <span className="text-slate-400 italic">Nenhuma ocorrência registrada.</span>}
                </div>
              </div>

              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="text-xs font-bold text-slate-800 border-b border-slate-500 pb-0.5 mb-1 shrink-0">Observações da Fiscalização</h4>
                <div className="bg-slate-50 p-1.5 rounded-md border border-slate-200 flex-1 overflow-hidden whitespace-pre-wrap text-[10px] text-slate-700">
                  {diario.observacoes_fiscalizacao || <span className="text-slate-400 italic">Nenhuma observação registrada.</span>}
                </div>
              </div>
            </div>

            {/* Assinaturas */}
            <div className="mt-4 grid grid-cols-3 gap-8 shrink-0">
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
                  <p className="text-[9px] text-slate-500 mt-0.5">{diario.contratante}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-3 pt-2 border-t border-slate-200 text-center text-[9px] text-slate-400 shrink-0">
              <p>Este relatório é um documento oficial da obra.</p>
              <p className="mt-0.5">Sistema de Gestão de Obras</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
