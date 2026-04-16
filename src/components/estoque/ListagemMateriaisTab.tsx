import React, { useState, useEffect } from 'react';
import { Search, Printer, Package, History, Trash2, AlertTriangle, X, Eye, ArrowUpRight, ArrowDownLeft, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import { usePermissions } from '../../hooks/usePermissions';

interface ListagemMateriaisTabProps {
  estoqueId: number;
}

export default function ListagemMateriaisTab({ estoqueId }: ListagemMateriaisTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Estoque') === 'Total';

  const [produtos, setProdutos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [user, setUser] = useState<any>(null);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  
  // Modal Movimentação
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);
  const [loadingMovs, setLoadingMovs] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setUser(userData);

      const res = await fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        setProdutos(await res.json());
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Erro ao carregar lista de materiais');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [estoqueId]);

  const fetchMovimentacoes = async (produtoId: number) => {
    try {
      setLoadingMovs(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/estoque-movimentacoes?estoque_id=${estoqueId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        const filtered = data.filter((m: any) => m.produto_id === produtoId);
        setMovimentacoes(filtered.sort((a: any, b: any) => new Date(b.data_movimentacao).getTime() - new Date(a.data_movimentacao).getTime()));
      }
    } catch (error) {
      console.error('Error fetching movements:', error);
      toast.error('Erro ao carregar histórico de movimentações');
    } finally {
      setLoadingMovs(false);
    }
  };

  const handleVisualize = (produto: any) => {
    setSelectedProduct(produto);
    fetchMovimentacoes(produto.id);
  };

  const handlePrintProductMovs = () => {
    if (!selectedProduct) return;
    window.open(`/estoque-movimentacao-print/${estoqueId}?produtoId=${selectedProduct.id}`, '_blank');
  };

  const handlePrintAllMovs = () => {
    window.open(`/estoque-movimentacao-print/${estoqueId}`, '_blank');
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;
    
    try {
      setIsDeleting(true);
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/estoque-produtos/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Produto excluído com sucesso');
        setSelectedProducts(prev => prev.filter(pId => pId !== id));
        fetchData();
      } else {
        toast.error('Erro ao excluir produto');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('Erro ao excluir produto');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBatchDelete = () => {
    if (selectedProducts.length === 0) return;
    setIsDeleteModalOpen(true);
    setDeleteConfirmText('');
  };

  const confirmBatchDelete = async () => {
    if (deleteConfirmText.toLowerCase() !== 'confirmar' || selectedProducts.length === 0) return;

    try {
      setIsDeleting(true);
      const token = localStorage.getItem('token');
      
      // Delete all selected products
      await Promise.all(selectedProducts.map(id => 
        fetch(`/api/estoque-produtos/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ));

      toast.success(`${selectedProducts.length} produto(s) excluído(s) com sucesso`);
      setSelectedProducts([]);
      setIsDeleteModalOpen(false);
      setDeleteConfirmText('');
      fetchData();
    } catch (error) {
      console.error('Error batch deleting products:', error);
      toast.error('Erro ao excluir produtos');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedProducts.length === filteredProdutos.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(filteredProdutos.map(p => p.id));
    }
  };

  const toggleSelectProduct = (id: number) => {
    setSelectedProducts(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  const filteredProdutos = produtos.filter(p => 
    p.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.codigo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="flex justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 print:border-none print:shadow-none">
      {/* Print Header */}
      <div className="hidden print:flex flex-col gap-2 mb-4 border-b-2 border-slate-800 pb-2">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">Listagem de Materiais</h1>
            <p className="text-xs font-bold text-slate-600">Saldo Atual do Estoque</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-slate-900">{new Date().toLocaleDateString('pt-BR')}</p>
            <p className="text-[8px] text-slate-500 uppercase">Data de Emissão</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-[10px] mt-2 border-t border-slate-300 pt-2">
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Total de Itens</p>
            <p className="font-bold text-slate-900">{filteredProdutos.length}</p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Categorias</p>
            <p className="font-bold text-slate-900">{new Set(filteredProdutos.map(p => p.categoria).filter(Boolean)).size}</p>
          </div>
          {['Administrador', 'Administrador do Sistema', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
            <div>
              <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Valor Total em Estoque</p>
              <p className="font-bold text-slate-900">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  filteredProdutos.reduce((acc, p) => acc + (p.estoque_atual * (p.custo_unitario || 0)), 0)
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-500" />
            Listagem de Materiais
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Visualize o saldo atual de todos os produtos cadastrados.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {canEdit && selectedProducts.length > 0 && (
            <button
              onClick={handleBatchDelete}
              disabled={isDeleting}
              className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">Excluir Selecionados ({selectedProducts.length})</span>
            </button>
          )}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome ou código..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 w-full sm:w-64"
            />
          </div>
          <button
            onClick={handlePrintAllMovs}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            title="Imprimir Movimentação de Todo o Estoque"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimir Movimentações</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimir Saldo</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse print:text-[8px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 print:bg-white print:border-slate-800">
              {canEdit && (
                <th className="p-4 w-12 no-print">
                  <input 
                    type="checkbox" 
                    checked={filteredProdutos.length > 0 && selectedProducts.length === filteredProdutos.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                  />
                </th>
              )}
              <th className="p-4 font-semibold text-slate-700 text-sm print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Código</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Produto</th>
              <th className="p-4 font-semibold text-slate-700 text-sm print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Categoria</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-right print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Estoque Atual</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-center print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Unidade</th>
              {['Administrador', 'Administrador do Sistema', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
                <th className="p-4 font-semibold text-slate-700 text-sm text-right print:text-slate-800 print:py-0.5 print:px-1 print:text-[8px]">Custo Unitário</th>
              )}
              <th className="p-4 font-semibold text-slate-700 text-sm text-center no-print">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 print:divide-slate-200">
            {filteredProdutos.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500 print:py-1">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              filteredProdutos.map((produto) => (
                <tr key={produto.id} className="hover:bg-slate-50 transition-colors print:break-inside-avoid">
                  {canEdit && (
                    <td className="p-4 no-print">
                      <input 
                        type="checkbox" 
                        checked={selectedProducts.includes(produto.id)}
                        onChange={() => toggleSelectProduct(produto.id)}
                        className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                      />
                    </td>
                  )}
                  <td className="p-4 text-sm font-medium text-slate-900 print:py-0.5 print:px-1 print:text-[8px]">{produto.codigo}</td>
                  <td className="p-4 text-sm text-slate-700 print:py-0.5 print:px-1 print:text-[8px]">
                    <div>
                      <p className="font-medium">{produto.nome}</p>
                      {produto.descricao && <p className="text-xs text-slate-500 truncate max-w-xs print:text-[7px]">{produto.descricao}</p>}
                    </div>
                  </td>
                  <td className="p-4 text-sm text-slate-600 print:py-0.5 print:px-1 print:text-[8px]">{produto.categoria || '-'}</td>
                  <td className="p-4 text-sm font-bold text-slate-800 text-right print:py-0.5 print:px-1 print:text-[8px]">
                    <span className={produto.estoque_atual < 10 ? 'text-orange-600' : ''}>
                      {produto.estoque_atual}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-600 text-center print:py-0.5 print:px-1 print:text-[8px]">{produto.unidade_medida}</td>
                  {['Administrador', 'Administrador do Sistema', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
                    <td className="p-4 text-sm text-slate-700 text-right print:py-0.5 print:px-1 print:text-[8px]">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(produto.custo_unitario || 0)}
                    </td>
                  )}
                  <td className="p-4 text-sm text-center no-print">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleVisualize(produto)}
                        className="p-2 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Visualizar Movimentação"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {canEdit && (
                        <button
                          onClick={() => handleDelete(produto.id)}
                          disabled={isDeleting}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="Excluir Produto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Movimentação do Produto */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <History className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
                    Movimentação do Produto
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {selectedProduct.codigo} - {selectedProduct.nome}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintProductMovs}
                  className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-slate-50 transition-colors uppercase tracking-wider"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingMovs ? (
                <div className="flex justify-center p-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Resumo */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-green-50 border border-green-100 rounded-xl">
                      <p className="text-[10px] font-bold text-green-600 uppercase mb-1">Total Entradas</p>
                      <p className="text-2xl font-black text-green-700">
                        {movimentacoes.filter(m => m.tipo === 'entrada').reduce((acc, m) => acc + Number(m.quantidade), 0)}
                      </p>
                    </div>
                    <div className="p-4 bg-red-50 border border-red-100 rounded-xl">
                      <p className="text-[10px] font-bold text-red-600 uppercase mb-1">Total Saídas</p>
                      <p className="text-2xl font-black text-red-700">
                        {movimentacoes.filter(m => m.tipo === 'saida').reduce((acc, m) => acc + Number(m.quantidade), 0)}
                      </p>
                    </div>
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl">
                      <p className="text-[10px] font-bold text-blue-600 uppercase mb-1">Saldo Atual</p>
                      <p className="text-2xl font-black text-blue-700">{selectedProduct.estoque_atual}</p>
                    </div>
                  </div>

                  {/* Tabela de Movimentações */}
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="p-3 text-[10px] font-bold text-slate-500 uppercase">Data/Hora</th>
                          <th className="p-3 text-[10px] font-bold text-slate-500 uppercase">Tipo</th>
                          <th className="p-3 text-[10px] font-bold text-slate-500 uppercase">Motivo / Obs</th>
                          <th className="p-3 text-[10px] font-bold text-slate-500 uppercase text-right">Qtd</th>
                          <th className="p-3 text-[10px] font-bold text-slate-500 uppercase">Responsável</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {movimentacoes.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                              Nenhuma movimentação registrada.
                            </td>
                          </tr>
                        ) : (
                          movimentacoes.map((mov, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 transition-colors">
                              <td className="p-3 text-xs text-slate-600 font-medium">
                                {new Date(mov.data_movimentacao).toLocaleString('pt-BR')}
                              </td>
                              <td className="p-3">
                                <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full w-fit ${
                                  mov.tipo === 'entrada' ? 'bg-green-100 text-green-700' :
                                  mov.tipo === 'saida' ? 'bg-red-100 text-red-700' :
                                  'bg-blue-100 text-blue-700'
                                }`}>
                                  {mov.tipo === 'entrada' ? <ArrowUpRight className="w-3 h-3" /> : 
                                   mov.tipo === 'saida' ? <ArrowDownLeft className="w-3 h-3" /> : 
                                   <Settings className="w-3 h-3" />}
                                  {mov.tipo}
                                </div>
                              </td>
                              <td className="p-3">
                                <p className="text-xs font-bold text-slate-800">{mov.motivo}</p>
                                {mov.observacao && (
                                  <p className="text-[10px] text-slate-500 italic mt-0.5 bg-slate-50 p-1 rounded border border-slate-100">
                                    Obs: {mov.observacao}
                                  </p>
                                )}
                                {mov.tipo === 'ajuste' && (
                                  <p className="text-[10px] italic text-slate-500 mt-0.5">Obs: {mov.observacao || '-'}</p>
                                )}
                                {mov.expedicao_id && (
                                  <p className="text-[9px] text-orange-600 font-bold mt-0.5">Recibo: {mov.expedicao_id}</p>
                                )}
                              </td>
                              <td className={`p-3 text-sm font-black text-right ${
                                mov.tipo === 'entrada' ? 'text-green-600' :
                                mov.tipo === 'saida' ? 'text-red-600' :
                                mov.subtipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {(mov.tipo === 'saida' || mov.subtipo === 'saida') ? '-' : '+'}{mov.quantidade}
                              </td>
                              <td className="p-3">
                                <p className="text-xs font-medium text-slate-700">{mov.usuario_nome || '-'}</p>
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
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button 
                onClick={() => setSelectedProduct(null)}
                className="px-6 py-2 rounded-lg text-slate-500 font-bold hover:bg-slate-200 transition-colors uppercase tracking-widest text-xs"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Exclusão em Lote */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 uppercase tracking-wide flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                CONFIRMAR EXCLUSÃO
              </h3>
              <button 
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmText('');
                }}
                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                Tem certeza que deseja excluir <strong>{selectedProducts.length} produto(s)</strong>? Esta ação não pode ser desfeita.
              </p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Digite <span className="font-bold text-red-600">confirmar</span> para excluir:
                </label>
                <input 
                  type="text" 
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                  placeholder="confirmar"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => {
                    setIsDeleteModalOpen(false);
                    setDeleteConfirmText('');
                  }}
                  className="w-full sm:w-auto px-6 py-2 rounded-lg text-slate-500 font-bold hover:bg-slate-100 transition-colors uppercase tracking-widest text-sm text-center"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={confirmBatchDelete}
                  disabled={deleteConfirmText.toLowerCase() !== 'confirmar' || isDeleting}
                  className="w-full sm:w-auto px-6 py-2 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition-all shadow-md shadow-red-200 uppercase tracking-widest text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Excluir
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
