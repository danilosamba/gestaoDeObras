import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, Filter, Plus, Edit, Eye, X, Calendar, MapPin, User, FileText, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import PageTour from '../components/PageTour';

export default function Obras() {
  const navigate = useNavigate();
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedObra, setSelectedObra] = useState<any>(null);

  useEffect(() => {
    const fetchObras = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/obras', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setObras(data);
        } else {
          toast.error('Erro ao carregar obras');
        }
      } catch (err) {
        console.error(err);
        toast.error('Erro ao carregar obras');
      } finally {
        setLoading(false);
      }
    };
    fetchObras();
  }, []);

  const tourSteps = [
    {
      target: '#btn-nova-obra',
      content: 'Clique aqui para cadastrar sua primeira obra e começar a gerenciar seus projetos.',
      disableBeacon: true,
    }
  ];

  return (
    <div className="p-4 sm:p-8 flex flex-col gap-4 sm:gap-6">
      <PageTour tourKey="obras" steps={tourSteps} />
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="w-full md:max-w-md">
          <label className="relative block">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
              <Search className="w-5 h-5" />
            </span>
            <input 
              type="text" 
              placeholder="Buscar por nome, contrato..." 
              className="block w-full rounded-xl border-none bg-white py-3 pl-12 pr-4 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 text-sm shadow-sm"
            />
          </label>
        </div>
        <div className="flex flex-wrap md:flex-nowrap gap-2 w-full md:w-auto">
          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide flex-1 md:flex-none">
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-bold whitespace-nowrap shrink-0">
              Todas
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200 shrink-0">
              Em Andamento
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200 shrink-0">
              Concluídas
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200 shrink-0">
              Atrasadas
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-xs font-bold whitespace-nowrap hover:bg-slate-50 border border-slate-200 shrink-0">
              <Filter className="w-4 h-4" />
              Filtros
            </button>
          </div>
          <button 
            id="btn-nova-obra"
            onClick={() => navigate('/obras/nova')}
            className="flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-lg font-bold transition-all shadow-sm w-full md:w-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Obra</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nome da Obra</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nº Contrato</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Contratante</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Valor</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Carregando...</td></tr>
              ) : obras.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Nenhuma obra cadastrada.</td></tr>
              ) : (
                obras.map((obra: any) => (
                  <tr key={obra.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 overflow-hidden">
                          {obra.logo_orgao ? (
                            <img src={obra.logo_orgao} alt="Logo" className="w-full h-full object-cover" />
                          ) : (
                            <Building2 className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{obra.nome}</p>
                          <p className="text-xs text-slate-500">{obra.cidade}, {obra.estado}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-mono">{obra.n_contrato}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{obra.contratante}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span>
                        {obra.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-900 truncate max-w-[150px]" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(obra.valor)}>
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(obra.valor)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => navigate(`/obras/editar/${obra.id}`)}
                          className="p-2 text-slate-400 hover:text-orange-500 transition-colors" 
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setSelectedObra(obra)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-orange-500 hover:text-white transition-all"
                        >
                          <Eye className="w-3 h-3" />
                          Ver Detalhes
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

      {/* Detalhes Modal */}
      {selectedObra && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex justify-between items-center z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{selectedObra.nome}</h3>
                  <p className="text-sm text-slate-500">{selectedObra.n_contrato ? `Contrato: ${selectedObra.n_contrato}` : 'Sem contrato registrado'}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedObra(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Info Card 1 */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-orange-500" />
                    Dados Principais
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="block text-xs text-slate-500">Contratante</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.contratante || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">CNO</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.cno || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Nº ART / RRT</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.n_art || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Status</span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span>
                        {selectedObra.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Info Card 2 */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    Localização
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="block text-xs text-slate-500">Endereço</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.endereco || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Cidade/UF</span>
                      <span className="text-sm font-medium text-slate-900">
                        {selectedObra.cidade ? `${selectedObra.cidade} - ${selectedObra.estado}` : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Info Card 3 */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-orange-500" />
                    Prazos
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <div>
                        <span className="block text-xs text-slate-500">Data de Início</span>
                        <span className="text-sm font-medium text-slate-900">
                          {selectedObra.data_inicio ? new Date(selectedObra.data_inicio).toLocaleDateString('pt-BR') : '-'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Data de Término</span>
                        <span className="text-sm font-medium text-slate-900">
                          {selectedObra.data_termino ? new Date(selectedObra.data_termino).toLocaleDateString('pt-BR') : '-'}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Prazo Total</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.prazo ? `${selectedObra.prazo} dias` : '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Info Card 4 */}
                <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                  <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <User className="w-4 h-4 text-orange-500" />
                    Fiscalização
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <span className="block text-xs text-slate-500">Fiscal Responsável</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.fiscal || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Contato</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.telefone_fiscal || '-'}</span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">E-mail</span>
                      <span className="text-sm font-medium text-slate-900">{selectedObra.email_fiscal || '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Valor Total */}
                <div className="md:col-span-2 bg-orange-50 rounded-xl p-5 border border-orange-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                      <DollarSign className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-sm font-bold text-orange-800">Valor Total da Obra</span>
                      <span className="text-2xl font-black text-orange-600 truncate max-w-[200px]" title={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedObra.valor || 0)}>
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedObra.valor || 0)}
                      </span>
                      {selectedObra.quantidade_obra && selectedObra.unidade_medida && selectedObra.valor && (
                        <p className="text-xs text-orange-700 mt-1">
                          O valor do <strong>{selectedObra.unidade_medida}</strong> da obra é <strong>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(selectedObra.valor) / Number(selectedObra.quantidade_obra))}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                  {selectedObra.logo_orgao && (
                    <img src={selectedObra.logo_orgao} alt="Logo do Órgão" className="h-12 object-contain" />
                  )}
                </div>

              </div>
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-2xl">
              <button 
                onClick={() => setSelectedObra(null)}
                className="px-6 py-2 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors"
              >
                Fechar
              </button>
              <button 
                onClick={() => navigate(`/obras/editar/${selectedObra.id}`)}
                className="flex items-center gap-2 px-6 py-2 bg-orange-500 text-white rounded-lg text-sm font-bold hover:bg-orange-600 transition-colors"
              >
                <Edit className="w-4 h-4" />
                Editar Obra
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
