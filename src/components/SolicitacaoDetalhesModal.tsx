import React, { useState } from 'react';
import { X, Package, Calendar, User, Building2, FileText, CheckCircle, Clock, AlertCircle, Printer, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import ReportHeader from './ReportHeader';

interface SolicitacaoDetalhesModalProps {
  solicitacao: any;
  onClose: () => void;
  onUpdateStatus?: (id: number, status: string) => void;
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
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>(solicitacao.itens.map((i: any) => i.id));

  const handleStatusChange = async (newStatus: string) => {
    if (onUpdateStatus) {
      onUpdateStatus(solicitacao.id, newStatus);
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
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col print:shadow-none print:max-w-none print:max-h-none print:w-full print:rounded-none print:border-none print:overflow-visible">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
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

        <div className="flex-1 overflow-y-auto p-6 space-y-8 print:p-0 print:overflow-visible print:space-y-4">
          <ReportHeader
            title="Solicitação de Material"
            subtitle={solicitacao.obra_nome}
            number={solicitacao.numero}
            date={new Date(solicitacao.data_solicitacao).toLocaleDateString('pt-BR')}
            metadata={[
              { label: 'Obra', value: solicitacao.obra_nome },
              { label: 'Requisitante', value: solicitacao.requisitante_nome },
              { label: 'Status', value: solicitacao.status }
            ]}
          />

          {/* Info Grid (Only non-print) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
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
                <FileText className="w-3 h-3 print:hidden" />
                Observações
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed print:text-xs">{solicitacao.observacao}</p>
            </div>
          )}

          {/* Items List */}
          <div>
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2 print:hidden">
              <Package className="w-4 h-4" />
              Itens Solicitados ({solicitacao.itens.length})
            </h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden print:border-none print:rounded-none">
              <table className="w-full text-left report-table no-gray">
                <thead>
                  <tr>
                    {canManage && solicitacao.status === 'Pendente' && (
                      <th className="px-4 py-3 w-10 print:hidden"></th>
                    )}
                    <th className="px-4 py-3">Material</th>
                    <th className="px-4 py-3 w-20 text-center">Qtd</th>
                    <th className="px-4 py-3 w-20 text-center">Un</th>
                    <th className="px-4 py-3 text-center print:hidden">Img</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {solicitacao.itens.map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors print-break-avoid">
                      {canManage && solicitacao.status === 'Pendente' && (
                        <td className="px-4 py-3 print:hidden">
                          <input 
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={() => toggleItemSelection(item.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">{item.nome}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 text-center">{item.quantidade}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 text-center">{item.unidade}</td>
                      <td className="px-4 py-3 text-center print:hidden">
                        {item.imagem ? (
                          <div className="relative group/img inline-block">
                            <img 
                              src={item.imagem} 
                              alt={item.nome} 
                              className="w-8 h-8 rounded object-cover mx-auto border border-slate-200 cursor-zoom-in print:w-12 print:h-12"
                              referrerPolicy="no-referrer"
                            />
                            {/* Improved Preview Box */}
                            <div className="fixed hidden group-hover/img:block z-[9999] bg-white p-2 rounded-xl shadow-2xl border border-slate-200 pointer-events-none print:hidden"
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
                  onClick={() => handleStatusChange('Cancelado')}
                  className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4" />
                  Cancelar
                </button>
              </>
            )}
          </div>

          <div className="flex gap-2">
            {canManage && solicitacao.status === 'Pendente' && (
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
    </div>
  );
}
