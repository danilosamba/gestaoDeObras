import React, { useState, useEffect } from 'react';
import { Building2, Users, AlertCircle, Calendar } from 'lucide-react';

export default function SuperAdminDashboard() {
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmpresas();
  }, []);

  const fetchEmpresas = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/super-admin/empresas', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setEmpresas(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const ativos = empresas.filter(e => e.status === 'Ativo').length;
  const novos = empresas.filter(e => {
    const dataInicio = new Date(e.data_inicio);
    const hoje = new Date();
    return dataInicio.getMonth() === hoje.getMonth() && dataInicio.getFullYear() === hoje.getFullYear();
  }).length;

  const expirandoEsteMes = empresas.filter(e => {
    if (!e.data_termino) return false;
    const dataTermino = new Date(e.data_termino);
    const hoje = new Date();
    return dataTermino.getMonth() === hoje.getMonth() && dataTermino.getFullYear() === hoje.getFullYear();
  });

  if (loading) return <div className="p-8">Carregando...</div>;

  return (
    <div className="p-8 flex flex-col gap-6">
      <h2 className="text-2xl font-bold text-gray-800">Dashboard Super Admin</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-4 bg-blue-100 rounded-lg text-blue-600">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Novos Clientes (Mês)</p>
            <p className="text-3xl font-bold text-gray-800">{novos}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex items-center gap-4">
          <div className="p-4 bg-green-100 rounded-lg text-green-600">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Clientes Ativos</p>
            <p className="text-3xl font-bold text-gray-800">{ativos}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-800">Todos os Clientes</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Empresa</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Início</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Término</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Plano</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {empresas.map(empresa => (
                  <tr key={empresa.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{empresa.nome_fantasia}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(empresa.data_inicio).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {empresa.data_termino ? new Date(empresa.data_termino).toLocaleDateString('pt-BR') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{empresa.modalidade}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        empresa.status === 'Ativo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {empresa.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-orange-50">
            <h3 className="text-lg font-bold text-orange-800 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Expirando este mês
            </h3>
          </div>
          <div className="p-4">
            {expirandoEsteMes.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">Nenhum cliente expirando este mês.</p>
            ) : (
              <ul className="space-y-4">
                {expirandoEsteMes.map(empresa => (
                  <li key={empresa.id} className="flex flex-col gap-1 p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="font-semibold text-gray-800">{empresa.nome_fantasia}</span>
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Expira em: {new Date(empresa.data_termino).toLocaleDateString('pt-BR')}
                    </span>
                    <span className="text-xs text-gray-500">Contato: {empresa.telefone}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
