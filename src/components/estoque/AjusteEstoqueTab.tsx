import React, { useState, useEffect } from 'react';
import { Settings2, Search, Save, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

interface AjusteEstoqueTabProps {
  estoqueId: number;
}

export default function AjusteEstoqueTab({ estoqueId }: AjusteEstoqueTabProps) {
  const [produtos, setProdutos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const [formData, setFormData] = useState({
    produto_id: '',
    tipo_ajuste: 'entrada', // 'entrada' ou 'saida'
    quantidade: '' as any,
    motivo: ''
  });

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
        toast.error('Erro ao carregar produtos');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [estoqueId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantidade' ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.produto_id || formData.quantidade <= 0 || !formData.motivo) {
      toast.error('Preencha todos os campos obrigatórios corretamente.');
      return;
    }

    const produto = produtos.find(p => p.id === Number(formData.produto_id));
    if (!produto) return;

    if (formData.tipo_ajuste === 'saida' && formData.quantidade > produto.estoque_atual) {
      toast.error(`Quantidade de saída maior que o estoque atual (${produto.estoque_atual}).`);
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      const novaQuantidade = formData.tipo_ajuste === 'entrada' 
        ? produto.estoque_atual + formData.quantidade
        : produto.estoque_atual - formData.quantidade;

      // 1. Update Product Stock
      await fetch(`/api/estoque-produtos/${produto.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          ...produto,
          estoque_atual: novaQuantidade
        })
      });

      // 2. Create Movement Record
      await fetch('/api/estoque-movimentacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          estoque_id: estoqueId,
          produto_id: produto.id,
          tipo: 'ajuste',
          subtipo: formData.tipo_ajuste,
          quantidade: formData.quantidade,
          motivo: 'Ajuste Manual',
          observacao: formData.motivo,
          usuario_id: user.id
        })
      });

      toast.success('Ajuste de estoque realizado com sucesso!');
      
      // Reset form
      setFormData({ produto_id: '', tipo_ajuste: 'entrada', quantidade: '' as any, motivo: '' });
      setSearchTerm('');
      
      // Refresh products
      const res = await fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setProdutos(await res.json());

    } catch (error) {
      console.error('Error adjusting stock:', error);
      toast.error('Erro ao ajustar estoque');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-orange-500" />
            Ajuste Manual de Estoque
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Realize correções manuais no saldo dos produtos. O motivo é obrigatório para auditoria.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2 md:col-span-2 relative">
            <label className="block text-sm font-medium text-slate-700">Produto *</label>
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar produto por nome ou código..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowDropdown(true);
                  if (formData.produto_id) {
                    setFormData(prev => ({ ...prev, produto_id: '' }));
                  }
                }}
                onFocus={() => setShowDropdown(true)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            {showDropdown && searchTerm && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {produtos.filter(p => 
                  p.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
                  p.codigo.toLowerCase().includes(searchTerm.toLowerCase())
                ).length > 0 ? (
                  produtos.filter(p => 
                    p.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
                    p.codigo.toLowerCase().includes(searchTerm.toLowerCase())
                  ).map(p => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setFormData(prev => ({ ...prev, produto_id: p.id.toString() }));
                        setSearchTerm(`${p.codigo} - ${p.nome}`);
                        setShowDropdown(false);
                      }}
                      className="px-4 py-2 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0"
                    >
                      <div className="font-medium text-slate-800">{p.codigo} - {p.nome}</div>
                      <div className="text-sm text-slate-500">Estoque Atual: {p.estoque_atual} {p.unidade_medida}</div>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-slate-500 text-center">
                    Nenhum produto encontrado
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Tipo de Ajuste *</label>
            <select
              name="tipo_ajuste"
              required
              value={formData.tipo_ajuste}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="entrada">Entrada (+)</option>
              <option value="saida">Saída (-)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Quantidade *</label>
            <input
              type="number"
              name="quantidade"
              required
              min="0.01"
              step="0.01"
              value={formData.quantidade}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Motivo do Ajuste *</label>
            <textarea
              name="motivo"
              required
              rows={3}
              value={formData.motivo}
              onChange={handleInputChange}
              placeholder="Ex: Contagem física, perda, dano..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-slate-200">
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-8 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                Confirmar Ajuste
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
