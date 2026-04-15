import { useState, useEffect } from 'react';

export type PermissionLevel = 'Total' | 'Consulta' | 'Nenhum';

export function usePermissions() {
  const [user, setUser] = useState<any>(null);
  const [acessoSetores, setAcessoSetores] = useState<Record<string, Record<string, PermissionLevel>>>({});
  const [acessoIndividual, setAcessoIndividual] = useState<Record<number, Record<string, PermissionLevel>>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userDataStr = localStorage.getItem('user');
        if (!token || !userDataStr) {
          setIsLoading(false);
          return;
        }
        
        const userData = JSON.parse(userDataStr);
        setUser(userData);

        const [resSetores, resIndividual] = await Promise.all([
          fetch('/api/configuracao-acesso-setores', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-individual', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (resSetores.ok) {
          setAcessoSetores(await resSetores.json());
        }
        if (resIndividual.ok) {
          setAcessoIndividual(await resIndividual.json());
        }
      } catch (err) {
        console.error('Failed to fetch permissions', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const getPermission = (moduleName: string): PermissionLevel => {
    if (!user) return 'Nenhum';
    if (user.perfil === 'Administrador' || user.perfil === 'Administrador do Sistema' || user.perfil === 'Super Admin') {
      return 'Total';
    }

    if (acessoIndividual[user.id] && acessoIndividual[user.id][moduleName]) {
      return acessoIndividual[user.id][moduleName];
    }

    if (user.setor && acessoSetores[moduleName] && acessoSetores[moduleName][user.setor]) {
      return acessoSetores[moduleName][user.setor];
    }

    // Default if no config exists
    const hasSectorConfig = Object.keys(acessoSetores).length > 0;
    const hasIndividualConfig = Object.keys(acessoIndividual).length > 0;
    if (!hasSectorConfig && !hasIndividualConfig) return 'Total';

    return 'Nenhum';
  };

  return { getPermission, isLoading, user };
}
