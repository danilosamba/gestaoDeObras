import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function RelatorioFotosPrint() {
  const { obraId, fotoId } = useParams();
  const [relatorio, setRelatorio] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  const [obra, setObra] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const [fotosRes, empresaRes, obraRes] = await Promise.all([
          fetch(`/api/fotos/obra/${obraId}`, { headers }),
          fetch('/api/empresa', { headers }),
          fetch(`/api/obras/${obraId}`, { headers })
        ]);

        if (fotosRes.ok && empresaRes.ok && obraRes.ok) {
          const fotosData = await fotosRes.json();
          const empresaData = await empresaRes.json();
          const obraData = await obraRes.json();
          
          const activeRelatorio = fotosData.find((f: any) => f.id === Number(fotoId));
          setRelatorio(cleanData(activeRelatorio));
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
  }, [obraId, fotoId]);

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        if (!hasPrinted.current) {
          hasPrinted.current = true;
          window.print();
        }
      }, 1500); // Dar mais tempo para carregar as imagens
      return () => clearTimeout(timer);
    }
  }, [loading]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  }

  if (!relatorio) {
    return <div className="p-8 text-center text-red-500">Relatório não encontrado.</div>;
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const dateString = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`;
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  let fotos = [];
  try {
    let parsed = relatorio.fotos;
    while (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    fotos = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Erro ao fazer parse das fotos', e);
    fotos = [];
  }

  const getPhotoChunks = (arr: any[]) => {
    const chunked = [];
    if (arr.length > 0) {
      chunked.push(arr.slice(0, 2));
    }
    for (let i = 2; i < arr.length; i += 4) {
      chunked.push(arr.slice(i, i + 4));
    }
    return chunked;
  };

  const photoChunks = getPhotoChunks(fotos);

  return (
    <div className="bg-white min-h-screen p-8 print:p-0 print:pb-24 text-slate-800 font-sans max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-6 mb-8 flex justify-between items-start">
        <div className="flex items-center gap-4">
          {empresa?.logo ? (
            <div className="h-20 w-48 flex items-center justify-start overflow-hidden">
              <img src={empresa.logo} alt="Logo Empresa" className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-8 h-8 text-slate-400" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{empresa?.nome_fantasia || 'Empresa'}</h1>
            <p className="text-sm text-slate-500">{empresa?.cnpj}</p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-slate-800 uppercase tracking-wider">Relatório Fotográfico</h2>
          <p className="text-sm text-slate-500 mt-1">Data: {formatDate(relatorio.data)}</p>
        </div>
      </div>

      {/* Obra Info */}
      <div className="bg-slate-50 rounded-xl p-6 mb-8 border border-slate-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-emerald-100 p-2 rounded-lg">
            <Building2 className="w-6 h-6 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">{obra?.nome}</h3>
            <p className="text-sm text-slate-500">{obra?.contratante}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Contrato</p>
            <p className="text-sm font-medium text-slate-700">{obra?.n_contrato || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Início</p>
            <p className="text-sm font-medium text-slate-700">{formatDate(obra?.data_inicio)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Prazo</p>
            <p className="text-sm font-medium text-slate-700">{obra?.prazo ? `${obra.prazo} dias` : '-'}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Nº Medição</p>
            <p className="text-sm font-bold text-slate-800">{relatorio.n_medicao || '-'}</p>
          </div>
        </div>
      </div>

      {/* Observação Geral */}
      {relatorio.observacao_geral && (
        <div className="mb-8">
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-slate-500 pb-2 mb-4">Observações Gerais</h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-h-[100px] whitespace-pre-wrap text-sm text-slate-700">
            {relatorio.observacao_geral}
          </div>
        </div>
      )}

      {/* Fotos */}
      {photoChunks.length > 0 ? (
        <div className="mt-8">
          {photoChunks.map((chunk, chunkIndex) => (
            <div key={chunkIndex} className={`print:break-inside-avoid mb-8 ${chunkIndex < photoChunks.length - 1 ? 'print:break-after-page' : ''}`}>
              {chunkIndex === 0 && (
                <h4 className="text-lg font-bold text-slate-800 border-b-2 border-emerald-500 pb-2 mb-4">Registro Fotográfico</h4>
              )}
              <div className="grid grid-cols-2 gap-6">
                {chunk.map((foto: any, index: number) => {
                  const globalIndex = chunkIndex === 0 ? index : 2 + (chunkIndex - 1) * 4 + index;
                  return (
                    <div key={globalIndex} className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
                      <div className="aspect-[4/3] w-full bg-slate-100 flex items-center justify-center overflow-hidden">
                        {foto.url ? (
                          <img src={foto.url} alt={`Foto ${globalIndex + 1}`} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-slate-400 text-sm">Imagem indisponível</span>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-sm font-bold text-slate-800 mb-1">Foto {globalIndex + 1}</p>
                        <p className="text-sm text-slate-600 line-clamp-2">{foto.legenda || foto.observacao || foto.descricao || <span className="italic text-slate-400">Sem descrição</span>}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mb-8">
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-emerald-500 pb-2 mb-4">Registro Fotográfico</h4>
          <p className="text-sm text-slate-500 italic">Nenhuma foto registrada neste relatório.</p>
        </div>
      )}

      {/* Assinaturas */}
      <div className="mt-16 grid grid-cols-3 gap-8">
        <div className="text-center">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-800 text-sm">Responsável Técnico</p>
            <p className="text-xs text-slate-500 mt-1">{empresa?.responsavel_tecnico || 'Responsável Técnico'}</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-800 text-sm">Diretoria</p>
            <p className="text-xs text-slate-500 mt-1">{empresa?.nome_fantasia || 'Empresa'}</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-800 text-sm">Fiscal da Obra</p>
            <p className="text-xs text-slate-500 mt-1">{relatorio.contratante}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-4 border-t border-slate-200 text-center text-xs text-slate-400 print:fixed print:bottom-0 print:left-0 print:w-full print:bg-white print:pt-4 print:mt-0 print:border-t-2">
        <p className="font-bold text-slate-600">{empresa?.nome_fantasia || 'Empresa'} - CNPJ: {empresa?.cnpj || '-'}</p>
        <p className="mt-1">Contrato: {relatorio.n_contrato || '-'} | Medição: {relatorio.n_medicao || '-'}</p>
        <p className="mt-2 text-[10px]">Este relatório é um documento oficial da obra. Sistema de Gestão de Obras</p>
      </div>
    </div>
  );
}
