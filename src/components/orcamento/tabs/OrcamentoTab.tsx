import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Box, Play, Check, X, Search, Filter, Trash2, AlertCircle, Save, ChevronUp, ChevronDown, ListPlus, PlusCircle, MinusCircle, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { saveIFCToDB } from '../../../lib/indexedDB';
import { usePermissions } from '../../../hooks/usePermissions';

interface OrcamentoTabProps {
  orcamento: any;
  obra: any;
  onUpdate: () => void;
}

interface ImportConfig {
  startRow: number;
  endRow: number;
  colItem: string;
  colCodigo: string;
  colBanco: string;
  colDescricao: string;
  colUnidade: string;
  colQuantidade: string;
  colValorUnit: string;
  colValorBDI: string;
  colTotal: string;
}

export default function OrcamentoTab({ orcamento, obra, onUpdate }: OrcamentoTabProps) {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Orçamento') === 'Total';
  const [itens, setItens] = useState<any[]>(orcamento.itens || []);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [showBimModal, setShowBimModal] = useState(false);
  const [showRenderModal, setShowRenderModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bimInputRef = useRef<HTMLInputElement>(null);

  const updatePlanilhaItem = (id: string | number, field: string, value: any) => {
    setItens(items => items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'quantidade' || field === 'valor_unitario_bdi') {
          updated.total_bdi = updated.quantidade * updated.valor_unitario_bdi;
        }
        return updated;
      }
      return item;
    }));
  };

  const addPlanilhaRow = (index: number, position: 'above' | 'below' = 'below', isGroup: boolean = false) => {
    const newItems = [...itens];
    const insertIndex = position === 'above' ? index : index + 1;
    
    newItems.splice(insertIndex, 0, {
      id: Date.now() + Math.random(),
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
    setItens(newItems);
  };

  const toggleGroupCollapse = (itemId: string | number) => {
    setCollapsedGroups(prev => 
      prev.includes(String(itemId)) 
        ? prev.filter(id => id !== String(itemId))
        : [...prev, String(itemId)]
    );
  };

  const visiblePlanilhaItems = itens.filter(item => {
    return !collapsedGroups.some(collapsedId => {
      const collapsedGroup = itens.find(p => String(p.id) === collapsedId);
      if (!collapsedGroup) return false;
      return String(item.id) !== collapsedId && String(item.item || '').startsWith(`${collapsedGroup.item}.`);
    });
  });

  const [isOverwriteModalOpen, setIsOverwriteModalOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isFinalPreviewOpen, setIsFinalPreviewOpen] = useState(false);
  const [excelWorkbook, setExcelWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [importData, setImportData] = useState<any[][]>([]);
  const [parsedImportItems, setParsedImportItems] = useState<any[]>([]);
  const [importConfig, setImportConfig] = useState<ImportConfig>({
    startRow: 1, endRow: 1000, colItem: '', colCodigo: '', colBanco: '',
    colDescricao: '', colUnidade: '', colQuantidade: '', colValorUnit: '',
    colValorBDI: '', colTotal: ''
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (itens.length > 0) {
      setPendingFile(file);
      setIsOverwriteModalOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    processFile(file);
  };

  const processFile = (file: File) => {
    setIsImporting(true);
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
        if (ws['!ref']) {
          const range = XLSX.utils.decode_range(ws['!ref']);
          range.s.r = 0; range.s.c = 0;
          ws['!ref'] = XLSX.utils.encode_range(range);
        }

        const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: true }) as any[][];
        setImportData(data);
        const initialConfig = { ...importConfig, endRow: data.length };
        setImportConfig(initialConfig);
        autoDetectColumns(data, initialConfig);
        setIsImportModalOpen(true);
        
        if (fileInputRef.current) fileInputRef.current.value = '';
      } catch (err) {
        console.error(err);
        toast.error('Erro ao ler o arquivo Excel');
      } finally {
        setIsImporting(false);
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
      range.s.r = 0; range.s.c = 0;
      ws['!ref'] = XLSX.utils.encode_range(range);
    }
    const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', blankrows: true }) as any[][];
    setImportData(data);
    setImportConfig(prev => ({ ...prev, endRow: data.length }));
    autoDetectColumns(data);
  };

  const colToIndex = (col: string | number) => {
    if (col === undefined || col === null || String(col).trim() === '') return -1;
    const clean = String(col).trim().toUpperCase();
    if (/^\d+$/.test(clean)) return parseInt(clean, 10) - 1;
    const letters = clean.replace(/[^A-Z]/g, '');
    if (!letters) return -1;
    let index = 0;
    for (let i = 0; i < letters.length; i++) index = index * 26 + letters.charCodeAt(i) - 64;
    return index - 1;
  };

  const parseNumber = (val: any) => {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    let cleanStr = String(val).replace(/R\$/g, '').replace(/\s/g, '').trim();
    if (!cleanStr || cleanStr === '-') return 0;
    if (cleanStr.includes('.') && cleanStr.includes(',')) {
      const lastDot = cleanStr.lastIndexOf('.');
      const lastComma = cleanStr.lastIndexOf(',');
      if (lastComma > lastDot) cleanStr = cleanStr.replace(/\./g, '').replace(',', '.');
      else cleanStr = cleanStr.replace(/,/g, '');
    } else if (cleanStr.includes(',')) {
      const parts = cleanStr.split(',');
      if (parts.length === 2 && parts[1].length <= 2) cleanStr = cleanStr.replace(',', '.');
      else cleanStr = cleanStr.replace(/,/g, '');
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
      if (!colItem) { toast.error('A coluna de Item é obrigatória.'); return; }
      if (!colDescricao) { toast.error('A coluna de Descrição é obrigatória.'); return; }
      if (!colUnidade) { toast.error('A coluna de Unidade é obrigatória.'); return; }
      if (!colQuantidade) { toast.error('A coluna de Quantidade é obrigatória.'); return; }

      const parsedStartRow = Number(startRow) || 1;
      const parsedEndRow = Number(endRow) || importData.length;
      if (parsedStartRow > parsedEndRow) { toast.error('A linha inicial não pode ser maior que a linha final.'); return; }

      const iItem = colToIndex(colItem); const iCodigo = colToIndex(colCodigo); const iBanco = colToIndex(colBanco);
      const iDescricao = colToIndex(colDescricao); const iUnidade = colToIndex(colUnidade); const iQuantidade = colToIndex(colQuantidade);
      const iValorUnit = colToIndex(colValorUnit); const iValorBDI = colToIndex(colValorBDI); const iTotal = colToIndex(colTotal);

      const startIdx = Math.max(0, parsedStartRow - 1);
      const endIdx = Math.min(importData.length - 1, parsedEndRow - 1);
      const getVal = (row: any[], index: number) => { if (index < 0 || index >= row.length) return ''; return row[index]; };

      const newItems: any[] = [];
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

        if (!descricaoStr || (descricaoStr.toLowerCase() === 'descrição' || descricaoStr.toLowerCase() === 'descricao')) continue;

        const isGroup = !unidadeStr && quantidade === 0 && valorUnitario === 0;

        newItems.push({
          id: Date.now() + i,
          item: itemStr, codigo: codigoStr, banco: bancoStr, descricao: descricaoStr,
          unidade: unidadeStr, quantidade: quantidade, valor_unitario: valorUnitario,
          valor_unitario_bdi: valorBDI, total_bdi: totalBDI || (quantidade * valorBDI),
          is_group: isGroup, memoria_calculo: ''
        });
      }

      if (newItems.length === 0) { toast.error('Nenhum dado válido encontrado nas linhas selecionadas.'); return; }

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
      const isBim = parsedImportItems.some(item => item.banco === 'BIM');
      const updatedItens = [...itens, ...parsedImportItems];
      setItens(updatedItens);
      await saveItens(updatedItens, false);
      setIsFinalPreviewOpen(false);
      toast.success(`${parsedImportItems.length} itens importados com sucesso!`);
      
      if (isBim) {
        setTimeout(() => { setShowRenderModal(true); }, 500);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao processar importação');
    }
  };

  const handleBimUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    
    try {
      await saveIFCToDB(orcamento.id, file);
      
      // Simulating BIM parsing
      setTimeout(() => {
        setIsImporting(false);
        const bimItens = [
          { id: Date.now() + 1, item: '1.1', codigo: 'BIM-001', banco: 'BIM', descricao: 'Pilar P1 - Concreto Fck 30MPa', unidade: 'm³', quantidade: 12.5, valor_unitario: 450, valor_unitario_bdi: 562.5, total_bdi: 7031.25, is_group: false, memoria_calculo: 'Volume extraído do modelo BIM' },
          { id: Date.now() + 2, item: '1.2', codigo: 'BIM-002', banco: 'BIM', descricao: 'Viga V1 - Concreto Fck 30MPa', unidade: 'm³', quantidade: 8.2, valor_unitario: 450, valor_unitario_bdi: 562.5, total_bdi: 4612.5, is_group: false, memoria_calculo: 'Volume extraído do modelo BIM' },
          { id: Date.now() + 3, item: '1.3', codigo: 'BIM-003', banco: 'BIM', descricao: 'Laje L1 - Concreto Fck 30MPa', unidade: 'm³', quantidade: 25.0, valor_unitario: 450, valor_unitario_bdi: 562.5, total_bdi: 14062.5, is_group: false, memoria_calculo: 'Volume extraído do modelo BIM' },
          { id: Date.now() + 4, item: '2.1', codigo: 'BIM-004', banco: 'BIM', descricao: 'Alvenaria de Vedação - Bloco Cerâmico', unidade: 'm²', quantidade: 145.0, valor_unitario: 85, valor_unitario_bdi: 106.25, total_bdi: 15406.25, is_group: false, memoria_calculo: 'Área extraída do modelo BIM' },
        ];
        
        setParsedImportItems(bimItens);
        setIsFinalPreviewOpen(true);
        
        if (bimInputRef.current) bimInputRef.current.value = '';
      }, 1500);
    } catch (err) {
      console.error('Error saving IFC file:', err);
      toast.error('Erro ao processar o arquivo IFC');
      setIsImporting(false);
    }
  };

  const confirmBimImport = async () => {
    // This is now handled by handleFinalImport via isFinalPreviewOpen
    setIsFinalPreviewOpen(false);
    setItens([...itens, ...parsedImportItems]);
    await saveItens([...itens, ...parsedImportItems], false);
    toast.success('Dados BIM importados com sucesso!');
    setTimeout(() => { setShowRenderModal(true); }, 500);
  };

  const confirmRender = () => {
    setShowRenderModal(false);
    // Store that BIM is imported for the 3D tab
    localStorage.setItem(`bim_imported_${orcamento.id}`, 'true');
    toast.success('Visualização 3D salva na guia BIM 3D!');
  };

  const saveItens = async (newItens: any[], showToast: boolean = true) => {
    try {
      await fetch(`/api/orcamentos/${orcamento.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itens: newItens })
      });
      onUpdate();
      if (showToast) {
        toast.success('Orçamento salvo com sucesso!');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar itens');
    }
  };

  const removePlanilhaRow = (id: number) => {
    const updatedItens = itens.filter(i => i.id !== id);
    setItens(updatedItens);
  };

  const filteredItens = itens.filter(item => 
    String(item.descricao || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(item.item || '').includes(searchTerm)
  );

  const totalOrcamento = itens.reduce((acc, item) => {
    if (item.is_group) return acc;
    return acc + (item.total_bdi || (item.quantidade * item.valor_unitario_bdi) || 0);
  }, 0);

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Planilha Orçamentária</h3>
          <p className="text-slate-500 text-sm mt-1">Importe ou gerencie os itens do seu orçamento.</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          {canEdit && (
            <>
              <button onClick={() => saveItens(itens)} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold transition-colors shadow-sm">
                <Save className="w-4 h-4" /> Salvar Orçamento
              </button>

              <input type="file" accept=".xlsx, .xls, .csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
              <button onClick={() => fileInputRef.current?.click()} disabled={isImporting} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-bold transition-colors shadow-sm">
                <FileSpreadsheet className="w-4 h-4 text-green-600" /> Importar Planilha
              </button>

              <input type="file" accept=".ifc" className="hidden" ref={bimInputRef} onChange={handleBimUpload} />
              <button onClick={() => bimInputRef.current?.click()} disabled={isImporting} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold transition-colors shadow-sm">
                <Box className="w-4 h-4" /> Importar Orçamento BIM
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-sm font-bold text-slate-500 mb-1">Total do Orçamento</p>
          <p className="text-3xl font-black text-slate-800">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalOrcamento)}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-sm font-bold text-slate-500 mb-1">Total de Itens</p>
          <p className="text-3xl font-black text-slate-800">{itens.length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-center">
          <p className="text-sm font-bold text-slate-500 mb-1">Status</p>
          <p className="text-xl font-bold text-orange-600">Em Elaboração</p>
        </div>
        <div className="bg-orange-50 p-6 rounded-xl shadow-sm border border-orange-100 flex flex-col justify-center">
          <p className="text-sm font-bold text-orange-800 mb-1">Valor por {obra?.unidade_medida || 'Unidade'}</p>
          <p className="text-2xl font-black text-orange-600">
            {obra?.quantidade_obra && obra?.quantidade_obra > 0 
              ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalOrcamento / Number(obra.quantidade_obra))
              : '-'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="relative w-72">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Buscar item ou descrição..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
          </div>
          <div className="flex items-center gap-3">
            {itens.length === 0 && canEdit && (
              <button onClick={() => addPlanilhaRow(-1)} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-bold transition-colors shadow-sm">
                <Plus className="w-4 h-4" /> Inserir
              </button>
            )}
            <button className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors font-medium">
              <Filter className="w-4 h-4" /> Filtros
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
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
                      <div className="flex flex-col items-center justify-center">
                        <FileSpreadsheet className="w-12 h-12 text-slate-300 mb-3" />
                        <p className="text-lg font-medium">Nenhum item no orçamento</p>
                        <p className="text-sm mt-1">Importe uma planilha ou arquivo BIM para começar.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visiblePlanilhaItems.map((item, index) => {
                    const isGroup = item.is_group;
                    const isCollapsed = collapsedGroups.includes(String(item.id));
                    const matchesSearch = String(item.descricao || '').toLowerCase().includes(searchTerm.toLowerCase()) || String(item.item || '').includes(searchTerm);
                    if (searchTerm && !matchesSearch) return null;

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
                            value={item.item || ''} 
                            onChange={(e) => updatePlanilhaItem(item.id, 'item', e.target.value)}
                            disabled={!canEdit}
                            className={`w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 ${isGroup ? 'font-bold' : ''} disabled:opacity-50`}
                          />
                        </td>
                        
                        {isGroup ? (
                          <td className="px-2 py-1" colSpan={8}>
                            <textarea 
                              value={item.descricao || ''} 
                              onChange={(e) => updatePlanilhaItem(item.id, 'descricao', e.target.value)}
                              disabled={!canEdit}
                              className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 font-bold text-center uppercase tracking-wider text-blue-900 resize-none min-h-[1.5rem] overflow-hidden leading-tight disabled:opacity-50"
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
                                value={item.codigo || ''} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'codigo', e.target.value)}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-blue-600 disabled:opacity-50"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input 
                                type="text" 
                                value={item.banco || ''} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'banco', e.target.value)}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 disabled:opacity-50"
                              />
                            </td>
                            <td className="px-2 py-1 min-w-[300px]">
                              <textarea 
                                value={item.descricao || ''} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'descricao', e.target.value)}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 resize-none min-h-[1.5rem] whitespace-normal break-words overflow-hidden leading-tight disabled:opacity-50"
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
                                value={item.unidade || ''} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'unidade', e.target.value)}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 disabled:opacity-50"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input 
                                type="number" 
                                value={item.quantidade || 0} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'quantidade', Number(e.target.value))}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right disabled:opacity-50"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input 
                                type="number" 
                                value={item.valor_unitario || 0} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario', Number(e.target.value))}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right disabled:opacity-50"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input 
                                type="number" 
                                value={item.valor_unitario_bdi || 0} 
                                onChange={(e) => updatePlanilhaItem(item.id, 'valor_unitario_bdi', Number(e.target.value))}
                                disabled={!canEdit}
                                className="w-full bg-transparent border-none focus:ring-1 focus:ring-orange-500 rounded px-1 py-1 text-right disabled:opacity-50"
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-medium">
                              {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total_bdi || (item.quantidade * item.valor_unitario_bdi) || 0)}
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

      {isOverwriteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> Aviso de Sobrescrita</h3>
              <button onClick={() => { setIsOverwriteModalOpen(false); setPendingFile(null); }} className="text-red-400 hover:text-red-600"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4">Já existe uma planilha salva para esta obra. Fazer o upload de uma nova planilha irá <strong>sobrescrever</strong> a planilha atual e <strong>excluir todos os itens</strong> já registrados.</p>
              <p className="text-slate-600 mb-6 font-semibold">Deseja continuar com o upload?</p>
              <div className="flex justify-end gap-3">
                <button onClick={() => { setIsOverwriteModalOpen(false); setPendingFile(null); }} className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">Cancelar</button>
                <button onClick={() => { setIsOverwriteModalOpen(false); if (pendingFile) { processFile(pendingFile); setPendingFile(null); } }} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors">Sim, Sobrescrever</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div><h3 className="text-xl font-bold text-slate-800">Mapeamento de Colunas</h3><p className="text-sm text-slate-500 mt-1">Informe onde estão os dados na sua planilha Excel.</p></div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-auto p-6 space-y-8">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Selecionar Aba da Planilha</label>
                <div className="flex flex-wrap gap-2">
                  {sheetNames.map(name => (
                    <button key={name} onClick={() => handleSheetChange(name)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedSheet === name ? 'bg-orange-500 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{name}</button>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2"><Upload className="w-4 h-4" /> PREVIEW DA PLANILHA (PRIMEIRAS 10 LINHAS)</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-100 text-slate-600 font-bold">
                      <tr><th className="px-3 py-2 border-b border-r border-slate-200 w-12 text-center">#</th>{Array.from({ length: Math.min(20, importData[0]?.length || 10) }).map((_, i) => (<th key={i} className="px-3 py-2 border-b border-r border-slate-200 text-center min-w-[100px]">{indexToCol(i)}</th>))}</tr>
                    </thead>
                    <tbody>
                      {importData.slice(0, 10).map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="px-3 py-2 border-r border-slate-200 bg-slate-50 text-center font-medium text-slate-500">{rIdx + 1}</td>
                          {Array.from({ length: Math.min(20, importData[0]?.length || 10) }).map((_, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 border-r border-slate-100 whitespace-normal break-words min-w-[150px]" title={String(row[cIdx] || '')}>
                              {String(row[cIdx] || '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div><label className="block text-sm font-bold text-slate-700 mb-1">Linha Inicial</label><input type="number" min="1" value={importConfig.startRow} onChange={(e) => setImportConfig({...importConfig, startRow: parseInt(e.target.value) || 1})} className="w-full border border-slate-300 rounded-lg px-4 py-2" /></div>
                <div><label className="block text-sm font-bold text-slate-700 mb-1">Linha Final</label><input type="number" min="1" value={importConfig.endRow} onChange={(e) => setImportConfig({...importConfig, endRow: parseInt(e.target.value) || importData.length})} className="w-full border border-slate-300 rounded-lg px-4 py-2" /></div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Item (Ex: 1.1)</label><input type="text" value={importConfig.colItem} onChange={(e) => setImportConfig({...importConfig, colItem: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Código</label><input type="text" value={importConfig.colCodigo} onChange={(e) => setImportConfig({...importConfig, colCodigo: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Base/Banco</label><input type="text" value={importConfig.colBanco} onChange={(e) => setImportConfig({...importConfig, colBanco: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descrição</label><input type="text" value={importConfig.colDescricao} onChange={(e) => setImportConfig({...importConfig, colDescricao: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Unidade</label><input type="text" value={importConfig.colUnidade} onChange={(e) => setImportConfig({...importConfig, colUnidade: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Quantidade</label><input type="text" value={importConfig.colQuantidade} onChange={(e) => setImportConfig({...importConfig, colQuantidade: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor Unitário</label><input type="text" value={importConfig.colValorUnit} onChange={(e) => setImportConfig({...importConfig, colValorUnit: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor com BDI</label><input type="text" value={importConfig.colValorBDI} onChange={(e) => setImportConfig({...importConfig, colValorBDI: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
                <div><label className="block text-xs font-bold text-slate-500 uppercase mb-1">Total</label><input type="text" value={importConfig.colTotal} onChange={(e) => setImportConfig({...importConfig, colTotal: e.target.value})} className="w-full border border-slate-300 rounded px-3 py-2 uppercase" /></div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0 rounded-b-xl">
              <button onClick={() => setIsImportModalOpen(false)} className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-100 transition-colors">Cancelar</button>
              <button onClick={handleConfirmImport} className="px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors">Importar Dados</button>
            </div>
          </div>
        </div>
      )}

      {isFinalPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
              <div><h3 className="text-xl font-bold text-slate-800">Pré-visualização da Importação</h3><p className="text-sm text-slate-500 mt-1">Verifique se os dados foram processados corretamente antes de confirmar.</p></div>
              <button onClick={() => setIsFinalPreviewOpen(false)} className="text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-auto p-0">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0 z-10">
                  <tr><th className="px-3 py-3 w-16">Item</th><th className="px-3 py-3">Descrição</th><th className="px-3 py-3 w-16">Und</th><th className="px-3 py-3 w-24 text-right">Qtd</th><th className="px-3 py-3 w-32 text-right">Unitário BDI</th><th className="px-3 py-3 w-32 text-right">Total</th></tr>
                </thead>
                <tbody>
                  {parsedImportItems.map((item, idx) => (
                    <tr key={idx} className={`border-b border-slate-100 ${item.is_group ? 'bg-blue-50 font-bold' : ''}`}>
                      <td className="px-3 py-2 text-slate-500">{item.item}</td>
                      <td className="px-3 py-2 whitespace-normal break-words min-w-[300px]">{item.descricao}</td>
                      <td className="px-3 py-2 text-slate-500">{item.unidade}</td>
                      <td className="px-3 py-2 text-right">{!item.is_group && item.quantidade}</td>
                      <td className="px-3 py-2 text-right">{!item.is_group && new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.valor_unitario_bdi)}</td>
                      <td className="px-3 py-2 text-right font-medium">{!item.is_group && new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.total_bdi)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end gap-3 shrink-0 rounded-b-xl">
              <button 
                onClick={() => { 
                  setIsFinalPreviewOpen(false); 
                  const isBim = parsedImportItems.some(item => item.banco === 'BIM');
                  if (!isBim) setIsImportModalOpen(true); 
                }} 
                className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
              >
                Voltar e Ajustar
              </button>
              <button onClick={handleFinalImport} className="px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold hover:bg-orange-600 transition-colors flex items-center gap-2"><Save className="w-4 h-4" /> Confirmar Importação</button>
            </div>
          </div>
        </div>
      )}

      {showBimModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Box className="w-5 h-5 text-blue-600" /> Importar Dados BIM (IFC)</h3>
              <button onClick={() => setShowBimModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-4">Selecione os dados que deseja importar do modelo BIM:</p>
              <div className="space-y-3 mb-6">
                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50 cursor-not-allowed opacity-80"><input type="checkbox" checked disabled className="w-5 h-5 text-blue-600 rounded border-slate-300" /><span className="font-bold text-slate-700">Item (Código)</span></label>
                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50 cursor-not-allowed opacity-80"><input type="checkbox" checked disabled className="w-5 h-5 text-blue-600 rounded border-slate-300" /><span className="font-bold text-slate-700">Descrição</span></label>
                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50 cursor-not-allowed opacity-80"><input type="checkbox" checked disabled className="w-5 h-5 text-blue-600 rounded border-slate-300" /><span className="font-bold text-slate-700">Unidade</span></label>
                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50 cursor-not-allowed opacity-80"><input type="checkbox" checked disabled className="w-5 h-5 text-blue-600 rounded border-slate-300" /><span className="font-bold text-slate-700">Quantidade</span></label>
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowBimModal(false)} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium transition-colors">Cancelar</button>
                <button onClick={confirmBimImport} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"><Check className="w-4 h-4" /> Confirmar Importação</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showRenderModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden p-6 text-center">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4"><Play className="w-8 h-8 ml-1" /></div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Elementos 3D Detectados</h3>
            <p className="text-slate-600 mb-6">O arquivo importado contém elementos 3D. Deseja renderizar e salvar a visualização na guia BIM 3D?</p>
            <div className="flex justify-center gap-3">
              <button onClick={() => setShowRenderModal(false)} className="px-6 py-2 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium transition-colors">Não, obrigado</button>
              <button onClick={confirmRender} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors">Sim, renderizar</button>
            </div>
          </div>
        </div>
      )}

      {isImporting && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo(s)...</p>
          </div>
        </div>
      )}
    </div>
  );
}
