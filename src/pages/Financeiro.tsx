import React, { useState, useEffect } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Printer, RefreshCw, X, Save, TrendingUp, TrendingDown, CheckCircle, Calendar, FileText, Copy, Upload, Eye, Download, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function Financeiro() {
  const [titulos, setTitulos] = useState<any[]>([]);
  const [contas, setContas] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tipo, setTipo] = useState('pagar');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [periodFilter, setPeriodFilter] = useState('todos');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [tituloToDelete, setTituloToDelete] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalTab, setModalTab] = useState('gerais');
  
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

  const categorias = [
    'Materiais',
    'Mão de Obra',
    'Equipamentos',
    'Serviços Terceirizados',
    'Impostos/Taxas',
    'Administrativo',
    'Outros'
  ];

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
    
    const isOverdue = titulo.status === 'Atrasado' || (titulo.status === 'Pendente' && new Date(titulo.vencimento) < new Date());
    
    if (isOverdue) {
      const vencimentoDate = new Date(titulo.vencimento);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - vencimentoDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 0) {
        // Multa
        if (titulo.tipo_multa === 'PORCENTAGEM (%)') {
          multa_valor = titulo.valor_original * ((titulo.multa_percentual || 0) / 100);
        } else {
          multa_valor = titulo.multa_percentual || 0;
        }

        // Juros
        if (titulo.tipo_juros === 'AO DIA') {
          juros_valor = titulo.valor_original * ((titulo.juros_percentual || 0) / 100) * diffDays;
        } else {
          juros_valor = titulo.valor_original * ((titulo.juros_percentual || 0) / 100) * (diffDays / 30);
        }
      }
    }
    
    return {
      juros_valor,
      multa_valor,
      valor_atualizado: titulo.valor_original + juros_valor + multa_valor
    };
  };

  const handleAtualizarTitulos = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      let updatedCount = 0;
      
      const titulosAtrasados = titulos.filter(t => t.status !== 'Pago' && new Date(t.vencimento) < new Date());
      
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      if (!editingId && formData.recorrencia !== 'unica') {
        // Handle multiple creations
        const payloads = [];
        const baseDate = new Date(formData.vencimento);
        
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

      const calc = calculateAtualizado(formData);
      const payload = {
        ...formData,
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
    const doc = new jsPDF({ orientation: 'landscape' });
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    const drawHeader = (doc: jsPDF) => {
      // Logo Box
      if (empresa.logo) {
        try {
          // Assuming empresa.logo is a base64 string
          const imgProps = doc.getImageProperties(empresa.logo);
          const logoWidth = 25;
          const logoHeight = (imgProps.height * logoWidth) / imgProps.width;
          doc.addImage(empresa.logo, imgProps.fileType, 14, 10, logoWidth, Math.min(logoHeight, 20));
        } catch (e) {
          console.error('Error adding logo to PDF', e);
          // Fallback
          doc.setFillColor(15, 23, 42); // Slate 900
          doc.roundedRect(14, 10, 15, 15, 2, 2, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(14);
          doc.setFont('helvetica', 'bold');
          doc.text('$', 21.5, 20.5, { align: 'center' });
        }
      } else {
        doc.setFillColor(15, 23, 42); // Slate 900
        doc.roundedRect(14, 10, 15, 15, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('$', 21.5, 20.5, { align: 'center' });
      }

      // Company Info
      const textStartX = empresa.logo ? 45 : 35;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(empresa.nome_fantasia || empresa.razao_social || 'SUA EMPRESA', textStartX, 17);
      
      doc.setTextColor(100, 116, 139); // Slate 500
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(empresa.razao_social || 'GESTÃO FINANCEIRA', textStartX, 22);

      // Report Title & Info
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      const reportTitle = tipo === 'pagar' ? 'RELATÓRIO DE CONTAS A PAGAR' : 'RELATÓRIO DE CONTAS A RECEBER';
      doc.text(reportTitle, pageWidth - 14, 17, { align: 'right' });

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      const now = new Date();
      const emissionStr = `EMISSÃO: ${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR')}`;
      doc.text(emissionStr, pageWidth - 14, 22, { align: 'right' });
      
      const filterStr = `FILTRO APLICADO: ${statusFilter.toUpperCase()} (${periodFilter.toUpperCase()})`;
      doc.text(filterStr, pageWidth - 14, 26, { align: 'right' });

      // Summary Cards
      const totals = calcTotals(tipo);
      const cardWidth = (pageWidth - 28) / 4;
      const cardY = 35;
      const cardHeight = 15;

      doc.setDrawColor(226, 232, 240); // Slate 200
      doc.setLineWidth(0.1);
      
      // Vertical lines
      doc.line(14 + cardWidth, cardY + 2, 14 + cardWidth, cardY + cardHeight - 2);
      doc.line(14 + cardWidth * 2, cardY + 2, 14 + cardWidth * 2, cardY + cardHeight - 2);
      doc.line(14 + cardWidth * 3, cardY + 2, 14 + cardWidth * 3, cardY + cardHeight - 2);

      // Card 1: Total Registros
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.text('TOTAL DE REGISTROS', 14, cardY);
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(filteredTitulos.length.toString(), 14, cardY + 8);

      // Card 2: Total Original
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text('TOTAL ORIGINAL', 14 + cardWidth + 4, cardY);
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(formatCurrency(totals.original), 14 + cardWidth + 4, cardY + 8);

      // Card 3: Total Pago
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(tipo === 'pagar' ? 'TOTAL PAGO' : 'TOTAL RECEBIDO', 14 + cardWidth * 2 + 4, cardY);
      doc.setFontSize(11);
      doc.setTextColor(22, 163, 74); // Green 600
      doc.text(formatCurrency(totals.pago), 14 + cardWidth * 2 + 4, cardY + 8);

      // Card 4: Pendente
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text('PENDENTE (COM JUROS/MULTA)', 14 + cardWidth * 3 + 4, cardY);
      doc.setFontSize(11);
      doc.setTextColor(220, 38, 38); // Red 600
      doc.text(formatCurrency(totals.pendente), 14 + cardWidth * 3 + 4, cardY + 8);

      // Horizontal line below summary
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.line(14, 55, pageWidth - 14, 55);
    };

    drawHeader(doc);

    const tableData = filteredTitulos.map(t => {
      const calc = calculateAtualizado(t);
      return [
        { content: t.descricao, subtext: t.codigo_barras },
        t.pessoa,
        t.vencimento ? new Date(t.vencimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'}) : '-',
        formatCurrency(t.valor_original),
        { juros: t.juros_percentual, multa: t.multa_percentual, valor: (t.juros_valor || 0) + (t.multa_valor || 0) },
        { total: calc.valor_atualizado, hasEncargos: (t.juros_valor > 0 || t.multa_valor > 0) },
        { status: t.status, pgDate: t.status === 'Pago' ? '19/02/2026' : null }
      ];
    });

    autoTable(doc, {
      startY: 60,
      margin: { left: 14, right: 14 },
      head: [['DESCRIÇÃO', 'FORNECEDOR', 'VENCIMENTO', 'VALOR ORIGINAL', 'JUROS/MULTA', 'TOTAL ATUALIZADO', 'STATUS']],
      body: tableData,
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 5, valign: 'middle', minCellHeight: 15 },
      headStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 50 },
        2: { cellWidth: 25 },
        3: { cellWidth: 35 },
        4: { cellWidth: 35 },
        5: { cellWidth: 35 },
        6: { cellWidth: 20 }
      },
      didDrawCell: (data) => {
        if (data.section === 'body') {
          const cell = data.cell;
          const raw = cell.raw as any;

          if (data.column.index === 0 && raw.subtext) {
            doc.setFontSize(6);
            doc.setTextColor(148, 163, 184);
            doc.text(raw.subtext, cell.x + 5, cell.y + cell.height - 3);
          }

          if (data.column.index === 4 && raw.valor > 0) {
            // Draw Juros/Multa Box
            const boxW = 26;
            const boxH = 10;
            const boxX = cell.x + cell.width - boxW - 2;
            const boxY = cell.y + 2;
            
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.1);
            doc.roundedRect(boxX, boxY, boxW, boxH, 1, 1, 'S');
            
            doc.setFontSize(5);
            doc.setTextColor(100, 116, 139);
            doc.text('Juros:', boxX + 2, boxY + 4);
            doc.text('Multa:', boxX + 2, boxY + 8);
            
            doc.setTextColor(15, 23, 42);
            doc.text(`${raw.juros}% a.m.`, boxX + boxW - 2, boxY + 4, { align: 'right' });
            doc.text(`${raw.multa}%`, boxX + boxW - 2, boxY + 8, { align: 'right' });
            
            doc.setTextColor(220, 38, 38);
            doc.setFont('helvetica', 'bold');
            doc.text(`+${formatCurrency(raw.valor)}`, boxX + boxW, boxY + boxH + 4, { align: 'right' });
            doc.setFont('helvetica', 'normal');
          }

          if (data.column.index === 5) {
            doc.setFontSize(9);
            doc.setFont('helvetica', 'bold');
            if (raw.hasEncargos) doc.setTextColor(220, 38, 38);
            else doc.setTextColor(15, 23, 42);
            doc.text(formatCurrency(raw.total), cell.x + cell.width - 4, cell.y + cell.height / 2, { align: 'right' });
            
            if (raw.hasEncargos) {
              doc.setFontSize(5);
              doc.setFillColor(254, 242, 242);
              doc.roundedRect(cell.x + cell.width - 20, cell.y + cell.height / 2 + 2, 16, 4, 0.5, 0.5, 'F');
              doc.setTextColor(220, 38, 38);
              doc.text('INCL. ENCARGOS', cell.x + cell.width - 12, cell.y + cell.height / 2 + 5, { align: 'center' });
            }
          }

          if (data.column.index === 6) {
            const status = raw.status.toUpperCase();
            const isAtrasado = status === 'ATRASADO';
            const isPago = status === 'PAGO';
            
            const badgeW = 16;
            const badgeH = 5;
            const badgeX = cell.x + (cell.width - badgeW) / 2;
            const badgeY = cell.y + (cell.height - badgeH) / 2;
            
            doc.setLineWidth(0.2);
            if (isAtrasado) {
              doc.setDrawColor(220, 38, 38);
              doc.setFillColor(254, 242, 242);
              doc.setTextColor(220, 38, 38);
            } else if (isPago) {
              doc.setDrawColor(15, 23, 42);
              doc.setFillColor(255, 255, 255);
              doc.setTextColor(15, 23, 42);
            } else {
              doc.setDrawColor(100, 116, 139);
              doc.setFillColor(248, 250, 252);
              doc.setTextColor(100, 116, 139);
            }
            
            doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1, 1, 'DF');
            doc.setFontSize(5);
            doc.setFont('helvetica', 'bold');
            doc.text(status, badgeX + badgeW / 2, badgeY + 3.5, { align: 'center' });
            
            if (isPago) {
              doc.setFontSize(4);
              doc.setFont('helvetica', 'normal');
              doc.setTextColor(100, 116, 139);
              doc.text(`PG: ${raw.pgDate || '-'}`, badgeX + badgeW / 2, badgeY + 7, { align: 'center' });
            }
          }
        }
      },
      didParseCell: (data) => {
        if (data.section === 'body') {
          const raw = data.cell.raw as any;
          if (data.column.index === 0) data.cell.text = [raw.content];
          if (data.column.index === 4) data.cell.text = raw.valor > 0 ? [] : ['-'];
          if (data.column.index === 5) data.cell.text = [];
          if (data.column.index === 6) data.cell.text = [];
        }
      }
    });

    // Footer
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(6);
      doc.setTextColor(148, 163, 184);
      doc.text(`SISTEMA ${empresa.nome_fantasia || 'NOVA ALIANÇA'}`, 14, pageHeight - 10);
      doc.text(`${user.nome || 'USUÁRIO'} - ${user.login || 'ADMIN'}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
      doc.text(`Página ${i} de ${totalPages}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
    }

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const value = e.target.value.replace(/\D/g, '');
    const numericValue = parseFloat(value) / 100;
    setFormData({ ...formData, [field]: numericValue });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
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
              
              const newAnexo = {
                id: Math.random().toString(36).substring(7),
                name: file.name,
                type: file.type,
                data: compressedData
              };
              setFormData(prev => ({
                ...prev,
                anexos: [...(prev.anexos || []), newAnexo]
              }));
            };
            img.src = result;
          } else {
            // PDFs or other files
            if (result.length > 2000000) { // ~1.5MB limit for non-images
              toast.error(`O arquivo ${file.name} é muito grande. Limite de 1.5MB.`);
              return;
            }
            const newAnexo = {
              id: Math.random().toString(36).substring(7),
              name: file.name,
              type: file.type,
              data: result
            };
            setFormData(prev => ({
              ...prev,
              anexos: [...(prev.anexos || []), newAnexo]
            }));
          }
        }
      };
      reader.readAsDataURL(file);
    });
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
    const typeTitulos = titulos.filter(t => t.tipo === type);
    const original = typeTitulos.reduce((acc, t) => acc + Number(t.valor_original || 0), 0);
    const pago = typeTitulos.filter(t => t.status === 'Pago').reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
    const pendente = typeTitulos.filter(t => t.status !== 'Pago').reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
    const previsto = pago + pendente;
    return { original, pago, pendente, previsto };
  };

  const totaisPagar = calcTotals('pagar');
  const totaisReceber = calcTotals('receber');

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl text-blue-600 font-bold">$</span>
          <h2 className="text-2xl font-bold text-slate-800 uppercase tracking-wide">Financeiro</h2>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => handleOpenModal()}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" />
            NOVO LANÇAMENTO
          </button>
          <button 
            onClick={handleAtualizarTitulos}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold hover:bg-orange-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            ATUALIZAR TÍTULOS
          </button>
          <button 
            onClick={handlePrint}
            className="bg-slate-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            <Printer className="w-4 h-4" />
            IMPRIMIR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-2">
        {/* Contas a Pagar Card */}
        <div className="bg-white rounded-xl border-l-4 border-l-red-500 shadow-sm p-6 relative">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2 text-red-500 font-bold">
              <TrendingDown className="w-5 h-5" />
              CONTAS A PAGAR
            </div>
            <span className="bg-red-50 text-red-500 text-xs font-bold px-2 py-1 rounded">GERAL</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-slate-400 mb-1">ORIGINAL</p>
              <p className="text-xl font-bold text-slate-700">{formatCurrency(totaisPagar.original)}</p>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-red-400 mb-1">PAGO</p>
              <p className="text-xl font-bold text-red-600">{formatCurrency(totaisPagar.pago)}</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-orange-400 mb-1">PENDENTE</p>
              <p className="text-xl font-bold text-orange-600">{formatCurrency(totaisPagar.pendente)}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-blue-400 mb-1">TOTAL PREVISTO</p>
              <p className="text-xl font-bold text-blue-600">{formatCurrency(totaisPagar.previsto)}</p>
            </div>
          </div>
        </div>

        {/* Contas a Receber Card */}
        <div className="bg-white rounded-xl border-l-4 border-l-green-500 shadow-sm p-6 relative">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2 text-green-500 font-bold">
              <TrendingUp className="w-5 h-5" />
              CONTAS A RECEBER (PROVISÕES)
            </div>
            <span className="bg-green-50 text-green-500 text-xs font-bold px-2 py-1 rounded">GERAL</span>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-slate-400 mb-1">ORIGINAL</p>
              <p className="text-xl font-bold text-slate-700">{formatCurrency(totaisReceber.original)}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-green-500 mb-1">RECEBIDO</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(totaisReceber.pago)}</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-orange-400 mb-1">A RECEBER</p>
              <p className="text-xl font-bold text-orange-600">{formatCurrency(totaisReceber.pendente)}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs font-bold text-blue-400 mb-1">TOTAL PREVISTO</p>
              <p className="text-xl font-bold text-blue-600">{formatCurrency(totaisReceber.previsto)}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <button 
          onClick={() => setTipo('pagar')}
          className={`flex-1 py-3 font-bold rounded-lg transition-colors ${tipo === 'pagar' ? 'bg-white border-2 border-slate-200 text-slate-800 shadow-sm' : 'bg-transparent text-slate-500 hover:bg-white/50'}`}
        >
          CONTAS A PAGAR
        </button>
        <button 
          onClick={() => setTipo('receber')}
          className={`flex-1 py-3 font-bold rounded-lg transition-colors ${tipo === 'receber' ? 'bg-green-600 text-white shadow-sm' : 'bg-transparent text-slate-500 hover:bg-white/50'}`}
        >
          CONTAS A RECEBER
        </button>
      </div>

      <div className="flex justify-between items-center mb-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-400" />
            <select 
              value={periodFilter}
              onChange={e => setPeriodFilter(e.target.value)}
              className="bg-transparent font-bold text-slate-700 outline-none cursor-pointer uppercase text-sm"
            >
              <option value="todos">TODOS</option>
              <option value="dia">DO DIA</option>
              <option value="semana">DA SEMANA</option>
              <option value="mes">DO MÊS</option>
              <option value="entre_datas">ENTRE DATAS</option>
            </select>
          </div>

          {periodFilter === 'entre_datas' && (
            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2 duration-300">
              <input 
                type="date" 
                value={dateRange.start}
                onChange={e => setDateRange({...dateRange, start: e.target.value})}
                className="px-2 py-1 border border-slate-200 rounded text-xs font-bold outline-none focus:ring-1 focus:ring-blue-500"
              />
              <span className="text-slate-400 text-xs font-bold">ATÉ</span>
              <input 
                type="date" 
                value={dateRange.end}
                onChange={e => setDateRange({...dateRange, end: e.target.value})}
                className="px-2 py-1 border border-slate-200 rounded text-xs font-bold outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          {['TODOS', 'PENDENTE', 'PAGO', 'ATRASADO'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status.toLowerCase())}
              className={`px-4 py-1.5 text-xs font-bold rounded border ${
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
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">DESCRIÇÃO</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">{tipo === 'pagar' ? 'RECEBEDOR' : 'PAGADOR'}</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">VENCIMENTO</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">VALOR ORIGINAL</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">JUROS/MULTA</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">TOTAL ATUALIZADO</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">STATUS</th>
              <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">AÇÕES</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-8 text-slate-500">Carregando...</td></tr>
            ) : filteredTitulos.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-8 text-slate-500">Nenhum título encontrado.</td></tr>
            ) : (
              filteredTitulos.map((titulo: any) => {
                const isAtrasado = titulo.status === 'Atrasado';
                const isPago = titulo.status === 'Pago';
                
                return (
                  <tr key={titulo.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-800">
                      <div className="flex flex-col gap-1">
                        <span>{titulo.descricao}</span>
                        {titulo.obra_nome && (
                          <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded w-fit">
                            {titulo.obra_nome}
                          </span>
                        )}
                        {titulo.categoria && (
                          <span className="text-[10px] text-slate-500">
                            {titulo.categoria}
                          </span>
                        )}
                        {titulo.anexos && titulo.anexos.length > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium mt-1">
                            <FileText className="w-3 h-3" />
                            {titulo.anexos.length} anexo(s)
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{titulo.pessoa}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                      {titulo.vencimento ? new Date(titulo.vencimento).toLocaleDateString('pt-BR', {timeZone: 'UTC'}) : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-slate-600">
                      {formatCurrency(titulo.valor_original)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs">
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Juros:</span>
                          <span className="font-mono">{titulo.juros_percentual || 0}% a.m.</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400">Multa:</span>
                          <span className="font-mono">{titulo.multa_percentual || 0}%</span>
                        </div>
                        {(titulo.juros_valor > 0 || titulo.multa_valor > 0) && (
                          <div className="text-right text-red-500 font-bold mt-1">
                            +{formatCurrency((titulo.juros_valor || 0) + (titulo.multa_valor || 0))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col items-start">
                        <span className={`text-sm font-bold ${isAtrasado ? 'text-red-600' : 'text-slate-800'}`}>
                          {formatCurrency(titulo.valor_atualizado || titulo.valor_original)}
                        </span>
                        {(titulo.juros_valor > 0 || titulo.multa_valor > 0) && (
                          <span className="text-[10px] font-bold bg-red-50 text-red-500 px-1.5 py-0.5 rounded mt-1">INCL. ENCARGOS</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wider ${
                        isPago ? 'bg-green-100 text-green-700' :
                        isAtrasado ? 'bg-red-100 text-red-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {titulo.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2 text-slate-400">
                        {titulo.anexos && titulo.anexos.length > 0 && (
                          <button 
                            onClick={() => handleDownloadFile(titulo.anexos[0])}
                            className="p-1.5 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" 
                            title="Baixar Anexo"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => handleOpenModal(titulo)} className="p-1.5 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar"><Edit className="w-4 h-4" /></button>
                        {!isPago && (
                          <button 
                            onClick={async () => {
                              if(confirm('Marcar como pago?')) {
                                try {
                                  const token = localStorage.getItem('token');
                                  await fetch(`/api/financeiro/${titulo.id}`, {
                                    method: 'PUT',
                                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                                    body: JSON.stringify({...titulo, status: 'Pago'})
                                  });
                                  fetchData();
                                  toast.success('Marcado como pago!');
                                } catch(e) {}
                              }
                            }}
                            className="p-1.5 hover:text-green-600 hover:bg-green-50 rounded transition-colors" title="Marcar como Pago"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => handleDelete(titulo.id)} className="p-1.5 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Novo/Editar Título */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
                {editingId ? 'EDITAR LANÇAMENTO' : 'NOVO LANÇAMENTO'} - {formData.tipo === 'pagar' ? 'CONTAS A PAGAR' : 'CONTAS A RECEBER'}
              </h3>
              <div className="flex items-center gap-2">
                <button className="p-2 text-slate-400 hover:text-blue-600 transition-colors"><Edit className="w-5 h-5" /></button>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex border-b border-slate-100">
              <button 
                onClick={() => setModalTab('gerais')}
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${modalTab === 'gerais' ? 'border-blue-500 text-blue-600 bg-blue-50/30' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}
              >
                DADOS GERAIS
              </button>
              <button 
                onClick={() => setModalTab('avancado')}
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${modalTab === 'avancado' ? 'border-blue-500 text-blue-600 bg-blue-50/30' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}
              >
                FINANCEIRO AVANÇADO & ANEXOS
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              {modalTab === 'gerais' ? (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Descrição *</label>
                    <input 
                      type="text" 
                      placeholder="EX: CONTA DE LUZ"
                      value={formData.descricao}
                      onChange={e => setFormData({...formData, descricao: e.target.value})}
                      required
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">{formData.tipo === 'pagar' ? 'Fornecedor' : 'Pagador'} *</label>
                      <input 
                        type="text" 
                        value={formData.pessoa}
                        onChange={e => setFormData({...formData, pessoa: e.target.value})}
                        required
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Vencimento *</label>
                      <div className="relative">
                        <input 
                          type="date" 
                          value={formData.vencimento}
                          onChange={e => setFormData({...formData, vencimento: e.target.value})}
                          required
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Valor Original / Face (R$) *</label>
                    <input 
                      type="text" 
                      value={parseCurrency(formData.valor_original)}
                      onChange={e => handleCurrencyChange(e, 'valor_original')}
                      required
                      className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-2xl font-bold text-slate-700 transition-all"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Digite apenas os números.</p>
                  </div>

                  <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 relative overflow-hidden">
                    <p className="text-[10px] font-bold text-blue-600 mb-3 uppercase tracking-widest">Opções de Lançamento</p>
                    <div className="flex gap-6 relative z-10">
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'unica'}
                          onChange={() => setFormData({...formData, recorrencia: 'unica'})}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Lançamento Único</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'recorrente'}
                          onChange={() => setFormData({...formData, recorrencia: 'recorrente'})}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Conta Recorrente</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="radio" 
                          name="op_lancamento" 
                          checked={formData.recorrencia === 'parcelada'}
                          onChange={() => setFormData({...formData, recorrencia: 'parcelada'})}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                        />
                        <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors uppercase">Parcelar</span>
                      </label>
                    </div>
                    
                    {formData.recorrencia === 'recorrente' && (
                      <div className="mt-4 p-3 bg-blue-100 text-blue-800 text-xs font-bold rounded-lg border border-blue-200 animate-in fade-in slide-in-from-top-2">
                        Esta opção replica esta conta até o final do ano atual.
                      </div>
                    )}

                    {formData.recorrencia === 'parcelada' && (
                      <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Quantidade de Parcelas</label>
                        <input 
                          type="number" 
                          min="2"
                          max="120"
                          value={formData.parcelas}
                          onChange={e => setFormData({...formData, parcelas: parseInt(e.target.value) || 1})}
                          className="w-full max-w-[200px] px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                        <p className="text-[10px] text-slate-500 mt-1">O valor total será dividido pela quantidade de parcelas.</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Conta (Caixa)</label>
                      <select 
                        value={formData.conta_id}
                        onChange={e => setFormData({...formData, conta_id: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      >
                        <option value="">Selecione uma conta...</option>
                        {contas.map(c => (
                          <option key={c.id} value={c.id}>{c.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Status</label>
                      <select 
                        value={formData.status}
                        onChange={e => setFormData({...formData, status: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Pago">Pago</option>
                        <option value="Atrasado">Atrasado</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Obra Vinculada</label>
                      <select 
                        value={formData.obra_id}
                        onChange={e => setFormData({...formData, obra_id: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      >
                        <option value="">Nenhuma (Custo Geral)</option>
                        {obras.map(o => (
                          <option key={o.id} value={o.id}>{o.nome}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Categoria</label>
                      <select 
                        value={formData.categoria}
                        onChange={e => setFormData({...formData, categoria: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      >
                        <option value="">Selecione uma categoria...</option>
                        {categorias.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <div className="bg-orange-50/30 p-4 rounded-xl border border-orange-100">
                    <div className="flex items-center gap-2 text-orange-700 font-bold text-xs mb-4 uppercase tracking-wider">
                      <Calendar className="w-4 h-4" />
                      Configuração de Juros e Multa
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Multa</label>
                        <input 
                          type="number" 
                          value={formData.multa_percentual}
                          onChange={e => setFormData({...formData, multa_percentual: parseFloat(e.target.value) || 0})}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo Multa</label>
                        <select 
                          value={formData.tipo_multa}
                          onChange={e => setFormData({...formData, tipo_multa: e.target.value})}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                          <option>VALOR FIXO (R$)</option>
                          <option>PORCENTAGEM (%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Juros (%)</label>
                        <input 
                          type="number" 
                          value={formData.juros_percentual}
                          onChange={e => setFormData({...formData, juros_percentual: parseFloat(e.target.value) || 0})}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo Juros</label>
                        <select 
                          value={formData.tipo_juros}
                          onChange={e => setFormData({...formData, tipo_juros: e.target.value})}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                          <option>AO MÊS</option>
                          <option>AO DIA</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Linha Digitável / Código de Barras</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="00000.00000 00000.000000..."
                        value={formData.codigo_barras}
                        onChange={e => setFormData({...formData, codigo_barras: e.target.value})}
                        className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                      />
                      <button 
                        type="button" 
                        onClick={handleCopyBarcode}
                        className="p-3 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition-colors"
                        title="Copiar Código de Barras"
                      >
                        <Copy className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Anexos (Boletos / Comprovantes)</label>
                    <label className="border-2 border-dashed border-slate-200 rounded-xl p-8 flex flex-col items-center justify-center gap-3 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group mb-4">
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
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Clique para adicionar um novo arquivo</p>
                    </label>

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
                              <button 
                                type="button"
                                onClick={() => handleRemoveFile(anexo.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Excluir"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-center">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-8 py-3 rounded-lg text-slate-500 font-bold hover:bg-slate-100 transition-colors uppercase tracking-widest text-sm"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-10 py-3 bg-blue-500 text-white rounded-lg font-bold hover:bg-blue-600 transition-all shadow-md shadow-blue-200 uppercase tracking-widest text-sm"
                >
                  Salvar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Exclusão */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-red-50">
              <h3 className="text-lg font-bold text-red-800 uppercase tracking-wide flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                CONFIRMAR EXCLUSÃO
              </h3>
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-slate-600 mb-6">
                Tem certeza que deseja excluir este título? Esta ação não pode ser desfeita e os anexos vinculados serão perdidos.
              </p>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-6 py-2 rounded-lg text-slate-500 font-bold hover:bg-slate-100 transition-colors uppercase tracking-widest text-sm"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmDelete}
                  className="px-6 py-2 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition-all shadow-md shadow-red-200 uppercase tracking-widest text-sm flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
