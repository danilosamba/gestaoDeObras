import { useState, useEffect } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Download, Eye, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';

export default function Financeiro() {
  const [titulos, setTitulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tipo, setTipo] = useState('pagar');

  useEffect(() => {
    const fetchTitulos = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`/api/financeiro?tipo=${tipo}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setTitulos(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchTitulos();
  }, [tipo]);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Módulo Financeiro</h2>
        <div className="flex gap-4">
          <button className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors">
            <Plus className="w-5 h-5" />
            Novo Título
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <p className="text-slate-500 font-medium text-sm">Contas a Pagar</p>
            <TrendingDown className="text-red-500 w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold text-slate-800">R$ 145.000,00</h3>
          </div>
          <div className="mt-4 flex justify-between text-sm">
            <span className="text-slate-500">Pago: <strong className="text-green-600">R$ 45.000,00</strong></span>
            <span className="text-slate-500">Pendente: <strong className="text-red-600">R$ 100.000,00</strong></span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <p className="text-slate-500 font-medium text-sm">Contas a Receber</p>
            <TrendingUp className="text-green-500 w-5 h-5" />
          </div>
          <div className="flex items-baseline gap-3">
            <h3 className="text-3xl font-bold text-slate-800">R$ 320.000,00</h3>
          </div>
          <div className="mt-4 flex justify-between text-sm">
            <span className="text-slate-500">Recebido: <strong className="text-green-600">R$ 120.000,00</strong></span>
            <span className="text-slate-500">Pendente: <strong className="text-orange-600">R$ 200.000,00</strong></span>
          </div>
        </div>
      </div>

      <div className="flex gap-4 border-b border-gray-200 mb-6">
        <button 
          onClick={() => setTipo('pagar')}
          className={`px-6 py-4 font-bold text-sm ${tipo === 'pagar' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          Contas a Pagar
        </button>
        <button 
          onClick={() => setTipo('receber')}
          className={`px-6 py-4 font-bold text-sm ${tipo === 'receber' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          Contas a Receber
        </button>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
          <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Atualizar Títulos
          </button>
        </div>
        <div className="relative w-64">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            placeholder="Buscar título..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Descrição</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{tipo === 'pagar' ? 'Fornecedor' : 'Pagador'}</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Vencimento</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Valor Original</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
            ) : titulos.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhum título cadastrado.</td></tr>
            ) : (
              titulos.map((titulo: any) => (
                <tr key={titulo.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{titulo.descricao}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{titulo.pessoa}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{titulo.vencimento}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(titulo.valor_original)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                      titulo.status === 'pago' ? 'bg-green-100 text-green-800' :
                      titulo.status === 'pendente' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {titulo.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-3 text-gray-400">
                      <button className="hover:text-blue-500"><Eye className="w-5 h-5" /></button>
                      <button className="hover:text-orange-500"><Edit className="w-5 h-5" /></button>
                      <button className="hover:text-red-500"><Trash2 className="w-5 h-5" /></button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
