import React, { useState, useEffect } from 'react';
import { History, Search, Eye, Printer, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

interface HistoricoExpedicoesTabProps {
  estoqueId: number;
}

export default function HistoricoExpedicoesTab({ estoqueId }: HistoricoExpedicoesTabProps) {
  const [expedicoes, setExpedicoes] = useState<any[]>([]);
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExpedicao, setSelectedExpedicao] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        
        const [expRes, movRes, usersRes, prodRes] = await Promise.all([
          fetch(`/api/estoque-expedicoes?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoque-movimentacoes?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (expRes.ok && movRes.ok && usersRes.ok && prodRes.ok) {
          setExpedicoes(await expRes.json());
          setMovimentacoes(await movRes.json());
          setUsuarios(await usersRes.json());
          setProdutos(await prodRes.json());
        }
      } catch (error) {
        console.error('Error fetching history:', error);
        toast.error('Erro ao carregar histórico');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [estoqueId]);

  const getUserName = (id: number) => {
    const user = usuarios.find(u => u.id === id);
    return user ? user.nome : 'Desconhecido';
  };

  const getProductName = (id: number) => {
    const prod = produtos.find(p => p.id === id);
    return prod ? prod.nome : 'Desconhecido';
  };

  const getProductUnit = (id: number) => {
    const prod = produtos.find(p => p.id === id);
    return prod ? prod.unidade_medida : '';
  };

  const filteredExpedicoes = expedicoes.filter(exp => {
    const reqName = getUserName(exp.requisitante_id).toLowerCase();
    const expName = getUserName(exp.expedidor_id).toLowerCase();
    const search = searchTerm.toLowerCase();
    return reqName.includes(search) || expName.includes(search) || exp.etapa_obra?.toLowerCase().includes(search) || exp.id.toString().includes(search);
  });

  const handlePrint = (expedicao: any) => {
    // In a real app, this would generate a PDF or open a print window with a specific layout
    toast.success('Gerando recibo de expedição...');
    setTimeout(() => window.print(), 500);
  };

  if (loading) {
    return <div className="flex justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>;
  }

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-slate-200 print:border-none print:shadow-none ${selectedExpedicao ? 'no-print' : ''}`}>
      {/* Print Header for List */}
      <div className="hidden print:flex flex-col gap-2 mb-4 border-b-2 border-slate-800 pb-2">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">Histórico de Expedições</h1>
            <p className="text-xs font-bold text-slate-600">Relatório de Saídas de Materiais</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-slate-900">{new Date().toLocaleDateString('pt-BR')}</p>
            <p className="text-[8px] text-slate-500 uppercase">Data de Emissão</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-[10px] mt-2 border-t border-slate-300 pt-2">
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Total de Expedições</p>
            <p className="font-bold text-slate-900">{filteredExpedicoes.length}</p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Itens Movimentados</p>
            <p className="font-bold text-slate-900">
              {movimentacoes.filter(m => filteredExpedicoes.some(e => e.id === m.expedicao_id)).reduce((acc, m) => acc + m.quantidade, 0)}
            </p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Período</p>
            <p className="font-bold text-slate-900">
              {filteredExpedicoes.length > 0 ? (
                `${new Date(Math.min(...filteredExpedicoes.map(e => new Date(e.data_expedicao).getTime()))).toLocaleDateString('pt-BR')} a ${new Date(Math.max(...filteredExpedicoes.map(e => new Date(e.data_expedicao).getTime()))).toLocaleDateString('pt-BR')}`
              ) : '-'}
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <History className="w-5 h-5 text-orange-500" />
            Histórico de Expedições
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Acompanhe todas as saídas de materiais registradas.
          </p>
        </div>

        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por requisitante, etapa ou ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-full sm:w-80"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse print:text-[8px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 print:bg-white print:border-slate-800">
              <th className="p-4 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">ID</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Data</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Requisitante</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Expedidor</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Etapa da Obra</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-center print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Status</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-center no-print">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 print:divide-slate-300">
            {filteredExpedicoes.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-500 print:py-1">
                  Nenhuma expedição encontrada.
                </td>
              </tr>
            ) : (
              filteredExpedicoes.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                  <td className="p-4 text-sm font-medium text-slate-900 print:py-0.5 print:px-1 print:text-[8px]">#{exp.id}</td>
                  <td className="p-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">
                    {exp.data_expedicao ? (
                      <>
                        {new Date(exp.data_expedicao).toLocaleDateString('pt-BR')} às {new Date(exp.data_expedicao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </>
                    ) : 'N/A'}
                  </td>
                  <td className="p-4 text-sm text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">{getUserName(exp.requisitante_id)}</td>
                  <td className="p-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">{getUserName(exp.expedidor_id)}</td>
                  <td className="p-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">{exp.etapa_obra || '-'}</td>
                  <td className="p-4 text-sm text-center print:py-0.5 print:px-1 print:text-[8px]">
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-md print:bg-transparent print:text-slate-800 print:p-0 print:border print:border-slate-300 print:text-[7px]">
                      {exp.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-center no-print">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setSelectedExpedicao(exp)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Ver Detalhes"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedExpedicao(exp);
                          setTimeout(() => window.print(), 100);
                        }}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Imprimir Recibo"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de Detalhes */}
      {selectedExpedicao && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 print:p-0 print:bg-transparent print:static print:inset-auto print:block">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col print:shadow-none print:max-w-none print:max-h-none print:w-full print:rounded-none print:border-none">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between no-print">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-6 h-6 text-orange-500" />
                Detalhes da Expedição #{selectedExpedicao.id}
              </h3>
              <button
                onClick={() => setSelectedExpedicao(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <span className="sr-only">Fechar</span>
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 overflow-y-auto print-area print:p-0 print:overflow-visible">
              <div className="hidden print:block mb-6 border-b border-slate-800 pb-4">
                <h2 className="text-2xl font-bold text-slate-800">Recibo de Expedição #{selectedExpedicao.id}</h2>
                <p className="text-sm text-slate-600">Emitido em: {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6 print:gap-4 print:mb-4">
                <div>
                  <p className="text-sm font-medium text-slate-500 print:text-slate-800 print:text-xs">Data</p>
                  <p className="text-slate-800 font-medium print:text-sm">
                    {selectedExpedicao.data_expedicao ? (
                      <>
                        {new Date(selectedExpedicao.data_expedicao).toLocaleDateString('pt-BR')} às {new Date(selectedExpedicao.data_expedicao).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </>
                    ) : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 print:text-slate-800 print:text-xs">Etapa da Obra</p>
                  <p className="text-slate-800 font-medium print:text-sm">{selectedExpedicao.etapa_obra || '-'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 print:text-slate-800 print:text-xs">Requisitante</p>
                  <p className="text-slate-800 font-medium print:text-sm">{getUserName(selectedExpedicao.requisitante_id)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500 print:text-slate-800 print:text-xs">Expedidor (Almoxarife)</p>
                  <p className="text-slate-800 font-medium print:text-sm">{getUserName(selectedExpedicao.expedidor_id)}</p>
                </div>
                {selectedExpedicao.observacoes && (
                  <div className="col-span-2">
                    <p className="text-sm font-medium text-slate-500 print:text-slate-800 print:text-xs">Observações</p>
                    <p className="text-slate-800 bg-slate-50 p-3 rounded-lg mt-1 text-sm print:bg-transparent print:p-0 print:border print:border-slate-300 print:p-2">
                      {selectedExpedicao.observacoes}
                    </p>
                  </div>
                )}
              </div>

              <h4 className="font-bold text-slate-800 mb-4 border-b pb-2 print:text-[10px] print:mb-2">Itens Expedidos</h4>
              <table className="w-full text-left border-collapse mb-8 print:mb-4 print:text-[8px]">
                <thead>
                  <tr className="bg-slate-50 border-y border-slate-200 print:bg-white print:border-slate-800">
                    <th className="p-3 font-semibold text-slate-700 text-sm print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Produto</th>
                    <th className="p-3 font-semibold text-slate-700 text-sm text-right print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Quantidade</th>
                    <th className="p-3 font-semibold text-slate-700 text-sm text-center print:py-0.5 print:px-1 print:text-[8px] print:text-slate-800">Unidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                  {movimentacoes
                    .filter(m => m.expedicao_id === selectedExpedicao.id)
                    .map((mov, idx) => (
                      <tr key={idx} className="print:break-inside-avoid">
                        <td className="p-3 text-sm text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">{getProductName(mov.produto_id)}</td>
                        <td className="p-3 text-sm font-medium text-slate-900 text-right print:py-0.5 print:px-1 print:text-[8px]">{mov.quantidade}</td>
                        <td className="p-3 text-sm text-slate-600 text-center print:py-0.5 print:px-1 print:text-[8px]">{getProductUnit(mov.produto_id)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>

              <div className="mt-12 grid grid-cols-2 gap-8 pt-8 border-t border-slate-200 print:mt-8 print:pt-4">
                <div className="text-center">
                  <div className="border-b border-slate-400 w-full mb-2"></div>
                  <p className="text-sm font-medium text-slate-700 print:text-xs">Assinatura do Almoxarife</p>
                  <p className="text-xs text-slate-500 print:text-[10px]">{getUserName(selectedExpedicao.expedidor_id)}</p>
                </div>
                <div className="text-center">
                  <div className="border-b border-slate-400 w-full mb-2"></div>
                  <p className="text-sm font-medium text-slate-700 print:text-xs">Assinatura do Requisitante</p>
                  <p className="text-xs text-slate-500 print:text-[10px]">{getUserName(selectedExpedicao.requisitante_id)}</p>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-200 flex justify-end gap-3 bg-slate-50 rounded-b-xl no-print">
              <button
                onClick={() => setSelectedExpedicao(null)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg font-medium transition-colors"
              >
                Fechar
              </button>
              <button
                onClick={() => handlePrint(selectedExpedicao)}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                <Printer className="w-4 h-4" />
                Imprimir Recibo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
