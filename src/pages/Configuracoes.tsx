import React, { useState, useEffect } from 'react';
import { Upload, Save, Building2, Mail, Phone, MapPin, Image as ImageIcon, Shield, User, CreditCard, ArrowUpCircle, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { cleanData } from '../lib/utils';
import { maskCNPJ, maskPhone } from '../lib/masks';
import AcessoSetoresTab from '../components/configuracoes/AcessoSetoresTab';
import AcessoIndividualTab from '../components/configuracoes/AcessoIndividualTab';
import { usePermissions } from '../hooks/usePermissions';

export default function Configuracoes() {
  const { getPermission } = usePermissions();
  const permission = getPermission('Configurações');
  const canEdit = permission === 'Total';

  const [activeTab, setActiveTab] = useState<'empresa' | 'acesso'>('empresa');
  const [activeSubTab, setActiveSubTab] = useState<'setor' | 'individual'>('setor');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [empresa, setEmpresa] = useState({
    id: 0,
    razao_social: '',
    nome_fantasia: '',
    cnpj: '',
    endereco: '',
    telefone: '',
    email: '',
    responsavel_tecnico: '',
    registro_responsavel_tecnico: '',
    tipo_documento: '',
    numero_registro: '',
    logo: '',
    modulos_permitidos: [] as string[],
    plano_nome: '',
    modalidade: '',
    data_termino: ''
  });

  useEffect(() => {
    const fetchEmpresa = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/empresa', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setEmpresa(prev => ({ ...prev, ...cleanData(data) }));
        }
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar dados da empresa');
      } finally {
        setLoading(false);
      }
    };
    fetchEmpresa();
  }, []);

  const [isUploading, setIsUploading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    let { name, value } = e.target;
    
    if (name === 'cnpj') {
      value = maskCNPJ(value);
    } else if (name === 'telefone') {
      value = maskPhone(value);
    }

    setEmpresa({ ...empresa, [name]: value });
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

            const compressedData = file.type === 'image/png' 
              ? canvas.toDataURL('image/png')
              : canvas.toDataURL('image/jpeg', 0.9);
            setEmpresa({ ...empresa, logo: compressedData });
            setIsUploading(false);
          };
          img.src = result;
        } else {
          setEmpresa({ ...empresa, logo: result });
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/empresa', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(empresa)
      });
      
      if (res.ok) {
        toast.success('Configurações salvas com sucesso!');
      } else {
        const errorData = await res.json();
        toast.error(`Erro ao salvar configurações: ${errorData.error || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
      <div className="flex justify-between items-center mb-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Configurações</h2>
          <p className="text-slate-500 mt-1">Gerencie os dados da empresa e as permissões de acesso ao sistema.</p>
        </div>
        {activeTab === 'empresa' && canEdit && (
          <button 
            onClick={handleSubmit}
            disabled={saving}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all shadow-sm ${
              saving 
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed' 
                : 'bg-orange-600 text-white hover:bg-orange-700 hover:shadow-md'
            }`}
          >
            <Save className="w-5 h-5" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        )}
      </div>

      {/* Tabs Principais */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar no-print">
        <button
          onClick={() => setActiveTab('empresa')}
          className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'empresa' 
              ? 'border-orange-600 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Dados da Empresa
        </button>
        <button
          onClick={() => setActiveTab('acesso')}
          className={`px-6 py-3 text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 ${
            activeTab === 'acesso' 
              ? 'border-orange-600 text-orange-600' 
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Shield className="w-4 h-4" />
          Perfil de Acesso
        </button>
      </div>

      {activeTab === 'empresa' ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-10">
              {/* Seção Logo */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-orange-500" />
                  Identidade Visual
                </h3>
                <div className="flex items-start gap-8 bg-slate-50 p-6 rounded-xl border border-slate-100">
                  <div className="relative group flex-shrink-0">
                    <div className="w-48 h-32 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shadow-sm transition-all group-hover:border-orange-400">
                      {empresa.logo ? (
                        <img src={empresa.logo} alt="Logo da Empresa" className="max-w-full max-h-full object-contain p-2" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400">
                          <Upload className="h-8 w-8 mb-2" />
                          <span className="text-xs font-medium">Sem logo</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col justify-center pt-2">
                    <h4 className="font-bold text-slate-800 text-base mb-1">Logo da Empresa</h4>
                    <p className="text-sm text-slate-500 mb-4 max-w-md leading-relaxed">
                      Esta logo será utilizada no cabeçalho de todos os relatórios gerados pelo sistema (Fichas de EPI, Diários de Obra e Relatórios Fotográficos).
                    </p>
                    <div className="relative inline-block">
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleLogoUpload}
                        disabled={!canEdit}
                        className={`absolute inset-0 w-full h-full opacity-0 z-10 ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                      />
                      <button 
                        type="button" 
                        disabled={!canEdit}
                        className={`px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 transition-all flex items-center gap-2 shadow-sm ${canEdit ? 'hover:bg-slate-50 hover:border-slate-300' : 'opacity-50 cursor-not-allowed'}`}
                      >
                        <Upload className="w-4 h-4" />
                        Escolher Imagem
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-3">Formatos aceitos: JPG, PNG ou WEBP. Tamanho recomendado: 400x200px.</p>
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Seção Dados */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-orange-500" />
                  Dados Cadastrais
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Razão Social</label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        type="text" 
                        name="razao_social"
                        value={empresa.razao_social}
                        disabled
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                        placeholder="Ex: Construções e Reformas Ltda" 
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Nome Fantasia</label>
                    <input 
                      type="text" 
                      name="nome_fantasia"
                      value={empresa.nome_fantasia}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                      placeholder="Ex: Gestão Pro Engenharia" 
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">CNPJ</label>
                    <input 
                      type="text" 
                      name="cnpj"
                      value={empresa.cnpj}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                      placeholder="00.000.000/0000-00" 
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">E-mail Corporativo</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        type="email" 
                        name="email"
                        value={empresa.email}
                        disabled
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                        placeholder="contato@empresa.com.br" 
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Telefone / WhatsApp</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        type="text" 
                        name="telefone"
                        value={empresa.telefone}
                        disabled
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                        placeholder="(00) 00000-0000" 
                      />
                    </div>
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-bold text-slate-700 mb-2">Endereço Completo</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-4 w-5 h-5 text-slate-400" />
                      <textarea 
                        name="endereco"
                        value={empresa.endereco}
                        disabled
                        rows={3}
                        className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium resize-none cursor-not-allowed" 
                        placeholder="Rua, Número, Bairro, Cidade - UF, CEP" 
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2 mt-4">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                      <Shield className="w-5 h-5 text-orange-500" />
                      Responsável Técnico
                    </h3>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Responsável Técnico</label>
                    <input 
                      type="text" 
                      name="responsavel_tecnico"
                      value={empresa.responsavel_tecnico}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Nº do Registro do Resp. Técnico</label>
                    <input 
                      type="text" 
                      name="registro_responsavel_tecnico"
                      value={empresa.registro_responsavel_tecnico}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Tipo do Documento</label>
                    <input 
                      type="text" 
                      name="tipo_documento"
                      value={empresa.tipo_documento}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Nº do Registro</label>
                    <input 
                      type="text" 
                      name="numero_registro"
                      value={empresa.numero_registro}
                      disabled
                      className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-medium cursor-not-allowed" 
                    />
                  </div>
                </div>
              </div>

              <hr className="border-slate-100" />

              {/* Seção Assinatura */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-orange-500" />
                  Plano de Assinatura
                </h3>
                
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Plano Atual</p>
                      <p className="text-lg font-bold text-slate-800">{empresa.plano_nome || 'Não definido'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Modalidade</p>
                      <p className="text-lg font-bold text-slate-800">{empresa.modalidade || 'Não definida'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-500 mb-1">Vencimento</p>
                      <p className="text-lg font-bold text-slate-800">
                        {empresa.data_termino 
                          ? new Date(empresa.data_termino.split('T')[0] + 'T12:00:00').toLocaleDateString('pt-BR') 
                          : 'Não definido'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <a 
                    href={`https://wa.me/5581987919091?text=${encodeURIComponent(`Desejo renovar minha assinatura\n\nDados do Cliente:\nID: ${empresa.id}\nRazão Social: ${empresa.razao_social}\nCNPJ: ${empresa.cnpj}\nE-mail: ${empresa.email}\nTelefone: ${empresa.telefone}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-all shadow-sm"
                  >
                    <CreditCard className="w-5 h-5" />
                    Renovar Assinatura
                  </a>
                  <a 
                    href={`https://wa.me/5581987919091?text=${encodeURIComponent(`Desejo fazer o upgrade do meu plano\n\nDados do Cliente:\nID: ${empresa.id}\nRazão Social: ${empresa.razao_social}\nCNPJ: ${empresa.cnpj}\nE-mail: ${empresa.email}\nTelefone: ${empresa.telefone}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-all shadow-sm"
                  >
                    <ArrowUpCircle className="w-5 h-5" />
                    Fazer Upgrade
                  </a>
                  <a 
                    href={`https://wa.me/5581987919091?text=${encodeURIComponent(`SAC Atendimento ao cliente\n\nDados do Cliente:\nID: ${empresa.id}\nRazão Social: ${empresa.razao_social}\nCNPJ: ${empresa.cnpj}\nE-mail: ${empresa.email}\nTelefone: ${empresa.telefone}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition-all shadow-sm"
                  >
                    <MessageCircle className="w-5 h-5" />
                    SAC / Suporte
                  </a>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Sub-tabs para Perfil de Acesso */}
          <div className="flex gap-4 p-1 bg-slate-100 rounded-xl w-fit">
            <button
              onClick={() => setActiveSubTab('setor')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                activeSubTab === 'setor' 
                  ? 'bg-white text-orange-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Shield className="w-4 h-4" />
              Acesso por Setor
            </button>
            <button
              onClick={() => setActiveSubTab('individual')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all flex items-center gap-2 ${
                activeSubTab === 'individual' 
                  ? 'bg-white text-orange-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <User className="w-4 h-4" />
              Acesso Individual
            </button>
          </div>

          {activeSubTab === 'setor' ? (
            <AcessoSetoresTab modulosPermitidos={empresa.modulos_permitidos} />
          ) : (
            <AcessoIndividualTab modulosPermitidos={empresa.modulos_permitidos} />
          )}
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
