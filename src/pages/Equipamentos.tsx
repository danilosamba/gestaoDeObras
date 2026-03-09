import { useState } from 'react';
import { Plus, Search, Filter, Truck, MapPin, User, Settings } from 'lucide-react';

export default function Equipamentos() {
  const [equipamentos, setEquipamentos] = useState([
    { id: 1, nome: 'Betoneira 400L', tipo: 'Máquina', patrimonio: 'EQ-001', status: 'Em Uso', obra: 'Residencial Alpha', responsavel: 'Mestre João' },
    { id: 2, nome: 'Martelete Rompedor', tipo: 'Ferramenta', patrimonio: 'EQ-002', status: 'Manutenção', obra: '-', responsavel: 'Oficina' },
    { id: 3, nome: 'Andaime Tubular', tipo: 'Estrutura', patrimonio: 'EQ-003', status: 'Disponível', obra: 'Almoxarifado', responsavel: 'Estoque' },
  ]);

  return (
    <div className="p-8 flex flex-col gap-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Gestão de Equipamentos</h2>
        <div className="flex gap-4">
          <button className="bg-orange-500 text-white px-6 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-orange-600 transition-colors">
            <Plus className="w-5 h-5" />
            Novo Equipamento
          </button>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2">
          <button className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-sm text-gray-600 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </button>
        </div>
        <div className="relative w-64">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            placeholder="Buscar equipamento..." 
            className="block w-full pl-10 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 transition-all outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Equipamento</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Patrimônio</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Localização</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Responsável</th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {equipamentos.map((eq) => (
              <tr key={eq.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-bold text-gray-900">{eq.nome}</div>
                      <div className="text-xs text-gray-500">{eq.tipo}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">{eq.patrimonio}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="w-4 h-4 mr-1 text-slate-400" />
                    {eq.obra}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="w-4 h-4 mr-1 text-slate-400" />
                    {eq.responsavel}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                    eq.status === 'Em Uso' ? 'bg-blue-100 text-blue-800' :
                    eq.status === 'Disponível' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {eq.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex justify-end gap-3 text-gray-400">
                    <button className="hover:text-orange-500" title="Movimentar"><Truck className="w-5 h-5" /></button>
                    <button className="hover:text-blue-500" title="Configurações"><Settings className="w-5 h-5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
