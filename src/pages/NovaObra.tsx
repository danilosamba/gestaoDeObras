import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Building2, Upload, DollarSign, ChevronRight, ChevronLeft, MapPin, FileText, Calendar, CheckCircle2, Info, Eye, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { maskPhone } from '../lib/masks';

import { usePermissions } from '../hooks/usePermissions';

const STEPS = [
  { id: 1, title: 'Dados Principais', icon: Building2 },
  { id: 2, title: 'Localização', icon: MapPin },
  { id: 3, title: 'Documentação e Fiscalização', icon: FileText },
  { id: 4, title: 'Prazos, Valores e Logo', icon: Calendar }
];

export default function NovaObra() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { getPermission, isLoading: permissionsLoading } = usePermissions();
  const canEdit = getPermission('Obras') === 'Total';

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(!!id);
  const [isUploading, setIsUploading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [medicaoSummary, setMedicaoSummary] = useState({ totalMedido: 0, percentual: 0, saldo: 0 });

  const fetchMedicaoSummary = async (obraId: string, valorContrato: number) => {
    try {
      const token = localStorage.getItem('token');
      
      const resPlanilha = await fetch(`/api/planilhas/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      let planilhaItems = [];
      if (resPlanilha.ok) {
        const data = await resPlanilha.json();
        const planilha = Array.isArray(data) ? data[data.length - 1] : data;
        if (planilha && planilha.itens) {
          planilhaItems = planilha.itens;
        }
      }

      const resMedicoes = await fetch(`/api/medicoes/obra/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      let medicoes = [];
      if (resMedicoes.ok) {
        medicoes = await resMedicoes.json();
      }

      let totalMedido = 0;
      medicoes.forEach((med: any) => {
        const items = med.itens || [];
        items.forEach((medItem: any) => {
          const planilhaItem = planilhaItems.find((pi: any) => pi.id === medItem.planilha_item_id);
          if (planilhaItem) {
            const qtd = Number(medItem.quantidade_medida) || 0;
            const valorUnit = Number(planilhaItem.valor_unitario_bdi) || 0;
            totalMedido += qtd * valorUnit;
          }
        });
      });

      const percentual = valorContrato > 0 ? (totalMedido / valorContrato) * 100 : 0;
      const saldo = valorContrato - totalMedido;

      setMedicaoSummary({ totalMedido, percentual, saldo });
    } catch (err) {
      console.error('Erro ao calcular resumo de medições:', err);
    }
  };

  const [formData, setFormData] = useState({
    nome: '',
    n_contrato: '',
    contratante: '',
    endereco: '',
    cidade: '',
    estado: '',
    cno: '',
    n_art: '',
    anexo_art: null as { name: string, type: string, data: string } | null,
    fiscal: '',
    telefone_fiscal: '',
    email_fiscal: '',
    data_inicio: '',
    data_termino: '',
    prazo: '',
    valor: '',
    quantidade_obra: '',
    unidade_medida: '',
    logo_orgao: '',
    objeto_contrato: ''
  });

  const handleArtUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const reader = new FileReader();

      reader.onerror = () => {
        setIsUploading(false);
        toast.error('Erro ao ler arquivo');
      };

      reader.onloadend = () => {
        const result = reader.result as string;

        if (file.type.startsWith('image/')) {
          const img = new Image();

          img.onerror = () => {
            setIsUploading(false);
            toast.error('Erro ao carregar imagem');
          };

          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1200;
            const MAX_HEIGHT = 1200;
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

            const compressedData = canvas.toDataURL('image/jpeg', 0.8);
            setFormData(prev => ({ 
              ...prev, 
              anexo_art: {
                name: file.name,
                type: 'image/jpeg',
                data: compressedData
              }
            }));
            setIsUploading(false);
          };
          img.src = result;
        } else if (file.type === 'application/pdf') {
          if (result.length > 2000000) { // ~1.5MB limit for PDFs
            setIsUploading(false);
            toast.error('O PDF é muito grande. Limite de 1.5MB.');
            return;
          }
          setFormData(prev => ({ 
            ...prev, 
            anexo_art: {
              name: file.name,
              type: file.type,
              data: result
            }
          }));
          setIsUploading(false);
        } else {
          setIsUploading(false);
          toast.error('Formato não suportado. Use Imagem ou PDF.');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveArt = () => {
    setFormData(prev => ({ ...prev, anexo_art: null }));
  };

  const handleViewArt = () => {
    if (!formData.anexo_art) return;
    const { type, data } = formData.anexo_art;
    
    const newWindow = window.open();
    if (newWindow) {
      if (type.startsWith('image/')) {
        newWindow.document.write(`<img src="${data}" style="max-width: 100%; height: auto;" />`);
      } else if (type === 'application/pdf') {
        newWindow.document.write(`<iframe src="${data}" style="width: 100%; height: 100vh; border: none;"></iframe>`);
      } else {
        toast.error('Formato não suportado para visualização.');
      }
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      const reader = new FileReader();

      reader.onerror = () => {
        setIsUploading(false);
        toast.error('Erro ao ler arquivo');
      };

      reader.onloadend = () => {
        const result = reader.result as string;

        if (file.type.startsWith('image/')) {
          const img = new Image();

          img.onerror = () => {
            setIsUploading(false);
            toast.error('Erro ao carregar imagem');
          };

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

            const compressedData = canvas.toDataURL('image/jpeg', 0.7);
            setFormData(prev => ({ ...prev, logo_orgao: compressedData }));
            setIsUploading(false);
          };
          img.src = result;
        } else {
          setFormData(prev => ({ ...prev, logo_orgao: result }));
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'telefone_fiscal') {
      setFormData(prev => ({ ...prev, [name]: maskPhone(value) }));
      return;
    }

    if (name === 'valor' || name === 'quantidade_obra') {
      let v = value.replace(/\D/g, '');
      if (v) {
        v = (parseInt(v, 10) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      setFormData(prev => ({ ...prev, [name]: v }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    if (formData.data_inicio && formData.prazo) {
      const startDate = new Date(formData.data_inicio);
      if (!isNaN(startDate.getTime())) {
        const days = parseInt(formData.prazo, 10);
        if (!isNaN(days)) {
          const endDate = new Date(startDate);
          // Add days to the date (using UTC to avoid timezone shifts if needed, but setDate works fine locally)
          endDate.setDate(endDate.getDate() + days);
          const formattedEndDate = endDate.toISOString().split('T')[0];
          if (formData.data_termino !== formattedEndDate) {
            setFormData(prev => ({ ...prev, data_termino: formattedEndDate }));
          }
        }
      }
    }
  }, [formData.data_inicio, formData.prazo]);

  useEffect(() => {
    if (id) {
      const fetchObra = async () => {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch(`/api/obras/${id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            
            let formattedValor = data.valor?.toString() || '';
            if (data.valor) {
              formattedValor = Number(data.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            }

            setFormData({
              nome: data.nome || '',
              n_contrato: data.n_contrato || '',
              contratante: data.contratante || '',
              endereco: data.endereco || '',
              cidade: data.cidade || '',
              estado: data.estado || '',
              cno: data.cno || '',
              n_art: data.n_art || '',
              anexo_art: data.anexo_art || null,
              fiscal: data.fiscal || '',
              telefone_fiscal: data.telefone_fiscal || '',
              email_fiscal: data.email_fiscal || '',
              data_inicio: data.data_inicio || '',
              data_termino: data.data_termino || '',
              prazo: data.prazo?.toString() || '',
              valor: formattedValor,
              quantidade_obra: data.quantidade_obra ? Number(data.quantidade_obra).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '',
              unidade_medida: data.unidade_medida || '',
              logo_orgao: data.logo_orgao || '',
              objeto_contrato: data.objeto_contrato || ''
            });
            fetchMedicaoSummary(id, data.valor);
          }
        } catch (err) {
          console.error(err);
          toast.error('Erro ao carregar obra');
        } finally {
          setFetching(false);
        }
      };
      fetchObra();
    }
  }, [id]);

  const validateStep = (step: number) => {
    if (step === 1) {
      if (!formData.nome) {
        toast.error('O nome da obra é obrigatório');
        return false;
      }
    }
    if (step === 4) {
      if (!formData.data_inicio) {
        toast.error('A data de início é obrigatória');
        return false;
      }
      if (!formData.prazo) {
        toast.error('O prazo é obrigatório');
        return false;
      }
      if (!formData.valor || formData.valor === '0,00' || formData.valor === '0') {
        toast.error('O valor da obra é obrigatório');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    }
  };

  const handlePrev = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleFinalSubmit = () => {
    if (validateStep(STEPS.length)) {
      setShowConfirmModal(true);
    }
  };

  const executeSave = async () => {
    setLoading(true);
    setShowConfirmModal(false);
    
    try {
      const token = localStorage.getItem('token');
      const url = id ? `/api/obras/${id}` : '/api/obras';
      const method = id ? 'PUT' : 'POST';

      const cleanValor = formData.valor.replace(/\./g, '').replace(',', '.');
      const numericValor = parseFloat(cleanValor) || 0;

      const cleanQuantidade = formData.quantidade_obra.replace(/\./g, '').replace(',', '.');
      const numericQuantidade = parseFloat(cleanQuantidade) || 0;

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          prazo: parseInt(formData.prazo) || 0,
          valor: numericValor,
          quantidade_obra: numericQuantidade
        })
      });

      if (res.ok) {
        toast.success(id ? 'Obra atualizada com sucesso!' : 'Obra cadastrada com sucesso!');
        navigate('/obras');
      } else {
        const data = await res.json();
        toast.error(data.error || 'Erro ao salvar obra');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar obra');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (currentStep < STEPS.length) {
      handleNext();
      return;
    }

    handleFinalSubmit();
  };

  const handleDelete = async () => {
    if (deleteConfirmation.toLowerCase() !== 'confirmar') {
      toast.error('Digite "confirmar" para excluir');
      return;
    }

    setIsDeleting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/obras/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('Obra excluída com sucesso!');
        navigate('/obras');
      } else {
        toast.error('Erro ao excluir obra');
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao excluir obra');
    } finally {
      setIsDeleting(false);
    }
  };

  if (fetching || permissionsLoading) {
    return <div className="p-8 text-center text-slate-500">Carregando dados da obra...</div>;
  }

  const cleanValorCalc = formData.valor.replace(/\./g, '').replace(',', '.');
  const numericValorCalc = parseFloat(cleanValorCalc) || 0;
  
  const cleanQuantidadeCalc = formData.quantidade_obra.replace(/\./g, '').replace(',', '.');
  const numericQuantidadeCalc = parseFloat(cleanQuantidadeCalc) || 0;

  const valorUnitario = numericQuantidadeCalc > 0 ? numericValorCalc / numericQuantidadeCalc : 0;

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div
            key="step1"
            className="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Nome da Obra *</label>
                <input 
                  type="text" 
                  name="nome"
                  value={formData.nome}
                  onChange={handleChange}
                  disabled={!canEdit}
                  required
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: Construção da Escola Municipal"
                />
              </div>
              
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Nº do Contrato</label>
                <input 
                  type="text" 
                  name="n_contrato"
                  value={formData.n_contrato}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: 001/2026"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Contratante</label>
                <input 
                  type="text" 
                  name="contratante"
                  value={formData.contratante}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: Prefeitura Municipal"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Objeto do Contrato</label>
                <input 
                  type="text" 
                  name="objeto_contrato"
                  value={formData.objeto_contrato}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: Reforma e ampliação da unidade escolar..."
                />
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div
            key="step2"
            className="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-4">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Endereço</label>
                <input 
                  type="text" 
                  name="endereco"
                  value={formData.endereco}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Rua, número, bairro..."
                />
              </div>
              
              <div className="md:col-span-3">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Cidade</label>
                <input 
                  type="text" 
                  name="cidade"
                  value={formData.cidade}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Estado (UF)</label>
                <select 
                  name="estado"
                  value={formData.estado}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                >
                  <option value="">Selecione...</option>
                  <option value="AC">Acre</option>
                  <option value="AL">Alagoas</option>
                  <option value="AP">Amapá</option>
                  <option value="AM">Amazonas</option>
                  <option value="BA">Bahia</option>
                  <option value="CE">Ceará</option>
                  <option value="DF">Distrito Federal</option>
                  <option value="ES">Espírito Santo</option>
                  <option value="GO">Goiás</option>
                  <option value="MA">Maranhão</option>
                  <option value="MT">Mato Grosso</option>
                  <option value="MS">Mato Grosso do Sul</option>
                  <option value="MG">Minas Gerais</option>
                  <option value="PA">Pará</option>
                  <option value="PB">Paraíba</option>
                  <option value="PR">Paraná</option>
                  <option value="PE">Pernambuco</option>
                  <option value="PI">Piauí</option>
                  <option value="RJ">Rio de Janeiro</option>
                  <option value="RN">Rio Grande do Norte</option>
                  <option value="RS">Rio Grande do Sul</option>
                  <option value="RO">Rondônia</option>
                  <option value="RR">Roraima</option>
                  <option value="SC">Santa Catarina</option>
                  <option value="SP">São Paulo</option>
                  <option value="SE">Sergipe</option>
                  <option value="TO">Tocantins</option>
                </select>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div
            key="step3"
            className="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">CNO</label>
                <input 
                  type="text" 
                  name="cno"
                  value={formData.cno}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Nº ART / RRT</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    name="n_art"
                    value={formData.n_art}
                    onChange={handleChange}
                    disabled={!canEdit}
                    className={`flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  />
                  <div className="flex items-center gap-1">
                    {!formData.anexo_art ? (
                      <label className={`p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-orange-500 hover:border-orange-500 transition-colors ${canEdit ? 'cursor-pointer' : 'cursor-default opacity-50'}`} title="Anexar ART">
                        <Upload className="w-5 h-5" />
                        {canEdit && <input type="file" className="hidden" accept="image/*,.pdf" onChange={handleArtUpload} />}
                      </label>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleViewArt}
                          className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl hover:bg-blue-100 transition-colors"
                          title="Visualizar ART"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={handleRemoveArt}
                            className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 transition-colors"
                            title="Remover ART"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                {formData.anexo_art && (
                  <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    {formData.anexo_art.name}
                  </p>
                )}
              </div>

              <div className="md:col-span-3 mt-1">
                <h4 className="text-sm font-bold text-slate-700 mb-2">Dados do Fiscal</h4>
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Nome do Fiscal</label>
                <input 
                  type="text" 
                  name="fiscal"
                  value={formData.fiscal}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Telefone do Fiscal</label>
                <input 
                  type="text" 
                  name="telefone_fiscal"
                  value={formData.telefone_fiscal}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">E-mail do Fiscal</label>
                <input 
                  type="email" 
                  name="email_fiscal"
                  value={formData.email_fiscal}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div
            key="step4"
            className="space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Data de Início *</label>
                <input 
                  type="date" 
                  name="data_inicio"
                  value={formData.data_inicio}
                  onChange={handleChange}
                  disabled={!canEdit}
                  required
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                />
              </div>
              
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Prazo (em dias) *</label>
                <input 
                  type="number" 
                  name="prazo"
                  value={formData.prazo}
                  onChange={handleChange}
                  disabled={!canEdit}
                  required
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="Ex: 180"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Data de Término (Calculada)</label>
                <input 
                  type="date" 
                  name="data_termino"
                  value={formData.data_termino}
                  readOnly
                  disabled
                  className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed outline-none transition-all"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Valor da Obra (R$) *</label>
                <input 
                  type="text" 
                  name="valor"
                  value={formData.valor}
                  onChange={handleChange}
                  disabled={!canEdit}
                  required
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="0,00"
                />
                {id && (
                  <div className="mt-2 p-3 bg-orange-50 border border-orange-100 rounded-xl">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider">% Medido</span>
                      <span className="text-xs font-bold text-orange-700">{medicaoSummary.percentual.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-orange-200 rounded-full overflow-hidden mb-2">
                      <div 
                        className="h-full bg-orange-500 rounded-full" 
                        style={{ width: `${Math.min(medicaoSummary.percentual, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider">Saldo</span>
                      <span className="text-xs font-bold text-orange-700">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(medicaoSummary.saldo)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Quantidade da Obra</label>
                <input 
                  type="text" 
                  name="quantidade_obra"
                  value={formData.quantidade_obra}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                  placeholder="0,00"
                />
              </div>

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Unidade de Medida</label>
                <select 
                  name="unidade_medida"
                  value={formData.unidade_medida}
                  onChange={handleChange}
                  disabled={!canEdit}
                  className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all ${!canEdit ? 'cursor-default opacity-80' : ''}`}
                >
                  <option value="">Selecione...</option>
                  <optgroup label="Comprimento">
                    <option value="m">m (metro)</option>
                    <option value="cm">cm (centímetro)</option>
                    <option value="mm">mm (milímetro)</option>
                    <option value="km">km (quilômetro)</option>
                  </optgroup>
                  <optgroup label="Área">
                    <option value="m²">m² (metro quadrado)</option>
                    <option value="ha">ha (hectare)</option>
                  </optgroup>
                  <optgroup label="Volume">
                    <option value="m³">m³ (metro cúbico)</option>
                  </optgroup>
                  <optgroup label="Massa">
                    <option value="kg">kg (quilograma)</option>
                    <option value="t">t (tonelada)</option>
                  </optgroup>
                  <optgroup label="Tempo">
                    <option value="h">h (hora)</option>
                    <option value="dia">dia (dia)</option>
                    <option value="mês">mês (mês)</option>
                  </optgroup>
                  <optgroup label="Quantidade">
                    <option value="un">un (unidade)</option>
                    <option value="pç">pç (peça)</option>
                    <option value="cj">cj (conjunto)</option>
                    <option value="vb">vb (verba)</option>
                  </optgroup>
                  <optgroup label="Linear / Aplicações Específicas">
                    <option value="m linear">m (metro linear)</option>
                  </optgroup>
                  <optgroup label="Unidades Derivadas (Compostas)">
                    <option value="m²/mês">m²/mês</option>
                    <option value="m³/km">m³/km</option>
                    <option value="t/km">t/km</option>
                  </optgroup>
                </select>
              </div>

              {/* Display calculated value */}
              {numericValorCalc > 0 && numericQuantidadeCalc > 0 && formData.unidade_medida ? (
                <div className="md:col-span-3 bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm text-orange-800">
                      O valor do <strong>{formData.unidade_medida}</strong> da obra é <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valorUnitario)}</strong>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="md:col-span-2 bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-3">
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <div className="text-xs text-blue-800">
                    <p className="font-bold mb-0.5">Dica importante</p>
                    <p>O preenchimento do <strong>Valor da Obra</strong>, <strong>Quantidade</strong> e <strong>Unidade de Medida</strong> é opcional, mas fundamental para que o sistema calcule automaticamente o valor unitário (ex: valor do m²) da sua obra.</p>
                  </div>
                </div>
              )}

              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-slate-700 mb-0.5">Logo do Órgão / Contratante</label>
                <div className="flex items-center gap-4">
                      {formData.logo_orgao ? (
                        <div className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden bg-white flex items-center justify-center">
                          <img src={formData.logo_orgao} alt="Logo" className="max-w-full max-h-full object-contain" />
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ ...prev, logo_orgao: '' }))}
                              className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                            >
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ) : (
                        <label className={`flex flex-col items-center justify-center w-16 h-16 border-2 border-dashed border-slate-300 rounded-xl transition-colors ${canEdit ? 'cursor-pointer hover:bg-slate-50 hover:border-orange-500' : 'cursor-default'}`}>
                          <div className="flex flex-col items-center justify-center pt-2 pb-2">
                            <Upload className="w-4 h-4 text-slate-400 mb-0.5" />
                            <p className="text-[9px] text-slate-500 text-center px-1">Upload</p>
                          </div>
                          {canEdit && <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} />}
                        </label>
                      )}
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-2 sm:p-4 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-4">
        <button 
          onClick={() => navigate('/obras')}
          className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-orange-500" />
            {id ? 'Editar Obra' : 'Nova Obra'}
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            {id ? 'Altere os dados do projeto abaixo.' : 'Preencha os dados abaixo para cadastrar um novo projeto.'}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex justify-between relative">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-200 -translate-y-1/2 rounded-full z-0"></div>
          <div 
            className="absolute top-1/2 left-0 h-1 bg-orange-500 -translate-y-1/2 rounded-full z-0 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}
          />
          
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            
            return (
              <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                    isActive 
                      ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/30' 
                      : isCompleted
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'bg-white border-slate-300 text-slate-400'
                  }`}
                  onClick={() => {
                    if (isCompleted || (isActive && validateStep(currentStep))) {
                      setCurrentStep(step.id);
                    }
                  }}
                  style={{ cursor: isCompleted || isActive ? 'pointer' : 'default' }}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${isActive ? 'text-orange-600' : isCompleted ? 'text-slate-700' : 'text-slate-400'}`}>
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-3 md:p-5 min-h-[300px]">
          {renderStepContent()}
        </div>

        <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-between items-center gap-4">
          <div className="flex gap-2">
            <button 
              type="button"
              onClick={currentStep === 1 ? () => navigate('/obras') : handlePrev}
              className="px-6 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors flex items-center gap-2"
            >
              {currentStep === 1 ? 'Cancelar' : (
                <>
                  <ChevronLeft className="w-5 h-5" />
                  Voltar
                </>
              )}
            </button>
            {id && currentStep === 1 && canEdit && (
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="px-6 py-2.5 rounded-xl text-red-600 font-bold hover:bg-red-50 transition-colors flex items-center gap-2"
              >
                Excluir Obra
              </button>
            )}
          </div>
          
          {currentStep < STEPS.length ? (
            <button 
              type="button"
              onClick={handleNext}
              className="flex items-center gap-2 px-8 py-2.5 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors shadow-sm"
            >
              Próximo
              <ChevronRight className="w-5 h-5" />
            </button>
          ) : (
            canEdit && (
              <button 
                type="button"
                onClick={handleFinalSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-2.5 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition-colors shadow-sm disabled:opacity-70"
              >
                {loading ? 'Finalizando...' : (
                  <>
                    <Save className="w-5 h-5" />
                    Finalizar
                  </>
                )}
              </button>
            )
          )}
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Excluir Obra</h3>
            <p className="text-sm text-slate-600 mb-4">
              Tem certeza que deseja excluir a obra <strong>{formData.nome}</strong>? Esta ação não pode ser desfeita.
            </p>
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Digite <strong>confirmar</strong> para excluir:
              </label>
              <input
                type="text"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all"
                placeholder="confirmar"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmation('');
                }}
                className="px-4 py-2 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting || deleteConfirmation.toLowerCase() !== 'confirmar'}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save/Update Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-2">{id ? 'Atualizar Obra' : 'Finalizar Cadastro'}</h3>
            <p className="text-sm text-slate-600 mb-6">
              {id 
                ? `Deseja salvar as alterações na obra ${formData.nome}?` 
                : `Deseja finalizar o cadastro da obra ${formData.nome}?`}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  executeSave();
                }}
                disabled={loading}
                className="px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-50"
              >
                {loading ? 'Processando...' : (id ? 'Confirmar Atualização' : 'Confirmar Cadastro')}
              </button>
            </div>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="fixed inset-0 bg-black/50 flex flex-col items-center justify-center z-[9999]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-700 font-medium">Processando arquivo...</p>
          </div>
        </div>
      )}
    </div>
  );
}
