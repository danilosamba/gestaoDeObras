import React, { useState, useEffect } from 'react';
import { Upload, FileText, AlertTriangle, CheckCircle2, Building2, Wallet, Info, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface ImportarNfTabProps {
  estoqueId: number;
  obraId: number;
}

export default function ImportarNfTab({ estoqueId, obraId }: ImportarNfTabProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [caixas, setCaixas] = useState<any[]>([]);
  const [obras, setObras] = useState<any[]>([]);
  const [categoriasFinanceiras, setCategoriasFinanceiras] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    caixa_id: '',
    obra_id: obraId.toString(),
    obra_vinculada_id: '',
    categoria_id: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const [caixasRes, obrasRes, categoriasRes] = await Promise.all([
          fetch('/api/caixas', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/categorias-financeiras', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (caixasRes.ok && obrasRes.ok && categoriasRes.ok) {
          setCaixas(await caixasRes.json());
          setObras(await obrasRes.json());
          setCategoriasFinanceiras(await categoriasRes.json());
        }
      } catch (error) {
        console.error('Error fetching data for NF import:', error);
        toast.error('Erro ao carregar dados auxiliares');
      }
    };

    fetchData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'text/xml' || selectedFile.name.endsWith('.xml')) {
        setFile(selectedFile);
      } else {
        toast.error('Por favor, selecione um arquivo XML válido.');
        e.target.value = '';
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const parseNFXML = async (xmlFile: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(content, "text/xml");
          
          // Check for parsing errors
          const parseError = xmlDoc.getElementsByTagName("parsererror");
          if (parseError.length > 0) {
            throw new Error("Erro ao processar o arquivo XML.");
          }

          const products: any[] = [];
          
          // Standard NFe structure: det -> prod
          const detElements = xmlDoc.getElementsByTagName("det");
          
          if (detElements.length > 0) {
            for (let i = 0; i < detElements.length; i++) {
              const prod = detElements[i].getElementsByTagName("prod")[0];
              if (prod) {
                const cProd = prod.getElementsByTagName("cProd")[0]?.textContent || "";
                const xProd = prod.getElementsByTagName("xProd")[0]?.textContent || "";
                const qCom = parseFloat(prod.getElementsByTagName("qCom")[0]?.textContent || "0");
                const vUnCom = parseFloat(prod.getElementsByTagName("vUnCom")[0]?.textContent || "0");
                const uCom = prod.getElementsByTagName("uCom")[0]?.textContent || "UN";

                products.push({
                  codigo: cProd,
                  nome: xProd,
                  quantidade: qCom,
                  valor_unitario: vUnCom,
                  unidade: uCom,
                  descricao: xProd // Using xProd as description as well
                });
              }
            }
          } else {
            // Fallback for different XML structures or simple simulation if no 'det' found
            // In a real scenario, we'd handle more formats
            throw new Error("Estrutura de Nota Fiscal não reconhecida no XML.");
          }

          resolve(products);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Erro ao ler o arquivo."));
      reader.readAsText(xmlFile);
    });
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error('Selecione um arquivo XML');
      return;
    }

    if (!formData.caixa_id || !formData.categoria_id) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      // 1. Parse the actual XML file
      const productsFromXml = await parseNFXML(file);
      
      if (productsFromXml.length === 0) {
        throw new Error("Nenhum produto encontrado no XML.");
      }

      const valorTotalNf = productsFromXml.reduce((acc, p) => acc + (p.quantidade * p.valor_unitario), 0);
      const categoriaNome = categoriasFinanceiras.find(c => c.id === Number(formData.categoria_id))?.nome || '';

      // 2. Register/Update Products in Estoque
      for (const prod of productsFromXml) {
        await fetch('/api/estoque-produtos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            estoque_id: estoqueId,
            codigo: prod.codigo,
            nome: prod.nome,
            unidade_medida: prod.unidade,
            estoque_atual: prod.quantidade,
            custo_unitario: prod.valor_unitario,
            descricao: prod.descricao,
            categoria: categoriaNome // Applying the selected category to the products
          })
        });
      }

      // 3. Create Financial Record (Contas a Pagar)
      await fetch('/api/transacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          tipo: 'despesa',
          descricao: `NF Importada - ${file.name}`,
          valor: valorTotalNf,
          data_vencimento: new Date().toISOString().split('T')[0],
          status: 'pendente',
          caixa_id: Number(formData.caixa_id),
          obra_id: obraId,
          categoria_id: Number(formData.categoria_id),
          observacoes: 'Gerado automaticamente pela importação de XML no Estoque.'
        })
      });

      toast.success('Nota Fiscal importada com sucesso!');
      setFile(null);
      // Reset file input
      const fileInput = document.getElementById('xml-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

    } catch (error: any) {
      console.error('Error importing NF:', error);
      toast.error(error.message || 'Erro ao importar Nota Fiscal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <Upload className="w-5 h-5 text-orange-500" />
          Importação de Nota Fiscal (XML)
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Faça o upload do XML da nota fiscal para cadastrar produtos automaticamente e integrar com o financeiro.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-8 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">Como funciona a importação?</p>
          <ul className="list-disc pl-4 space-y-1 text-blue-700">
            <li>Os produtos da nota serão adicionados ao estoque desta obra.</li>
            <li>Se o código do produto já existir, a quantidade será somada ao estoque atual.</li>
            <li>Uma conta a pagar será gerada automaticamente no módulo Financeiro com o valor total da nota.</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleImport} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* File Upload Section */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Arquivo XML da Nota Fiscal *
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-xl hover:border-orange-500 transition-colors bg-slate-50">
              <div className="space-y-2 text-center">
                <FileText className="mx-auto h-10 w-10 text-slate-400" />
                <div className="flex text-sm text-slate-600 justify-center">
                  <label
                    htmlFor="xml-upload"
                    className="relative cursor-pointer bg-white rounded-md font-medium text-orange-600 hover:text-orange-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-orange-500 px-2 py-1"
                  >
                    <span>Selecione um arquivo</span>
                    <input
                      id="xml-upload"
                      name="xml-upload"
                      type="file"
                      accept=".xml,text/xml"
                      className="sr-only"
                      onChange={handleFileChange}
                    />
                  </label>
                  <p className="pl-1 py-1">ou arraste e solte</p>
                </div>
                <p className="text-xs text-slate-500">Apenas arquivos XML</p>
                {file && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-sm text-emerald-600 bg-emerald-50 py-2 px-4 rounded-lg inline-flex">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-medium">{file.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Integration Fields */}
          <div className="space-y-6 md:col-span-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b pb-2 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-slate-400" />
              Integração Financeira
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Caixa de Pagamento *
                </label>
                <select
                  name="caixa_id"
                  required
                  value={formData.caixa_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Selecione um caixa...</option>
                  {caixas.map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Categoria de Contas *
                </label>
                <select
                  name="categoria_id"
                  required
                  value={formData.categoria_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Selecione uma categoria...</option>
                  {categoriasFinanceiras.filter(c => c.tipo === 'despesa').map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Obra do Estoque
                </label>
                <div className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-600 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-slate-400" />
                  {obras.find(o => o.id === obraId)?.nome || 'Carregando...'}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Obra Vinculada (Opcional)
                </label>
                <select
                  name="obra_vinculada_id"
                  value={formData.obra_vinculada_id}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Nenhuma</option>
                  {obras.filter(o => o.id !== obraId).map(o => (
                    <option key={o.id} value={o.id}>{o.nome}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-slate-200">
          <button
            type="submit"
            disabled={loading || !file}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-8 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Importar e Processar
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
