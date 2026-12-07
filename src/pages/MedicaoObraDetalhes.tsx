import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Plus, Save, Printer, Trash2, AlertCircle, PieChart, MinusCircle, PlusCircle, Box, X, ListPlus, ChevronUp, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { usePermissions } from '../hooks/usePermissions';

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
  data_inicio: string;
  data_fim: string;
  itens: MedicaoItem[];
  observacoes?: string;
}

export default function MedicaoObraDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Medição de Obra') === 'Total';

  const [obra, setObra] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'planilha' | 'dashboard' | 'cronograma' | number>('planilha');
  
  // Planilha State
  const [planilhaItems, setPlanilhaItems] = useState<PlanilhaItem[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [isPlanilhaSaved, setIsPlanilhaSaved] = useState(false);
  
  // Cronograma State
  const [periodoDias, setPeriodoDias] = useState(30);
  const [numParcelas, setNumParcelas] = useState(1);
  const [cronogramaData, setCronogramaData] = useState<Record<string, number[]>>({});
  const [isCronogramaSaved, setIsCronogramaSaved] = useState(false);
  
  // Cronograma Handlers
  const handleAddParcela = () => {
    setNumParcelas(prev => prev + 1);
    setCronogramaData(prev => {
      const newData = { ...prev };
      Object.keys(newData).forEach(id => {
        newData[id] = [...(newData[id] || Array(numParcelas).fill(0)), 0];
      });
      return newData;
    });
  };

  const handleRemoveParcela = () => {
    if (numParcelas <= 1) return;
    setNumParcelas(prev => prev - 1);
    setCronogramaData(prev => {
      const newData = { ...prev };
      Object.keys(newData).forEach(id => {
        newData[id] = (newData[id] || []).slice(0, -1);
      });
      return newData;
    });
  };

  const updateCronogramaItem = (itemId: string, pIdx: number, value: number) => {
    setCronogramaData(prev => {
      const current = prev[itemId] || Array(numParcelas).fill(0);
      const updated = [...current];
      updated[pIdx] = value;
      return { ...prev, [itemId]: updated };
    });
  };

  const getItemTotalPercentage = (itemId: string) => {
    return (cronogramaData[itemId] || []).reduce((acc, val) => acc + (val || 0), 0);
  };

  const getGroupTotalValue = (groupItem: string): number => {
    if (!groupItem) return 0;
    return planilhaItems
      .filter(i => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`))
      .reduce((acc: number, i) => acc + ((i.quantidade || 0) * (i.valor_unitario_bdi || 0)), 0);
  };

  const getGroupParcelaValue = (groupItem: string, pIdx: number): number => {
    if (!groupItem) return 0;
    return planilhaItems
      .filter(i => !i.is_group && String(i.item || '').startsWith(`${groupItem}.`))
      .reduce((acc: number, i) => {
        const totalValue = (i.quantidade || 0) * (i.valor_unitario_bdi || 0);
        const percentage = cronogramaData[i.id]?.[pIdx] || 0;
        return acc + (totalValue * percentage / 100);
      }, 0);
  };

  const getGroupParcelaPercentage = (groupItem: string, pIdx: number): number => {
    if (!groupItem) return 0;
    const totalValue = getGroupTotalValue(groupItem);
    if (totalValue === 0) return 0;
    return (getGroupParcelaValue(groupItem, pIdx) / totalValue) * 100;
  };

  const getGroupTotalPercentage = (groupItem: string): number => {
    if (!groupItem) return 0;
    const totalValue: number = getGroupTotalValue(groupItem);
    if (totalValue === 0) return 0;
    const totalParcelasValue: number = Array.from({ length: numParcelas })
      .reduce<number>((acc, _, pIdx) => acc + getGroupParcelaValue(groupItem, pIdx), 0);
    const result: number = (totalParcelasValue / totalValue) * 100;
    return result;
  };

  const handleSaveCronograma = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/cronogramas/obra/${obraId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          periodo_dias: periodoDias,
          num_parcelas: numParcelas,
          data: cronogramaData
        })
      });

      if (res.ok) {
        setIsCronogramaSaved(true);
        toast.success('Cronograma salvo com sucesso!');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar cronograma');
    }
  };



  // Medições State
  const [medicoes, setMedicoes] = useState<Medicao[]>([]);
  const [currentMedicao, setCurrentMedicao] = useState<Medicao | null>(null);
  const [isCreatingMedicao, setIsCreatingMedicao] = useState(false);

  // Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isFinalPreviewOpen, setIsFinalPreviewOpen] = useState(false);
  const [isOverwriteModalOpen, setIsOverwriteModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isFinanceiroPromptOpen, setIsFinanceiroPromptOpen] = useState(false);
  const [financeiroExisting, setFinanceiroExisting] = useState<any>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [parsedImportItems, setParsedImportItems] = useState<PlanilhaItem[]>([]);
  const [importData, setImportData] = useState<any[][]>([]);
  const [excelWorkbook, setExcelWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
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
        // Usa sempre a planilha mais recente (maior id), independente da ordenação da API
        const planilha = Array.isArray(data)
          ? data.reduce((latest: any, p: any) => (!latest || Number(p?.id) > Number(latest?.id) ? p : latest), null)
          : data;
        if (planilha && planilha.itens && planilha.itens.length > 0) {
          setPlanilhaItems(planilha.itens);
          setIsPlanilhaSaved(true);
        }
      }

      // Fetch Medições
      const resMedicoes = await fetch(`/api/medicoes/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resMedicoes.ok) {
        const data = await resMedicoes.json();
        // Garantir que numero seja tratado como número para a lógica de abas
        const processedMedicoes = data.map((m: any) => ({
          ...m,
          numero: !isNaN(Number(m.numero)) ? Number(m.numero) : m.numero
        }));

        // Remover duplicatas por número (se existirem no BD) e ordenar de forma decrescente por número (da maior para a menor)
        const uniqueMedicoesMap = new Map();
        processedMedicoes.forEach((m: any) => {
          if (!uniqueMedicoesMap.has(m.numero) || m.id > uniqueMedicoesMap.get(m.numero).id) {
            uniqueMedicoesMap.set(m.numero, m);
          }
        });
        const uniqueMedicoes = Array.from(uniqueMedicoesMap.values());
        uniqueMedicoes.sort((a: any, b: any) => Number(b.numero) - Number(a.numero));

        setMedicoes(uniqueMedicoes);
      }

      // Fetch Cronograma
      const resCronograma = await fetch(`/api/cronogramas/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resCronograma.ok) {
        const data = await resCronograma.json();
        if (data) {
          setPeriodoDias(Number(data.periodo_dias) || 30);
          setNumParcelas(Number(data.num_parcelas) || 1);
          setCronogramaData(data.data || {});
          setIsCronogramaSaved(true);
        }
      }

    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (planilhaItems.length > 0) {
      setPendingFile(file);
      setIsOverwriteModalOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    processFile(file);
  };

  const processFile = (file: File) => {
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        setExcelWorkbook(wb);
        setSheetNames(wb.SheetNames);
        const wsname = wb.SheetNames[0];
        setSelectedSheet(wsname);
        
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
        const initialConfig = {
          ...importConfig,
          endRow: data.length
        };
        setImportConfig(initialConfig);
        autoDetectColumns(data, initialConfig);
        setIsImportModalOpen(true);
        
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        console.error(err);
        toast.error('Erro ao ler o arquivo Excel');
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleSheetChange = (sheetName: string) => {
    if (!excelWorkbook) return;
    setSelectedSheet(sheetName);
    const ws = excelWorkbook.Sheets[sheetName];
    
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
    autoDetectColumns(data);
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
    
    // Remove symbols, spaces and handle Brazilian format
    let cleanStr = String(val)
      .replace(/R\$/g, '')
      .replace(/\s/g, '')
      .trim();

    if (!cleanStr || cleanStr === '-') return 0;

    // If it has both dot and comma (like 1.234,56 or 1,234.56)
    if (cleanStr.includes('.') && cleanStr.includes(',')) {
      const lastDot = cleanStr.lastIndexOf('.');
      const lastComma = cleanStr.lastIndexOf(',');
      
      if (lastComma > lastDot) {
        // 1.234,56 format
        cleanStr = cleanStr.replace(/\./g, '').replace(',', '.');
      } else {
        // 1,234.56 format
        cleanStr = cleanStr.replace(/,/g, '');
      }
    } else if (cleanStr.includes(',')) {
      // Just comma: 1234,56 -> 1234.56
      // But check if it's used as thousands separator: 1,234
      const parts = cleanStr.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        cleanStr = cleanStr.replace(',', '.');
      } else {
        cleanStr = cleanStr.replace(/,/g, '');
      }
    }

    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const indexToCol = (index: number) => {
    let col = '';
    let i = index;
    while (i >= 0) {
      col = String.fromCharCode((i % 26) + 65) + col;
      i = Math.floor(i / 26) - 1;
    }
    return col;
  };

  const autoDetectColumns = (data: any[][], currentConfig = importConfig) => {
    const config = { ...currentConfig };
    // Search headers in first 20 rows
    const searchLimit = Math.min(data.length, 20);
    
    for (let i = 0; i < searchLimit; i++) {
      const row = data[i];
      if (!row || row.length === 0) continue;
      
      let foundCount = 0;
      row.forEach((cell, idx) => {
        const val = String(cell || '').toLowerCase().trim();
        const colLetter = indexToCol(idx);

        if (val === 'item' || val === 'it.') { config.colItem = colLetter; foundCount++; }
        else if (val.includes('código') || val.includes('codigo')) { config.colCodigo = colLetter; foundCount++; }
        else if (val.includes('banco') || val.includes('base') || val.includes('fonte')) { config.colBanco = colLetter; foundCount++; }
        else if (val.includes('descrição') || val.includes('descricao') || val.includes('serviço')) { config.colDescricao = colLetter; foundCount++; }
        else if (val === 'unidade' || val === 'und' || val === 'un') { config.colUnidade = colLetter; foundCount++; }
        else if (val.includes('qtd') || val.includes('quantidade')) { config.colQuantidade = colLetter; foundCount++; }
        else if (val.includes('valor unitário') || val.includes('vlr. unit.')) { config.colValorUnit = colLetter; foundCount++; }
        else if (val.includes('valor com bdi') || val.includes('vlr. bdi') || val.includes('unitário bdi')) { config.colValorBDI = colLetter; foundCount++; }
        else if (val.includes('total')) { config.colTotal = colLetter; foundCount++; }
      });

      // If we found at least 3 columns, consider this the header row
      if (foundCount >= 3) {
        config.startRow = i + 2;
        break;
      }
    }
    setImportConfig(config);
  };

  const handleConfirmImport = () => {
    try {
      const { startRow, endRow, colItem, colCodigo, colBanco, colDescricao, colUnidade, colQuantidade, colValorUnit, colValorBDI, colTotal } = importConfig;
      
      // Validação de campos obrigatórios
      if (!colItem) { toast.error('A coluna de Item é obrigatória.'); return; }
      if (!colDescricao) { toast.error('A coluna de Descrição é obrigatória.'); return; }
      if (!colUnidade) { toast.error('A coluna de Unidade é obrigatória.'); return; }
      if (!colQuantidade) { toast.error('A coluna de Quantidade é obrigatória.'); return; }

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

      const newItems: PlanilhaItem[] = [];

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

        // Skip completely empty rows or headers that repeat
        if (!descricaoStr || (descricaoStr.toLowerCase() === 'descrição' || descricaoStr.toLowerCase() === 'descricao')) {
          continue;
        }

        // Detect if it's a group/title: usually has item but no unit/quantity/value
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

      if (newItems.length === 0) {
        toast.error('Nenhum dado válido encontrado nas linhas selecionadas.');
        return;
      }

      // Arredondar valores para 2 casas decimais
      const roundedItems = newItems.map(item => ({
        ...item,
        quantidade: Number(item.quantidade.toFixed(2)),
        valor_unitario: Number(item.valor_unitario.toFixed(2)),
        valor_unitario_bdi: Number(item.valor_unitario_bdi.toFixed(2)),
        total_bdi: Number(item.total_bdi.toFixed(2))
      }));

      setParsedImportItems(roundedItems);
      setIsImportModalOpen(false);
      setIsFinalPreviewOpen(true);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao processar mapeamento da planilha. Verifique as colunas.');
    }
  };

  const handleFinalImport = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Se já existiam itens, deletar as medições anteriores
      if (planilhaItems.length > 0) {
        const res = await fetch(`/api/medicoes/obra/${obraId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          setMedicoes([]);
          setCurrentMedicao(null);
          setActiveTab('planilha');
        }
      }

      setPlanilhaItems(parsedImportItems);
      setIsPlanilhaSaved(false);
      setIsFinalPreviewOpen(false);
      toast.success(`${parsedImportItems.length} itens importados com sucesso!`);
    } catch (err) {
      console.error(err);
      toast.error('Erro ao processar importação');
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
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(`Erro ao salvar planilha: ${errorData.error || res.statusText || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar planilha');
    }
  };

  const handleCreateMedicao = async () => {
    if (isCreatingMedicao) return;
    setIsCreatingMedicao(true);
    try {
      const token = localStorage.getItem('token');
      const maxNumero = medicoes.reduce((max, m) => {
        const num = Number(m.numero);
        return !isNaN(num) && num > max ? num : max;
      }, 0);
      const numero = maxNumero + 1;
      
      const newMedicao = {
        obra_id: Number(obraId),
        numero,
        data_inicio: '',
        data_fim: '',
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
        setMedicoes(prev => {
          const filtered = prev.filter(m => m.id !== created.id && m.numero !== created.numero);
          return [...filtered, created].sort((a, b) => Number(b.numero) - Number(a.numero));
        });
        setActiveTab(created.id);
        setCurrentMedicao(created);
        toast.success(`${numero}º Medição criada!`);
      } else {
        const errorData = await res.json();
        toast.error(`Erro ao criar medição: ${errorData.error || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao criar medição');
    } finally {
      setIsCreatingMedicao(false);
    }
  };

  const handleSaveMedicao = async () => {
    if (!currentMedicao) return;

    if (!currentMedicao.data_inicio || !currentMedicao.data_fim) {
      toast.error('As datas de início e fim da medição são obrigatórias.');
      return;
    }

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
        
        // Check financeiro
        try {
          const finRes = await fetch('/api/financeiro', { headers: { 'Authorization': `Bearer ${token}` } });
          if (finRes.ok) {
            const finData = await finRes.json();
            const existing = finData.find((f: any) => Number(f.obra_id) === Number(obraId) && f.descricao === `Medição ${currentMedicao.numero}`);
            setFinanceiroExisting(existing);
            setIsFinanceiroPromptOpen(true);
          }
        } catch (e) {
          console.error('Erro ao verificar financeiro:', e);
        }
      } else {
        const errorData = await res.json();
        toast.error(`Erro ao salvar medição: ${errorData.error || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar medição');
    }
  };

  const handleDeleteMedicao = () => {
    if (!currentMedicao) return;
    
    // Verificar se há algum campo digitado (quantidade medida > 0)
    const hasData = (currentMedicao.itens || []).some(i => i.quantidade_medida > 0);
    
    if (hasData) {
      setIsDeleteModalOpen(true);
    } else {
      if (window.confirm('Deseja realmente excluir esta medição vazia?')) {
        executeDeleteMedicao();
      }
    }
  };

  const executeDeleteMedicao = async () => {
    if (!currentMedicao) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/medicoes/${currentMedicao.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Medição excluída com sucesso!');
        const updatedMedicoes = medicoes.filter(m => m.id !== currentMedicao.id);
        setMedicoes(updatedMedicoes);
        setActiveTab('planilha');
        setCurrentMedicao(null);
      } else {
        toast.error('Erro ao excluir medição');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir medição');
    }
  };

  const handleLaunchFinanceiro = async () => {
    if (!currentMedicao) return;
    try {
      const token = localStorage.getItem('token');
      const valor = valorTotalMedicaoAtual;
      
      const payload = {
        descricao: `Medição ${currentMedicao.numero}`,
        pessoa: obra?.contratante || 'Cliente',
        vencimento: currentMedicao.data_fim || new Date().toISOString().split('T')[0],
        valor_original: valor,
        tipo: 'receber',
        status: 'Pendente',
        obra_id: Number(obraId),
        categoria: 'Receitas de Obras',
        recorrencia: 'unica',
        parcelas: 1
      };

      let res;
      if (financeiroExisting) {
        res = await fetch(`/api/financeiro/${financeiroExisting.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...financeiroExisting, valor_original: valor })
        });
      } else {
        res = await fetch(`/api/financeiro`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        toast.success(`Lançamento financeiro ${financeiroExisting ? 'atualizado' : 'criado'} com sucesso!`);
        setIsFinanceiroPromptOpen(false);
      } else {
        toast.error('Erro ao salvar no financeiro');
      }
    } catch (e) {
      console.error(e);
      toast.error('Erro ao processar integração financeira');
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

  const addPlanilhaRow = (index: number, position: 'above' | 'below' = 'below', isGroup: boolean = false) => {
    const newItems = [...planilhaItems];
    const insertIndex = position === 'above' ? index : index + 1;
    
    newItems.splice(insertIndex, 0, {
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
      is_group: isGroup
    });
    setPlanilhaItems(newItems);
  };

  const removePlanilhaRow = (id: string) => {
    setPlanilhaItems(items => items.filter(i => i.id !== id));
  };

  const updateMedicaoItem = (planilhaItemId: string, qtd: number) => {
    if (!currentMedicao) return;
    
    // Handle NaN
    if (isNaN(qtd)) {
      qtd = 0;
    }
    
    // Validate max quantity
    const planilhaItem = planilhaItems.find(i => i.id === planilhaItemId);
    if (!planilhaItem) return;

    const previousMedido = medicoes
      .filter(m => m.numero < currentMedicao.numero)
      .reduce((acc, m) => {
        const item = (m.itens || []).find(i => i.planilha_item_id === planilhaItemId);
        return acc + (item?.quantidade_medida || 0);
      }, 0);

    const saldoRestante = (planilhaItem.quantidade || 0) - previousMedido;

    if (qtd < 0) {
      toast.error('A quantidade não pode ser negativa');
      return;
    }

    if (qtd > saldoRestante) {
      toast.error(`Quantidade não pode ser maior que o saldo (${saldoRestante})`);
      return;
    }

    const newItens = (currentMedicao.itens || []).map(item => {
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
        const item = (m.itens || []).find(i => i.planilha_item_id === planilhaItemId);
        return acc + (item?.quantidade_medida || 0);
      }, 0);

    // Add current unsaved changes if we are on the active tab
    let currentUnsaved = 0;
    if (currentMedicao && currentMedicao.numero === currentMedicaoNumero) {
      const item = (currentMedicao.itens || []).find(i => i.planilha_item_id === planilhaItemId);
      currentUnsaved = item?.quantidade_medida || 0;
      
      // Remove the saved value from the totalMedido to avoid double counting
      const savedMedicao = medicoes.find(m => m.numero === currentMedicaoNumero);
      const savedItem = (savedMedicao?.itens || []).find(i => i.planilha_item_id === planilhaItemId);
      const savedValue = savedItem?.quantidade_medida || 0;
      
      return (planilhaItem.quantidade || 0) - (totalMedido - savedValue + currentUnsaved);
    }

    return (planilhaItem.quantidade || 0) - totalMedido;
  };

  const getQuantidadeMedida = (planilhaItemId: string) => {
    if (!currentMedicao) return 0;
    const item = (currentMedicao.itens || []).find(i => i.planilha_item_id === planilhaItemId);
    return item?.quantidade_medida || 0;
  };

  const toggleGroupCollapse = (itemId: string) => {
    setCollapsedGroups(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const visiblePlanilhaItems = planilhaItems.filter(item => {
    return !collapsedGroups.some(collapsedId => {
      const collapsedGroup = planilhaItems.find(p => p.id === collapsedId);
      if (!collapsedGroup) return false;
      return item.id !== collapsedId && String(item.item || '').startsWith(`${collapsedGroup.item}.`);
    });
  });

  // Itens (não-grupo) pertencentes a um título/grupo: pela numeração (ex.: "1." -> "1.1", "1.2")
  // ou, se não houver numeração, pelas linhas seguintes até o próximo título.
  const getGroupChildren = (groupId: string) => {
    const groupIndex = planilhaItems.findIndex(p => p.id === groupId);
    if (groupIndex < 0) return [];
    const group = planilhaItems[groupIndex];
    const groupNum = String(group.item || '').trim();
    if (groupNum) {
      const byPrefix = planilhaItems.filter(p => !p.is_group && p.id !== groupId && String(p.item || '').trim().startsWith(`${groupNum}.`));
      if (byPrefix.length > 0) return byPrefix;
    }
    const children: PlanilhaItem[] = [];
    for (let i = groupIndex + 1; i < planilhaItems.length; i++) {
      if (planilhaItems[i].is_group) break;
      children.push(planilhaItems[i]);
    }
    return children;
  };

  const getGroupValorMedido = (groupId: string) => {
    if (!currentMedicao) return 0;
    return getGroupChildren(groupId).reduce((acc, child) => {
      const medicaoItem = (currentMedicao.itens || []).find(i => i.planilha_item_id === child.id);
      const qtd = Number(medicaoItem?.quantidade_medida) || 0;
      return acc + qtd * (Number(child.valor_unitario_bdi) || 0);
    }, 0);
  };

  const valorTotalMedicaoAtual = currentMedicao ? planilhaItems.reduce((acc, item) => {
    if (item.is_group) return acc;
    const medicaoItem = (currentMedicao.itens || []).find(i => i.planilha_item_id === item.id);
    const qtd = medicaoItem?.quantidade_medida || 0;
    return acc + (qtd * item.valor_unitario_bdi);
  }, 0) : 0;

  if (loading || permissionsLoading) return <div className="p-4 sm:p-8 text-center">Carregando...</div>;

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

        {isPlanilhaSaved && canEdit && (
          <button
            onClick={handleCreateMedicao}
            disabled={isCreatingMedicao}
            className="px-4 py-2 rounded-t-lg font-bold text-xs sm:text-sm bg-slate-200 text-slate-600 hover:bg-slate-300 flex items-center gap-1 shrink-0 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Nova
          </button>
        )}

        {medicoes.map(m => (
          <button
            key={m.id}
            onClick={() => {
              setActiveTab(m.id);
              setCurrentMedicao(m);
            }}
            className={`px-4 sm:px-6 py-2 rounded-t-lg font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 ${
              activeTab === m.id 
                ? 'bg-white text-orange-600 border-t-2 border-orange-500 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' 
                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
            }`}
          >
            {m.numero}º MEDIÇÃO
          </button>
        ))}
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
                {canEdit && (
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 sm:flex-none justify-center bg-slate-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-slate-700 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    Upload
                  </button>
                )}
                {planilhaItems.length === 0 && canEdit && (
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
                {canEdit && (
                  <button 
                    onClick={handleSavePlanilha}
                    disabled={planilhaItems.length === 0}
                    className="w-full sm:w-auto justify-center bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    Salvar
                  </button>
                )}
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
                  {visiblePlanilhaItems.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-6 py-12 text-center text-slate-500">
                        {planilhaItems.length === 0 ? 'Nenhum item na planilha. Faça o upload ou insira manualmente.' : 'Nenhum item visível.'}
                      </td>
                    </tr>
                  ) : (
                    visiblePlanilhaItems.map((item, index) => {
                      const isGroup = item.is_group;
                      const isCollapsed = collapsedGroups.includes(item.id);
                      return (
                        <tr 
                          key={item.id} 
                          className={`border-b border-slate-200 group transition-colors ${
                            isGroup 
                              ? 'bg-blue-50/80 hover:bg-blue-100/90 font-bold text-slate-900' 
                              : 'bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          <td className="px-2 py-2 text-center">
                            {isGroup ? (
                              <button 
                                onClick={() => toggleGroupCollapse(item.id)}
                                className="focus:outline-none hover:text-blue-800 transition-colors"
                                title={isCollapsed ? "Expandir grupo" : "Retrair grupo"}
                              >
                                {isCollapsed ? (
                                  <PlusCircle className="w-5 h-5 text-blue-600 mx-auto" />
                                ) : (
                                  <MinusCircle className="w-5 h-5 text-blue-600 mx-auto" />
                                )}
                              </button>
                            ) : (
                              <Box className="w-4 h-4 text-slate-400 mx-auto" />
                            )}
                          </td>
                          <td className="px-2 py-1">
                            <input 
                              type="text" 
                              value={item.item} 
                              disabled={!canEdit}
                              onChange={(e) => updatePlanilhaItem(item.id, 'item', e.target.value)}
                              className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${isGroup ? 'font-bold' : ''} ${!canEdit ? 'cursor-default' : ''}`}
                            />
                          </td>
                          
                          {isGroup ? (
                            <td className="px-2 py-1" colSpan={8}>
                              <textarea 
                                value={item.descricao} 
                                disabled={!canEdit}
                                onChange={(e) => updatePlanilhaItem(item.id, 'descricao', e.target.value)}
                                className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 font-bold text-center uppercase tracking-wider text-blue-900 resize-none min-h-[1.5rem] overflow-hidden leading-tight ${!canEdit ? 'cursor-default' : ''}`}
                                placeholder="TÍTULO DO GRUPO / SERVIÇO"
                                rows={1}
                                onInput={(e) => {
                                  const target = e.target as HTMLTextAreaElement;
                                  target.style.height = 'auto';
                                  target.style.height = target.scrollHeight + 'px';
                                }}
                                ref={(el) => {
                                  if (el) {
                                    el.style.height = 'auto';
                                    el.style.height = el.scrollHeight + 'px';
                                  }
                                }}
                              />
                            </td>
                          ) : (
                            <>
                              <td className="px-2 py-1">
                                <input 
                                  type="text" 
                                  value={item.codigo} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'codigo', e.target.value)}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-blue-600 ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-2 py-1">
                                <input 
                                  type="text" 
                                  value={item.banco} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'banco', e.target.value)}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-2 py-1 min-w-[300px]">
                                <textarea 
                                  value={item.descricao} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'descricao', e.target.value)}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 resize-none min-h-[1.5rem] whitespace-normal break-words overflow-hidden leading-tight ${!canEdit ? 'cursor-default' : ''}`}
                                  rows={1}
                                  onInput={(e) => {
                                    const target = e.target as HTMLTextAreaElement;
                                    target.style.height = 'auto';
                                    target.style.height = target.scrollHeight + 'px';
                                  }}
                                  ref={(el) => {
                                    if (el) {
                                      el.style.height = 'auto';
                                      el.style.height = el.scrollHeight + 'px';
                                    }
                                  }}
                                />
                              </td>
                              <td className="px-2 py-1">
                                <input 
                                  type="text" 
                                  value={item.unidade} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'unidade', e.target.value)}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-2 py-1">
                                <input 
                                  type="number" 
                                  value={item.quantidade} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'quantidade', Number(e.target.value))}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-2 py-1">
                                <input 
                                  type="number" 
                                  value={item.valor_unitario} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario', Number(e.target.value))}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-2 py-1">
                                <input 
                                  type="number" 
                                  value={item.valor_unitario_bdi} 
                                  disabled={!canEdit}
                                  onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario_bdi', Number(e.target.value))}
                                  className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right ${!canEdit ? 'cursor-default' : ''}`}
                                />
                              </td>
                              <td className="px-3 py-2 text-right font-medium">
                                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total_bdi)}
                              </td>
                            </>
                          )}

                          <td className="px-2 py-1 text-center">
                            {canEdit && (
                              <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="flex items-center bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
                                  <button 
                                    onClick={() => addPlanilhaRow(index, 'above', false)} 
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 transition-colors border-r border-slate-100" 
                                    title="Inserir Serviço Acima"
                                  >
                                    <ChevronUp className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => addPlanilhaRow(index, 'below', false)} 
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 transition-colors border-r border-slate-100" 
                                    title="Inserir Serviço Abaixo"
                                  >
                                    <ChevronDown className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => addPlanilhaRow(index, 'below', true)} 
                                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors" 
                                    title="Inserir Novo Grupo"
                                  >
                                    <ListPlus className="w-4 h-4" />
                                  </button>
                                </div>
                                <button 
                                  onClick={() => removePlanilhaRow(item.id)} 
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                                  title="Excluir Linha"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* MEDIÇÃO TAB */}
        {(typeof activeTab === 'number' || (typeof activeTab === 'string' && !['planilha', 'dashboard', 'cronograma'].includes(activeTab))) && currentMedicao && (
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 shrink-0">
              <div className="flex flex-wrap gap-4 items-center w-full sm:w-auto">
                <div className="flex-1 sm:flex-none">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Data Inicial</label>
                  <input 
                    type="date" 
                    value={currentMedicao.data_inicio}
                    disabled={!canEdit}
                    onChange={(e) => setCurrentMedicao({...currentMedicao, data_inicio: e.target.value})}
                    className={`w-full sm:w-auto bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  />
                </div>
                <div className="flex-1 sm:flex-none">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Data Final</label>
                  <input 
                    type="date" 
                    value={currentMedicao.data_fim}
                    disabled={!canEdit}
                    onChange={(e) => setCurrentMedicao({...currentMedicao, data_fim: e.target.value})}
                    className={`w-full sm:w-auto bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-orange-500 outline-none ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  />
                </div>
                <div className="flex-1 sm:min-w-[300px]">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Observações</label>
                  <textarea 
                    value={currentMedicao.observacoes || ''}
                    disabled={!canEdit}
                    onChange={(e) => setCurrentMedicao({...currentMedicao, observacoes: e.target.value})}
                    placeholder="Observações da medição..."
                    className={`w-full bg-white border border-slate-300 rounded px-2 py-1 text-sm focus:ring-1 focus:ring-orange-500 outline-none resize-none min-h-[2.5rem] overflow-hidden leading-tight ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                    rows={1}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                      target.style.height = target.scrollHeight + 'px';
                    }}
                    ref={(el) => {
                      if (el) {
                        el.style.height = 'auto';
                        el.style.height = el.scrollHeight + 'px';
                      }
                    }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 w-full sm:w-auto items-center">
                <div className="hidden sm:flex flex-col items-end mr-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total desta Medição</span>
                  <span className="text-lg font-black text-orange-600 leading-none">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorTotalMedicaoAtual)}
                  </span>
                </div>
                <button 
                  onClick={() => window.open(`/medicao-print/${obraId}/${currentMedicao.id}`, '_blank')}
                  className="flex-1 sm:flex-none justify-center bg-slate-800 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-slate-700 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir
                </button>
                {canEdit && (
                  <>
                    <button 
                      onClick={handleSaveMedicao}
                      className="flex-1 sm:flex-none justify-center bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      Salvar
                    </button>
                    <button 
                      onClick={handleDeleteMedicao}
                      className="flex-1 sm:flex-none justify-center bg-red-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-red-700 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Excluir
                    </button>
                  </>
                )}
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
                  {visiblePlanilhaItems.map((item) => {
                    if (item.is_group) {
                      const isCollapsed = collapsedGroups.includes(item.id);
                      return (
                        <tr key={item.id} className="border-b border-slate-100 bg-slate-50 font-bold">
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => toggleGroupCollapse(item.id)}
                                className="focus:outline-none hover:text-blue-800 transition-colors"
                                title={isCollapsed ? "Expandir grupo" : "Retrair grupo"}
                              >
                                {isCollapsed ? (
                                  <PlusCircle className="w-4 h-4 text-blue-600" />
                                ) : (
                                  <MinusCircle className="w-4 h-4 text-blue-600" />
                                )}
                              </button>
                              {item.item}
                            </div>
                          </td>
                          <td className="px-3 py-2 whitespace-normal break-words min-w-[300px]" colSpan={5}>{item.descricao}</td>
                          <td className="px-3 py-2 text-right whitespace-nowrap" colSpan={2}>
                            <span className="text-xs font-semibold italic text-blue-800">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(getGroupValorMedido(item.id))}
                            </span>
                          </td>
                        </tr>
                      );
                    }

                    const qtdMedida = getQuantidadeMedida(item.id);
                    const valorMedido = qtdMedida * item.valor_unitario_bdi;
                    const saldo = calculateSaldo(item.id, currentMedicao.numero);
                    
                    // Verificar se o item já foi totalmente medido em medições anteriores
                    const totalMedidoAnterior = medicoes
                      .filter(m => m.numero < currentMedicao.numero)
                      .reduce((acc, m) => {
                        const mItem = (m.itens || []).find(i => i.planilha_item_id === item.id);
                        return acc + (mItem?.quantidade_medida || 0);
                      }, 0);
                    
                    const isTotalmenteMedido = totalMedidoAnterior >= item.quantidade;

                    return (
                      <tr key={item.id} className={`border-b border-slate-100 hover:bg-slate-50 ${isTotalmenteMedido ? 'opacity-60 bg-slate-50' : ''}`}>
                        <td className="px-3 py-2 text-slate-500">{item.item}</td>
                        <td className="px-3 py-2 min-w-[300px]">
                          <div className="flex flex-col">
                            <textarea 
                              value={item.descricao} 
                              readOnly
                              className="w-full bg-transparent border-none focus:ring-0 rounded px-0 py-0 resize-none min-h-[1.5rem] whitespace-normal break-words overflow-hidden leading-tight text-slate-700"
                              rows={1}
                              ref={(el) => {
                                if (el) {
                                  el.style.height = 'auto';
                                  el.style.height = el.scrollHeight + 'px';
                                }
                              }}
                            />
                            {isTotalmenteMedido && (
                              <span className="text-[10px] text-red-500 font-bold flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> Item totalmente medido
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-500">{item.unidade}</td>
                        <td className="px-3 py-2 text-right font-medium">{item.quantidade}</td>
                        <td className="px-3 py-2 text-right text-slate-500">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_unitario_bdi)}
                        </td>
                        <td className="px-2 py-1 bg-orange-50/50 border-l border-orange-100">
                          <input 
                            type="number" 
                            disabled={isTotalmenteMedido || !canEdit}
                            value={qtdMedida} 
                            onChange={(e) => updateMedicaoItem(item.id, Number(e.target.value))}
                            onWheel={(e) => (e.target as HTMLInputElement).blur()}
                            className={`w-full bg-white border border-orange-200 focus:ring-2 focus:ring-orange-500 rounded px-2 py-1 text-right font-bold text-orange-700 ${isTotalmenteMedido || !canEdit ? 'cursor-not-allowed opacity-80' : ''}`}
                            placeholder="0"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-bold text-orange-700 bg-orange-50/50">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorMedido)}
                        </td>
                        <td className={`px-3 py-2 text-right font-bold border-l border-slate-100 ${saldo < 0 ? 'text-red-500' : 'text-slate-600'}`}>
                          {saldo.toFixed(2)}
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
                  const medicaoItem = (m.itens || []).find(i => i.planilha_item_id === item.id);
                  const qtd = medicaoItem?.quantidade_medida || 0;
                  return acc + (qtd * item.valor_unitario_bdi);
                }, 0);
                return {
                  name: `${m.numero}º Med`,
                  valor: valorMedicao,
                  data: m.data_fim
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
                      <p className="text-xs font-bold text-emerald-500 uppercase tracking-wider mb-1">% Executado desta medição</p>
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
                        <Line type="monotone" dataKey="percentual" stroke="#10B981" strokeWidth={3} dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff' }} name="% Executado desta medição" />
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
              {/* Seleção de Planilha (Aba) */}
              <div className="mb-6">
                <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Aba da Planilha</label>
                <div className="flex flex-wrap gap-2">
                  {sheetNames.map((name) => (
                    <button
                      key={name}
                      onClick={() => handleSheetChange(name)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors border ${
                        selectedSheet === name
                          ? 'bg-orange-500 text-white border-orange-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview da Planilha */}
              <div className="mb-8">
                <h4 className="text-sm font-bold text-slate-800 border-b border-slate-200 pb-2 mb-4 uppercase tracking-wider flex items-center gap-2">
                  <Upload className="w-4 h-4" /> Preview da Planilha (Primeiras 10 linhas)
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg shadow-inner bg-slate-50 max-h-64">
                  <table className="w-full text-[10px] text-left border-collapse">
                    <thead className="bg-slate-200 sticky top-0">
                      <tr>
                        <th className="px-2 py-1 border border-slate-300 w-8 text-center bg-slate-300">#</th>
                        {importData[0]?.map((_, idx) => (
                          <th key={idx} className="px-2 py-1 border border-slate-300 text-center min-w-[80px]">
                            {indexToCol(idx)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {importData.slice(0, 10).map((row, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                          <td className="px-2 py-1 border border-slate-300 text-center bg-slate-100 font-bold">{i + 1}</td>
                          {row.map((cell, j) => (
                            <td key={j} className="px-2 py-1 border border-slate-200 whitespace-normal break-words min-w-[200px]" title={String(cell || '')}>
                              {String(cell || '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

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

      {/* Final Preview Modal */}
      {isFinalPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-xl font-bold text-slate-800">Pré-visualização da Importação</h3>
                <p className="text-sm text-slate-500 mt-1">Verifique se os dados foram processados corretamente antes de confirmar.</p>
              </div>
              <button onClick={() => setIsFinalPreviewOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-0">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-3 w-16">Item</th>
                    <th className="px-3 py-3">Descrição</th>
                    <th className="px-3 py-3 w-16">Und</th>
                    <th className="px-3 py-3 w-24 text-right">Qtd</th>
                    <th className="px-3 py-3 w-32 text-right">Unitário BDI</th>
                    <th className="px-3 py-3 w-32 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedImportItems.map((item, idx) => (
                    <tr key={idx} className={`border-b border-slate-100 ${item.is_group ? 'bg-blue-50 font-bold' : ''}`}>
                      <td className="px-3 py-2 text-slate-500">{item.item}</td>
                      <td className="px-3 py-2 whitespace-normal break-words min-w-[300px]">{item.descricao}</td>
                      <td className="px-3 py-2 text-slate-500">{item.unidade}</td>
                      <td className="px-3 py-2 text-right">{!item.is_group && item.quantidade}</td>
                      <td className="px-3 py-2 text-right">
                        {!item.is_group && new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_unitario_bdi)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">
                        {!item.is_group && new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total_bdi)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0 rounded-b-xl">
              <button 
                onClick={() => {
                  setIsFinalPreviewOpen(false);
                  setIsImportModalOpen(true);
                }}
                className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
              >
                Voltar e Ajustar
              </button>
              <button 
                onClick={handleFinalImport}
                className="px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Confirmar Importação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overwrite Confirmation Modal */}
      {isOverwriteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Aviso de Sobrescrita
              </h3>
              <button onClick={() => {
                setIsOverwriteModalOpen(false);
                setPendingFile(null);
              }} className="text-red-400 hover:text-red-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4">
                Já existe uma planilha salva para esta obra. Fazer o upload de uma nova planilha irá <strong>sobrescrever</strong> a planilha atual e <strong>excluir todas as medições</strong> já registradas.
              </p>
              <p className="text-slate-600 mb-6 font-semibold">
                Deseja continuar com o upload?
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => {
                    setIsOverwriteModalOpen(false);
                    setPendingFile(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    setIsOverwriteModalOpen(false);
                    if (pendingFile) {
                      processFile(pendingFile);
                      setPendingFile(null);
                    }
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                >
                  Sim, Sobrescrever
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo(s)...</p>
          </div>
        </div>
      )}

      <ConfirmDeleteModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={executeDeleteMedicao}
        title="Excluir Medição"
        message={`Deseja realmente excluir a ${currentMedicao?.numero}º medição? Esta ação não poderá ser desfeita e todos os dados medidos serão perdidos.`}
      />

      {/* Financeiro Prompt Modal */}
      {isFinanceiroPromptOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Integração Financeira</h3>
              <button onClick={() => setIsFinanceiroPromptOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-6">
                {financeiroExisting 
                  ? 'Esta medição já possui um lançamento no Contas a Receber. Deseja atualizar o valor no financeiro?'
                  : 'Deseja lançar o valor desta medição no Contas a Receber?'}
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setIsFinanceiroPromptOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Não
                </button>
                <button 
                  onClick={handleLaunchFinanceiro}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                >
                  Sim, {financeiroExisting ? 'Atualizar' : 'Lançar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
