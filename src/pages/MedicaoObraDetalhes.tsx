import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Plus, Save, Printer, Trash2, AlertCircle, PieChart, MinusCircle, Box, X } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

interface PlanilhaItem {
  id: string;
  item: string;
  codigo: string;
  banco: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_unitario_bdi: number;
  total_bdi: number;
  is_group: boolean;
}

interface MedicaoItem {
  planilha_item_id: string;
  quantidade_medida: number;
}

interface Medicao {
  id: number;
  obra_id: number;
  numero: number;
  data_inicial: string;
  data_final: string;
  itens: MedicaoItem[];
}

export default function MedicaoObraDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const [obra, setObra] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'planilha' | 'dashboard' | number>('planilha');
  
  // Planilha State
  const [planilhaItems, setPlanilhaItems] = useState<PlanilhaItem[]>([]);
  const [isPlanilhaSaved, setIsPlanilhaSaved] = useState(false);
  
  // Medições State
  const [medicoes, setMedicoes] = useState<Medicao[]>([]);
  const [currentMedicao, setCurrentMedicao] = useState<Medicao | null>(null);

  // Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importData, setImportData] = useState<any[][]>([]);
  const [importConfig, setImportConfig] = useState({
    startRow: 2,
    endRow: 100,
    colItem: 'A',
    colCodigo: 'B',
    colBanco: 'C',
    colDescricao: 'D',
    colUnidade: 'E',
    colQuantidade: 'F',
    colValorUnit: 'G',
    colValorBDI: 'H',
    colTotal: 'I'
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchData();
  }, [obraId]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch obra
      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resObra.ok) {
        setObra(await resObra.json());
      }

      // Fetch Planilha
      const resPlanilha = await fetch(`/api/planilhas/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resPlanilha.ok) {
        const data = await resPlanilha.json();
        if (data && data.itens && data.itens.length > 0) {
          setPlanilhaItems(data.itens);
          setIsPlanilhaSaved(true);
        }
      }

      // Fetch Medições
      const resMedicoes = await fetch(`/api/medicoes/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resMedicoes.ok) {
        const data = await resMedicoes.json();
        setMedicoes(data);
      }

    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        // Force range to start at A1 so row numbers match Excel exactly
        if (ws['!ref']) {
          const range = XLSX.utils.decode_range(ws['!ref']);
          range.s.r = 0;
          range.s.c = 0;
          ws['!ref'] = XLSX.utils.encode_range(range);
        }

        const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: true }) as any[][];
        
        setImportData(data);
        setImportConfig(prev => ({
          ...prev,
          endRow: data.length
        }));
        setIsImportModalOpen(true);
        
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        console.error(err);
        toast.error('Erro ao ler o arquivo Excel');
      }
    };
    reader.readAsBinaryString(file);
  };

  const colToIndex = (col: string | number) => {
    if (col === undefined || col === null || String(col).trim() === '') return -1;
    
    const clean = String(col).trim().toUpperCase();
    
    if (/^\d+$/.test(clean)) {
      return parseInt(clean, 10) - 1;
    }

    const letters = clean.replace(/[^A-Z]/g, '');
    if (!letters) return -1;

    let index = 0;
    for (let i = 0; i < letters.length; i++) {
      index = index * 26 + letters.charCodeAt(i) - 64;
    }
    return index - 1;
  };

  const parseNumber = (val: any) => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    const str = String(val).trim();
    if (str === '-' || str === '') return 0;
    
    let cleanStr = str.replace(/[R$\s]/g, '');
    
    if (cleanStr.includes('.') && cleanStr.includes(',')) {
      const lastDot = cleanStr.lastIndexOf('.');
      const lastComma = cleanStr.lastIndexOf(',');
      if (lastComma > lastDot) {
        return Number(cleanStr.replace(/\./g, '').replace(',', '.'));
      } else {
        return Number(cleanStr.replace(/,/g, ''));
      }
    }
    
    if (cleanStr.includes(',')) {
      if (cleanStr.split(',').length > 2) {
        return Number(cleanStr.replace(/,/g, ''));
      }
      return Number(cleanStr.replace(',', '.'));
    }

    if (cleanStr.includes('.')) {
      if (cleanStr.split('.').length > 2) {
        return Number(cleanStr.replace(/\./g, ''));
      }
      return Number(cleanStr);
    }
    
    const num = Number(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const handleConfirmImport = () => {
    try {
      const newItems: PlanilhaItem[] = [];
      const { startRow, endRow, colItem, colCodigo, colBanco, colDescricao, colUnidade, colQuantidade, colValorUnit, colValorBDI, colTotal } = importConfig;
      
      const parsedStartRow = Number(startRow) || 1;
      const parsedEndRow = Number(endRow) || importData.length;

      if (parsedStartRow > parsedEndRow) {
        toast.error('A linha inicial não pode ser maior que a linha final.');
        return;
      }

      const iItem = colToIndex(colItem);
      const iCodigo = colToIndex(colCodigo);
      const iBanco = colToIndex(colBanco);
      const iDescricao = colToIndex(colDescricao);
      const iUnidade = colToIndex(colUnidade);
      const iQuantidade = colToIndex(colQuantidade);
      const iValorUnit = colToIndex(colValorUnit);
      const iValorBDI = colToIndex(colValorBDI);
      const iTotal = colToIndex(colTotal);

      const startIdx = Math.max(0, parsedStartRow - 1);
      const endIdx = Math.min(importData.length - 1, parsedEndRow - 1);

      const getVal = (row: any[], index: number) => {
        if (index < 0 || index >= row.length) return '';
        return row[index];
      };

      for (let i = startIdx; i <= endIdx; i++) {
        const row = importData[i];
        if (!row || row.length === 0) continue;
        
        const itemStr = String(getVal(row, iItem) || '').trim();
        const codigoStr = String(getVal(row, iCodigo) || '').trim();
        const bancoStr = String(getVal(row, iBanco) || '').trim();
        const descricaoStr = String(getVal(row, iDescricao) || '').trim();
        const unidadeStr = String(getVal(row, iUnidade) || '').trim();
        
        const quantidade = parseNumber(getVal(row, iQuantidade));
        const valorUnitario = parseNumber(getVal(row, iValorUnit));
        const valorBDI = parseNumber(getVal(row, iValorBDI));
        const totalBDI = parseNumber(getVal(row, iTotal));

        // Skip completely empty rows
        if (!itemStr && !codigoStr && !bancoStr && !descricaoStr && !unidadeStr && quantidade === 0 && valorUnitario === 0 && valorBDI === 0 && totalBDI === 0) {
          continue;
        }

        const isGroup = !unidadeStr && quantidade === 0 && valorUnitario === 0;

        newItems.push({
          id: crypto.randomUUID(),
          item: itemStr,
          codigo: codigoStr,
          banco: bancoStr,
          descricao: descricaoStr,
          unidade: unidadeStr,
          quantidade: quantidade,
          valor_unitario: valorUnitario,
          valor_unitario_bdi: valorBDI,
          total_bdi: totalBDI || (quantidade * valorBDI),
          is_group: isGroup
        });
      }

      setPlanilhaItems(newItems);
      setIsImportModalOpen(false);
      toast.success(`Planilha importada! Linhas processadas: ${parsedStartRow} até ${parsedEndRow}.`);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao processar mapeamento da planilha. Verifique as colunas.');
    }
  };

  const handleSavePlanilha = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/planilhas/obra/${obraId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ itens: planilhaItems })
      });

      if (res.ok) {
        setIsPlanilhaSaved(true);
        toast.success('Planilha salva com sucesso!');
        
        // If no medições exist, create the first one automatically
        if (medicoes.length === 0) {
          handleCreateMedicao();
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar planilha');
    }
  };

  const handleCreateMedicao = async () => {
    try {
      const token = localStorage.getItem('token');
      const numero = medicoes.length + 1;
      const today = new Date().toISOString().split('T')[0];
      
      const newMedicao = {
        obra_id: Number(obraId),
        numero,
        data_inicial: today,
        data_final: today,
        itens: planilhaItems.filter(i => !i.is_group).map(i => ({
          planilha_item_id: i.id,
          quantidade_medida: 0
        }))
      };

      const res = await fetch(`/api/medicoes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newMedicao)
      });

      if (res.ok) {
        const data = await res.json();
        const created = { ...newMedicao, id: data.id };
        setMedicoes([...medicoes, created]);
        setActiveTab(numero);
        setCurrentMedicao(created);
        toast.success(`${numero}º Medição criada!`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar medição');
    }
  };

  const handleSaveMedicao = async () => {
    if (!currentMedicao) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/medicoes/${currentMedicao.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(currentMedicao)
      });

      if (res.ok) {
        toast.success('Medição salva com sucesso!');
        // Update medicoes array
        setMedicoes(medicoes.map(m => m.id === currentMedicao.id ? currentMedicao : m));
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar medição');
    }
  };

  const updatePlanilhaItem = (id: string, field: keyof PlanilhaItem, value: any) => {
    setPlanilhaItems(items => items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        // Recalculate total if needed
        if (field === 'quantidade' || field === 'valor_unitario_bdi') {
          updated.total_bdi = updated.quantidade * updated.valor_unitario_bdi;
        }
        return updated;
      }
      return item;
    }));
  };

  const addPlanilhaRow = (index: number) => {
    const newItems = [...planilhaItems];
    newItems.splice(index + 1, 0, {
      id: crypto.randomUUID(),
      item: '',
      codigo: '',
      banco: '',
      descricao: '',
      unidade: '',
      quantidade: 0,
      valor_unitario: 0,
      valor_unitario_bdi: 0,
      total_bdi: 0,
      is_group: false
    });
    setPlanilhaItems(newItems);
  };

  const removePlanilhaRow = (id: string) => {
    setPlanilhaItems(items => items.filter(i => i.id !== id));
  };

  const updateMedicaoItem = (planilhaItemId: string, qtd: number) => {
    if (!currentMedicao) return;
    
    // Validate max quantity
    const planilhaItem = planilhaItems.find(i => i.id === planilhaItemId);
    if (!planilhaItem) return;

    const previousMedido = medicoes
      .filter(m => m.numero < currentMedicao.numero)
      .reduce((acc, m) => {
        const item = m.itens.find(i => i.planilha_item_id === planilhaItemId);
        return acc + (item?.quantidade_medida || 0);
      }, 0);

    const saldoRestante = planilhaItem.quantidade - previousMedido;

    if (qtd < 0) {
      toast.error('A quantidade não pode ser negativa');
      return;
    }

    if (qtd > saldoRestante) {
      toast.error(`Quantidade não pode ser maior que o saldo (${saldoRestante})`);
      return;
    }

    const newItens = currentMedicao.itens.map(item => {
      if (item.planilha_item_id === planilhaItemId) {
        return { ...item, quantidade_medida: qtd };
      }
      return item;
    });

    // If item doesn't exist in this medicao yet, add it
    if (!newItens.find(i => i.planilha_item_id === planilhaItemId)) {
      newItens.push({ planilha_item_id: planilhaItemId, quantidade_medida: qtd });
    }

    setCurrentMedicao({ ...currentMedicao, itens: newItens });
  };

  const calculateSaldo = (planilhaItemId: string, currentMedicaoNumero: number) => {
    const planilhaItem = planilhaItems.find(i => i.id === planilhaItemId);
    if (!planilhaItem) return 0;

    const totalMedido = medicoes
      .filter(m => m.numero <= currentMedicaoNumero)
      .reduce((acc, m) => {
        const item = m.itens.find(i => i.planilha_item_id === planilhaItemId);
        return acc + (item?.quantidade_medida || 0);
      }, 0);

    // Add current unsaved changes if we are on the active tab
    let currentUnsaved = 0;
    if (currentMedicao && currentMedicao.numero === currentMedicaoNumero) {
      const item = currentMedicao.itens.find(i => i.planilha_item_id === planilhaItemId);
      currentUnsaved = item?.quantidade_medida || 0;
      
      // Remove the saved value from the totalMedido to avoid double counting
      const savedMedicao = medicoes.find(m => m.numero === currentMedicaoNumero);
      const savedItem = savedMedicao?.itens.find(i => i.planilha_item_id === planilhaItemId);
      const savedValue = savedItem?.quantidade_medida || 0;
      
      return planilhaItem.quantidade - (totalMedido - savedValue + currentUnsaved);
    }

    return planilhaItem.quantidade - totalMedido;
  };

  const getQuantidadeMedida = (planilhaItemId: string) => {
    if (!currentMedicao) return 0;
    const item = currentMedicao.itens.find(i => i.planilha_item_id === planilhaItemId);
    return item?.quantidade_medida || 0;
  };

  if (loading) return <div className="p-4 sm:p-8 text-center">Carregando...</div>;

  return (
    <div className="p-4 sm:p-8 flex flex-col h-screen overflow-hidden bg-slate-50">
      <div className="flex items-center gap-4 mb-6 shrink-0">
        <button 
          onClick={() => navigate('/medicao')}
          className="p-2 hover:bg-slate-200 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-slate-600" />
        </button>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Medição de Obra</h2>
          <p className="text-sm sm:text-base text-slate-500">{obra?.nome}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 shrink-0 overflow-x-auto pb-2 scrollbar-hide">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-4 sm:px-6 py-2 rounded-t-lg font-bold text-xs sm:text-sm transition-colors flex items-center gap-2 shrink-0 ${
            activeTab === 'dashboard' 
              ? 'bg-white text-orange-600 border-t-2 border-orange-500 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' 
              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
          }`}
        >
          <PieChart className="w-4 h-4" />
          DASHBOARD
        </button>
        <button
          onClick={() => setActiveTab('planilha')}
          className={`px-4 sm:px-6 py-2 rounded-t-lg font-bold text-xs sm:text-sm transition-colors shrink-0 ${
            activeTab === 'planilha' 
              ? 'bg-white text-orange-600 border-t-2 border-orange-500 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' 
              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
          }`}
        >
          PLANILHA
        </button>
        {medicoes.map(m => (
          <button
            key={m.id}
            onClick={() => {
              setActiveTab(m.numero);
              setCurrentMedicao(m);
            }}
            className={`px-4 sm:px-6 py-2 rounded-t-lg font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 ${
              activeTab === m.numero 
                ? 'bg-white text-orange-600 border-t-2 border-orange-500 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' 
                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
            }`}
          >
            {m.numero}º MEDIÇÃO
          </button>
        ))}
        {isPlanilhaSaved && (
          <button
            onClick={handleCreateMedicao}
            className="px-4 py-2 rounded-t-lg font-bold text-xs sm:text-sm bg-slate-200 text-slate-600 hover:bg-slate-300 flex items-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" /> Nova
          </button>
        )}
      </div>

      {/* Content Area */}
      <div className="flex-1 bg-white rounded-b-xl rounded-tr-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden min-h-0">
        
        {/* PLANILHA TAB */}
        {activeTab === 'planilha' && (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 shrink-0">
              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <input 
                  type="file" 
                  accept=".xlsx, .xls, .csv" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 sm:flex-none justify-center bg-slate-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-slate-700 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload
                </button>
                {planilhaItems.length === 0 && (
                  <button 
                    onClick={() => addPlanilhaRow(-1)}
                    className="flex-1 sm:flex-none justify-center bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-slate-50 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Inserir
                  </button>
                )}
              </div>
              <div className="w-full sm:w-auto">
                <button 
                  onClick={handleSavePlanilha}
                  disabled={planilhaItems.length === 0}
                  className="w-full sm:w-auto justify-center bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <div className="min-w-[1000px]">
                <table className="w-full text-sm text-left border-collapse">
                <thead className="text-xs text-slate-700 uppercase bg-slate-200 sticky top-0 z-10 font-bold border-b-2 border-slate-300">
                  <tr>
                    <th className="px-3 py-3 w-10 text-center"></th>
                    <th className="px-3 py-3 w-16">Item</th>
                    <th className="px-3 py-3 w-24">Código</th>
                    <th className="px-3 py-3 w-24">Base</th>
                    <th className="px-3 py-3">Descrição</th>
                    <th className="px-3 py-3 w-16">Und</th>
                    <th className="px-3 py-3 w-24 text-right">Quant.</th>
                    <th className="px-3 py-3 w-32 text-right">Valor Unit</th>
                    <th className="px-3 py-3 w-32 text-right">Valor com BDI</th>
                    <th className="px-3 py-3 w-32 text-right">Total</th>
                    <th className="px-3 py-3 w-16 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {planilhaItems.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center text-slate-500">
                        Nenhum item na planilha. Faça o upload ou insira manualmente.
                      </td>
                    </tr>
                  ) : (
                    planilhaItems.map((item, index) => (
                      <tr key={item.id} className={`border-b border-slate-200 hover:bg-slate-100 group ${item.is_group ? 'bg-blue-100 font-bold text-slate-800' : 'bg-slate-50 text-slate-700'}`}>
                        <td className="px-2 py-2 text-center">
                          {item.is_group ? (
                            <MinusCircle className="w-5 h-5 text-slate-600 mx-auto" />
                          ) : (
                            <Box className="w-4 h-4 text-slate-500 mx-auto" />
                          )}
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            value={item.item} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'item', e.target.value)}
                            className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${item.is_group ? 'font-bold' : ''}`}
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            value={item.codigo} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'codigo', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-blue-600"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            value={item.banco} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'banco', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1"
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            value={item.descricao} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'descricao', e.target.value)}
                            className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${item.is_group ? 'font-bold' : ''}`}
                          />
                        </td>
                        <td className="px-2 py-1">
                          <input 
                            type="text" 
                            value={item.unidade} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'unidade', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1"
                          />
                        </td>
                        <td className="px-2 py-1">
                          {!item.is_group && (
                            <input 
                              type="number" 
                              value={item.quantidade} 
                              onChange={(e) => updatePlanilhaItem(item.id, 'quantidade', Number(e.target.value))}
                              className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right"
                            />
                          )}
                        </td>
                        <td className="px-2 py-1">
                          {!item.is_group && (
                            <input 
                              type="number" 
                              value={item.valor_unitario} 
                              onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario', Number(e.target.value))}
                              className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right"
                            />
                          )}
                        </td>
                        <td className="px-2 py-1">
                          {!item.is_group && (
                            <input 
                              type="number" 
                              value={item.valor_unitario_bdi} 
                              onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario_bdi', Number(e.target.value))}
                              className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-medium">
                          {!item.is_group && new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total_bdi)}
                        </td>
                        <td className="px-2 py-1 text-center">
                          <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => addPlanilhaRow(index)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Inserir linha abaixo">
                              <Plus className="w-4 h-4" />
                            </button>
                            <button onClick={() => removePlanilhaRow(item.id)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="Excluir linha">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* MEDIÇÃO TAB */}
        {typeof activeTab === 'number' && currentMedicao && (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 shrink-0">
              <div className="flex flex-wrap gap-4 items-center w-full sm:w-auto">
                <div className="flex-1 sm:flex-none">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Data Inicial</label>
                  <input 
                    type="date" 
                    value={currentMedicao.data_inicial}
                    onChange={(e) => setCurrentMedicao({...currentMedicao, data_inicial: e.target.value})}
                    className="w-full sm:w-auto bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-orange-500 outline-none"
                  />
                </div>
                <div className="flex-1 sm:flex-none">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Data Final</label>
                  <input 
                    type="date" 
                    value={currentMedicao.data_final}
                    onChange={(e) => setCurrentMedicao({...currentMedicao, data_final: e.target.value})}
                    className="w-full sm:w-auto bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-orange-500 outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <button 
                  onClick={() => navigate(`/medicao-print/${obraId}/${currentMedicao.id}`)}
                  className="flex-1 sm:flex-none justify-center bg-slate-800 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-slate-700 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
                <button 
                  onClick={handleSaveMedicao}
                  className="flex-1 sm:flex-none justify-center bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  Salvar
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              <div className="min-w-[1200px]">
                <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-3 w-16">Item</th>
                    <th className="px-3 py-3">Descrição</th>
                    <th className="px-3 py-3 w-16">Unid</th>
                    <th className="px-3 py-3 w-24 text-right">Qtd Contrat.</th>
                    <th className="px-3 py-3 w-32 text-right">V. Unit BDI</th>
                    <th className="px-3 py-3 w-24 text-right bg-orange-50 border-l border-orange-200">Qtd Medida</th>
                    <th className="px-3 py-3 w-32 text-right bg-orange-50">Valor Medido</th>
                    <th className="px-3 py-3 w-24 text-right bg-slate-50 border-l border-slate-200">Saldo Qtd</th>
                  </tr>
                </thead>
                <tbody>
                  {planilhaItems.map((item) => {
                    if (item.is_group) {
                      return (
                        <tr key={item.id} className="border-b border-slate-100 bg-slate-50 font-bold">
                          <td className="px-3 py-2">{item.item}</td>
                          <td className="px-3 py-2" colSpan={7}>{item.descricao}</td>
                        </tr>
                      );
                    }

                    const qtdMedida = getQuantidadeMedida(item.id);
                    const valorMedido = qtdMedida * item.valor_unitario_bdi;
                    const saldo = calculateSaldo(item.id, currentMedicao.numero);

                    return (
                      <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2 text-slate-500">{item.item}</td>
                        <td className="px-3 py-2">{item.descricao}</td>
                        <td className="px-3 py-2 text-slate-500">{item.unidade}</td>
                        <td className="px-3 py-2 text-right font-medium">{item.quantidade}</td>
                        <td className="px-3 py-2 text-right text-slate-500">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_unitario_bdi)}
                        </td>
                        <td className="px-2 py-1 bg-orange-50/50 border-l border-orange-100">
                          <input 
                            type="number" 
                            value={qtdMedida || ''} 
                            onChange={(e) => updateMedicaoItem(item.id, Number(e.target.value))}
                            className="w-full bg-white border border-orange-200 focus:ring-2 focus:ring-orange-500 rounded px-2 py-1 text-right font-bold text-orange-700"
                            placeholder="0"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-orange-700 bg-orange-50/50">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorMedido)}
                        </td>
                        <td className={`px-3 py-2 text-right font-bold border-l border-slate-100 ${saldo < 0 ? 'text-red-500' : 'text-slate-600'}`}>
                          {saldo}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="flex flex-col h-full overflow-y-auto p-6 bg-slate-50">
            <h3 className="text-xl font-bold text-slate-800 mb-6">Evolução Financeira da Obra</h3>
            
            {(() => {
              const valorTotalContrato = planilhaItems.reduce((acc, item) => {
                if (item.is_group) return acc;
                return acc + (item.quantidade * item.valor_unitario_bdi);
              }, 0);

              const chartData = medicoes.map(m => {
                const valorMedicao = planilhaItems.reduce((acc, item) => {
                  if (item.is_group) return acc;
                  const medicaoItem = m.itens.find(i => i.planilha_item_id === item.id);
                  const qtd = medicaoItem?.quantidade_medida || 0;
                  return acc + (qtd * item.valor_unitario_bdi);
                }, 0);
                return {
                  name: `${m.numero}º Med`,
                  valor: valorMedicao,
                  data: m.data_final
                };
              });

              let acumulado = 0;
              const accumulatedData = chartData.map(d => {
                acumulado += d.valor;
                return {
                  ...d,
                  acumulado,
                  percentual: valorTotalContrato > 0 ? (acumulado / valorTotalContrato) * 100 : 0
                };
              });

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Resumo Cards */}
                  <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Valor Total Contrato</p>
                      <p className="text-2xl font-bold text-slate-800">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorTotalContrato)}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <p className="text-xs font-bold text-orange-500 uppercase tracking-wider mb-1">Total Medido</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(acumulado)}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Saldo a Medir</p>
                      <p className="text-2xl font-bold text-slate-700">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorTotalContrato - acumulado)}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <p className="text-xs font-bold text-emerald-500 uppercase tracking-wider mb-1">% Executado</p>
                      <p className="text-2xl font-bold text-emerald-600">
                        {valorTotalContrato > 0 ? ((acumulado / valorTotalContrato) * 100).toFixed(2) : '0.00'}%
                      </p>
                    </div>
                  </div>

                  {/* Gráfico de Barras - Valor por Medição */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-96">
                    <h4 className="text-sm font-bold text-slate-700 mb-4">Valor por Medição</h4>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#64748B', fontSize: 12 }}
                          tickFormatter={(value) => new Intl.NumberFormat('pt-BR', { notation: "compact", compactDisplay: "short" }).format(value)}
                        />
                        <Tooltip 
                          formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
                          cursor={{ fill: '#F1F5F9' }}
                        />
                        <Bar dataKey="valor" fill="#F97316" radius={[4, 4, 0, 0]} name="Valor Medido" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Gráfico de Linha - Evolução Acumulada (%) */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-96">
                    <h4 className="text-sm font-bold text-slate-700 mb-4">Evolução Acumulada (%)</h4>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={accumulatedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#64748B', fontSize: 12 }}
                          domain={[0, 100]}
                          tickFormatter={(value) => `${value}%`}
                        />
                        <Tooltip 
                          formatter={(value: number) => `${value.toFixed(2)}%`}
                          cursor={{ stroke: '#CBD5E1', strokeWidth: 1, strokeDasharray: '3 3' }}
                        />
                        <Line type="monotone" dataKey="percentual" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }} name="% Executado" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      </div>

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-xl font-bold text-slate-800">Mapeamento de Colunas</h3>
                <p className="text-sm text-slate-500 mt-1">Informe onde estão os dados na sua planilha Excel.</p>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 flex gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                  <p className="font-bold mb-1">Atenção às linhas inicial e final!</p>
                  <p>A <strong>Linha Inicial</strong> é onde começa o primeiro item da planilha (ignorando cabeçalhos).</p>
                  <p>A <strong>Linha Final</strong> é onde está o último produto/serviço a ser importado.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Linha Inicial</label>
                  <input 
                    type="number" 
                    value={importConfig.startRow}
                    onChange={(e) => setImportConfig({...importConfig, startRow: Number(e.target.value)})}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Linha Final</label>
                  <input 
                    type="number" 
                    value={importConfig.endRow}
                    onChange={(e) => setImportConfig({...importConfig, endRow: Number(e.target.value)})}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
              </div>

              <h4 className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2 mb-4">Mapeamento de Colunas (Letras A, B, C... ou Números 1, 2, 3...)</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Item (ex: 1.1)</label>
                  <input type="text" value={importConfig.colItem} onChange={(e) => setImportConfig({...importConfig, colItem: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Código</label>
                  <input type="text" value={importConfig.colCodigo} onChange={(e) => setImportConfig({...importConfig, colCodigo: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Base/Banco</label>
                  <input type="text" value={importConfig.colBanco} onChange={(e) => setImportConfig({...importConfig, colBanco: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descrição</label>
                  <input type="text" value={importConfig.colDescricao} onChange={(e) => setImportConfig({...importConfig, colDescricao: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Unidade</label>
                  <input type="text" value={importConfig.colUnidade} onChange={(e) => setImportConfig({...importConfig, colUnidade: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Quantidade</label>
                  <input type="text" value={importConfig.colQuantidade} onChange={(e) => setImportConfig({...importConfig, colQuantidade: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor Unitário</label>
                  <input type="text" value={importConfig.colValorUnit} onChange={(e) => setImportConfig({...importConfig, colValorUnit: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor com BDI</label>
                  <input type="text" value={importConfig.colValorBDI} onChange={(e) => setImportConfig({...importConfig, colValorBDI: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Total</label>
                  <input type="text" value={importConfig.colTotal} onChange={(e) => setImportConfig({...importConfig, colTotal: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" />
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0 rounded-b-xl">
              <button 
                onClick={() => setIsImportModalOpen(false)}
                className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleConfirmImport}
                className="px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors"
              >
                Importar Dados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
