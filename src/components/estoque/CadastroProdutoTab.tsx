import React, { useState, useEffect } from 'react';
import { Package, Search, Plus, Save, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

interface CadastroProdutoTabProps {
  estoqueId: number;
}

export default function CadastroProdutoTab({ estoqueId }: CadastroProdutoTabProps) {
  const [formData, setFormData] = useState({
    codigo: '',
    nome: '',
    descricao: '',
    unidade_medida: 'UN',
    categoria: '',
    estoque_atual: 0,
    custo_unitario: 0
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: (name === 'estoque_atual' || name === 'custo_unitario') ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/estoque-produtos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          estoque_id: estoqueId
        })
      });

      if (res.ok) {
        toast.success('Produto cadastrado com sucesso!');
        setFormData({
          codigo: '',
          nome: '',
          descricao: '',
          unidade_medida: 'UN',
          categoria: '',
          estoque_atual: 0,
          custo_unitario: 0
        });
      } else {
        const error = await res.json();
        toast.error(error.message || 'Erro ao cadastrar produto');
      }
    } catch (error) {
      console.error('Error creating product:', error);
      toast.error('Erro ao cadastrar produto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Package className="w-5 h-5 text-orange-500" />
          Cadastro Manual de Produto
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Cadastre um novo produto no estoque desta obra. O código deve ser único.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Código do Produto *
            </label>
            <input
              type="text"
              name="codigo"
              required
              value={formData.codigo}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Ex: PRD-001"
            />
          </div>

          <div className="space-y-2 lg:col-span-2">
            <label className="block text-sm font-medium text-slate-700">
              Nome do Produto *
            </label>
            <input
              type="text"
              name="nome"
              required
              value={formData.nome}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Ex: Cimento CP II 50kg"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Unidade de Medida *
            </label>
            <select
              name="unidade_medida"
              required
              value={formData.unidade_medida}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="UN">Unidade (UN)</option>
              <option value="KG">Quilograma (KG)</option>
              <option value="M">Metro (M)</option>
              <option value="M2">Metro Quadrado (M²)</option>
              <option value="M3">Metro Cúbico (M³)</option>
              <option value="L">Litro (L)</option>
              <option value="CX">Caixa (CX)</option>
              <option value="SC">Saco (SC)</option>
              <option value="PC">Peça (PC)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Categoria
            </label>
            <input
              type="text"
              name="categoria"
              value={formData.categoria}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="Ex: Materiais Básicos"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Estoque Inicial *
            </label>
            <input
              type="number"
              name="estoque_atual"
              required
              min="0"
              step="0.01"
              value={formData.estoque_atual}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Custo Unitário (R$)
            </label>
            <input
              type="number"
              name="custo_unitario"
              min="0"
              step="0.01"
              value={formData.custo_unitario}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700">
              Descrição Detalhada
            </label>
            <textarea
              name="descricao"
              rows={3}
              value={formData.descricao}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              placeholder="Informações adicionais sobre o produto..."
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-200">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                Salvar Produto
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
