/**
 * Script de migração do IndexedDB para o Banco de Dados PHP/MySQL.
 * Instruções:
 * 1. Faça login no sistema.
 * 2. Abra o Console do Navegador (F12 -> Console).
 * 3. Cole este script e aperte Enter.
 */

(async () => {
    console.log('Iniciando migração de dados...');

    const initDB = () => {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('mock_db_storage', 1);
            request.onsuccess = (e) => resolve(e.target.result);
            request.onerror = () => reject(request.error);
        });
    };

    const getFromIDB = async (key) => {
        try {
            const db = await initDB();
            return new Promise((resolve, reject) => {
                const tx = db.transaction('store', 'readonly');
                const store = tx.objectStore('store');
                const request = store.get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
        } catch (e) {
            console.warn('Falha ao ler do IndexedDB', e);
            return null;
        }
    };

    const token = localStorage.getItem('token');
    if (!token) {
        console.error('Erro: Token não encontrado. Faça login primeiro.');
        return;
    }

    const dbStr = await getFromIDB('mock_db');
    if (!dbStr) {
        console.error('Erro: Dados do mock_db não encontrados no IndexedDB.');
        return;
    }

    const memoryDb = typeof dbStr === 'string' ? JSON.parse(dbStr) : dbStr;
    console.log('Dados recuperados do IndexedDB:', memoryDb);

    // Mapeamento de coleções para endpoints
    const migrations = [
        { key: 'planos', endpoint: '/api/super-admin/planos', method: 'PUT', bulk: true },
        { key: 'empresas', endpoint: '/api/super-admin/empresas', method: 'POST' },
        { key: 'obras', endpoint: '/api/obras', method: 'POST' },
        { key: 'usuarios', endpoint: '/api/usuarios', method: 'POST' },
        { key: 'configuracaoAcessoSetores', endpoint: '/api/configuracao-acesso-setores', method: 'PUT', single: true },
        { key: 'configuracaoAcessoIndividual', endpoint: '/api/configuracao-acesso-individual', method: 'PUT', single: true }
    ];

    for (const mig of migrations) {
        const data = memoryDb[mig.key];
        if (!data) continue;

        console.log(`Migrando ${mig.key}...`);

        try {
            if (mig.single || mig.bulk) {
                // Envio único (objeto de configuração ou array de planos)
                const res = await fetch(mig.endpoint, {
                    method: mig.method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(data)
                });
                console.log(`${mig.key}: ${res.status} ${res.statusText}`);
            } else if (Array.isArray(data)) {
                // Envio item a item
                for (const item of data) {
                    // Evitar duplicar super admin se já existir
                    if (mig.key === 'usuarios' && item.email === 'super@admin.com') continue;

                    const res = await fetch(mig.endpoint, {
                        method: mig.method,
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(item)
                    });
                    console.log(`Item ${mig.key} (${item.id || item.nome}): ${res.status}`);
                }
            }
        } catch (err) {
            console.error(`Erro ao migrar ${mig.key}:`, err);
        }
    }

    console.log('Migração finalizada!');
})();
