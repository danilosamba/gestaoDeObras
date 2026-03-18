import React, { useState, useEffect } from 'react';
import { Search, Printer, Package, History } from 'lucide-react';
import toast from 'react-hot-toast';

interface ListagemMateriaisTabProps {
  estoqueId: number;
}

export default function ListagemMateriaisTab({ estoqueId }: ListagemMateriaisTabProps) {
  const [produtos, setProdutos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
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

    fetchData();
  }, [estoqueId]);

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
    <div className="bg-white rounded-xl shadow-sm border border-slate-200">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
            onClick={handlePrint}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 font-semibold text-slate-700 text-sm">Código</th>
              <th className="p-4 font-semibold text-slate-700 text-sm">Produto</th>
              <th className="p-4 font-semibold text-slate-700 text-sm">Categoria</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-right">Estoque Atual</th>
              <th className="p-4 font-semibold text-slate-700 text-sm text-center">Unidade</th>
              {['Administrador', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
                <th className="p-4 font-semibold text-slate-700 text-sm text-right">Custo Unitário</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProdutos.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              filteredProdutos.map((produto) => (
                <tr key={produto.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 text-sm font-medium text-slate-900">{produto.codigo}</td>
                  <td className="p-4 text-sm text-slate-700">
                    <div>
                      <p className="font-medium">{produto.nome}</p>
                      {produto.descricao && <p className="text-xs text-slate-500 truncate max-w-xs">{produto.descricao}</p>}
                    </div>
                  </td>
                  <td className="p-4 text-sm text-slate-600">{produto.categoria || '-'}</td>
                  <td className="p-4 text-sm font-bold text-slate-800 text-right">
                    <span className={produto.estoque_atual < 10 ? 'text-orange-600' : ''}>
                      {produto.estoque_atual}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-slate-600 text-center">{produto.unidade_medida}</td>
                  {['Administrador', 'Engenheiro', 'Super Admin'].includes(user?.perfil) && (
                    <td className="p-4 text-sm text-slate-700 text-right">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(produto.custo_unitario || 0)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
