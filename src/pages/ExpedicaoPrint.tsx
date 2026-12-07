import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Building2, Package, User, Calendar, MapPin, FileText } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function ExpedicaoPrint() {
  const { expedicaoId } = useParams();
  const [expedicao, setExpedicao] = useState<any>(null);
  const [obra, setObra] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        
        // Fetch all expeditions to find the specific one (or we could have a specific endpoint)
        const expsRes = await fetch('/api/estoque-expedicoes', { 
          headers: { 'Authorization': `Bearer ${token}` } 
        });
        
        if (expsRes.ok) {
          const expsData = await expsRes.json();
          const currentExp = expsData.find((e: any) => String(e.id) === String(expedicaoId));
          
          if (currentExp) {
            setExpedicao(currentExp);
            
            // Fetch related data
            const [estoqueRes, empresaRes] = await Promise.all([
              fetch(`/api/estoques/${currentExp.estoque_id}`, { headers: { 'Authorization': `Bearer ${token}` } }),
              fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } })
            ]);
            
            if (estoqueRes.ok) {
              const estoqueData = await estoqueRes.json();
              const obraRes = await fetch(`/api/obras/${estoqueData.obra_id}`, { 
                headers: { 'Authorization': `Bearer ${token}` } 
              });
              if (obraRes.ok) {
                const obraData = await obraRes.json();
                setObra(cleanData(obraData));
              }
            }
            
            if (empresaRes.ok) {
              const empresaData = await empresaRes.json();
              setEmpresa(cleanData(empresaData));
            }
          }
        }
      } catch (error) {
        console.error('Erro ao buscar dados da expedição:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [expedicaoId]);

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
    return <div className="p-8 text-center text-slate-500 font-medium">Gerando recibo de expedição...</div>;
  }

  if (!expedicao) {
    return <div className="p-8 text-center text-red-500 font-bold">Expedição não encontrada.</div>;
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateStr));
  };

  return (
    <div className="bg-white min-h-screen p-8 print:p-4 text-slate-800 font-sans max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-4 mb-6 flex justify-between items-center">
        <div className="flex items-center gap-4">
          {empresa?.logo ? (
            <div className="h-16 w-40 flex items-center justify-start overflow-hidden">
              <img src={empresa.logo} alt="Logo" className="max-h-full max-w-full object-contain" />
            </div>
          ) : (
            <div className="w-12 h-12 border border-slate-200 rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-slate-400" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
              {empresa?.nome_fantasia || 'Empresa'}
            </h1>
            <p className="text-xs text-slate-500 font-medium">CNPJ: {empresa?.cnpj || '-'}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="border border-slate-800 text-slate-900 px-4 py-1 rounded-md mb-1 inline-block">
            <h2 className="text-sm font-bold uppercase tracking-widest">Recibo de Expedição</h2>
          </div>
          <p className="text-lg font-black text-slate-900">Nº {expedicao.id}</p>
        </div>
      </div>

      {/* Info Box */}
      <div className="border-2 border-slate-200 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-2 gap-y-6 gap-x-12">
          {/* Obra */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Building2 className="w-3 h-3" /> Dados da Obra
            </h3>
            <p className="text-sm font-bold text-slate-800">{obra?.nome || 'Obra não identificada'}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {obra?.endereco || 'Endereço não informado'}
            </p>
          </div>

          {/* Responsáveis */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <User className="w-3 h-3" /> Responsáveis
            </h3>
            <div className="flex gap-8">
              <div>
                <p className="text-[9px] text-slate-400 uppercase font-bold">Requisitante</p>
                <p className="text-sm font-bold text-slate-800">{expedicao.requisitante_nome || '-'}</p>
              </div>
              <div>
                <p className="text-[9px] text-slate-400 uppercase font-bold">Expedidor</p>
                <p className="text-sm font-bold text-slate-800">{expedicao.expedidor_nome || '-'}</p>
              </div>
            </div>
          </div>

          {/* Data */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Data e Hora
            </h3>
            <p className="text-sm font-bold text-slate-800">{formatDate(expedicao.data_expedicao)}</p>
          </div>

          {/* Etapa */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <FileText className="w-3 h-3" /> Etapa da Obra
            </h3>
            <p className="text-sm font-bold text-slate-800">{expedicao.etapa_obra || 'Geral'}</p>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="mb-8">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
          <Package className="w-4 h-4 text-orange-500" /> Materiais Expedidos
        </h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-800 text-slate-900">
              <th className="px-4 py-2 text-left">Item</th>
              <th className="px-4 py-2 text-left">Descrição do Material</th>
              <th className="px-4 py-2 text-center">Unid.</th>
              <th className="px-4 py-2 text-right">Qtd.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 border-b border-slate-200">
            {expedicao.itens?.map((item: any, index: number) => (
              <tr key={index}>
                <td className="px-4 py-3 text-slate-500 font-medium">{String(index + 1).padStart(2, '0')}</td>
                <td className="px-4 py-3">
                  <p className="font-bold text-slate-800">{item.produto_nome || `Produto ID: ${item.produto_id}`}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">{item.produto_codigo}</p>
                </td>
                <td className="px-4 py-3 text-center font-medium text-slate-600">{item.produto_unidade || '-'}</td>
                <td className="px-4 py-3 text-right font-black text-slate-900">{item.quantidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Observations */}
      {expedicao.observacoes && (
        <div className="mb-8 p-4 border border-slate-200 rounded-xl">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Observações</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{expedicao.observacoes}</p>
        </div>
      )}

      {/* Signatures */}
      <div className="mt-16 grid grid-cols-2 gap-16">
        <div className="text-center space-y-2">
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-bold text-slate-800 uppercase tracking-tight">Assinatura do Requisitante</p>
            <p className="text-xs text-slate-500">{expedicao.requisitante_nome}</p>
          </div>
        </div>
        <div className="text-center space-y-2">
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-bold text-slate-800 uppercase tracking-tight">Assinatura do Expedidor</p>
            <p className="text-xs text-slate-500">{expedicao.expedidor_nome}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-6 border-t border-slate-100 text-center">
        <p className="text-[10px] text-slate-400 font-medium">
          Este documento é um comprovante de saída de materiais do estoque.
          Gerado em {new Date().toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
