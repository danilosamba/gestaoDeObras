import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, FileText, ShoppingCart, Users, History, ChevronUp, ChevronDown, Info, AlertCircle, CheckCircle, Printer, Download, Search, Calendar, X, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import { maskCurrency } from '../lib/masks';
import FornecedorModal from '../components/FornecedorModal';
import { usePermissions } from '../hooks/usePermissions';

interface Item {
  id: string;
  produto: string;
  quantidade: number;
  unidade: string;
  preco: number;
  ipi: number;
  ibs: number;
  cbs: number;
}

interface FornecedorCotacao {
  id: number;
  fornecedor_id: number;
  nome: string;
  contato: string;
  uf: string;
  prazo_entrega: number; // dias
  prazo_pagamento: number; // dias
  frete: number;
  itens: Item[];
  manual_rank?: number;
  score?: number;
  details?: {
    priceScore: number;
    deliveryScore: number;
    paymentScore: number;
    installmentScore: number;
    taxScore: number;
  };
}

const UNIDADES = ['UN', 'PC', 'KG', 'M', 'L', 'CX', 'FD', 'MIL', 'PAR', 'M2', 'M3', 'TON'];

export default function MapaCotacao() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Compras - Mapas de Cotação') === 'Total';

  const [numeroMapa, setNumeroMapa] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState<any>(null);
  const [empresa, setEmpresa] = useState<any>(null);
  
  const [obras, setObras] = useState<any[]>([]);
  const [fornecedoresCadastrados, setFornecedoresCadastrados] = useState<any[]>([]);
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [isFornecedorModalOpen, setIsFornecedorModalOpen] = useState(false);
  const [isIncluirFornecedorModalOpen, setIsIncluirFornecedorModalOpen] = useState(false);
  
  const [obraId, setObraId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [centroCusto, setCentroCusto] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [dataCotacao, setDataCotacao] = useState(new Date().toISOString().split('T')[0]);
  const [diasMedios, setDiasMedios] = useState(30);
  const [diasMediosInput, setDiasMediosInput] = useState('30');
  const [primeiraParcela, setPrimeiraParcela] = useState(30);
  const [primeiraParcelaInput, setPrimeiraParcelaInput] = useState('30');
  const [fornecedores, setFornecedores] = useState<FornecedorCotacao[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [productSuggestions, setProductSuggestions] = useState<any[]>([]);
  const [activeItemSearch, setActiveItemSearch] = useState<{fornecedorId: number, itemId: string} | null>(null);

  const [calcInPercentage, setCalcInPercentage] = useState(true);
  const [considerTaxes, setConsiderTaxes] = useState(true);
  const [isManualRanking, setIsManualRanking] = useState(false);
  const [solicitacaoId, setSolicitacaoId] = useState<number | null>(null);
  const [status, setStatus] = useState('Pendente');
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resObras, resFornecedores, resUsuarios, resEmpresa] = await Promise.all([
        fetch('/api/obras', { headers }),
        fetch('/api/fornecedores', { headers }),
        fetch('/api/usuarios', { headers }),
        fetch('/api/empresa', { headers })
      ]);
      
      const obrasData = resObras.ok ? await resObras.json() : [];
      const fornecedoresData = resFornecedores.ok ? await resFornecedores.json() : [];
      const usuariosData = resUsuarios.ok ? await resUsuarios.json() : [];
      const empresaData = resEmpresa.ok ? await resEmpresa.json() : null;

      setObras(obrasData);
      setFornecedoresCadastrados(fornecedoresData);
      setUsuarios(usuariosData);
      setEmpresa(cleanData(empresaData));

      if (id && id !== 'novo') {
        const resMapa = await fetch(`/api/mapas-cotacao/${id}`, { headers });
        if (resMapa.ok) {
          const data = await resMapa.json();
          setNumeroMapa(data.numero_mapa || data.id.toString());
          setObraId(data.obra_id || '');
          setTitulo(data.titulo || '');
          setCentroCusto(data.centro_custo || '');
          setResponsavel(data.responsavel || '');
          setDataCotacao(data.data_cotacao?.split('T')[0] || new Date().toISOString().split('T')[0]);
          setDiasMedios(data.dias_medios || 30);
          setDiasMediosInput((data.dias_medios || 30).toString());
          setPrimeiraParcela(data.primeira_parcela || 30);
          setPrimeiraParcelaInput((data.primeira_parcela || 30).toString());
          setFornecedores(data.fornecedores || []);
          setCalcInPercentage(data.calc_in_percentage ?? true);
          setConsiderTaxes(data.consider_taxes ?? true);
          setIsManualRanking(data.is_manual_ranking ?? false);
          setSolicitacaoId(data.solicitacao_id || null);
          setStatus(data.status || 'Pendente');
          setMotivoCancelamento(data.motivo_cancelamento || '');
        }
      } else if (id === 'novo' && location.state?.initialItems) {
        if (location.state.solicitacaoId) setSolicitacaoId(location.state.solicitacaoId);
        if (location.state.obraId) setObraId(location.state.obraId.toString());
        if (location.state.titulo) setTitulo(location.state.titulo);
        if (location.state.responsavel) setResponsavel(location.state.responsavel);

        // Group items by supplier name
        const groupedBySupplier = location.state.initialItems.reduce((acc: any, item: any) => {
          const supplierName = item.fornecedor_nome || 'Novo Fornecedor';
          if (!acc[supplierName]) acc[supplierName] = [];
          acc[supplierName].push(item);
          return acc;
        }, {});

        const newFornecedores = Object.entries(groupedBySupplier).map(([supplierName, items]: [string, any], index) => {
          // Try to find the supplier ID in our data
          const existingSupplier = fornecedoresData.find((f: any) => f.nome === supplierName);
          
          return {
            id: Date.now() + index,
            fornecedor_id: existingSupplier?.id || 0,
            nome: supplierName,
            contato: existingSupplier?.telefone || existingSupplier?.email || '',
            uf: existingSupplier?.uf || '',
            prazo_entrega: 0,
            prazo_pagamento: 0,
            frete: 0,
            itens: items.map((i: any) => ({
              id: Math.random().toString(36).substr(2, 9),
              produto: i.produto,
              quantidade: i.quantidade || 1,
              unidade: i.unidade || 'Un',
              preco: i.preco_unitario || 0,
              ipi: 0,
              ibs: 0,
              cbs: 0
            }))
          };
        });

        setFornecedores(newFornecedores);
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleAddFornecedor = (fornecedorId: string) => {
    if (!fornecedorId) return;
    const f = fornecedoresCadastrados.find(f => f.id === Number(fornecedorId));
    if (!f) return;

    // Check if already added
    if (fornecedores.some(item => item.fornecedor_id === f.id)) {
      toast.error('Fornecedor já adicionado');
      return;
    }

    // Replicate items from the first supplier if any
    const firstSupplierItems = fornecedores.length > 0 ? fornecedores[0].itens.map(item => ({
      ...item,
      id: Math.random().toString(36).substr(2, 9),
      preco: 0,
      ipi: 0,
      ibs: 0,
      cbs: 0
    })) : [];

    const newFornecedor: FornecedorCotacao = {
      id: Date.now(),
      fornecedor_id: f.id,
      nome: f.nome,
      contato: f.telefone || f.email || '',
      uf: f.uf,
      prazo_entrega: 0,
      prazo_pagamento: 0,
      frete: 0,
      itens: firstSupplierItems
    };

    setFornecedores([...fornecedores, newFornecedor]);
    setSearchTerm('');
  };

  const handleAddItem = (fornecedorId: number) => {
    setFornecedores(prev => prev.map(f => {
      if (f.id === fornecedorId) {
        return {
          ...f,
          itens: [...f.itens, {
            id: Math.random().toString(36).substr(2, 9),
            produto: '',
            quantidade: 1,
            unidade: 'Un',
            preco: 0,
            ipi: 0,
            ibs: 0,
            cbs: 0
          }]
        };
      }
      return f;
    }));
  };

  const handleRemoveItem = (fornecedorId: number, itemId: string) => {
    setFornecedores(prev => prev.map(f => {
      if (f.id === fornecedorId) {
        return {
          ...f,
          itens: f.itens.filter(i => i.id !== itemId)
        };
      }
      return f;
    }));
  };

  const handleRemoveFornecedor = (fornecedorId: number) => {
    if (!confirm('Remover este fornecedor?')) return;
    setFornecedores(prev => prev.filter(f => f.id !== fornecedorId));
  };

  const updateFornecedorField = (fornecedorId: number, field: keyof FornecedorCotacao, value: any) => {
    setFornecedores(prev => prev.map(f => {
      if (f.id === fornecedorId) {
        return { ...f, [field]: value };
      }
      return f;
    }));
  };

  const updateItemField = (fornecedorId: number, itemId: string, field: keyof Item, value: any) => {
    setFornecedores(prev => prev.map(f => {
      if (f.id === fornecedorId) {
        return {
          ...f,
          itens: f.itens.map(i => i.id === itemId ? { ...i, [field]: value } : i)
        };
      }
      return f;
    }));
  };

  // --- Calculations ---
  const calculateTotals = (f: FornecedorCotacao) => {
    let subtotal = 0;
    let totalTaxes = 0;
    const frete = Number(f.frete || 0);

    f.itens.forEach(item => {
      const itemSubtotal = item.quantidade * item.preco;
      subtotal += itemSubtotal;

      let itemTaxes = 0;
      if (calcInPercentage) {
        itemTaxes = itemSubtotal * ((item.ipi + item.ibs + item.cbs) / 100);
      } else {
        itemTaxes = item.ipi + item.ibs + item.cbs;
      }
      totalTaxes += itemTaxes;
    });

    const total = (considerTaxes ? subtotal + totalTaxes : subtotal) + frete;

    return { subtotal, totalTaxes, total, frete };
  };

  const getInstallmentsCount = (prazoPagamento: number, primeira: number, medios: number) => {
    if (prazoPagamento <= 0) return 0;
    if (primeira <= 0 || medios <= 0) return 0;
    if (prazoPagamento <= primeira) return 1;
    return 1 + Math.ceil((prazoPagamento - primeira) / medios);
  };

  const rankedFornecedores = useMemo(() => {
    if (fornecedores.length === 0) return [];

    const data = fornecedores.map(f => {
      const totals = calculateTotals(f);
      return {
        ...f,
        ...totals
      };
    });

    if (isManualRanking) {
      return data.sort((a, b) => (a.manual_rank || 0) - (b.manual_rank || 0));
    }

    // Auto Ranking Logic
    const minTotal = Math.min(...data.map(d => d.total)) || 1;
    const minDelivery = Math.min(...data.map(d => d.prazo_entrega)) || 1;
    const maxPayment = Math.max(...data.map(d => d.prazo_pagamento)) || 1;
    const minTax = Math.min(...data.map(d => d.totalTaxes)) || 0;
    
    // Calculate max installments for normalization
    const installmentsData = data.map(f => getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios));
    const maxInstallments = Math.max(...installmentsData) || 1;

    const scored = data.map(f => {
      const installments = getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios);
      
      const priceScore = (minTotal / (f.total || 1)) * 55;
      const deliveryScore = f.prazo_entrega === 0 ? 0 : (minDelivery / f.prazo_entrega) * 15;
      const paymentScore = maxPayment === 0 ? 0 : (f.prazo_pagamento / maxPayment) * 15;
      const installmentScore = maxInstallments === 0 ? 0 : (installments / maxInstallments) * 5;
      const taxScore = f.totalTaxes === 0 ? 10 : (minTax / f.totalTaxes) * 10;

      const totalScore = Math.round(priceScore + deliveryScore + paymentScore + installmentScore + taxScore);

      return {
        ...f,
        score: totalScore,
        details: { priceScore, deliveryScore, paymentScore, installmentScore, taxScore }
      };
    });

    return scored.sort((a, b) => b.score - a.score);
  }, [fornecedores, considerTaxes, calcInPercentage, isManualRanking]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('print') === 'true' && !loading && rankedFornecedores.length > 0) {
      const timer = setTimeout(() => {
        window.print();
        const newUrl = window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [location.search, loading, rankedFornecedores]);

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setIsManualRanking(true);
    const newFornecedores = [...rankedFornecedores];
    const temp = newFornecedores[index];
    newFornecedores[index] = newFornecedores[index - 1];
    newFornecedores[index - 1] = temp;
    
    // Update manual ranks based on the new order
    const updatedOrder = newFornecedores.map((f, i) => ({ ...f, manual_rank: i }));
    
    // Sync back to the main state
    setFornecedores(prev => prev.map(f => {
      const found = updatedOrder.find(uo => uo.id === f.id);
      return found ? { ...f, manual_rank: found.manual_rank } : f;
    }));
  };

  const handleMoveDown = (index: number) => {
    if (index === rankedFornecedores.length - 1) return;
    setIsManualRanking(true);
    const newFornecedores = [...rankedFornecedores];
    const temp = newFornecedores[index];
    newFornecedores[index] = newFornecedores[index + 1];
    newFornecedores[index + 1] = temp;
    
    // Update manual ranks based on the new order
    const updatedOrder = newFornecedores.map((f, i) => ({ ...f, manual_rank: i }));
    
    // Sync back to the main state
    setFornecedores(prev => prev.map(f => {
      const found = updatedOrder.find(uo => uo.id === f.id);
      return found ? { ...f, manual_rank: found.manual_rank } : f;
    }));
  };

  const handleProductSearch = async (q: string, fornecedorId: number, itemId: string) => {
    updateItemField(fornecedorId, itemId, 'produto', q);
    if (q.length < 2) {
      setProductSuggestions([]);
      setActiveItemSearch(null);
      return;
    }
    setActiveItemSearch({ fornecedorId, itemId });
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/produtos/search?q=${encodeURIComponent(q)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setProductSuggestions(await res.json());
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleSave = async (overrides: any = {}) => {
    // Prevent React event object from being treated as overrides
    const actualOverrides = (overrides && (overrides.nativeEvent || overrides.target)) ? {} : overrides;

    if (!obraId || !responsavel || !titulo) {
      toast.error('Preencha os campos obrigatórios (Obra, Responsável e Título)');
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const method = id && id !== 'novo' ? 'PUT' : 'POST';
      const url = id && id !== 'novo' ? `/api/mapas-cotacao/${id}` : '/api/mapas-cotacao';
      
      const payload = {
        obra_id: obraId,
        titulo,
        centro_custo: centroCusto,
        responsavel,
        data_cotacao: dataCotacao,
        dias_medios: diasMedios,
        primeira_parcela: primeiraParcela,
        fornecedores: rankedFornecedores,
        calc_in_percentage: calcInPercentage,
        consider_taxes: considerTaxes,
        is_manual_ranking: isManualRanking,
        solicitacao_id: solicitacaoId,
        status: status,
        motivo_cancelamento: motivoCancelamento,
        ...actualOverrides
      };

      const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success(id && id !== 'novo' ? 'Mapa atualizado!' : 'Mapa de cotação salvo!');
        if (overrides.status) {
          setStatus(overrides.status);
          setMotivoCancelamento(overrides.motivo_cancelamento || '');
        } else {
          navigate('/compras');
        }
      } else {
        const errorText = await res.text().catch(() => '');
        let errorData = {};
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          console.error('Resposta do servidor não é JSON:', errorText);
        }
        console.error('Erro ao salvar mapa:', errorData || errorText);
        toast.error((errorData as any)?.error || (errorData as any)?.message || 'Erro ao salvar mapa de cotação');
      }
    } catch (error) {
      console.error('Erro na requisição de salvar:', error);
      toast.error('Erro de conexão ao salvar');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePedido = async (fornecedor: any) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/pedidos-compra', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fornecedor_id: fornecedor.fornecedor_id,
          obra_id: obraId,
          centro_custo: centroCusto,
          itens: fornecedor.itens,
          valor_total: fornecedor.total,
          data_cotacao: dataCotacao,
          dias_medios: diasMedios,
          primeira_parcela: primeiraParcela,
          prazo_entrega: fornecedor.prazo_entrega,
          prazo_pagamento: fornecedor.prazo_pagamento,
          frete: fornecedor.frete,
          status: 'Pendente',
          solicitacao_id: solicitacaoId
        })
      });

      if (res.ok) {
        const data = await res.json();
        toast.success('Pedido de compra gerado!');
        navigate(`/compras/pedido/${data.id}`);
      }
    } catch (error) {
      toast.error('Erro ao gerar pedido');
    } finally {
      setSaving(false);
      setShowConfirmModal(null);
    }
  };

  const filteredFornecedores = useMemo(() => {
    return fornecedoresCadastrados.filter(f => 
      (f.nome?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );
  }, [fornecedoresCadastrados, searchTerm]);

  const categorias = [
    'Materiais',
    'Mão de Obra',
    'Equipamentos',
    'Serviços Terceirizados',
    'Impostos/Taxas',
    'Administrativo',
    'Outros'
  ];

  const getStateLabel = (uf: string) => {
    const state = [
      { label: 'Acre', value: 'AC' },
      { label: 'Alagoas', value: 'AL' },
      { label: 'Amapá', value: 'AP' },
      { label: 'Amazonas', value: 'AM' },
      { label: 'Bahia', value: 'BA' },
      { label: 'Ceará', value: 'CE' },
      { label: 'Distrito Federal', value: 'DF' },
      { label: 'Espírito Santo', value: 'ES' },
      { label: 'Goiás', value: 'GO' },
      { label: 'Maranhão', value: 'MA' },
      { label: 'Mato Grosso', value: 'MT' },
      { label: 'Mato Grosso do Sul', value: 'MS' },
      { label: 'Minas Gerais', value: 'MG' },
      { label: 'Pará', value: 'PA' },
      { label: 'Paraíba', value: 'PB' },
      { label: 'Paraná', value: 'PR' },
      { label: 'Pernambuco', value: 'PE' },
      { label: 'Piauí', value: 'PI' },
      { label: 'Rio de Janeiro', value: 'RJ' },
      { label: 'Rio Grande do Norte', value: 'RN' },
      { label: 'Rio Grande do Sul', value: 'RS' },
      { label: 'Rondônia', value: 'RO' },
      { label: 'Roraima', value: 'RR' },
      { label: 'Santa Catarina', value: 'SC' },
      { label: 'São Paulo', value: 'SP' },
      { label: 'Sergipe', value: 'SE' },
      { label: 'Tocantins', value: 'TO' }
    ].find(s => s.value === uf);
    return state ? state.label : uf;
  };

  if (loading || permissionsLoading) return <div className="p-8 text-center text-slate-500">Carregando mapa de cotação...</div>;

  const isCancelled = status === 'Cancelado';

  return (
    <div className="p-4 md:p-8 flex flex-col gap-6 max-w-7xl mx-auto">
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
              <h1 className="text-xl font-black uppercase tracking-tighter text-slate-900">{empresa?.nome || 'Mapa de Cotação'}</h1>
              <div className="text-[10px] text-slate-600 space-y-0.5">
                <p>CNPJ: {empresa?.cnpj || 'N/A'}</p>
                <p>{empresa?.endereco || 'Endereço não informado'}</p>
                <p>{empresa?.telefone || ''} {empresa?.email ? `• ${empresa.email}` : ''}</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="bg-slate-900 text-white px-3 py-1 rounded mb-2">
              <p className="text-[10px] font-bold uppercase tracking-widest">Mapa de Cotação</p>
            </div>
            <p className="text-lg font-black text-slate-900">#{numeroMapa || 'NOVO'}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{new Date(dataCotacao).toLocaleDateString('pt-BR')}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 bg-white p-3 rounded-lg border border-slate-200 print:bg-white print:border-slate-300">
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Obra / Destino</p>
            <p className="text-[10px] font-bold text-slate-900">{obras.find(o => o.id.toString() === obraId)?.nome || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Centro de Custo</p>
            <p className="text-[10px] font-bold text-slate-900">{centroCusto || 'N/A'}</p>
          </div>
          <div>
            <p className="text-[8px] font-bold text-slate-500 uppercase mb-0.5">Responsável</p>
            <p className="text-[10px] font-bold text-slate-900">{responsavel || 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/compras')}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Mapa de Cotação</h2>
            <p className="text-slate-500">Compare fornecedores e selecione a melhor opção</p>
          </div>
        </div>
        <div className="flex gap-3 no-print">
          {canEdit && (
            <button 
              onClick={() => setIsFornecedorModalOpen(true)}
              className="px-4 py-2 border border-indigo-200 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo Fornecedor
            </button>
          )}
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
          {canEdit && (
            <button 
              onClick={() => handleSave()}
              disabled={saving}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Salvar Mapa'}
            </button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      <div className={`p-4 rounded-xl border flex items-center gap-3 no-print ${
        status === 'Cancelado' ? 'bg-white border-red-200 text-red-800' :
        'bg-white border-slate-200 text-slate-800'
      }`}>
        {status === 'Cancelado' ? <AlertCircle className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
        <div className="flex-1">
          <p className="font-bold flex items-center gap-2">
            Status: {status}
            {isCancelled && <AlertCircle className="w-4 h-4 text-red-600" />}
          </p>
          {isCancelled ? (
            <div className="mt-1 p-2 bg-red-50 border border-red-100 rounded-lg">
              <p className="text-sm font-bold text-red-800">Motivo do Cancelamento:</p>
              <p className="text-sm text-red-700 italic">"{motivoCancelamento || 'Não informado'}"</p>
            </div>
          ) : (
            <p className="text-sm opacity-80">Mapa de cotação em andamento.</p>
          )}
        </div>
        <div className="ml-auto flex gap-2 self-start mt-1">
          {canEdit && !isCancelled ? (
            <button
              onClick={() => setShowCancelModal(true)}
              className="px-3 py-1 text-xs font-bold rounded-lg border bg-white text-red-600 border-red-200 hover:bg-red-50 transition-all"
            >
              Cancelar Cotação
            </button>
          ) : isCancelled && canEdit && (
            <button
              onClick={() => {
                if (confirm('Deseja reativar esta cotação?')) {
                  if (id && id !== 'novo') {
                    handleSave({ status: 'Pendente', motivo_cancelamento: '' });
                  } else {
                    setStatus('Pendente');
                    setMotivoCancelamento('');
                  }
                }
              }}
              className="px-3 py-1 text-xs font-bold rounded-lg border bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50 transition-all"
            >
              Reativar Cotação
            </button>
          )}
        </div>
      </div>

      {/* Basic Info */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-6 no-print">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 mb-1">Título da Cotação *</label>
          <input 
            type="text"
            value={titulo}
            disabled={!canEdit || isCancelled}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Materiais de Construção - Fase 1"
            className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Obra *</label>
          <select 
            value={obraId}
            disabled={!canEdit || isCancelled}
            onChange={(e) => setObraId(e.target.value)}
            className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
          >
            <option value="">Selecione a Obra</option>
            {obras.map(o => (
              <option key={o.id} value={o.id}>{o.nome}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Responsável *</label>
          <select 
            value={responsavel}
            disabled={!canEdit || isCancelled}
            onChange={(e) => setResponsavel(e.target.value)}
            className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
          >
            <option value="">Selecione o Responsável</option>
            {usuarios.map(u => (
              <option key={u.id} value={u.nome}>{u.nome}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Data da Cotação</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="date"
              value={dataCotacao}
              disabled={!canEdit || isCancelled}
              onChange={(e) => setDataCotacao(e.target.value)}
              className={`w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
            />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 no-print">
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">Impostos em:</span>
            <div className="flex bg-white border border-slate-200 rounded-lg p-1">
              <button 
              onClick={() => canEdit && !isCancelled && setCalcInPercentage(true)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${calcInPercentage ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50'} ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
              >
                %
              </button>
              <button 
              onClick={() => canEdit && !isCancelled && setCalcInPercentage(false)}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${!calcInPercentage ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:bg-slate-50'} ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
              >
                R$
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">Considerar impostos no total:</span>
            <button 
              onClick={() => canEdit && !isCancelled && setConsiderTaxes(!considerTaxes)}
              className={`relative w-12 h-6 rounded-full transition-colors ${considerTaxes ? 'bg-indigo-600' : 'bg-slate-300'} ${!canEdit || isCancelled ? 'cursor-default opacity-80' : ''}`}
            >
              <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${considerTaxes ? 'translate-x-6' : ''}`} />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {canEdit && (
            <button 
              onClick={() => setIsIncluirFornecedorModalOpen(true)}
              className="px-4 py-2 border border-indigo-200 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              Incluir Fornecedor
            </button>
          )}
        </div>
      </div>

      {isManualRanking && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-3 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5" />
          <span>Ranking editado manualmente. Os critérios automáticos foram ignorados.</span>
          <button 
            onClick={() => setIsManualRanking(false)}
            className="ml-auto text-amber-600 font-bold hover:underline"
          >
            Restaurar automático
          </button>
        </div>
      )}

      {/* Suppliers Grid */}
      <div className="space-y-8 print:space-y-4">
        {rankedFornecedores.map((f, fIndex) => (
          <div 
            key={f.id} 
            className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden transition-all ${
              fIndex === 0 && !isManualRanking ? 'border-emerald-500 ring-4 ring-emerald-50' : 'border-slate-200'
            }`}
          >
            {/* Supplier Header */}
            <div className={`px-6 py-4 print:px-2 print:py-2 flex justify-between items-center print:bg-white print:border-b-2 print:border-slate-800 bg-white`}>
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg no-print ${
                  fIndex === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}>
                  #{fIndex + 1}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    {f.nome}
                    {fIndex === 0 && !isManualRanking && (
                      <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] uppercase rounded-full no-print">Melhor Opção</span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">{f.contato} • {getStateLabel(f.uf)}</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                {/* Score Display */}
                {!isManualRanking && (
                  <div className="group relative">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-bold ${
                      f.score >= 80 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                      f.score >= 50 ? 'bg-amber-50 border-amber-200 text-amber-700' :
                      'bg-red-50 border-red-200 text-red-700'
                    }`}>
                      <span className="text-xs uppercase">Score:</span>
                      <span>{f.score}/100</span>
                      <Info className="w-4 h-4" />
                    </div>
                    {/* Tooltip */}
                    <div className="absolute top-full right-0 mt-2 w-64 bg-white border border-slate-200 shadow-xl rounded-xl p-4 z-20 hidden group-hover:block">
                      <h4 className="font-bold text-slate-800 text-sm mb-2">Composição do Score</h4>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span>Preço (60%):</span>
                          <span className="font-bold">{f.details.priceScore.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Prazo Entrega (15%):</span>
                          <span className="font-bold">{f.details.deliveryScore.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Prazo Pagamento (15%):</span>
                          <span className="font-bold">{f.details.paymentScore.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Parcelamento (5%):</span>
                          <span className="font-bold">{f.details.installmentScore.toFixed(1)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tributos (10%):</span>
                          <span className="font-bold">{f.details.taxScore.toFixed(1)}</span>
                        </div>
                        <div className="pt-2 border-t border-slate-100 text-slate-500 italic">
                          O ranking considera o melhor preço, prazos e menor carga tributária.
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 no-print">
                  <button 
                    onClick={() => handleMoveUp(fIndex)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-200"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleMoveDown(fIndex)}
                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-200"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleRemoveFornecedor(f.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Supplier Content */}
            <div className="p-6 print:p-2 print:pt-2">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6 print:flex print:flex-wrap print:gap-x-8 print:gap-y-2 print:mb-2 print:border-b print:border-slate-200 print:pb-2">
                <div className="print:flex print:items-center print:gap-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1 print:mb-0 print:text-[10px]">Prazo de Entrega:</label>
                  <div className="no-print">
                    <input 
                      type="number"
                      value={f.prazo_entrega === 0 ? '' : f.prazo_entrega}
                      disabled={isCancelled}
                      onChange={(e) => updateFornecedorField(f.id, 'prazo_entrega', e.target.value === '' ? 0 : Number(e.target.value))}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${isCancelled ? 'opacity-80' : ''}`}
                    />
                  </div>
                  <span className="hidden print:inline text-sm font-medium text-slate-800">{f.prazo_entrega > 0 ? `${f.prazo_entrega} dias` : '-'}</span>
                </div>
                <div className="print:flex print:items-center print:gap-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1 print:mb-0 print:text-[10px]">PRAZO PG (DIAS):</label>
                  <div className="no-print">
                    <input 
                      type="number"
                      value={f.prazo_pagamento === 0 ? '' : f.prazo_pagamento}
                      disabled={isCancelled}
                      onChange={(e) => updateFornecedorField(f.id, 'prazo_pagamento', e.target.value === '' ? 0 : Number(e.target.value))}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${isCancelled ? 'opacity-80' : ''}`}
                    />
                  </div>
                  <span className="hidden print:inline text-sm font-medium text-slate-800">{f.prazo_pagamento > 0 ? `${f.prazo_pagamento} dias` : '-'}</span>
                </div>
                <div className="print:flex print:items-center print:gap-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1 print:mb-0 print:text-[10px]">Primeira Parcela Para:</label>
                  <div className="no-print">
                    <input 
                      type="number"
                      value={primeiraParcelaInput === '0' ? '' : primeiraParcelaInput}
                      disabled={isCancelled}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrimeiraParcelaInput(val);
                        if (val.length >= 2) {
                          setPrimeiraParcela(Number(val));
                        }
                      }}
                      onBlur={() => {
                        if (primeiraParcelaInput.length === 1) {
                          setPrimeiraParcela(Number(primeiraParcelaInput));
                        }
                      }}
                      className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${isCancelled ? 'opacity-80' : ''}`}
                    />
                  </div>
                  <span className="hidden print:inline text-sm font-medium text-slate-800">{primeiraParcela > 0 ? `${primeiraParcela} dias` : '-'}</span>
                </div>
                <div className="print:flex print:items-center print:gap-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1 print:mb-0 print:text-[10px]">Dias Médios:</label>
                  <div className="space-y-1 no-print">
                    <input 
                      type="number"
                      value={diasMediosInput === '0' ? '' : diasMediosInput}
                      disabled={isCancelled}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDiasMediosInput(val);
                        if (val.length >= 2) {
                          setDiasMedios(Number(val));
                        }
                      }}
                      onBlur={() => {
                        if (diasMediosInput.length === 1) {
                          setDiasMedios(Number(diasMediosInput));
                        }
                      }}
                      className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${isCancelled ? 'opacity-80' : ''}`}
                    />
                    <div className="space-y-1">
                      {f.prazo_pagamento > 0 && diasMedios > 0 && primeiraParcela > 0 ? (
                        diasMedios < 5 ? (
                          <p className="text-[10px] text-amber-600 font-bold mt-1 italic">
                            Atenção: Vencimento em curto prazo ({diasMedios} dias).
                          </p>
                        ) : (
                          <>
                            <p className="text-[10px] text-slate-600 font-medium">
                              Serão gerados {getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios)} boletos: {
                                Array.from({ length: getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios) })
                                  .map((_, i) => i === 0 ? primeiraParcela : primeiraParcela + i * diasMedios)
                                  .join('/')
                              }
                            </p>
                            {(f.prazo_pagamento - primeiraParcela) % diasMedios !== 0 && f.prazo_pagamento > primeiraParcela && (
                              <p className="text-[10px] text-amber-600 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Aviso: O prazo total não é múltiplo exato dos dias médios.
                              </p>
                            )}
                            {getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios) >= 10 && (
                              <p className="text-[10px] text-red-600 font-bold flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Atenção: Mais de 10 boletos serão gerados. Confirme se está correto.
                              </p>
                            )}
                          </>
                        )
                      ) : (
                        <p className="text-[10px] text-slate-500 italic">Informe o prazo, primeira parcela e dias médios.</p>
                      )}
                    </div>
                  </div>
                  <span className="hidden print:inline text-sm font-medium text-slate-800">
                    {diasMedios > 0 ? `${diasMedios} dias` : '-'}
                    {f.prazo_pagamento > 0 && diasMedios > 0 && primeiraParcela > 0 && diasMedios >= 5 && (
                      <span className="text-[10px] text-slate-500 ml-2 font-normal">
                        ({getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios)}x: {
                          Array.from({ length: getInstallmentsCount(f.prazo_pagamento, primeiraParcela, diasMedios) })
                            .map((_, i) => i === 0 ? primeiraParcela : primeiraParcela + i * diasMedios)
                            .join('/')
                        })
                      </span>
                    )}
                  </span>
                </div>
                <div className="print:flex print:items-center print:gap-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1 print:mb-0 print:text-[10px]">FRETE (R$):</label>
                  <div className="no-print">
                    <input
                      type="text"
                      value={maskCurrency(f.frete || 0)}
                      disabled={isCancelled}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        const num = Number(val) / 100;
                        updateFornecedorField(f.id, 'frete', num);
                      }}
                      className={`w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none ${isCancelled ? 'opacity-80' : ''}`}
                    />
                  </div>
                  <span className="hidden print:inline text-sm font-medium text-slate-800">{f.frete > 0 ? maskCurrency(f.frete) : '-'}</span>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl mb-6 print:overflow-visible print:border-slate-800 print:rounded-none print:mb-2">
                <table className="w-full text-left print:text-[10px] table-fixed">
                  <thead className="bg-white border-b border-slate-200 print:bg-white print:border-slate-800">
                    <tr>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase print:text-slate-800 w-auto">Produto</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800">Un</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-center w-20 print:text-slate-800">Qtd</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-right w-36 print:text-slate-800">Preço Unit.</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800">IPI</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800">IBS</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-center w-12 print:text-slate-800">CBS</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-right w-32 print:text-slate-800">Subtotal</th>
                      <th className="px-2 py-3 print:px-2 print:py-1 text-[10px] font-bold text-slate-500 uppercase text-right w-10 no-print"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 print:divide-slate-800">
                    {f.itens.map((item, iIndex) => {
                      const itemSubtotal = item.quantidade * item.preco;
                      let itemTaxes = 0;
                      if (calcInPercentage) {
                        itemTaxes = itemSubtotal * ((item.ipi + item.ibs + item.cbs) / 100);
                      } else {
                        itemTaxes = item.ipi + item.ibs + item.cbs;
                      }
                      const itemTotal = itemSubtotal + itemTaxes;

                      return (
                        <tr key={item.id}>
                          <td className="px-2 py-2 print:px-2 print:py-0.5 align-top">
                            <div className="relative">
                              <textarea 
                                rows={1}
                                value={item.produto}
                                disabled={isCancelled}
                                onChange={(e) => handleProductSearch(e.target.value, f.id, item.id)}
                                onFocus={() => !isCancelled && setActiveItemSearch({ fornecedorId: f.id, itemId: item.id })}
                                onBlur={() => setTimeout(() => setActiveItemSearch(null), 200)}
                                className={`w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none print:p-0 print:bg-transparent resize-none overflow-hidden break-words whitespace-pre-wrap text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                                placeholder="Nome do produto"
                                style={{ height: 'auto', minHeight: '32px' }}
                                onInput={(e: any) => {
                                  e.target.style.height = 'auto';
                                  e.target.style.height = e.target.scrollHeight + 'px';
                                }}
                              />
                              {activeItemSearch?.fornecedorId === f.id && activeItemSearch?.itemId === item.id && productSuggestions.length > 0 && (
                                <div className="absolute z-50 w-full bg-white border border-slate-200 shadow-lg rounded-lg mt-1 max-h-48 overflow-y-auto">
                                  {productSuggestions.map((p, idx) => (
                                    <button
                                      key={idx}
                                      className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                                      onClick={() => {
                                        updateItemField(f.id, item.id, 'produto', p.nome);
                                        updateItemField(f.id, item.id, 'unidade', p.unidade);
                                        setProductSuggestions([]);
                                        setActiveItemSearch(null);
                                      }}
                                    >
                                      {p.nome}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-1 py-2 print:px-1 print:py-0.5 align-top">
                            <select 
                              value={item.unidade}
                              disabled={isCancelled}
                              onChange={(e) => updateItemField(f.id, item.id, 'unidade', e.target.value)}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center bg-transparent text-[11px] appearance-none ${isCancelled ? 'cursor-default opacity-80' : 'cursor-pointer'}`}
                            >
                              {UNIDADES.map(un => (
                                <option key={un} value={un}>{un}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-1 py-2 print:px-1 print:py-0.5 align-top">
                            <input 
                              type="number"
                              value={item.quantidade === 0 ? '' : item.quantidade}
                              disabled={isCancelled}
                              onChange={(e) => updateItemField(f.id, item.id, 'quantidade', e.target.value === '' ? 0 : Number(e.target.value))}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:bg-transparent text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                            />
                          </td>
                          <td className="px-1 py-2 text-right print:px-1 print:py-0.5 align-top">
                            <input 
                              type="text"
                              value={maskCurrency(item.preco)}
                              disabled={isCancelled}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '');
                                const num = Number(val) / 100;
                                if (num <= 9999999) {
                                  updateItemField(f.id, item.id, 'preco', num);
                                }
                              }}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-right print:p-0 print:bg-transparent text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                            />
                          </td>
                          <td className="px-1 py-2 text-center print:px-1 print:py-0.5 align-top">
                            <input 
                              type="number"
                              value={item.ipi === 0 ? '' : item.ipi}
                              disabled={isCancelled}
                              onChange={(e) => updateItemField(f.id, item.id, 'ipi', e.target.value === '' ? 0 : Number(e.target.value))}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:bg-transparent text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                            />
                          </td>
                          <td className="px-1 py-2 text-center print:px-1 print:py-0.5 align-top">
                            <input 
                              type="number"
                              value={item.ibs === 0 ? '' : item.ibs}
                              disabled={isCancelled}
                              onChange={(e) => updateItemField(f.id, item.id, 'ibs', e.target.value === '' ? 0 : Number(e.target.value))}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:bg-transparent text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                            />
                          </td>
                          <td className="px-1 py-2 text-center print:px-1 print:py-0.5 align-top">
                            <input 
                              type="number"
                              value={item.cbs === 0 ? '' : item.cbs}
                              disabled={isCancelled}
                              onChange={(e) => updateItemField(f.id, item.id, 'cbs', e.target.value === '' ? 0 : Number(e.target.value))}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              className={`w-full px-1 py-1 border border-transparent hover:border-slate-200 focus:border-indigo-500 rounded outline-none text-center print:p-0 print:bg-transparent text-[11px] ${isCancelled ? 'opacity-80' : ''}`}
                            />
                          </td>
                          <td className="px-2 py-2 text-right font-bold text-slate-700 print:px-2 print:py-0.5 print:text-[10px] align-top">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(itemTotal)}
                          </td>
                          <td className="px-2 py-2 text-right no-print align-top">
                            <button 
                              onClick={() => handleRemoveItem(f.id, item.id)}
                              className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="no-print">
                      <td colSpan={9} className="px-4 py-2">
                        <button 
                          onClick={() => handleAddItem(f.id)}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          Adicionar Item
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Supplier Footer Summary */}
              <div className="flex justify-between items-end print:mt-2">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 print:text-[8px]">Subtotal: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(f.subtotal || 0)}</p>
                  <p className="text-xs text-slate-500 print:text-[8px]">Carga Tributária: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(f.totalTaxes || 0)}</p>
                  {f.frete > 0 && (
                    <p className="text-xs text-slate-500 print:text-[8px]">Frete: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(f.frete || 0)}</p>
                  )}
                  <p className="text-lg font-bold text-slate-800 print:text-sm">Total: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(f.total || 0)}</p>
                </div>
                <button 
                  onClick={() => !isCancelled && setShowConfirmModal(f)}
                  disabled={isCancelled}
                  className={`px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 no-print ${isCancelled ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <ShoppingCart className="w-5 h-5" />
                  Gerar Pedido de Compra
                </button>
              </div>
            </div>
          </div>
        ))}

        {fornecedores.length === 0 && (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-700">Nenhum fornecedor adicionado</h3>
            <p className="text-slate-500 mb-6">Selecione fornecedores acima para iniciar a cotação.</p>
          </div>
        )}
      </div>

      {/* Report Summary Section (For Print) */}
      <div className="hidden print:block mt-12 border-t-2 border-slate-800 pt-8">
        <h3 className="text-lg font-bold mb-4 uppercase tracking-tight">Relatório de Cotação</h3>
        <p className="text-xs mb-8 italic text-slate-600">
          O ranqueamento considerou o melhor preço, prazo de entrega, prazo de pagamento e menor carga tributária.
        </p>
        <div className="grid grid-cols-2 gap-20 mt-12">
          <div className="text-center">
            <div className="border-b border-slate-800 mb-2 h-10"></div>
            <p className="text-[10px] font-bold uppercase">Assinatura do Responsável</p>
            <p className="text-[8px] text-slate-500 mt-1">Na condição a mim atribuída autorizo o prosseguimento da autorização de compra.</p>
          </div>
          <div className="text-center">
            <div className="border-b border-slate-800 mb-2 h-10"></div>
            <p className="text-[10px] font-bold uppercase">Aprovação da Diretoria</p>
          </div>
        </div>
      </div>

      <FornecedorModal 
        isOpen={isFornecedorModalOpen}
        onClose={() => setIsFornecedorModalOpen(false)}
        onSuccess={(f) => {
          setFornecedoresCadastrados([...fornecedoresCadastrados, f]);
          handleAddFornecedor(f.id.toString());
        }}
      />

      {/* Incluir Fornecedor Modal */}
      {isIncluirFornecedorModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-slate-800">Incluir Fornecedor</h3>
                <button onClick={() => setIsIncluirFornecedorModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selecione o Fornecedor</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="text"
                      placeholder="Buscar fornecedor..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    {searchTerm && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-30 max-h-60 overflow-y-auto">
                        {filteredFornecedores.length > 0 ? (
                          filteredFornecedores.map(f => (
                            <button
                              key={f.id}
                              onClick={() => {
                                handleAddFornecedor(f.id.toString());
                                setIsIncluirFornecedorModalOpen(false);
                              }}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                            >
                              <p className="font-bold text-slate-800">{f.nome}</p>
                              <p className="text-xs text-slate-500">{f.uf} • {f.telefone}</p>
                            </button>
                          ))
                        ) : (
                          <div className="p-4 text-center text-slate-500 text-xs">Nenhum fornecedor encontrado</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="pt-4 border-t border-slate-100 flex justify-end">
                  <button 
                    onClick={() => setIsIncluirFornecedorModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-3 text-red-600 mb-2">
                <AlertCircle className="w-6 h-6" />
                <h3 className="text-xl font-bold">Motivo do Cancelamento</h3>
              </div>
              <p className="text-slate-500 text-sm">
                Por favor, informe o motivo do cancelamento desta cotação.
              </p>
            </div>
            <div className="p-6">
              <textarea
                value={motivoCancelamento}
                onChange={(e) => setMotivoCancelamento(e.target.value)}
                placeholder="Ex: Mudança de escopo, preços acima do orçamento..."
                className="w-full h-32 p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-500 transition-all resize-none"
                autoFocus
              />
            </div>
            <div className="p-4 bg-slate-50 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setMotivoCancelamento('');
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Voltar
              </button>
              <button
                onClick={() => {
                  if (!motivoCancelamento.trim()) {
                    toast.error('Informe o motivo do cancelamento');
                    return;
                  }
                  if (id && id !== 'novo') {
                    handleSave({ status: 'Cancelado', motivo_cancelamento: motivoCancelamento });
                  } else {
                    setStatus('Cancelado');
                  }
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

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6">
              <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                <ShoppingCart className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Gerar Pedido de Compra?</h3>
              <p className="text-slate-600 mb-6">
                Deseja confirmar a geração do pedido de compra para o fornecedor <span className="font-bold text-slate-800">{showConfirmModal.nome}</span>?
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowConfirmModal(null)}
                  className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => handleGeneratePedido(showConfirmModal)}
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                >
                  {saving ? 'Gerando...' : 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
