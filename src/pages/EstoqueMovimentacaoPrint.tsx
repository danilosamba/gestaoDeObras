import React, { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Building2, Package, User, Calendar, History, ArrowUpRight, ArrowDownLeft, Settings } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function EstoqueMovimentacaoPrint() {
  const { estoqueId } = useParams();
  const [searchParams] = useSearchParams();
  const produtoId = searchParams.get('produtoId');
  
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);
  const [produto, setProduto] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  const [estoque, setEstoque] = useState<any>(null);
  const [obra, setObra] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        
        // Fetch movements
        const movsRes = await fetch(`/api/estoque-movimentacoes?estoque_id=${estoqueId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (movsRes.ok) {
          let data = await movsRes.json();
          if (produtoId) {
            data = data.filter((m: any) => String(m.produto_id) === String(produtoId));
            
            // Fetch product info if single product
            const prodRes = await fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (prodRes.ok) {
              const prods = await prodRes.json();
              setProduto(prods.find((p: any) => String(p.id) === String(produtoId)));
            }
          }
          setMovimentacoes(data.sort((a: any, b: any) => new Date(b.data_movimentacao).getTime() - new Date(a.data_movimentacao).getTime()));
        }

        // Fetch related data
        const [empresaRes, estoqueRes] = await Promise.all([
          fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoques/${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (empresaRes.ok) {
          const empresaData = await empresaRes.json();
          setEmpresa(cleanData(empresaData));
        }
        if (estoqueRes.ok) {
          const estData = await estoqueRes.json();
          setEstoque(estData);
          
          const obraRes = await fetch(`/api/obras/${estData.obra_id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (obraRes.ok) {
            const obraData = await obraRes.json();
            setObra(cleanData(obraData));
          }
        }

      } catch (error) {
        console.error('Erro ao buscar dados para impressão:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [estoqueId, produtoId]);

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
    return <div className="p-8 text-center text-slate-500 font-medium">Gerando relatório de movimentação...</div>;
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
    <div className="bg-white min-h-screen p-8 print:p-4 text-slate-800 font-sans max-w-5xl mx-auto">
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
            <h2 className="text-sm font-bold uppercase tracking-widest">Relatório de Movimentação</h2>
          </div>
          <p className="text-xs font-bold text-slate-500 uppercase">
            {produto ? 'Produto Específico' : 'Estoque Geral'}
          </p>
        </div>
      </div>

      {/* Info Box */}
      <div className="border-2 border-slate-200 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-2 gap-y-6 gap-x-12">
          {/* Obra */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Building2 className="w-3 h-3" /> Dados da Obra / Estoque
            </h3>
            <p className="text-sm font-bold text-slate-800">{obra?.nome || 'Obra não identificada'}</p>
            <p className="text-xs text-slate-500 mt-1">{estoque?.nome || 'Estoque não identificado'}</p>
          </div>

          {/* Produto (se houver) */}
          {produto && (
            <div>
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Package className="w-3 h-3" /> Produto
              </h3>
              <p className="text-sm font-bold text-slate-800">{produto.nome}</p>
              <p className="text-xs text-slate-500 mt-1">Código: {produto.codigo} | Saldo: {produto.estoque_atual} {produto.unidade_medida}</p>
            </div>
          )}

          {/* Data de Emissão */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Data de Emissão
            </h3>
            <p className="text-sm font-bold text-slate-800">{new Date().toLocaleString('pt-BR')}</p>
          </div>

          {/* Resumo */}
          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
              <History className="w-3 h-3" /> Resumo do Período
            </h3>
            <div className="flex gap-4">
              <p className="text-xs text-green-600 font-bold">
                Entradas: {movimentacoes.filter(m => m.tipo === 'entrada').length}
              </p>
              <p className="text-xs text-red-600 font-bold">
                Saídas: {movimentacoes.filter(m => m.tipo === 'saida').length}
              </p>
              <p className="text-xs text-blue-600 font-bold">
                Ajustes: {movimentacoes.filter(m => m.tipo === 'ajuste').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Movements Table */}
      <div className="mb-8">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
          <History className="w-4 h-4 text-orange-500" /> Histórico de Movimentações
        </h3>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-800 text-slate-900">
              <th className="px-4 py-2 text-left">Data/Hora</th>
              {!produto && <th className="px-4 py-2 text-left">Produto</th>}
              <th className="px-4 py-2 text-left">Tipo</th>
              <th className="px-4 py-2 text-left">Motivo / Obs</th>
              <th className="px-4 py-2 text-right">Qtd</th>
              <th className="px-4 py-2 text-left pl-8">Responsável</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 border-b border-slate-200">
            {movimentacoes.length === 0 ? (
              <tr>
                <td colSpan={produto ? 5 : 6} className="px-4 py-8 text-center text-slate-400 italic">
                  Nenhuma movimentação registrada no período.
                </td>
              </tr>
            ) : (
              movimentacoes.map((mov, index) => (
                <tr key={index} className="print:break-inside-avoid">
                  <td className="px-4 py-3 text-xs text-slate-500 font-medium">
                    {formatDate(mov.data_movimentacao)}
                  </td>
                  {!produto && (
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 text-xs">{mov.produto_nome}</p>
                      <p className="text-[9px] text-slate-400 uppercase font-bold">{mov.produto_codigo}</p>
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                      mov.tipo === 'entrada' ? 'text-green-600 border-green-200 bg-green-50' :
                      mov.tipo === 'saida' ? 'text-red-600 border-red-200 bg-red-50' :
                      'text-blue-600 border-blue-200 bg-blue-50'
                    }`}>
                      {mov.tipo}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p className="font-bold">{mov.motivo}</p>
                    {mov.observacao && <p className="text-[10px] italic text-slate-400 mt-0.5">{mov.observacao}</p>}
                    {mov.expedicao_id && <p className="text-[9px] text-slate-400">Recibo: {mov.expedicao_id}</p>}
                  </td>
                  <td className={`px-4 py-3 text-right font-black ${
                    mov.tipo === 'entrada' ? 'text-green-600' :
                    mov.tipo === 'saida' ? 'text-red-600' :
                    mov.subtipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {(mov.tipo === 'saida' || mov.subtipo === 'saida') ? '-' : '+'}{mov.quantidade}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700 pl-8">
                    <p className="font-medium">{mov.usuario_nome || '-'}</p>
                    <p className="text-[9px] text-slate-400 uppercase">
                      {mov.tipo === 'saida' ? 'Requisitante' : mov.tipo === 'ajuste' ? 'Ajustado por' : 'Responsável'}
                    </p>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Signatures */}
      <div className="mt-16 grid grid-cols-2 gap-16">
        <div className="text-center space-y-2">
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-bold text-slate-800 uppercase tracking-tight">Responsável pelo Estoque</p>
          </div>
        </div>
        <div className="text-center space-y-2">
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-bold text-slate-800 uppercase tracking-tight">Conferência / Auditoria</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-6 border-t border-slate-100 text-center">
        <p className="text-[10px] text-slate-400 font-medium">
          Este documento é um relatório oficial de movimentação de estoque.
          Gerado em {new Date().toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
