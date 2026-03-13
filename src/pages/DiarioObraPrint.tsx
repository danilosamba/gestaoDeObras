import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';

export default function DiarioObraPrint() {
  const { obraId, diarioId } = useParams();
  const [diario, setDiario] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [diariosRes, empresaRes] = await Promise.all([
          fetch(`/api/diarios/obra/${obraId}`),
          fetch('/api/empresa')
        ]);

        if (diariosRes.ok && empresaRes.ok) {
          const diariosData = await diariosRes.json();
          const empresaData = await empresaRes.json();
          
          const activeDiario = diariosData.find((d: any) => d.id === Number(diarioId));
          setDiario(activeDiario);
          setEmpresa(empresaData);
        }
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setLoading(false);
        setTimeout(() => {
          window.print();
        }, 1000);
      }
    };

    fetchData();
  }, [obraId, diarioId]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  }

  if (!diario) {
    return <div className="p-8 text-center text-red-500">Diário não encontrado.</div>;
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  const maoDeObra = typeof diario.mao_de_obra === 'string' ? JSON.parse(diario.mao_de_obra) : (diario.mao_de_obra || {});
  const totalMaoDeObra = Object.values(maoDeObra).reduce((acc: number, val: any) => acc + (parseInt(val) || 0), 0);

  return (
    <div className="bg-white min-h-screen p-8 print:p-0 text-slate-800 font-sans max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-6 mb-8 flex justify-between items-start">
        <div className="flex items-center gap-4">
          {empresa?.logo ? (
            <img src={empresa.logo} alt="Logo Empresa" className="h-16 object-contain" />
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
          <h2 className="text-xl font-bold text-slate-800 uppercase tracking-wider">Diário de Obra</h2>
          <p className="text-sm text-slate-500 mt-1">Data: {formatDate(diario.data)}</p>
        </div>
      </div>

      {/* Obra Info */}
      <div className="bg-slate-50 rounded-xl p-6 mb-8 border border-slate-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Building2 className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">{diario.obra_nome}</h3>
            <p className="text-sm text-slate-500">{diario.contratante}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Contrato</p>
            <p className="text-sm font-medium text-slate-700">{diario.n_contrato || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Início</p>
            <p className="text-sm font-medium text-slate-700">{formatDate(diario.data_inicio)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Prazo</p>
            <p className="text-sm font-medium text-slate-700">{formatDate(diario.prazo)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">CNO</p>
            <p className="text-sm font-bold text-slate-800">{diario.cno || '-'}</p>
          </div>
        </div>
      </div>

      {/* Condições Climáticas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-blue-500 pb-2 mb-4">Condições Climáticas</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-white">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Manhã</p>
            <p className="text-sm font-medium text-slate-700">{diario.clima_manha}</p>
          </div>
          <div className="border border-slate-200 rounded-xl p-4 bg-white">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tarde</p>
            <p className="text-sm font-medium text-slate-700">{diario.clima_tarde}</p>
          </div>
        </div>
      </div>

      {/* Mão de Obra */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-orange-500 pb-2 mb-4">Mão de Obra (Total: {totalMaoDeObra})</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(maoDeObra).filter(([_, val]) => Number(val) > 0).map(([key, val]) => (
            <div key={key} className="border border-slate-200 rounded-xl p-4 bg-white flex justify-between items-center">
              <p className="text-sm font-medium text-slate-700 capitalize">{key.replace(/_/g, ' ')}</p>
              <p className="text-lg font-bold text-slate-800">{String(val)}</p>
            </div>
          ))}
          {totalMaoDeObra === 0 && (
            <p className="text-sm text-slate-500 italic col-span-full">Nenhuma mão de obra registrada.</p>
          )}
        </div>
      </div>

      {/* Text Areas */}
      <div className="space-y-6 mb-8">
        <div>
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-emerald-500 pb-2 mb-2">Descrição dos Serviços</h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-h-[100px] whitespace-pre-wrap text-sm text-slate-700">
            {diario.descricao_servicos || <span className="text-slate-400 italic">Nenhum serviço registrado.</span>}
          </div>
        </div>

        <div>
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-purple-500 pb-2 mb-2">Entrega de Materiais</h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-h-[100px] whitespace-pre-wrap text-sm text-slate-700">
            {diario.entrega_materiais || <span className="text-slate-400 italic">Nenhum material registrado.</span>}
          </div>
        </div>

        <div>
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-red-500 pb-2 mb-2">Ocorrências</h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-h-[100px] whitespace-pre-wrap text-sm text-slate-700">
            {diario.ocorrencias || <span className="text-slate-400 italic">Nenhuma ocorrência registrada.</span>}
          </div>
        </div>

        <div>
          <h4 className="text-lg font-bold text-slate-800 border-b-2 border-slate-500 pb-2 mb-2">Observações da Fiscalização</h4>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 min-h-[100px] whitespace-pre-wrap text-sm text-slate-700">
            {diario.observacoes_fiscalizacao || <span className="text-slate-400 italic">Nenhuma observação registrada.</span>}
          </div>
        </div>
      </div>

      {/* Assinaturas */}
      <div className="mt-16 grid grid-cols-2 gap-12">
        <div className="text-center">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-800 text-sm">Responsável Técnico</p>
            <p className="text-xs text-slate-500 mt-1">{empresa?.nome_fantasia}</p>
          </div>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-800 text-sm">Fiscal da Obra</p>
            <p className="text-xs text-slate-500 mt-1">{diario.contratante}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-8 border-t border-slate-200 text-center text-xs text-slate-400">
        <p>Este relatório é um documento oficial da obra.</p>
        <p className="mt-1">Sistema de Gestão de Obras</p>
      </div>
    </div>
  );
}
