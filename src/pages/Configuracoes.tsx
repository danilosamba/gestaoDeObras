import React, { useState, useEffect } from 'react';
import { Upload, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Configuracoes() {
  const [empresa, setEmpresa] = useState({
    razao_social: '',
    nome_fantasia: '',
    cnpj: '',
    endereco: '',
    telefone: '',
    email: '',
    logo: ''
  });

  useEffect(() => {
    const savedConfig = localStorage.getItem('empresa_config');
    if (savedConfig) {
      try {
        setEmpresa(JSON.parse(savedConfig));
      } catch (e) {
        console.error('Erro ao carregar configurações', e);
      }
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmpresa({ ...empresa, [e.target.name]: e.target.value });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEmpresa({ ...empresa, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('empresa_config', JSON.stringify(empresa));
    toast.success('Configurações salvas com sucesso!');
  };

  return (
    <div className="p-8 flex flex-col gap-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Configurações da Empresa</h2>

      <div className="max-w-4xl bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-6 border-b pb-4">Dados Cadastrais</h3>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center space-x-8 mb-8">
              <div className="relative group">
                <div className="w-24 h-24 rounded-lg bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                  {empresa.logo ? (
                    <img src={empresa.logo} alt="Logo da Empresa" className="w-full h-full object-cover" />
                  ) : (
                    <Upload className="h-10 w-10 text-gray-400" />
                  )}
                </div>
              </div>
              <div>
                <h4 className="font-medium text-gray-800">Logo da Empresa</h4>
                <p className="text-sm text-gray-500">Recomendado: JPG ou PNG de até 2MB (200x200px)</p>
                <div className="relative mt-2">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleLogoUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <button type="button" className="text-sm font-semibold text-orange-600 hover:underline">
                    Fazer upload de nova foto
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Razão Social</label>
                <input 
                  type="text" 
                  name="razao_social"
                  value={empresa.razao_social}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="Ex: Construções e Reformas Ltda" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome Fantasia</label>
                <input 
                  type="text" 
                  name="nome_fantasia"
                  value={empresa.nome_fantasia}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="Ex: Gestão Pro Engenharia" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CNPJ</label>
                <input 
                  type="text" 
                  name="cnpj"
                  value={empresa.cnpj}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="00.000.000/0000-00" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-mail Corporativo</label>
                <input 
                  type="email" 
                  name="email"
                  value={empresa.email}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="contato@empresa.com.br" 
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefone / WhatsApp</label>
                <input 
                  type="text" 
                  name="telefone"
                  value={empresa.telefone}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="(00) 00000-0000" 
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Endereço Completo</label>
                <input 
                  type="text" 
                  name="endereco"
                  value={empresa.endereco}
                  onChange={handleChange}
                  className="w-full rounded-lg border-gray-300 focus:ring-orange-500 focus:border-orange-500 p-2 border outline-none" 
                  placeholder="Rua, número, bairro, cidade - UF" 
                />
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-gray-100 flex items-center justify-end space-x-4">
              <button type="button" className="px-6 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition">
                Cancelar
              </button>
              <button type="submit" className="px-8 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg shadow-sm transition">
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
