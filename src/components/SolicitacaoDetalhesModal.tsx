import React, { useState, useEffect } from 'react';
import { X, Package, Calendar, User, Building2, FileText, CheckCircle, Clock, AlertCircle, Printer, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import { usePermissions } from '../hooks/usePermissions';

interface SolicitacaoDetalhesModalProps {
  solicitacao: any;
  onClose: () => void;
  onUpdateStatus?: (id: number, status: string, motivo?: string) => void;
  onImportToQuotation?: (solicitacao: any) => void;
  canManage?: boolean;
}

export default function SolicitacaoDetalhesModal({ 
  solicitacao, 
  onClose, 
  onUpdateStatus, 
  onImportToQuotation,
  canManage = false 
}: SolicitacaoDetalhesModalProps) {
  const { getPermission } = usePermissions();
  const canImport = getPermission('Compras - Mapas de Cotação') !== 'Nenhum' || getPermission('Compras - Pedidos de Compra') !== 'Nenhum';
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>(solicitacao.itens.map((i: any) => i.id));
  const [empresa, setEmpresa] = useState<any>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('/api/empresa', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setEmpresa(cleanData(data)))
      .catch(console.error);
  }, []);

  const handleStatusChange = async (newStatus: string, motivo?: string) => {
    if (onUpdateStatus) {
      onUpdateStatus(solicitacao.id, newStatus, motivo);
    }
  };

  const toggleItemSelection = (id: string) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4 print:p-0 print:bg-transparent print:static print:inset-auto print:block">
      <style type="text/css" media="print">
        {`
          .compras-print-header { display: none !important; }
          .solicitacoes-print-list { display: none !important; }
          .pendentes-print-list { display: none !important; }
        `}
      </style>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col print:shadow-none print:max-w-none print:max-h-none print:w-full print:rounded-none print:border-none print:overflow-visible">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 no-print">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Solicitação {solicitacao.numero}</h3>
              <p className="text-sm text-slate-500">Detalhes da solicitação de material</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 print:p-0 print:overflow-visible print:space-y-6">
          {/* Print Header */}
          <div className="hidden print:flex flex-col gap-4 mb-6 border-b-2 border-slate-800 pb-4">
            <div className="flex justify-between items-start">
              <div className="flex gap-4 items-center">
                {empresa?.logo && (
                  <img 
                    src={empresa.logo} 
                    alt="Logo" 
                    className="w-20 h-20 object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div>
                  <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">{empresa?.nome || 'Solicitação de Material'}</h1>
                  <div className="text-[10px] text-slate-600 space-y-0.5 font-bold uppercase">
                    <p>CNPJ: {empresa?.cnpj || 'N/A'}</p>
                    <p>{empresa?.endereco || 'Endereço não informado'}</p>
                    <p>{empresa?.telefone || ''} {empresa?.email ? `• ${empresa.email}` : ''}</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-slate-900 text-white px-3 py-1 rounded mb-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest">Solicitação de Material</p>
                </div>
                <p className="text-lg font-black text-slate-900">#{solicitacao.numero}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase">{new Date(solicitacao.data_solicitacao).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6 bg-white p-3 rounded-lg border border-slate-200 print:bg-white print:border-slate-300">
              <div>
                <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Obra / Destino</p>
                <p className="text-[10px] font-bold text-slate-900">{solicitacao.obra_nome || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Requisitante</p>
                <p className="text-[10px] font-bold text-slate-900">{solicitacao.requisitante_nome || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Status</p>
                <p className="text-[10px] font-bold text-slate-900 uppercase">{solicitacao.status}</p>
              </div>
            </div>
          </div>

          {/* Info Grid (No Print) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-slate-600">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium">Obra:</span>
                <span className="text-sm text-slate-800">{solicitacao.obra_nome}</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <User className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium">Requisitante:</span>
                <span className="text-sm text-slate-800">{solicitacao.requisitante_nome}</span>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-slate-600">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium">Data:</span>
                <span className="text-sm text-slate-800">
                  {new Date(solicitacao.data_solicitacao).toLocaleDateString('pt-BR')}
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Clock className="w-4 h-4 text-slate-400" />
                <span className="text-sm font-medium">Status:</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  solicitacao.status === 'Pendente' ? 'bg-amber-100 text-amber-700' :
                  solicitacao.status === 'Em cotação' ? 'bg-blue-100 text-blue-700' :
                  solicitacao.status === 'Aprovado' ? 'bg-emerald-100 text-emerald-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {solicitacao.status}
                </span>
              </div>
            </div>
          </div>

          {solicitacao.observacao && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 print:bg-transparent print:p-2 print:border-slate-300">
              <h4 className="text-xs font-bold text-slate-500 uppercase mb-2 flex items-center gap-2 print:text-slate-800">
                <FileText className="w-3 h-3 no-print" />
                Observações
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed print:text-xs">{solicitacao.observacao}</p>
            </div>
          )}

          {solicitacao.status === 'Cancelado' && (
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 print:bg-transparent print:p-2 print:border-red-300">
              <h4 className="text-xs font-bold text-red-600 uppercase mb-2 flex items-center gap-2">
                <AlertCircle className="w-3 h-3" />
                Motivo do Cancelamento
              </h4>
              <p className="text-sm text-red-700 leading-relaxed print:text-xs">
                {solicitacao.motivo_cancelamento || 'Motivo não informado.'}
              </p>
            </div>
          )}

          {/* Items List */}
          <div>
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 print:mb-2 print:text-xs">
              <Package className="w-4 h-4 no-print" />
              Itens Solicitados ({solicitacao.itens.length})
            </h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden print:border-slate-800 print:rounded-none">
              <table className="w-full text-left print:text-[10px]">
                <thead className="bg-slate-50 border-b border-slate-200 print:bg-transparent print:border-slate-800">
                  <tr>
                    {canManage && solicitacao.status === 'Pendente' && (
                      <th className="px-4 py-3 w-10 no-print"></th>
                    )}
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase print:py-1 print:px-2 print:text-[10px] print:text-slate-800">Material</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase text-center w-24 print:py-1 print:px-2 print:text-[10px] print:text-slate-800">Qtd</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase text-center w-24 print:py-1 print:px-2 print:text-[10px] print:text-slate-800">Un</th>
                    <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase text-center w-24 print:py-1 print:px-2 print:text-[10px] print:text-slate-800">Img</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-800">
                  {solicitacao.itens.map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                      {canManage && solicitacao.status === 'Pendente' && (
                        <td className="px-4 py-3 no-print">
                          <input 
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={() => toggleItemSelection(item.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3 text-sm font-medium text-slate-800 print:py-1 print:px-2 print:text-[10px]">{item.nome}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 text-center print:py-1 print:px-2 print:text-[10px]">{item.quantidade}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 text-center print:py-1 print:px-2 print:text-[10px]">{item.unidade}</td>
                      <td className="px-4 py-3 text-center print:py-1 print:px-2">
                        {item.imagem ? (
                          <div className="relative group/img inline-block">
                            <img 
                              src={item.imagem} 
                              alt={item.nome} 
                              className="w-8 h-8 rounded object-cover mx-auto border border-slate-200 cursor-zoom-in print:w-16 print:h-16"
                              referrerPolicy="no-referrer"
                            />
                            {/* Improved Preview Box */}
                            <div className="fixed hidden group-hover/img:block z-[9999] bg-white p-2 rounded-xl shadow-2xl border border-slate-200 pointer-events-none no-print"
                                 style={{ 
                                   top: '50%', 
                                   left: '50%', 
                                   transform: 'translate(-50%, -50%)',
                                   width: '300px',
                                   height: '300px'
                                 }}>
                              <img 
                                src={item.imagem} 
                                alt={item.nome} 
                                className="w-full h-full object-contain rounded-lg"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute bottom-0 left-0 right-0 bg-slate-900/80 text-white p-2 text-xs font-medium rounded-b-lg text-center">
                                {item.nome}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Print Footer */}
          <div className="hidden print:block mt-12 pt-8 border-t border-slate-200">
            <div className="grid grid-cols-2 gap-20">
              <div className="text-center">
                <div className="border-b border-slate-800 mb-2 h-10"></div>
                <p className="text-[10px] font-bold uppercase">Assinatura do Requisitante</p>
                <p className="text-[8px] text-slate-500">{solicitacao.requisitante_nome}</p>
              </div>
              <div className="text-center">
                <div className="border-b border-slate-800 mb-2 h-10"></div>
                <p className="text-[10px] font-bold uppercase">Aprovação / Almoxarifado</p>
              </div>
            </div>
            <p className="text-[8px] text-slate-500 mt-8 text-center italic">
              Esta solicitação de material é um documento interno para controle de suprimentos e planejamento de compras.
            </p>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex gap-2">
            <button 
              onClick={handlePrint}
              className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-white transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            {canManage && solicitacao.status === 'Pendente' && (
              <>
                <button 
                  onClick={() => setShowCancelModal(true)}
                  className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4" />
                  Cancelar
                </button>
              </>
            )}
          </div>

          <div className="flex gap-2">
            {canManage && solicitacao.status === 'Pendente' && canImport && (
              <button 
                onClick={() => {
                  if (selectedItems.length === 0) {
                    toast.error('Selecione ao menos um item para importar');
                    return;
                  }
                  const itemsToImport = solicitacao.itens.filter((i: any) => selectedItems.includes(i.id));
                  onImportToQuotation?.({ ...solicitacao, itens: itemsToImport });
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" />
                Importar para Cotação
              </button>
            )}
            <button 
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-700 transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm no-print">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3 text-red-600 mb-2">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-xl font-bold">Motivo do Cancelamento</h3>
              </div>
              <p className="text-slate-500 text-sm">
                Por favor, informe o motivo do cancelamento desta solicitação.
              </p>
            </div>
            <div className="p-6">
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ex: Erro no preenchimento, mudança de planos..."
                className="w-full h-32 p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 transition-all resize-none"
                autoFocus
              />
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Voltar
              </button>
              <button
                onClick={() => {
                  if (!cancelReason.trim()) {
                    toast.error('Informe o motivo do cancelamento');
                    return;
                  }
                  handleStatusChange('Cancelado', cancelReason);
                  setShowCancelModal(false);
                }}
                className="px-6 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 transition-colors"
              >
                Confirmar Cancelamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
