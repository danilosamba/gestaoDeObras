import React, { useState, useEffect } from 'react';
import { Package, Search, Plus, Save, AlertTriangle, ArrowRight, Printer, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface ExpedicaoTabProps {
  estoqueId: number;
  obraId: number;
}

export default function ExpedicaoTab({ estoqueId, obraId }: ExpedicaoTabProps) {
  const [produtos, setProdutos] = useState<any[]>([]);
  const [equipe, setEquipe] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [lastExpedicaoId, setLastExpedicaoId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    requisitante_id: '',
    etapa_obra: '',
    observacoes: ''
  });

  const [itens, setItens] = useState([{ produto_id: '', quantidade: '', unidade: '', searchTerm: '' }]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        setUser(userData);

        const [produtosRes, equipeRes] = await Promise.all([
          fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch(`/api/usuarios?obra_id=${obraId}`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (produtosRes.ok && equipeRes.ok) {
          setProdutos(await produtosRes.json());
          setEquipe(await equipeRes.json());
        }
      } catch (error) {
        console.error('Error fetching data for expedicao:', error);
        toast.error('Erro ao carregar dados');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [estoqueId, obraId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItens = [...itens];
    if (field === 'produto_id') {
      const produto = produtos.find(p => p.id === Number(value));
      newItens[index] = { 
        ...newItens[index], 
        [field]: value, 
        unidade: produto ? produto.unidade_medida : '',
        searchTerm: produto ? `${produto.codigo} - ${produto.nome}` : ''
      };
    } else {
      newItens[index] = { ...newItens[index], [field]: value };
    }
    setItens(newItens);
  };

  const addItem = () => {
    setItens([...itens, { produto_id: '', quantidade: '', unidade: '', searchTerm: '' }]);
  };

  const removeItem = (index: number) => {
    const newItens = itens.filter((_, i) => i !== index);
    setItens(newItens);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.requisitante_id) {
      toast.error('Selecione o requisitante');
      return;
    }
    if (itens.some(item => !item.produto_id || !item.quantidade || Number(item.quantidade) <= 0)) {
      toast.error('Preencha todos os itens corretamente');
      return;
    }

    // Check stock availability
    for (const item of itens) {
      const produto = produtos.find(p => p.id === Number(item.produto_id));
      if (produto && Number(item.quantidade) > produto.estoque_atual) {
        toast.error(`Estoque insuficiente para o produto: ${produto.nome}. Disponível: ${produto.estoque_atual}`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem('token');
      
      // Create Expedicao
      const expedicaoRes = await fetch('/api/estoque-expedicoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          estoque_id: estoqueId,
          requisitante_id: Number(formData.requisitante_id),
          expedidor_id: user.id,
          etapa_obra: formData.etapa_obra,
          observacoes: formData.observacoes,
          status: 'concluida',
          itens: itens.map(i => ({ produto_id: Number(i.produto_id), quantidade: Number(i.quantidade) }))
        })
      });

      if (!expedicaoRes.ok) throw new Error('Erro ao criar expedição');
      
      const expedicaoData = await expedicaoRes.json();
      setLastExpedicaoId(expedicaoData.id);
      
      toast.success('Expedição realizada com sucesso!');
      
      // Reset form
      setFormData({ requisitante_id: '', etapa_obra: '', observacoes: '' });
      setItens([{ produto_id: '', quantidade: '', unidade: '', searchTerm: '' }]);
      
      // Show print modal
      setShowPrintModal(true);
      
      // Refresh products to get updated stock
      const produtosRes = await fetch(`/api/estoque-produtos?estoque_id=${estoqueId}`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (produtosRes.ok) setProdutos(await produtosRes.json());

    } catch (error) {
      console.error('Error submitting expedicao:', error);
      toast.error('Erro ao realizar expedição');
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
            <ArrowRight className="w-5 h-5 text-orange-500" />
            Nova Expedição de Material
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Registre a saída de materiais do estoque para a obra.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Requisitante *</label>
            <select
              name="requisitante_id"
              required
              value={formData.requisitante_id}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="">Selecione...</option>
              {equipe.map(u => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Expedidor</label>
            <input
              type="text"
              disabled
              value={user?.nome || ''}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Etapa da Obra</label>
            <input
              type="text"
              name="etapa_obra"
              value={formData.etapa_obra}
              onChange={handleInputChange}
              placeholder="Ex: Fundação, Alvenaria..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div className="space-y-2 lg:col-span-3">
            <label className="block text-sm font-medium text-slate-700">Observações</label>
            <textarea
              name="observacoes"
              rows={2}
              value={formData.observacoes}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Itens da Expedição</h3>
          </div>

          <div className="space-y-4">
            {itens.map((item, index) => (
              <div key={index} className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex-1 space-y-2 relative">
                  <label className="block text-xs font-medium text-slate-500">Produto</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Digite para buscar produto..."
                      value={item.searchTerm}
                      onChange={(e) => {
                        const newItens = [...itens];
                        newItens[index].searchTerm = e.target.value;
                        newItens[index].produto_id = ''; // Reset ID while searching
                        setItens(newItens);
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                    {item.searchTerm && !item.produto_id && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {produtos
                          .filter(p => 
                            p.nome.toLowerCase().includes(item.searchTerm.toLowerCase()) || 
                            p.codigo.toLowerCase().includes(item.searchTerm.toLowerCase())
                          )
                          .map(p => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleItemChange(index, 'produto_id', p.id)}
                              className="w-full text-left px-4 py-2 hover:bg-slate-50 text-sm border-b border-slate-100 last:border-0"
                            >
                              <div className="font-medium text-slate-800">{p.codigo} - {p.nome}</div>
                              <div className="text-xs text-slate-500">Estoque: {p.estoque_atual} {p.unidade_medida}</div>
                            </button>
                          ))}
                        {produtos.filter(p => 
                          p.nome.toLowerCase().includes(item.searchTerm.toLowerCase()) || 
                          p.codigo.toLowerCase().includes(item.searchTerm.toLowerCase())
                        ).length === 0 && (
                          <div className="px-4 py-2 text-sm text-slate-500">Nenhum produto encontrado</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-32 space-y-2">
                  <label className="block text-xs font-medium text-slate-500">Quantidade</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={item.quantidade}
                    onChange={(e) => handleItemChange(index, 'quantidade', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div className="w-24 space-y-2">
                  <label className="block text-xs font-medium text-slate-500">Unidade</label>
                  <input
                    type="text"
                    disabled
                    value={item.unidade}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-500"
                  />
                </div>

                {itens.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="mt-7 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addItem}
            className="mt-4 flex items-center gap-2 text-sm text-orange-600 hover:text-orange-700 font-medium bg-orange-50 px-4 py-2 rounded-lg border border-orange-100 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Adicionar Item
          </button>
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
                Confirmar Expedição
              </>
            )}
          </button>
        </div>
      </form>

      {/* Modal de Confirmação de Impressão */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Printer className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Expedição Confirmada!</h3>
              <p className="text-slate-600 mb-6">
                Deseja imprimir o recibo de expedição agora?
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Agora não
                </button>
                <button
                  onClick={() => {
                    window.open(`/expedicao-print/${lastExpedicaoId}`, '_blank');
                    setShowPrintModal(false);
                  }}
                  className="flex-1 px-4 py-3 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 shadow-lg shadow-orange-200 transition-all flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Recibo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
