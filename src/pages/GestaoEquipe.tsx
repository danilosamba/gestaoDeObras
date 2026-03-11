import { useState, useEffect } from 'react';
import { Search, Filter, Plus, FileText, Printer, Building, Users as UsersIcon, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function GestaoEquipe() {
  const [obras, setObras] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [empresa, setEmpresa] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [isAlocacaoModalOpen, setIsAlocacaoModalOpen] = useState(false);
  const [selectedObraId, setSelectedObraId] = useState('');
  const [isSelectingEmployees, setIsSelectingEmployees] = useState(false);
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [resObras, resUsuarios, resEmpresa] = await Promise.all([
        fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/empresa', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (resObras.ok) setObras(await resObras.json());
      if (resUsuarios.ok) setUsuarios(await resUsuarios.json());
      if (resEmpresa.ok) setEmpresa(await resEmpresa.json());
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAlocacao = () => {
    setSelectedObraId('');
    setIsSelectingEmployees(false);
    setSelectedEmployees([]);
    setIsAlocacaoModalOpen(true);
  };

  const handleSelectObra = () => {
    if (!selectedObraId) {
      toast.error('Selecione uma obra');
      return;
    }
    setIsSelectingEmployees(true);
  };

  const toggleEmployee = (id: number) => {
    setSelectedEmployees(prev => 
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    );
  };

  const getImageDimensions = (dataUrl: string): Promise<{width: number, height: number}> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.width, height: img.height });
      };
      img.src = dataUrl;
    });
  };

  const printAlocacao = async () => {
    if (selectedEmployees.length === 0) {
      toast.error('Selecione pelo menos um funcionário');
      return;
    }

    const obra = obras.find((o: any) => o.id === Number(selectedObraId));
    if (!obra) return;

    const employees = usuarios.filter((u: any) => selectedEmployees.includes(u.id));

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Header
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ALOCAÇÃO DE OBRA', pageWidth / 2, 20, { align: 'center' });

    if (empresa.logo) {
      try {
        const format = empresa.logo.substring("data:image/".length, empresa.logo.indexOf(";base64")).toUpperCase();
        const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'JPEG';
        const dims = await getImageDimensions(empresa.logo);
        if (dims.width > 0 && dims.height > 0) {
          const maxWidth = 30;
          const maxHeight = 15;
          const ratio = Math.min(maxWidth / dims.width, maxHeight / dims.height);
          const w = dims.width * ratio;
          const h = dims.height * ratio;
          doc.addImage(empresa.logo, validFormat, 14, 10, w, h);
        }
      } catch (e) {}
    } else {
      doc.setFontSize(10);
      doc.text(empresa.nome_fantasia || 'Sua Empresa', 14, 20);
    }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    // Obra Info Box
    doc.rect(14, 30, pageWidth - 28, 34);
    
    doc.setFont('helvetica', 'bold');
    doc.text('OBRA:', 16, 35);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.nome || '', 16, 40);
    
    doc.setFont('helvetica', 'bold');
    doc.text('ENDEREÇO:', 100, 35);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.endereco || '', 100, 40);
    
    doc.line(14, 43, pageWidth - 14, 43);
    
    doc.setFont('helvetica', 'bold');
    doc.text('CONTRATADA:', 16, 48);
    doc.setFont('helvetica', 'normal');
    doc.text(obra.contratante || '', 16, 53);
    
    doc.line(14, 56, pageWidth - 14, 56);
    
    doc.setFont('helvetica', 'bold');
    doc.text('DATA DA ALOCAÇÃO:', 16, 61);
    doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleDateString('pt-BR'), 55, 61);

    autoTable(doc, {
      startY: 70,
      head: [['NOME', 'CARGO/FUNÇÃO', 'SETOR']],
      body: employees.map((e: any) => [e.nome, e.cargo || '-', e.setor || '-']),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const printEPI = async (employee: any) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    const drawEPISection = async (isCompanyCopy: boolean, startY: number) => {
      // Header
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('FICHA DE CONTROLE DE EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL - EPI', pageWidth / 2, startY + 10, { align: 'center' });
      
      doc.setFontSize(9);
      doc.text(isCompanyCopy ? 'VIA DA EMPRESA' : 'VIA DO FUNCIONÁRIO', pageWidth / 2, startY + 15, { align: 'center' });

      if (empresa.logo) {
        try {
          const format = empresa.logo.substring("data:image/".length, empresa.logo.indexOf(";base64")).toUpperCase();
          const validFormat = ['JPEG', 'PNG', 'WEBP'].includes(format) ? format : 'JPEG';
          const dims = await getImageDimensions(empresa.logo);
          if (dims.width > 0 && dims.height > 0) {
            const maxWidth = 25;
            const maxHeight = 12;
            const ratio = Math.min(maxWidth / dims.width, maxHeight / dims.height);
            const w = dims.width * ratio;
            const h = dims.height * ratio;
            doc.addImage(empresa.logo, validFormat, 14, startY + 5, w, h);
          }
        } catch (e) {}
      }

      // Employee Info
      doc.rect(14, startY + 20, pageWidth - 28, 15);
      doc.setFont('helvetica', 'bold');
      doc.text('NOME DO FUNCIONÁRIO:', 16, startY + 25);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.nome || '', 60, startY + 25);

      doc.setFont('helvetica', 'bold');
      doc.text('FUNÇÃO:', 16, startY + 31);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.cargo || '', 35, startY + 31);

      doc.setFont('helvetica', 'bold');
      doc.text('DATA DE ADMISSÃO:', 100, startY + 31);
      doc.setFont('helvetica', 'normal');
      doc.text(employee.data_admissao ? new Date(employee.data_admissao).toLocaleDateString('pt-BR') : '-', 140, startY + 31);

      // Legal Text
      doc.setFontSize(7);
      const legalText = `Declaro para os devidos fins que recebi da empresa ${empresa.razao_social || empresa.nome_fantasia || '___________________________'}, os Equipamentos de Proteção Individual (EPIs) abaixo relacionados, comprometendo-me a:
1. Usá-los apenas para a finalidade a que se destinam; 2. Responsabilizar-me por sua guarda e conservação; 3. Comunicar ao empregador qualquer alteração que os torne impróprios para uso; 4. Cumprir as determinações do empregador sobre o uso adequado.
Estou ciente de que o uso é obrigatório e que o descumprimento constitui ato faltoso, sujeito a sanções disciplinares conforme NR 01, NR 06 e Artigos 158 e 482 da CLT.`;
      
      const splitLegalText = doc.splitTextToSize(legalText, pageWidth - 28);
      doc.text(splitLegalText, 14, startY + 40);

      // EPI Table
      const epis = [
        'Capacete de Segurança',
        'Óculos de Segurança',
        'Protetor Auricular',
        'Máscara de Proteção',
        'Luvas de Segurança',
        'Cinto de Segurança',
        'Calçado de Segurança',
        'Uniforme (Camisa/Calça)'
      ];

      autoTable(doc, {
        startY: startY + 52,
        head: [['EPI', 'CA', 'DATA ENTREGA', 'ASSINATURA', 'DATA DEVOLUÇÃO']],
        body: epis.map(epi => [epi, '', '', '', '']),
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
        margin: { left: 14, right: 14 }
      });

      const finalY = (doc as any).lastAutoTable.finalY;

      // Signature
      doc.line(pageWidth / 2 - 40, finalY + 20, pageWidth / 2 + 40, finalY + 20);
      doc.setFont('helvetica', 'bold');
      doc.text('Assinatura do Funcionário', pageWidth / 2, finalY + 24, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.text(`Data: ____/____/______`, pageWidth / 2, finalY + 29, { align: 'center' });
    };

    await drawEPISection(true, 0); // Company Copy
    
    // Cut line
    doc.setLineDashPattern([2, 2], 0);
    doc.line(10, 148, pageWidth - 10, 148);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(8);
    doc.text('--------------------------------------------------------- CORTAR AQUI ---------------------------------------------------------', pageWidth / 2, 147, { align: 'center' });

    await drawEPISection(false, 150); // Employee Copy

    doc.autoPrint();
    window.open(doc.output('bloburl'), '_blank');
  };

  const employeesInSetorObra = usuarios.filter((u: any) => u.setor?.toLowerCase().includes('obra'));

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <UsersIcon className="w-6 h-6 text-orange-500" />
          Gestão de Equipe
        </h2>
        <div className="flex gap-4">
          <button 
            onClick={handleOpenAlocacao}
            className="bg-orange-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nova Alocação
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-lg font-bold text-slate-800">Equipe de Obras</h3>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Buscar funcionário..." 
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none w-64"
              />
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left py-4 px-6 text-sm font-bold text-slate-700">Funcionário</th>
                <th className="text-left py-4 px-6 text-sm font-bold text-slate-700">Cargo</th>
                <th className="text-left py-4 px-6 text-sm font-bold text-slate-700">Setor</th>
                <th className="text-right py-4 px-6 text-sm font-bold text-slate-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8 text-slate-500">Carregando...</td></tr>
              ) : employeesInSetorObra.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-slate-500">Nenhum funcionário no setor 'Obra' encontrado.</td></tr>
              ) : (
                employeesInSetorObra.map((user: any) => (
                  <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                          {user.nome.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{user.nome}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-sm text-slate-600">{user.cargo || '-'}</td>
                    <td className="py-4 px-6 text-sm text-slate-600">
                      <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
                        {user.setor || '-'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button 
                        onClick={() => printEPI(user)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Imprimir Ficha de EPI"
                      >
                        <Printer className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alocação Modal */}
      {isAlocacaoModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
              <h3 className="text-lg font-bold text-slate-800">
                {isSelectingEmployees ? 'Selecionar Funcionários' : 'Nova Alocação - Selecionar Obra'}
              </h3>
              <button 
                onClick={() => setIsAlocacaoModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              {!isSelectingEmployees ? (
                <div className="space-y-4">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Selecione a Obra para Alocação</label>
                  <select 
                    value={selectedObraId}
                    onChange={e => setSelectedObraId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option value="">Selecione uma obra...</option>
                    {obras.map((obra: any) => (
                      <option key={obra.id} value={obra.id}>{obra.nome}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <p className="text-sm text-slate-600">
                      Selecione os funcionários do setor 'Obra' para alocar em: 
                      <span className="font-bold text-slate-800 ml-1">
                        {obras.find((o: any) => o.id === Number(selectedObraId))?.nome}
                      </span>
                    </p>
                    <span className="text-sm font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
                      {selectedEmployees.length} selecionados
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {employeesInSetorObra.map((user: any) => {
                      const isSelected = selectedEmployees.includes(user.id);
                      return (
                        <div 
                          key={user.id}
                          onClick={() => toggleEmployee(user.id)}
                          className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center justify-between ${
                            isSelected ? 'border-orange-500 bg-orange-50' : 'border-slate-200 hover:border-orange-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                              isSelected ? 'bg-orange-500 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {user.nome.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className={`font-bold ${isSelected ? 'text-orange-900' : 'text-slate-800'}`}>{user.nome}</p>
                              <p className={`text-xs ${isSelected ? 'text-orange-700' : 'text-slate-500'}`}>{user.cargo || 'Sem cargo'}</p>
                            </div>
                          </div>
                          {isSelected && <Check className="w-5 h-5 text-orange-500" />}
                        </div>
                      );
                    })}
                    {employeesInSetorObra.length === 0 && (
                      <div className="col-span-full text-center py-8 text-slate-500">
                        Nenhum funcionário no setor 'Obra' encontrado.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 flex-shrink-0">
              <button 
                type="button"
                onClick={() => isSelectingEmployees ? setIsSelectingEmployees(false) : setIsAlocacaoModalOpen(false)}
                className="px-6 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 transition-colors"
              >
                {isSelectingEmployees ? 'Voltar' : 'Cancelar'}
              </button>
              
              {!isSelectingEmployees ? (
                <button 
                  onClick={handleSelectObra}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-colors"
                >
                  Continuar
                </button>
              ) : (
                <button 
                  onClick={printAlocacao}
                  disabled={selectedEmployees.length === 0}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Alocação
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
