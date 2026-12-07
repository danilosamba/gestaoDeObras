import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Printer, RefreshCw, X, Save, TrendingUp, TrendingDown, CheckCircle, Calendar, FileText, Copy, Upload, Eye, Download, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { CategorySelect } from '../components/CategorySelect';
import { usePermissions } from '../hooks/usePermissions';

export default function Financeiro() {
  const { getPermission } = usePermissions();
  const canEdit = getPermission('Financeiro') === 'Total';

  const [titulos, setTitulos] = useState<any[]>([]);
  const [contas, setContas] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [tipo, setTipo] = useState('pagar');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [obraFilter, setObraFilter] = useState('todas');
  const [periodFilter, setPeriodFilter] = useState('todos');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [confirmPagoModal, setConfirmPagoModal] = useState<{ open: boolean, titulo: any }>({ open: false, titulo: null });
  const [tituloToDelete, setTituloToDelete] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalTab, setModalTab] = useState('gerais');
  const [showAutoUpdateSidebar, setShowAutoUpdateSidebar] = useState(false);
  const hasAutoUpdated = useRef(false);
  
  const [formData, setFormData] = useState({
    descricao: '',
    pessoa: '',
    vencimento: '',
    valor_original: 0,
    juros_percentual: 0,
    multa_percentual: 0,
    tipo_multa: 'VALOR FIXO (R$)',
    tipo_juros: 'AO MÊS',
    codigo_barras: '',
    status: 'Pendente',
    tipo: 'pagar',
    conta_id: '',
    obra_id: '',
    categoria: '',
    recorrencia: 'unica', // unica, recorrente, parcelada
    parcelas: 1,
    anexos: [] as { id: string, name: string, type: string, data: string }[]
  });

  const [empresa, setEmpresa] = useState<any>({});

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const [resTitulos, resContas, resEmpresa, resObras] = await Promise.all([
        fetch(`/api/financeiro`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`/api/contas-bancarias`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`/api/configuracao`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`/api/obras`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (resTitulos.ok) {
        setTitulos(await resTitulos.json());
      }
      if (resContas.ok) {
        setContas(await resContas.json());
      }
      if (resEmpresa.ok) {
        const config = await resEmpresa.json();
        setEmpresa(config.empresa || {});
      }
      if (resObras.ok) {
        setObras(await resObras.json());
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleConfirmPago = async () => {
    if (!confirmPagoModal.titulo) return;
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const titulo = confirmPagoModal.titulo;

      // Calculate the final values before saving as paid
      const calc = calculateAtualizado(titulo);
      
      const payload = {
        ...titulo,
        status: 'Pago',
        valor_atualizado: calc.valor_atualizado,
        juros_valor: calc.juros_valor,
        multa_valor: calc.multa_valor,
        data_pagamento: new Date().toISOString()
      };

      const res = await fetch(`/api/financeiro/${titulo.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        toast.success('Pagamento confirmado com sucesso!');
        setConfirmPagoModal({ open: false, titulo: null });
        await fetchData();
      } else {
        toast.error('Erro ao confirmar pagamento');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao processar pagamento');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (titulo?: any) => {
    setModalTab('gerais');
    if (titulo) {
      setEditingId(titulo.id);
      setFormData({
        descricao: titulo.descricao || '',
        pessoa: titulo.pessoa || '',
        vencimento: titulo.vencimento || '',
        valor_original: titulo.valor_original || 0,
        juros_percentual: titulo.juros_percentual || 0,
        multa_percentual: titulo.multa_percentual || 0,
        tipo_multa: titulo.tipo_multa || 'VALOR FIXO (R$)',
        tipo_juros: titulo.tipo_juros || 'AO MÊS',
        codigo_barras: titulo.codigo_barras || '',
        status: titulo.status || 'Pendente',
        tipo: titulo.tipo || tipo,
        conta_id: titulo.conta_id || '',
        obra_id: titulo.obra_id || '',
        categoria: titulo.categoria || '',
        recorrencia: titulo.recorrencia || 'unica',
        parcelas: titulo.parcelas || 1,
        anexos: titulo.anexos || []
      });
    } else {
      setEditingId(null);
      setFormData({
        descricao: '',
        pessoa: '',
        vencimento: '',
        valor_original: 0,
        juros_percentual: 0,
        multa_percentual: 0,
        tipo_multa: 'VALOR FIXO (R$)',
        tipo_juros: 'AO MÊS',
        codigo_barras: '',
        status: 'Pendente',
        tipo: tipo,
        conta_id: '',
        obra_id: '',
        categoria: '',
        recorrencia: 'unica',
        parcelas: 1,
        anexos: []
      });
    }
    setIsModalOpen(true);
  };

  const calculateAtualizado = (titulo: any) => {
    let juros_valor = 0;
    let multa_valor = 0;
    const valor_original = Number(titulo.valor_original || 0);
    
    if (!titulo.vencimento) return { juros_valor: 0, multa_valor: 0, valor_atualizado: valor_original };

    const [year, month, day] = titulo.vencimento.split('T')[0].split('-');
    const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const statusLower = (titulo.status || '').toLowerCase();
    const isOverdue = statusLower === 'atrasado' || (statusLower === 'pendente' && vencimentoDate < today);
    
    if (isOverdue) {
      const diffTime = today.getTime() - vencimentoDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 0) {
        // Multa
        if (titulo.tipo_multa === 'PORCENTAGEM (%)') {
          multa_valor = valor_original * (Number(titulo.multa_percentual || 0) / 100);
        } else {
          multa_valor = Number(titulo.multa_percentual || 0);
        }

        // Juros
        if (titulo.tipo_juros === 'AO DIA') {
          juros_valor = valor_original * (Number(titulo.juros_percentual || 0) / 100) * diffDays;
        } else {
          juros_valor = valor_original * (Number(titulo.juros_percentual || 0) / 100) * (diffDays / 30);
        }
      }
    }
    
    return {
      juros_valor,
      multa_valor,
      valor_atualizado: valor_original + juros_valor + multa_valor
    };
  };

  const handleAtualizarTitulos = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      let updatedCount = 0;
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const titulosAtrasados = titulos.filter(t => {
        if ((t.status || '').toLowerCase() === 'pago') return false;
        if (!t.vencimento) return false;
        const [year, month, day] = t.vencimento.split('T')[0].split('-');
        const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
        return vencimentoDate < today;
      });
      
      if (titulosAtrasados.length === 0) {
        toast.success('Nenhum título em atraso para atualizar.');
        setLoading(false);
        return;
      }

      for (const titulo of titulosAtrasados) {
        const calc = calculateAtualizado(titulo);
        const newStatus = 'Atrasado';
        
        await fetch(`/api/financeiro/${titulo.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            ...titulo,
            status: newStatus,
            juros_valor: calc.juros_valor,
            multa_valor: calc.multa_valor,
            valor_atualizado: calc.valor_atualizado
          })
        });
        updatedCount++;
      }
      
      toast.success(`${updatedCount} títulos em atraso atualizados!`);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao atualizar títulos');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (titulos.length > 0 && !hasAutoUpdated.current) {
      hasAutoUpdated.current = true;
      
      const checkAndAutoUpdate = async () => {
        const token = localStorage.getItem('token');
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const titulosToUpdate = titulos.filter(t => {
          if ((t.status || '').toLowerCase() === 'pago') return false;
          if (!t.vencimento) return false;
          
          const [year, month, day] = t.vencimento.split('T')[0].split('-');
          const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
          
          const isOverdue = vencimentoDate < today;
          if (!isOverdue) return false;

          const calc = calculateAtualizado({...t, status: 'Atrasado'});
          const isStatusDifferent = (t.status || '').toLowerCase() !== 'atrasado';
          const isValueDifferent = Math.abs(Number(t.valor_atualizado || t.valor_original) - calc.valor_atualizado) > 0.01;

          return isStatusDifferent || isValueDifferent;
        });

        if (titulosToUpdate.length > 0) {
          try {
            for (const titulo of titulosToUpdate) {
              const calc = calculateAtualizado({...titulo, status: 'Atrasado'});
              await fetch(`/api/financeiro/${titulo.id}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                  ...titulo,
                  status: 'Atrasado',
                  juros_valor: calc.juros_valor,
                  multa_valor: calc.multa_valor,
                  valor_atualizado: calc.valor_atualizado
                })
              });
            }
            setShowAutoUpdateSidebar(true);
            setTimeout(() => setShowAutoUpdateSidebar(false), 8000);
            fetchData();
          } catch (err) {
            console.error('Erro na atualização automática:', err);
          }
        }
      };

      checkAndAutoUpdate();
    }
  }, [titulos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (!editingId && formData.recorrencia !== 'unica') {
        // Handle multiple creations
        const payloads = [];
        const baseDate = new Date(formData.vencimento + 'T12:00:00');
        
        if (formData.recorrencia === 'parcelada') {
          const parcelas = Number(formData.parcelas) || 1;
          const valorParcela = formData.valor_original / parcelas;
          
          for (let i = 0; i < parcelas; i++) {
            const date = new Date(baseDate);
            date.setMonth(date.getMonth() + i);
            
            const payload = {
              ...formData,
              descricao: `${formData.descricao} (PARC ${String(i + 1).padStart(3, '0')}/${String(parcelas).padStart(3, '0')})`,
              valor_original: valorParcela,
              vencimento: date.toISOString().split('T')[0],
              recorrencia: 'unica', // Save as unique to avoid issues later
              parcelas: 1
            };
            
            const [year, month, day] = payload.vencimento.split('-');
            const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
            const isOverdue = (payload.status || '').toLowerCase() !== 'pago' && vencimentoDate < today;
            payload.status = isOverdue ? 'Atrasado' : payload.status;

            const calc = calculateAtualizado(payload);
            payloads.push({ ...payload, juros_valor: calc.juros_valor, multa_valor: calc.multa_valor, valor_atualizado: calc.valor_atualizado });
          }
        } else if (formData.recorrencia === 'recorrente') {
          const currentYear = baseDate.getFullYear();
          let currentMonth = baseDate.getMonth();
          const totalMonths = 12 - currentMonth;
          let i = 1;
          
          while (currentMonth < 12) {
            const date = new Date(baseDate);
            date.setMonth(currentMonth);
            
            const payload = {
              ...formData,
              descricao: `${formData.descricao} (PARC ${String(i).padStart(3, '0')}/${String(totalMonths).padStart(3, '0')})`,
              vencimento: date.toISOString().split('T')[0],
              recorrencia: 'unica',
              parcelas: 1
            };
            
            const [year, month, day] = payload.vencimento.split('-');
            const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
            const isOverdue = (payload.status || '').toLowerCase() !== 'pago' && vencimentoDate < today;
            payload.status = isOverdue ? 'Atrasado' : payload.status;

            const calc = calculateAtualizado(payload);
            payloads.push({ ...payload, juros_valor: calc.juros_valor, multa_valor: calc.multa_valor, valor_atualizado: calc.valor_atualizado });
            
            currentMonth++;
            i++;
          }
        }

        // Send all payloads
        await Promise.all(payloads.map(payload => 
          fetch('/api/financeiro', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          })
        ));

        setIsModalOpen(false);
        toast.success('Títulos cadastrados com sucesso!');
        fetchData();
        return;
      }

      // Single creation or update
      const url = editingId ? `/api/financeiro/${editingId}` : '/api/financeiro';
      const method = editingId ? 'PUT' : 'POST';

      const [year, month, day] = formData.vencimento.split('T')[0].split('-');
      const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
      const isOverdue = (formData.status || '').toLowerCase() !== 'pago' && vencimentoDate < today;
      const finalStatus = isOverdue ? 'Atrasado' : formData.status;
      
      const payloadToCalc = { ...formData, status: finalStatus };
      const calc = calculateAtualizado(payloadToCalc);
      
      const payload = {
        ...payloadToCalc,
        juros_valor: calc.juros_valor,
        multa_valor: calc.multa_valor,
        valor_atualizado: calc.valor_atualizado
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
        setIsModalOpen(false);
        toast.success(editingId ? 'Título atualizado com sucesso!' : 'Título cadastrado com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao salvar título');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar título');
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!tituloToDelete) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/financeiro/${tituloToDelete}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Título excluído com sucesso!');
        fetchData();
      } else {
        toast.error('Erro ao excluir título');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir título');
    } finally {
      setIsDeleteModalOpen(false);
      setTituloToDelete(null);
    }
  };

  const handleDelete = (id: number) => {
    setTituloToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handlePrint = () => {
    window.open('/financeiro-print', '_blank');
  };

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const value = e.target.value.replace(/\D/g, '');
    const numericValue = parseFloat(value) / 100;
    setFormData({ ...formData, [field]: numericValue });
  };

  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setIsUploading(true);

    const newAnexos = await Promise.all(
      Array.from(files).map((file: File) => {
        return new Promise<any>((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            if (event.target?.result) {
              const result = event.target.result as string;
              
              if (file.type.startsWith('image/')) {
                const img = new Image();
                img.onload = () => {
                  const canvas = document.createElement('canvas');
                  const MAX_WIDTH = 800;
                  const MAX_HEIGHT = 800;
                  let width = img.width;
                  let height = img.height;

                  if (width > height) {
                    if (width > MAX_WIDTH) {
                      height *= MAX_WIDTH / width;
                      width = MAX_WIDTH;
                    }
                  } else {
                    if (height > MAX_HEIGHT) {
                      width *= MAX_HEIGHT / height;
                      height = MAX_HEIGHT;
                    }
                  }

                  canvas.width = width;
                  canvas.height = height;
                  const ctx = canvas.getContext('2d');
                  ctx?.drawImage(img, 0, 0, width, height);
                  
                  const compressedData = canvas.toDataURL('image/jpeg', 0.6);
                  
                  resolve({
                    id: Math.random().toString(36).substring(7),
                    name: file.name,
                    type: file.type,
                    data: compressedData
                  });
                };
                img.src = result;
              } else {
                // PDFs or other files
                if (result.length > 2000000) { // ~1.5MB limit for non-images
                  toast.error(`O arquivo ${file.name} é muito grande. Limite de 1.5MB.`);
                  resolve(null);
                  return;
                }
                resolve({
                  id: Math.random().toString(36).substring(7),
                  name: file.name,
                  type: file.type,
                  data: result
                });
              }
            } else {
              resolve(null);
            }
          };
          reader.readAsDataURL(file);
        });
      })
    );

    const validAnexos = newAnexos.filter(a => a !== null);

    if (validAnexos.length > 0) {
      setFormData(prev => ({
        ...prev,
        anexos: [...(prev.anexos || []), ...validAnexos]
      }));
    }

    setIsUploading(false);
  };

  const handleRemoveFile = (id: string) => {
    setFormData(prev => ({
      ...prev,
      anexos: prev.anexos.filter(a => a.id !== id)
    }));
  };

  const handleViewFile = (anexo: any) => {
    const newWindow = window.open();
    if (newWindow) {
      if (anexo.type.startsWith('image/')) {
        newWindow.document.write(`<img src="${anexo.data}" style="max-width: 100%; height: auto;" />`);
      } else if (anexo.type === 'application/pdf') {
        newWindow.document.write(`<iframe src="${anexo.data}" style="width: 100%; height: 100vh; border: none;"></iframe>`);
      } else {
        toast.error('Formato não suportado para visualização.');
      }
    }
  };

  const handleDownloadFile = (anexo: any) => {
    const link = document.createElement('a');
    link.href = anexo.data;
    link.download = anexo.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyBarcode = () => {
    if (formData.codigo_barras) {
      navigator.clipboard.writeText(formData.codigo_barras);
      toast.success('Código de barras copiado!');
    }
  };

  const parseCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  // Filtered lists
  const filteredTitulos = titulos.filter(t => {
    if (t.tipo !== tipo) return false;
    
    if (statusFilter !== 'todos' && t.status.toLowerCase() !== statusFilter.toLowerCase()) return false;

    if (obraFilter !== 'todas') {
      if (obraFilter === 'geral') {
        if (t.obra_id) return false;
      } else if (Number(t.obra_id) !== Number(obraFilter)) {
        return false;
      }
    }
    
    const vencimentoDate = new Date(t.vencimento);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (periodFilter === 'dia') {
      return vencimentoDate.toDateString() === today.toDateString();
    }
    
    if (periodFilter === 'semana') {
      const first = today.getDate() - today.getDay();
      const last = first + 6;
      const firstDay = new Date(today.setDate(first));
      const lastDay = new Date(today.setDate(last));
      return vencimentoDate >= firstDay && vencimentoDate <= lastDay;
    }
    
    if (periodFilter === 'mes') {
      return vencimentoDate.getMonth() === today.getMonth() && vencimentoDate.getFullYear() === today.getFullYear();
    }
    
    if (periodFilter === 'entre_datas') {
      if (!dateRange.start || !dateRange.end) return true;
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);
      return vencimentoDate >= start && vencimentoDate <= end;
    }
    
    return true;
  });
  
  // Calculations
  const calcTotals = (type: string) => {
    const typeTitulos = titulos.filter(t => {
      if (t.tipo !== type) return false;
      if (obraFilter !== 'todas') {
        if (obraFilter === 'geral') {
          if (t.obra_id) return false;
        } else if (Number(t.obra_id) !== Number(obraFilter)) {
          return false;
        }
      }
      return true;
    });
    const original = typeTitulos.reduce((acc, t) => acc + Number(t.valor_original || 0), 0);
    const pago = typeTitulos.filter(t => (t.status || '').toLowerCase() === 'pago').reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
    const pendente = typeTitulos.filter(t => (t.status || '').toLowerCase() !== 'pago').reduce((acc, t) => {
      let displayTotal = Number(t.valor_atualizado || t.valor_original || 0);
      if (t.vencimento) {
        const [year, month, day] = t.vencimento.split('T')[0].split('-');
        const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (vencimentoDate < today) {
          const calc = calculateAtualizado({...t, status: 'Atrasado'});
          displayTotal = calc.valor_atualizado;
        }
      }
      return acc + displayTotal;
    }, 0);
    const previsto = pago + pendente;
    return { original, pago, pendente, previsto };
  };

  const totaisPagar = calcTotals('pagar');
  const totaisReceber = calcTotals('receber');

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

  return (
    <div className="p-4 sm:p-8 flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div className="flex items-center gap-3">
          <span className="text-2xl sm:text-3xl text-blue-600 font-bold">$</span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800 uppercase tracking-wide">Financeiro</h2>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {canEdit && (
            <>
              <button 
                onClick={() => handleOpenModal()}
                className="flex-1 sm:flex-none justify-center bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs sm:text-sm font-bold hover:bg-blue-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">NOVO LANÇAMENTO</span>
                <span className="sm:hidden">NOVO</span>
              </button>
              <button 
                onClick={handleAtualizarTitulos}
                className="flex-1 sm:flex-none justify-center bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs sm:text-sm font-bold hover:bg-orange-600 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span className="hidden sm:inline">ATUALIZAR TÍTULOS</span>
                <span className="sm:hidden">ATUALIZAR</span>
              </button>
            </>
          )}
          <button 
            onClick={handlePrint}
            className="flex-1 sm:flex-none justify-center bg-slate-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs sm:text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">IMPRIMIR</span>
            <span className="sm:hidden">IMPRIMIR</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-2">
        {/* Contas a Pagar Card */}
        <div className="bg-white rounded-xl border-l-4 border-l-red-500 shadow-sm p-4 sm:p-6 relative">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <div className="flex items-center gap-2 text-red-500 font-bold text-sm sm:text-base">
              <TrendingDown className="w-5 h-5" />
              CONTAS A PAGAR
            </div>
            <span className="bg-red-50 text-red-500 text-[10px] sm:text-xs font-bold px-2 py-1 rounded">GERAL</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-slate-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-slate-400 mb-1">ORIGINAL</p>
              <p className="text-base sm:text-xl font-bold text-slate-700 truncate" title={formatCurrency(totaisPagar.original)}>{formatCurrency(totaisPagar.original)}</p>
            </div>
            <div className="bg-red-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-red-400 mb-1">PAGO</p>
              <p className="text-base sm:text-xl font-bold text-red-600 truncate" title={formatCurrency(totaisPagar.pago)}>{formatCurrency(totaisPagar.pago)}</p>
            </div>
            <div className="bg-orange-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-orange-400 mb-1">PENDENTE</p>
              <p className="text-base sm:text-xl font-bold text-orange-600 truncate" title={formatCurrency(totaisPagar.pendente)}>{formatCurrency(totaisPagar.pendente)}</p>
            </div>
            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-blue-400 mb-1">TOTAL PREVISTO</p>
              <p className="text-base sm:text-xl font-bold text-blue-600 truncate" title={formatCurrency(totaisPagar.previsto)}>{formatCurrency(totaisPagar.previsto)}</p>
            </div>
          </div>
        </div>

        {/* Contas a Receber Card */}
        <div className="bg-white rounded-xl border-l-4 border-l-green-500 shadow-sm p-4 sm:p-6 relative">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <div className="flex items-center gap-2 text-green-500 font-bold text-sm sm:text-base">
              <TrendingUp className="w-5 h-5" />
              CONTAS A RECEBER (PROVISÕES)
            </div>
            <span className="bg-green-50 text-green-500 text-[10px] sm:text-xs font-bold px-2 py-1 rounded">GERAL</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-slate-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-slate-400 mb-1">ORIGINAL</p>
              <p className="text-base sm:text-xl font-bold text-slate-700 truncate" title={formatCurrency(totaisReceber.original)}>{formatCurrency(totaisReceber.original)}</p>
            </div>
            <div className="bg-green-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-green-500 mb-1">RECEBIDO</p>
              <p className="text-base sm:text-xl font-bold text-green-600 truncate" title={formatCurrency(totaisReceber.pago)}>{formatCurrency(totaisReceber.pago)}</p>
            </div>
            <div className="bg-orange-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-orange-400 mb-1">A RECEBER</p>
              <p className="text-base sm:text-xl font-bold text-orange-600 truncate" title={formatCurrency(totaisReceber.pendente)}>{formatCurrency(totaisReceber.pendente)}</p>
            </div>
            <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
              <p className="text-[10px] sm:text-xs font-bold text-blue-400 mb-1">TOTAL PREVISTO</p>
              <p className="text-base sm:text-xl font-bold text-blue-600 truncate" title={formatCurrency(totaisReceber.previsto)}>{formatCurrency(totaisReceber.previsto)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-2 sm:mb-4">
        <button 
          onClick={() => setTipo('pagar')}
          className={`flex-1 py-2 sm:py-3 font-bold rounded-lg transition-colors text-sm sm:text-base ${tipo === 'pagar' ? 'bg-white border-2 border-slate-200 text-slate-800 shadow-sm' : 'bg-transparent text-slate-500 hover:bg-white/50'}`}
        >
          CONTAS A PAGAR
        </button>
        <button 
          onClick={() => setTipo('receber')}
          className={`flex-1 py-2 sm:py-3 font-bold rounded-lg transition-colors text-sm sm:text-base ${tipo === 'receber' ? 'bg-green-600 text-white shadow-sm' : 'bg-transparent text-slate-500 hover:bg-white/50'}`}
        >
          CONTAS A RECEBER
        </button>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100 gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-5 h-5 text-slate-400 shrink-0" />
            <select 
              value={obraFilter}
              onChange={e => setObraFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer uppercase text-sm w-full sm:w-auto"
            >
              <option value="todas">TODAS AS OBRAS</option>
              <option value="geral">CUSTO GERAL (SEM OBRA)</option>
              {obras.map(o => (
                <option key={o.id} value={o.id}>{o.nome}</option>
              ))}
            </select>
            <div className="w-px h-4 bg-slate-200 mx-2 hidden sm:block" />
            <select 
              value={periodFilter}
              onChange={e => setPeriodFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer uppercase text-sm w-full sm:w-auto"
            >
              <option value="todos">TODOS OS PERÍODOS</option>
              <option value="dia">DO DIA</option>
              <option value="semana">DA SEMANA</option>
              <option value="mes">DO MÊS</option>
              <option value="entre_datas">ENTRE DATAS</option>
            </select>
          </div>

          {periodFilter === 'entre_datas' && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300 w-full sm:w-auto">
              <input 
                type="date" 
                value={dateRange.start}
                onChange={e => setDateRange({...dateRange, start: e.target.value})}
                className="flex-1 sm:flex-none px-2 py-1 border border-slate-200 rounded text-xs font-bold outline-none focus:ring-1 focus:ring-blue-500"
              />
              <span className="text-slate-400 text-xs font-bold shrink-0">ATÉ</span>
              <input 
                type="date" 
                value={dateRange.end}
                onChange={e => setDateRange({...dateRange, end: e.target.value})}
                className="flex-1 sm:flex-none px-2 py-1 border border-slate-200 rounded text-xs font-bold outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>
        
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          {['TODOS', 'PENDENTE', 'PAGO', 'ATRASADO'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status.toLowerCase())}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-1.5 text-[10px] sm:text-xs font-bold rounded border ${
                statusFilter === status.toLowerCase() 
                  ? 'bg-slate-800 text-white border-slate-800' 
                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">DESCRIÇÃO</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">{tipo === 'pagar' ? 'RECEBEDOR' : 'PAGADOR'}</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">VENCIMENTO</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">VALOR ORIGINAL</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">JUROS/MULTA</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">TOTAL ATUALIZADO</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">STATUS</th>
              <th className="px-2 sm:px-3 py-2 sm:py-3 text-right text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">AÇÕES</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-8 text-slate-500 text-sm">Carregando...</td></tr>
            ) : filteredTitulos.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-8 text-slate-500 text-sm">Nenhum título encontrado.</td></tr>
            ) : (
              filteredTitulos.map((titulo: any) => {
                let displayStatus = titulo.status || 'Pendente';
                let displayJuros = Number(titulo.juros_valor || 0);
                let displayMulta = Number(titulo.multa_valor || 0);
                let displayTotal = Number(titulo.valor_atualizado || titulo.valor_original || 0);
                
                if (displayStatus.toLowerCase() !== 'pago' && titulo.vencimento) {
                  const [year, month, day] = titulo.vencimento.split('T')[0].split('-');
                  const vencimentoDate = new Date(Number(year), Number(month) - 1, Number(day));
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  
                  if (vencimentoDate < today) {
                    displayStatus = 'Atrasado';
                    const calc = calculateAtualizado({...titulo, status: 'Atrasado'});
                    displayJuros = calc.juros_valor;
                    displayMulta = calc.multa_valor;
                    displayTotal = calc.valor_atualizado;
                  }
                }

                const isAtrasado = displayStatus.toLowerCase() === 'atrasado';
                const isPago = displayStatus.toLowerCase() === 'pago';
                
                return (
                  <tr key={titulo.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm font-bold text-slate-800">
                      <div className="flex flex-col gap-1">
                        <span className="break-words whitespace-normal">{titulo.descricao}</span>
                        {titulo.obra_nome && (
                          <span className="text-[9px] sm:text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded w-fit break-words whitespace-normal">
                            {titulo.obra_nome}
                          </span>
                        )}
                        {titulo.categoria && (
                          <span className="text-[9px] sm:text-[10px] text-slate-500 break-words whitespace-normal">
                            {titulo.categoria}
                          </span>
                        )}
                        {titulo.anexos && titulo.anexos.length > 0 && (
                          <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-slate-500 font-medium mt-1">
                            <FileText className="w-3 h-3" />
                            {titulo.anexos.length} anexo(s)
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm text-slate-600 break-words whitespace-normal">{titulo.pessoa}</td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap text-xs sm:text-sm text-slate-600">
                      {titulo.vencimento ? new Date(titulo.vencimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'}) : '-'}
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap text-xs sm:text-sm font-mono text-slate-600">
                      {formatCurrency(titulo.valor_original)}
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap text-[10px] sm:text-xs">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between gap-2 sm:gap-4">
                          <span className="text-slate-400">Juros:</span>
                          <span className="font-mono">{titulo.juros_percentual || 0}% a.m.</span>
                        </div>
                        <div className="flex justify-between gap-2 sm:gap-4">
                          <span className="text-slate-400">Multa:</span>
                          <span className="font-mono">{titulo.multa_percentual || 0}%</span>
                        </div>
                        {(displayJuros > 0 || displayMulta > 0) && (
                          <div className="text-right text-red-500 font-bold mt-1 text-[10px] sm:text-xs">
                            +{formatCurrency(displayJuros + displayMulta)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap">
                      <div className="flex flex-col items-start">
                        <span className={`text-xs sm:text-sm font-bold ${isAtrasado ? 'text-red-600' : 'text-slate-800'}`}>
                          {formatCurrency(displayTotal)}
                        </span>
                        {(displayJuros > 0 || displayMulta > 0) && (
                          <span className="text-[9px] sm:text-[10px] font-bold bg-red-50 text-red-500 px-1.5 py-0.5 rounded mt-1">INCL. ENCARGOS</span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap">
                      <span className={`px-2 py-1 text-[9px] sm:text-[10px] font-bold rounded uppercase tracking-wider ${
                        isPago ? 'bg-green-100 text-green-700' :
                        isAtrasado ? 'bg-red-100 text-red-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {displayStatus}
                      </span>
                    </td>
                    <td className="px-2 sm:px-3 py-2 sm:py-3 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                      <div className="flex justify-end gap-1 sm:gap-2 text-slate-400">
                        {titulo.anexos && titulo.anexos.length > 0 && (
                          <button 
                            onClick={() => handleDownloadFile(titulo.anexos[0])}
                            className="p-1.5 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" 
                            title="Baixar Anexo"
                          >
                            <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                          </button>
                        )}
                        <button 
                          onClick={() => handleOpenModal(titulo)} 
                          className="p-1.5 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" 
                          title={canEdit ? "Editar" : "Visualizar"}
                        >
                          {canEdit ? <Edit className="w-3 h-3 sm:w-4 sm:h-4" /> : <Eye className="w-3 h-3 sm:w-4 sm:h-4" />}
                        </button>
                        {!isPago && canEdit && (
                          <button 
                            onClick={() => setConfirmPagoModal({ open: true, titulo })}
                            className="p-1.5 hover:text-green-600 hover:bg-green-50 rounded transition-colors" title="Marcar como Pago"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        {canEdit && (
                          <button onClick={() => handleDelete(titulo.id)} className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Modal Novo/Editar Título */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden my-auto">
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm sm:text-lg font-bold text-slate-800 uppercase tracking-wide">
                {editingId ? (canEdit ? 'EDITAR LANÇAMENTO' : 'VISUALIZAR LANÇAMENTO') : 'NOVO LANÇAMENTO'} - {formData.tipo === 'pagar' ? 'CONTAS A PAGAR' : 'CONTAS A RECEBER'}
              </h3>
              <div className="flex items-center gap-1 sm:gap-2">
                <button className="p-1.5 sm:p-2 text-slate-400 hover:text-blue-600 transition-colors"><Edit className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 sm:p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            <div className="flex border-b border-slate-100">
              <button 
                onClick={() => setModalTab('gerais')}
                className={`flex-1 py-2 sm:py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${modalTab === 'gerais' ? 'border-blue-500 text-blue-600 bg-blue-50/30' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}
              >
                DADOS GERAIS
              </button>
              <button 
                onClick={() => setModalTab('avancado')}
                className={`flex-1 py-2 sm:py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${modalTab === 'avancado' ? 'border-blue-500 text-blue-600 bg-blue-50/30' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}
              >
                FINANCEIRO AVANÇADO & ANEXOS
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-4 sm:p-6 max-h-[70vh] overflow-y-auto">
              {modalTab === 'gerais' ? (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Descrição *</label>
                    <input 
                      type="text" 
                      placeholder="EX: CONTA DE LUZ"
                      value={formData.descricao}
                      onChange={e => setFormData({...formData, descricao: e.target.value})}
                      required
                      disabled={!canEdit}
                      className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">{formData.tipo === 'pagar' ? 'Fornecedor' : 'Pagador'} *</label>
                      <input 
                        type="text" 
                        value={formData.pessoa}
                        onChange={e => setFormData({...formData, pessoa: e.target.value})}
                        required
                        disabled={!canEdit}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Vencimento *</label>
                      <div className="relative">
                        <input 
                          type="date" 
                          value={formData.vencimento}
                          onChange={e => setFormData({...formData, vencimento: e.target.value})}
                          required
                          disabled={!canEdit}
                          className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Valor Original / Face (R$) *</label>
                    <input 
                      type="text" 
                      value={parseCurrency(formData.valor_original)}
                      onChange={e => handleCurrencyChange(e, 'valor_original')}
                      required
                      disabled={!canEdit}
                      className="w-full px-3 sm:px-4 py-3 sm:py-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-xl sm:text-2xl font-bold text-slate-700 transition-all disabled:opacity-75"
                    />
                    <p className="text-[9px] sm:text-[10px] text-slate-400 mt-1">Digite apenas os números.</p>
                  </div>

                  <div className="bg-blue-50/50 p-3 sm:p-4 rounded-xl border border-blue-100 relative overflow-hidden">
                    <p className="text-[9px] sm:text-[10px] font-bold text-blue-600 mb-2 sm:mb-3 uppercase tracking-widest">Opções de Lançamento</p>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 relative z-10">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'unica'}
                          onChange={() => setFormData({...formData, recorrencia: 'unica'})}
                          disabled={!canEdit}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-xs sm:text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Lançamento Único</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'recorrente'}
                          onChange={() => setFormData({...formData, recorrencia: 'recorrente'})}
                          disabled={!canEdit}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-xs sm:text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Conta Recorrente</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'parcelada'}
                          onChange={() => setFormData({...formData, recorrencia: 'parcelada'})}
                          disabled={!canEdit}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-xs sm:text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Parcelar</span>
                      </label>
                    </div>
                    
                    {formData.recorrencia === 'recorrente' && (
                      <div className="mt-4 p-3 bg-blue-100 text-blue-800 text-[10px] sm:text-xs font-bold rounded-lg border border-blue-200 animate-in fade-in slide-in-from-top-2">
                        Esta opção replica esta conta até o final do ano atual.
                      </div>
                    )}

                    {formData.recorrencia === 'parcelada' && (
                      <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                        <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Quantidade de Parcelas</label>
                        <input 
                          type="number" 
                          min="2"
                          max="120"
                          value={formData.parcelas}
                          onChange={e => setFormData({...formData, parcelas: parseInt(e.target.value) || 1})}
                          className="w-full sm:max-w-[200px] px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
                        />
                        <p className="text-[9px] sm:text-[10px] text-slate-500 mt-1">O valor total será dividido pela quantidade de parcelas.</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Conta (Caixa)</label>
                      <select 
                        value={formData.conta_id}
                        onChange={e => setFormData({...formData, conta_id: e.target.value})}
                        disabled={!canEdit}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="">Selecione uma conta...</option>
                        {contas.map(c => (
                          <option key={c.id} value={c.id}>{c.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Status</label>
                      <select 
                        value={formData.status}
                        onChange={e => setFormData({...formData, status: e.target.value})}
                        disabled={!canEdit}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Pago">Pago</option>
                        <option value="Atrasado">Atrasado</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Obra Vinculada</label>
                      <select 
                        value={formData.obra_id}
                        onChange={e => setFormData({...formData, obra_id: e.target.value})}
                        disabled={!canEdit}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="">Nenhuma (Custo Geral)</option>
                        {obras.map(o => (
                          <option key={o.id} value={o.id}>{o.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Categoria</label>
                      <CategorySelect 
                        value={formData.categoria}
                        onChange={(val) => setFormData({...formData, categoria: val})}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
                  <div className="bg-orange-50/30 p-3 sm:p-4 rounded-xl border border-orange-100">
                    <div className="flex items-center gap-2 text-orange-700 font-bold text-[10px] sm:text-xs mb-3 sm:mb-4 uppercase tracking-wider">
                      <Calendar className="w-4 h-4" />
                      Configuração de Juros e Multa
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-[9px] sm:text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Multa</label>
                        <input 
                          type="number" 
                          value={formData.multa_percentual}
                          onChange={e => setFormData({...formData, multa_percentual: parseFloat(e.target.value) || 0})}
                          disabled={!canEdit}
                          className="w-full px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] sm:text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo Multa</label>
                        <select 
                          value={formData.tipo_multa}
                          onChange={e => setFormData({...formData, tipo_multa: e.target.value})}
                          disabled={!canEdit}
                          className="w-full px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        >
                          <option>VALOR FIXO (R$)</option>
                          <option>PORCENTAGEM (%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] sm:text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Juros (%)</label>
                        <input 
                          type="number" 
                          value={formData.juros_percentual}
                          onChange={e => setFormData({...formData, juros_percentual: parseFloat(e.target.value) || 0})}
                          disabled={!canEdit}
                          className="w-full px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] sm:text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo Juros</label>
                        <select 
                          value={formData.tipo_juros}
                          onChange={e => setFormData({...formData, tipo_juros: e.target.value})}
                          disabled={!canEdit}
                          className="w-full px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm disabled:bg-slate-50 disabled:text-slate-500"
                        >
                          <option>AO MÊS</option>
                          <option>AO DIA</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Linha Digitável / Código de Barras</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        disabled={!canEdit}
                        placeholder="00000.00000 00000.000000..."
                        value={formData.codigo_barras}
                        onChange={e => setFormData({...formData, codigo_barras: e.target.value})}
                        className={`flex-1 px-3 sm:px-4 py-2 sm:py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-xs sm:text-sm ${!canEdit ? 'bg-slate-50 cursor-not-allowed' : ''}`}
                      />
                      <button 
                        type="button" 
                        onClick={handleCopyBarcode}
                        className="p-2 sm:p-3 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition-colors shrink-0"
                        title="Copiar Código de Barras"
                      >
                        <Copy className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] sm:text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Anexos (Boletos / Comprovantes)</label>
                    {canEdit && (
                      <label className="border-2 border-dashed border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col items-center justify-center gap-3 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group mb-4">
                        <input 
                          type="file" 
                          multiple 
                          className="hidden" 
                          onChange={handleFileUpload}
                          accept="image/*,.pdf"
                        />
                        <div className="w-12 h-12 rounded-full bg-white shadow-sm border border-slate-100 flex items-center justify-center text-slate-400 group-hover:text-blue-500 transition-colors">
                          <Upload className="w-6 h-6" />
                        </div>
                        <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Clique para adicionar um novo arquivo</p>
                      </label>
                    )}

                    {formData.anexos && formData.anexos.length > 0 && (
                      <div className="space-y-2">
                        {formData.anexos.map(anexo => (
                          <div key={anexo.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                            <div className="flex items-center gap-3 overflow-hidden">
                              <FileText className="w-5 h-5 text-blue-500 flex-shrink-0" />
                              <span className="text-sm font-medium text-slate-700 truncate">{anexo.name}</span>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button 
                                type="button"
                                onClick={() => handleViewFile(anexo)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Visualizar"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button 
                                type="button"
                                onClick={() => handleDownloadFile(anexo)}
                                className="p-1.5 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded transition-colors"
                                title="Baixar"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              {canEdit && (
                                <button 
                                  type="button"
                                  onClick={() => handleRemoveFile(anexo.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                  title="Excluir"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {(!formData.anexos || formData.anexos.length === 0) && !canEdit && (
                      <div className="text-center py-4 text-slate-500 text-sm">Nenhum anexo disponível.</div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-between items-center gap-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full sm:w-auto px-8 py-3 rounded-lg text-slate-500 font-bold hover:bg-slate-100 transition-colors uppercase tracking-widest text-sm"
                >
                  Cancelar
                </button>
                {canEdit && (
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto px-10 py-3 bg-blue-500 text-white rounded-lg font-bold hover:bg-blue-600 transition-all shadow-md shadow-blue-200 uppercase tracking-widest text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Salvando...
                      </>
                    ) : 'Salvar Registro'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo(s)...</p>
          </div>
        </div>
      )}

      <ConfirmDeleteModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Confirmar Exclusão"
        message="Tem certeza que deseja excluir este título? Esta ação não pode ser desfeita e os anexos vinculados serão perdidos."
      />

      {/* Modal de Confirmação de Pagamento */}
      {confirmPagoModal.open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wide">Confirmar Pagamento</h3>
              <button 
                onClick={() => setConfirmPagoModal({ open: false, titulo: null })}
                className="p-2 text-slate-400 hover:text-red-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-4 bg-green-50 rounded-xl border border-green-100">
                <div className="bg-green-500 p-2 rounded-full text-white">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-green-600 font-medium">Você está marcando como pago:</p>
                  <p className="text-lg font-bold text-green-800 truncate max-w-[250px]" title={confirmPagoModal.titulo?.descricao}>
                    {confirmPagoModal.titulo?.descricao}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm text-slate-500">
                  <span>Valor Original:</span>
                  <span className="font-mono">{formatCurrency(confirmPagoModal.titulo?.valor_original)}</span>
                </div>
                
                {confirmPagoModal.titulo && (
                  <>
                    {calculateAtualizado(confirmPagoModal.titulo).juros_valor > 0 && (
                      <div className="flex justify-between text-sm text-red-500">
                        <span>Juros:</span>
                        <span className="font-mono">+{formatCurrency(calculateAtualizado(confirmPagoModal.titulo).juros_valor)}</span>
                      </div>
                    )}
                    {calculateAtualizado(confirmPagoModal.titulo).multa_valor > 0 && (
                      <div className="flex justify-between text-sm text-red-500">
                        <span>Multa:</span>
                        <span className="font-mono">+{formatCurrency(calculateAtualizado(confirmPagoModal.titulo).multa_valor)}</span>
                      </div>
                    )}
                  </>
                )}

                <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-base font-bold text-slate-800">Total a Pagar:</span>
                  <span className="text-xl font-black text-green-600 font-mono">
                    {formatCurrency(calculateAtualizado(confirmPagoModal.titulo || {}).valor_atualizado)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 italic">
                * O status será alterado para "Pago" e o valor total (incluindo encargos se houver) será registrado.
              </p>
            </div>

            <div className="px-6 py-4 bg-slate-50 flex gap-3">
              <button 
                onClick={() => setConfirmPagoModal({ open: false, titulo: null })}
                className="flex-1 px-4 py-2.5 rounded-lg text-slate-500 font-bold hover:bg-slate-200 transition-colors uppercase tracking-wider text-xs"
              >
                Cancelar
              </button>
              <button 
                onClick={handleConfirmPago}
                disabled={loading}
                className="flex-1 px-4 py-2.5 bg-green-500 text-white rounded-lg font-bold hover:bg-green-600 transition-all shadow-md shadow-green-200 uppercase tracking-wider text-xs flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Confirmar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Temporário de Atualização */}
      {showAutoUpdateSidebar && (
        <div className="fixed top-24 right-4 w-80 bg-white shadow-2xl border-l-4 border-l-orange-500 rounded-xl p-4 z-50 animate-in slide-in-from-right duration-500">
          <div className="flex items-start gap-3">
            <div className="bg-orange-100 p-2 rounded-full text-orange-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Títulos Atualizados</h4>
              <p className="text-xs text-slate-500 mt-1">
                Os títulos em atraso foram identificados e seus valores (multa/juros) foram atualizados automaticamente.
              </p>
            </div>
            <button onClick={() => setShowAutoUpdateSidebar(false)} className="text-slate-400 hover:text-slate-600 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
