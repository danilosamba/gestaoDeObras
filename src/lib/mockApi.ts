const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const originalFetch = window.fetch;

let memoryDb: any = null;

let idbConnection: IDBDatabase | null = null;

const initDB = (): Promise<IDBDatabase> => {
  if (idbConnection) return Promise.resolve(idbConnection);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('mock_db_storage', 1);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('store')) {
        db.createObjectStore('store');
      }
    };
    request.onsuccess = (e: any) => {
      idbConnection = e.target.result;
      resolve(idbConnection!);
    };
    request.onerror = () => reject(request.error);
  });
};

const getFromIDB = async (key: string): Promise<any> => {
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
    console.warn('Failed to read from IndexedDB', e);
    return null;
  }
};

const saveToIDB = async (key: string, value: any): Promise<void> => {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('store', 'readwrite');
      const store = tx.objectStore('store');
      const request = store.put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.warn('Failed to save to IndexedDB', e);
  }
};

const getDb = async () => {
  if (memoryDb) return memoryDb;

  // Try to migrate from localStorage if IndexedDB is empty
  let dbStr = await getFromIDB('mock_db');
  
  if (!dbStr) {
    const localStr = localStorage.getItem('mock_db');
    if (localStr) {
      dbStr = localStr;
      // Save to IDB for future
      await saveToIDB('mock_db', localStr);
    }
  }

  if (dbStr) {
    try {
      memoryDb = typeof dbStr === 'string' ? JSON.parse(dbStr) : dbStr;
      // Ensure all arrays exist even if loading from an older version of the mock db
      memoryDb.documentosCards = memoryDb.documentosCards || [];
      memoryDb.documentosListas = memoryDb.documentosListas || [];
      memoryDb.medicoes = memoryDb.medicoes || [];
      memoryDb.planilhas = memoryDb.planilhas || [];
      memoryDb.financeiro = memoryDb.financeiro || [];
      memoryDb.contasBancarias = memoryDb.contasBancarias || [];
      memoryDb.fotos = memoryDb.fotos || [];
      memoryDb.diarios = memoryDb.diarios || [];
      memoryDb.equipamentos = memoryDb.equipamentos || [];
      memoryDb.tarefas = memoryDb.tarefas || [];
      memoryDb.obras = memoryDb.obras || [];
      memoryDb.usuarios = memoryDb.usuarios || [];
      memoryDb.fornecedores = memoryDb.fornecedores || [];
      memoryDb.mapasCotacao = memoryDb.mapasCotacao || [];
      memoryDb.pedidosCompra = memoryDb.pedidosCompra || [];
      memoryDb.historicoItens = memoryDb.historicoItens || [];
      memoryDb.solicitacoesMateriais = memoryDb.solicitacoesMateriais || [];
      memoryDb.estoques = memoryDb.estoques || [];
      memoryDb.estoqueProdutos = memoryDb.estoqueProdutos || [];
      memoryDb.estoqueMovimentacoes = memoryDb.estoqueMovimentacoes || [];
      memoryDb.estoqueExpedicoes = memoryDb.estoqueExpedicoes || [];
      memoryDb.orcamentos = memoryDb.orcamentos || [];
      memoryDb.cronogramas = memoryDb.cronogramas || [];
      memoryDb.configuracaoAcessoSetores = memoryDb.configuracaoAcessoSetores || {};
      memoryDb.configuracaoAcessoIndividual = memoryDb.configuracaoAcessoIndividual || {};
      memoryDb.empresas = memoryDb.empresas || [];
      memoryDb.empresa = memoryDb.empresa || {};
      memoryDb.configuracao = memoryDb.configuracao || {};
      memoryDb.tickets = memoryDb.tickets || [];
      memoryDb.planos = memoryDb.planos && memoryDb.planos.length > 0 ? memoryDb.planos : [
        { id: 1, nome: 'Starter', modulos: ['Dashboard', 'Obras', 'Tarefas'] },
        { id: 2, nome: 'Profissional', modulos: ['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Tarefas', 'Equipe', 'Equipamentos', 'Caixa', 'Financeiro'] },
        { id: 3, nome: 'Enterprise', modulos: ['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Medição de Obra', 'Orçamento', 'Compras', 'Estoque', 'Documentos', 'Tarefas', 'Equipe', 'Gestão de Equipe', 'Equipamentos', 'Caixa', 'Financeiro', 'Configurações'] }
      ];
      memoryDb.caixas = memoryDb.caixas || [
        { id: 1, nome: 'Caixa Geral', saldo: 15000 },
        { id: 2, nome: 'Banco do Brasil', saldo: 50000 },
        { id: 3, nome: 'Itaú', saldo: 25000 }
      ];
      memoryDb.categoriasFinanceiras = memoryDb.categoriasFinanceiras || [
        { id: 1, nome: 'Material de Construção', tipo: 'despesa' },
        { id: 2, nome: 'Mão de Obra', tipo: 'despesa' },
        { id: 3, nome: 'Equipamentos', tipo: 'despesa' },
        { id: 4, nome: 'Venda de Resíduos', tipo: 'receita' }
      ];

      // Ensure super admin exists and has correct access
      let dbUpdated = false;

      // Migrate existing data to have empresa_id = 1
      const arraysToMigrate = [
        'documentosCards', 'documentosListas', 'medicoes', 'planilhas', 'financeiro',
        'contasBancarias', 'fotos', 'diarios', 'equipamentos', 'tarefas', 'obras',
        'fornecedores', 'mapasCotacao', 'pedidosCompra', 'historicoItens',
        'solicitacoesMateriais', 'estoques', 'estoqueProdutos', 'estoqueMovimentacoes',
        'estoqueExpedicoes', 'caixas', 'categoriasFinanceiras', 'orcamentos', 'cronogramas'
      ];

      arraysToMigrate.forEach(key => {
        if (memoryDb[key]) {
          memoryDb[key].forEach((item: any) => {
            if (item.empresa_id === undefined) {
              item.empresa_id = 1;
              dbUpdated = true;
            }
          });
        }
      });

      const objectsToMigrate = [
        'configuracaoAcessoSetores', 'configuracaoAcessoIndividual', 'configuracao', 'empresa'
      ];

      objectsToMigrate.forEach(key => {
        if (memoryDb[key] && !memoryDb[key]['1']) {
          const oldData = memoryDb[key];
          memoryDb[key] = { '1': oldData };
          dbUpdated = true;
        }
      });

      // Migrate old module names
      const moduleNameMap: Record<string, string> = {
        'Diário de Obras': 'Diário de Obra',
        'Fotos': 'Relatório Fotográfico',
        'Suprimentos': 'Compras'
      };

      if (memoryDb.planos) {
        memoryDb.planos.forEach((plano: any) => {
          // Migrate plan names
          if (plano.nome === 'Professional') {
            plano.nome = 'Profissional';
            dbUpdated = true;
          }

          if (plano.modulos) {
            let changed = false;
            plano.modulos = plano.modulos.map((m: string) => {
              if (moduleNameMap[m]) {
                changed = true;
                return moduleNameMap[m];
              }
              return m;
            });
            if (changed) dbUpdated = true;
          }

        });
      }

      if (memoryDb.empresas) {
        memoryDb.empresas.forEach((empresa: any) => {
          if (!empresa.categoria && empresa.plano_id) {
            const plano = memoryDb.planos?.find((p: any) => p.id === Number(empresa.plano_id));
            if (plano) {
              empresa.categoria = plano.nome;
              dbUpdated = true;
            }
          }

          if (empresa.modulos_personalizados) {
            let changed = false;
            empresa.modulos_personalizados = empresa.modulos_personalizados.map((m: string) => {
              if (moduleNameMap[m]) {
                changed = true;
                return moduleNameMap[m];
              }
              return m;
            });
            if (changed) dbUpdated = true;
          }
        });
      }

      const superAdminIndex = memoryDb.usuarios.findIndex((u: any) => typeof u.email === 'string' && u.email.toLowerCase() === 'super@admin.com');
      if (superAdminIndex === -1) {
        memoryDb.usuarios.push({
          id: 999999,
          nome: 'Super Admin',
          email: 'super@admin.com',
          senha: 'super',
          perfil: 'Super Admin',
          status: 'ATIVO',
          empresa_id: null,
          acesso_sistema: true
        });
        dbUpdated = true;
      } else {
        // Force correct credentials and access for super admin
        const sa = memoryDb.usuarios[superAdminIndex];
        if (sa.senha !== 'super' || sa.status !== 'ATIVO' || sa.acesso_sistema === false || sa.perfil !== 'Super Admin' || sa.empresa_id !== null) {
          sa.senha = 'super';
          sa.status = 'ATIVO';
          sa.acesso_sistema = true;
          sa.perfil = 'Super Admin';
          sa.empresa_id = null;
          dbUpdated = true;
        }
      }

      if (dbUpdated) {
        await saveToIDB('mock_db', JSON.stringify(memoryDb));
      }

      return memoryDb;
    } catch (e) {
      console.error('Failed to parse mock_db', e);
    }
  }
  
  memoryDb = {
    tickets: [],
    empresa: {},
    configuracao: {},
    configuracaoAcessoSetores: {},
    configuracaoAcessoIndividual: {},
    usuarios: [
      { id: 1, nome: 'Admin', email: 'admin@admin.com', senha: 'admin', perfil: 'Administrador', status: 'ATIVO', empresa_id: 1, acesso_sistema: true },
      { id: 2, nome: 'Super Admin', email: 'super@admin.com', senha: 'super', perfil: 'Super Admin', status: 'ATIVO', empresa_id: null, acesso_sistema: true }
    ],
    empresas: [
      {
        id: 1,
        cnpj: '00.000.000/0001-00',
        razao_social: 'Empresa Teste LTDA',
        nome_fantasia: 'Empresa Teste',
        cnae: '41.20-4-00',
        endereco: 'Rua Teste, 123',
        email: 'contato@empresateste.com',
        telefone: '(11) 99999-9999',
        plano_id: 2,
        categoria: 'Profissional',
        data_inicio: '2026-01-01',
        data_termino: '2026-12-31',
        modalidade: 'Anual',
        status: 'Ativo',
        modulos_personalizados: null
      }
    ],
    planos: [
      { id: 1, nome: 'Starter', modulos: ['Dashboard', 'Obras', 'Tarefas'] },
      { id: 2, nome: 'Profissional', modulos: ['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Tarefas', 'Equipe', 'Equipamentos', 'Caixa', 'Financeiro'] },
      { id: 3, nome: 'Enterprise', modulos: ['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Medição de Obra', 'Orçamento', 'Compras', 'Estoque', 'Documentos', 'Tarefas', 'Equipe', 'Gestão de Equipe', 'Equipamentos', 'Caixa', 'Financeiro', 'Configurações'] }
    ],
    obras: [],
    tarefas: [],
    equipamentos: [],
    diarios: [],
    fotos: [],
    contasBancarias: [],
    financeiro: [],
    planilhas: [],
    medicoes: [],
    documentosListas: [],
    documentosCards: [],
    fornecedores: [
      { id: 1, nome: 'Engenharia & Cia', telefone: '(11) 98888-7777', email: 'vendas@engcia.com', endereco: 'Av. Paulista, 1000', uf: 'SP' },
      { id: 2, nome: 'Materiais Construção Silva', telefone: '(21) 97777-6666', email: 'contato@silvamat.com.br', endereco: 'Rua das Flores, 50', uf: 'RJ' },
      { id: 3, nome: 'Ferro & Aço Brasil', telefone: '(31) 3333-4444', email: 'comercial@ferroaco.com', endereco: 'Distrito Industrial', uf: 'MG' }
    ],
    mapasCotacao: [],
    pedidosCompra: [],
    solicitacoesMateriais: [],
    historicoItens: [
      { id: 1, produto: 'Cimento CP-II 50kg', quantidade: 100, unidade: 'Saco', preco_unitario: 32.50, fornecedor_nome: 'Engenharia & Cia', data_cotacao: '2026-02-15T10:00:00Z' },
      { id: 2, produto: 'Areia Média', quantidade: 10, unidade: 'm3', preco_unitario: 110.00, fornecedor_nome: 'Materiais Construção Silva', data_cotacao: '2026-02-20T14:30:00Z' },
      { id: 3, produto: 'Brita 1', quantidade: 8, unidade: 'm3', preco_unitario: 95.00, fornecedor_nome: 'Materiais Construção Silva', data_cotacao: '2026-02-20T14:30:00Z' },
      { id: 4, produto: 'Aço CA-50 10mm', quantidade: 50, unidade: 'Barra', preco_unitario: 58.90, fornecedor_nome: 'Ferro & Aço Brasil', data_cotacao: '2026-03-01T09:15:00Z' }
    ],
    estoques: [],
    estoqueProdutos: [],
    estoqueMovimentacoes: [],
    estoqueExpedicoes: [],
    orcamentos: [],
    cronogramas: [],
    caixas: [
      { id: 1, nome: 'Caixa Geral', saldo: 15000 },
      { id: 2, nome: 'Banco do Brasil', saldo: 50000 },
      { id: 3, nome: 'Itaú', saldo: 25000 }
    ],
    categoriasFinanceiras: [
      { id: 1, nome: 'Material de Construção', tipo: 'despesa' },
      { id: 2, nome: 'Mão de Obra', tipo: 'despesa' },
      { id: 3, nome: 'Equipamentos', tipo: 'despesa' },
      { id: 4, nome: 'Venda de Resíduos', tipo: 'receita' }
    ]
  };

  await saveToIDB('mock_db', JSON.stringify(memoryDb));

  return memoryDb;
};

const saveDb = async (db: any) => {
  memoryDb = db;
  await saveToIDB('mock_db', JSON.stringify(db));
};

Object.defineProperty(window, 'fetch', {
  value: async (input: RequestInfo | URL, init?: RequestInit) => {
    const fullUrl = typeof input === 'string' ? input : input.toString();
    const urlObj = new URL(fullUrl, 'http://localhost');
    const url = urlObj.pathname;
    const searchParams = urlObj.searchParams;
    
    if (!url.startsWith('/api/')) {
      return originalFetch(input, init);
    }

    const method = init?.method || 'GET';
    
    let body: any = null;
    if (init?.body) {
      try {
        body = typeof init?.body === 'string' ? JSON.parse(init.body) : init.body;
      } catch (e) {
        console.warn('Failed to parse body', e);
      }
    }

    const createResponse = (data: any, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    };

    const db = await getDb();

    const getCurrentUser = () => {
      try {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          return JSON.parse(userStr);
        }
      } catch (e) {
        console.warn('Failed to parse user from localStorage', e);
      }
      return null;
    };

    const currentUser = getCurrentUser();
    const empresaId = currentUser?.empresa_id || null;
    const userId = currentUser?.id || null;

    const filterByEmpresa = (arr: any[]) => {
      if (!empresaId) return arr;
      return arr.filter(item => item.empresa_id === empresaId);
    };

    const injectEmpresaId = (item: any) => {
      if (empresaId) {
        return { ...item, empresa_id: empresaId };
      }
      return item;
    };

    // Auto-suspend expired companies
    const now = new Date();
    let dbUpdated = false;
    db.empresas = db.empresas.map((empresa: any) => {
      if (empresa.status === 'Ativo' && empresa.data_termino) {
        const endDate = new Date(empresa.data_termino);
        if (endDate < now) {
          dbUpdated = true;
          return { ...empresa, status: 'Suspenso' };
        }
      }
      return empresa;
    });
    if (dbUpdated) {
      await saveDb(db);
    }

    await delay(300);

    try {
      // --- LOGIN ---
      if ((url === '/api/login' || url === '/api/auth/login') && method === 'POST') {
        console.log('Login attempt:', body?.email, body?.password);
        const userIndex = db.usuarios.findIndex((u: any) => typeof u.email === 'string' && typeof body?.email === 'string' && u.email.toLowerCase() === body.email.toLowerCase() && u.senha === body.password);
        console.log('User index:', userIndex);
        if (userIndex !== -1) {
          const user = db.usuarios[userIndex];
          console.log('User found:', user);
          if (user.status === 'SEM_ACESSO' || user.acesso_sistema === false) {
            return createResponse({ error: 'Usuário sem acesso ao sistema' }, 403);
          }
          
          if (user.empresa_id) {
            const empresa = db.empresas.find((e: any) => e.id === user.empresa_id);
            if (empresa && empresa.status !== 'Ativo') {
              return createResponse({ error: 'Sua assinatura está suspensa', suspended: true }, 403);
            }
          }

          const isFirstLogin = user.senha === '142536';

          if (user.status === 'PENDENTE') {
            db.usuarios[userIndex].status = 'ATIVO';
            await saveDb(db);
          }
          return createResponse({
            token: 'mock-token-123',
            user: db.usuarios[userIndex],
            requirePasswordReset: isFirstLogin
          });
        }
        console.log('All users:', db.usuarios.map((u: any) => ({ email: u.email, senha: u.senha })));
        return createResponse({ error: 'User not found or invalid credentials' }, 401);
      }

      // --- SUPER ADMIN ---
      if (url.startsWith('/api/super-admin/')) {
        if (currentUser?.perfil !== 'Super Admin') {
          return createResponse({ error: 'Unauthorized' }, 403);
        }
      }

      // --- DASHBOARD ---
      if (url === '/api/dashboard' && method === 'GET') {
        const obrasAtivas = filterByEmpresa(db.obras).filter((o: any) => o.status === 'Ativa').length;
        const totalFuncionarios = filterByEmpresa(db.usuarios).length;
        
        return createResponse({
          obrasAtivas,
          totalFuncionarios,
          saldoMensal: 0
        });
      }

      // --- SUPER ADMIN ---
      if (url.match(/^\/api\/super-admin\/empresas\/?$/)) {
        if (method === 'GET') {
          return createResponse(db.empresas);
        }
        if (method === 'POST') {
          const newEmpresa = { ...body, id: Date.now(), status: 'Ativo' };
          
          // Ensure categoria is set if not provided or based on plano_id
          if (!newEmpresa.categoria && newEmpresa.plano_id) {
            const plano = db.planos.find((p: any) => p.id === Number(newEmpresa.plano_id));
            if (plano) newEmpresa.categoria = plano.nome;
          }

          db.empresas.push(newEmpresa);
          
          // Create admin user for this company
          const newAdmin = {
            id: Date.now() + 1,
            nome: 'Administrador',
            email: body.email,
            senha: '142536',
            perfil: 'Administrador do Sistema',
            status: 'PENDENTE',
            empresa_id: newEmpresa.id,
            acesso_sistema: true
          };
          db.usuarios.push(newAdmin);
          
          await saveDb(db);
          return createResponse({ id: newEmpresa.id });
        }
      }
      if (url.match(/^\/api\/super-admin\/empresas\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.empresas = db.empresas.map((e: any) => {
            if (Number(e.id) === id) {
              const updated = { ...e, ...body };
              // Keep categoria in sync if plano_id changed
              if (body.plano_id) {
                const plano = db.planos.find((p: any) => p.id === Number(body.plano_id));
                if (plano) updated.categoria = plano.nome;
              }
              return updated;
            }
            return e;
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.empresas = db.empresas.filter((e: any) => Number(e.id) !== id);
          // Also delete users of this company
          db.usuarios = db.usuarios.filter((u: any) => Number(u.empresa_id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/super-admin\/planos\/?$/)) {
        if (method === 'GET') {
          return createResponse(db.planos);
        }
        if (method === 'PUT') {
          db.planos = body;
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- EMPRESA ---
      if (url === '/api/empresa') {
        if (method === 'GET') {
          let currentEmpresaId = empresaId;
          
          let empresaData = currentEmpresaId && db.empresa[currentEmpresaId] ? { ...db.empresa[currentEmpresaId] } : {};
          
          if (currentEmpresaId) {
            const empresa = db.empresas.find((e: any) => e.id === currentEmpresaId);
            if (empresa) {
              empresaData = { ...empresaData, ...empresa };
              
              // Determine allowed modules
              const plano = db.planos.find((p: any) => p.id === Number(empresa.plano_id));
              if (plano) {
                empresaData.plano_nome = plano.nome;
              }
              if (empresa.modulos_personalizados) {
                empresaData.modulos_permitidos = empresa.modulos_personalizados;
              } else {
                empresaData.modulos_permitidos = plano ? plano.modulos : [];
              }
            }
          }
          
          return createResponse(empresaData);
        }
        if (method === 'PUT') {
          if (empresaId) {
            if (!db.empresa[empresaId]) db.empresa[empresaId] = {};
            db.empresa[empresaId] = { ...db.empresa[empresaId], ...body };
            await saveDb(db);
          }
          return createResponse({ success: true });
        }
      }

      // --- CONFIGURACAO ACESSO ---
      if (url === '/api/configuracao-acesso-setores') {
        if (method === 'GET') {
          return createResponse(empresaId && db.configuracaoAcessoSetores[empresaId] ? db.configuracaoAcessoSetores[empresaId] : {});
        }
        if (method === 'PUT') {
          if (empresaId) {
            db.configuracaoAcessoSetores[empresaId] = body;
            await saveDb(db);
          }
          return createResponse(body);
        }
      }

      if (url === '/api/configuracao-acesso-individual') {
        if (method === 'GET') {
          return createResponse(empresaId && db.configuracaoAcessoIndividual[empresaId] ? db.configuracaoAcessoIndividual[empresaId] : {});
        }
        if (method === 'PUT') {
          if (empresaId) {
            db.configuracaoAcessoIndividual[empresaId] = body;
            await saveDb(db);
          }
          return createResponse(body);
        }
      }

      // --- TICKETS ---
      if (url.match(/^\/api\/tickets\/?$/)) {
        if (method === 'GET') {
          // If super admin (empresaId is null), return all tickets, else filter by user_id
          if (empresaId === null) {
            return createResponse(db.tickets || []);
          } else {
            // Normal user: filter by their user ID
            const userTickets = (db.tickets || []).filter((t: any) => t.usuario_id === userId);
            return createResponse(userTickets);
          }
        }
        if (method === 'POST') {
          if (!db.tickets) db.tickets = [];
          
          const empresa = db.empresas.find((e: any) => e.id === empresaId);
          const usuario = db.usuarios.find((u: any) => u.id === userId);
          
          const newTicket = {
            ...body,
            id: Date.now(),
            codigo: `T${Math.floor(1000 + Math.random() * 9000)}`,
            empresa_id: empresaId,
            empresa_nome: empresa?.nome_fantasia || 'Empresa',
            usuario_id: userId,
            usuario_nome: usuario?.nome || 'Usuário',
            data_criacao: new Date().toISOString(),
            data_atualizacao: new Date().toISOString(),
            lido_pelo_usuario: true,
            mensagens: []
          };
          db.tickets.push(newTicket);
          await saveDb(db);
          return createResponse(newTicket);
        }
      }
      if (url.match(/^\/api\/tickets\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const ticket = (db.tickets || []).find((t: any) => t.id === id);
          if (ticket) return createResponse(ticket);
          return createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          if (!db.tickets) db.tickets = [];
          db.tickets = db.tickets.map((t: any) => {
            if (t.id === id) {
              const isSuperAdmin = empresaId === null;
              return { 
                ...t, 
                ...body, 
                data_atualizacao: new Date().toISOString(),
                lido_pelo_usuario: isSuperAdmin ? false : (body.lido_pelo_usuario !== undefined ? body.lido_pelo_usuario : t.lido_pelo_usuario)
              };
            }
            return t;
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          if (!db.tickets) db.tickets = [];
          db.tickets = db.tickets.filter((t: any) => t.id !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/tickets\/[\d.]+\/mensagens$/)) {
        const id = Number(url.split('/')[3]);
        if (method === 'POST') {
          if (!db.tickets) db.tickets = [];
          
          const usuario = db.usuarios.find((u: any) => u.id === userId);
          const isSuperAdmin = empresaId === null;
          
          const newMessage = {
            ...body,
            id: Date.now(),
            ticket_id: id,
            remetente_id: userId,
            remetente_nome: usuario?.nome || (isSuperAdmin ? 'Suporte' : 'Usuário'),
            remetente_tipo: isSuperAdmin ? 'Suporte' : 'Usuario',
            data_criacao: new Date().toISOString()
          };
          
          db.tickets = db.tickets.map((t: any) => {
            if (t.id === id) {
              const updatedTicket = { 
                ...t, 
                mensagens: [...(t.mensagens || []), newMessage],
                data_atualizacao: new Date().toISOString(),
                lido_pelo_usuario: isSuperAdmin ? false : true
              };
              
              // If user replies, change status to 'Em análise'
              if (!isSuperAdmin && (t.status === 'Aguardando resposta do usuário' || t.status === 'Concluído')) {
                updatedTicket.status = 'Em análise';
              }
              
              return updatedTicket;
            }
            return t;
          });
          await saveDb(db);
          return createResponse(newMessage);
        }
      }

      // --- OBRAS ---
      if (url.match(/^\/api\/obras\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.obras));
        }
        if (method === 'POST') {
          const newObra = injectEmpresaId({ ...body, id: Date.now(), status: 'Ativa' });
          db.obras.push(newObra);
          await saveDb(db);
          return createResponse({ id: newObra.id });
        }
      }
      if (url.match(/^\/api\/obras\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const obra = filterByEmpresa(db.obras).find((o: any) => Number(o.id) === id);
          return obra ? createResponse(obra) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.obras = db.obras.map((o: any) => Number(o.id) === id ? { ...o, ...body } : o);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.obras = db.obras.filter((o: any) => Number(o.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- ORCAMENTOS ---
      if (url.match(/^\/api\/orcamentos\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.orcamentos));
        }
        if (method === 'POST') {
          const newOrcamento = injectEmpresaId({ ...body, id: Date.now() });
          db.orcamentos.push(newOrcamento);
          await saveDb(db);
          return createResponse({ id: newOrcamento.id });
        }
      }
      if (url.match(/^\/api\/orcamentos\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const orcamento = filterByEmpresa(db.orcamentos).find((o: any) => Number(o.id) === id);
          return orcamento ? createResponse(orcamento) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.orcamentos = db.orcamentos.map((o: any) => Number(o.id) === id ? { ...o, ...body } : o);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.orcamentos = db.orcamentos.filter((o: any) => Number(o.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- CRONOGRAMAS ---
      if (url.match(/^\/api\/cronogramas\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const cronograma = filterByEmpresa(db.cronogramas).find((c: any) => Number(c.obra_id) === obraId);
          return cronograma ? createResponse(cronograma) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'POST') {
          const existingIndex = db.cronogramas.findIndex((c: any) => Number(c.obra_id) === obraId);
          if (existingIndex >= 0) {
            db.cronogramas[existingIndex] = { ...db.cronogramas[existingIndex], ...body };
          } else {
            const newCronograma = injectEmpresaId({ ...body, obra_id: obraId, id: Date.now() });
            db.cronogramas.push(newCronograma);
          }
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- CONFIGURACAO ---
      if (url === '/api/configuracao') {
        if (method === 'GET') {
          return createResponse(empresaId && db.configuracao[empresaId] ? db.configuracao[empresaId] : {});
        }
        if (method === 'PUT') {
          if (empresaId) {
            if (!db.configuracao[empresaId]) db.configuracao[empresaId] = {};
            db.configuracao[empresaId] = { ...db.configuracao[empresaId], ...body };
            await saveDb(db);
          }
          return createResponse({ success: true });
        }
      }

      // --- USUARIOS ---
      if (url.match(/^\/api\/usuarios\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.usuarios));
        }
        if (method === 'POST') {
          const defaultStatus = body.acesso_sistema === false ? 'SEM_ACESSO' : 'PENDENTE';
          const newUser = injectEmpresaId({ ...body, id: Date.now(), senha: body.senha || '142536', status: body.status || defaultStatus });
          db.usuarios.push(newUser);
          await saveDb(db);
          return createResponse({ id: newUser.id });
        }
      }
      if (url.match(/^\/api\/usuarios\/[\d.]+\/reset-password$/)) {
        const id = Number(url.split('/')[3]);
        if (method === 'PUT' || method === 'POST') {
          let updatedUser = null;
          db.usuarios = db.usuarios.map((u: any) => {
            if (Number(u.id) === id) {
              updatedUser = { ...u, senha: body?.senha || '142536', status: 'ATIVO' };
              return updatedUser;
            }
            return u;
          });
          await saveDb(db);
          return createResponse({ success: true, user: updatedUser });
        }
      }
      if (url.match(/^\/api\/usuarios\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.usuarios = db.usuarios.map((u: any) => {
            if (Number(u.id) === id) {
              const updatedUser = { ...u, ...body };
              if (updatedUser.acesso_sistema === false) {
                updatedUser.status = 'SEM_ACESSO';
              } else if (updatedUser.status === 'SEM_ACESSO' && updatedUser.acesso_sistema !== false) {
                updatedUser.status = 'PENDENTE';
              }
              return updatedUser;
            }
            return u;
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.usuarios = db.usuarios.filter((u: any) => Number(u.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- TAREFAS ---
      if (url.match(/^\/api\/tarefas\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.tarefas).map((t: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(t.obra_id));
            const responsavel = db.usuarios.find((u: any) => u.id === Number(t.responsavel_id));
            return {
              ...t,
              obra_nome: obra?.nome,
              responsavel_nome: responsavel?.nome
            };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newTarefa = injectEmpresaId({ ...body, id: Date.now() });
          db.tarefas.push(newTarefa);
          await saveDb(db);
          return createResponse({ id: newTarefa.id });
        }
      }
      if (url.match(/^\/api\/tarefas\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.tarefas = db.tarefas.map((t: any) => Number(t.id) === id ? { ...t, ...body } : t);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.tarefas = db.tarefas.filter((t: any) => Number(t.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- EQUIPAMENTOS ---
      if (url.match(/^\/api\/equipamentos\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.equipamentos).map((e: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(e.obra_id));
            return { ...e, obra_nome: obra?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newEq = injectEmpresaId({ ...body, id: Date.now() });
          db.equipamentos.push(newEq);
          await saveDb(db);
          return createResponse({ id: newEq.id });
        }
      }
      if (url.match(/^\/api\/equipamentos\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.equipamentos = db.equipamentos.map((e: any) => Number(e.id) === id ? { ...e, ...body } : e);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.equipamentos = db.equipamentos.filter((e: any) => Number(e.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- DIARIOS ---
      if (url.match(/^\/api\/diarios\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.diarios));
        }
        if (method === 'POST') {
          const newDiario = injectEmpresaId({ ...body, id: Date.now() });
          db.diarios.push(newDiario);
          await saveDb(db);
          return createResponse({ id: newDiario.id });
        }
      }
      if (url.match(/^\/api\/diarios\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const diarios = filterByEmpresa(db.diarios).filter((d: any) => Number(d.obra_id) === obraId);
          return createResponse(diarios);
        }
      }
      if (url.match(/^\/api\/diarios\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const diario = filterByEmpresa(db.diarios).find((d: any) => Number(d.id) === id);
          return diario ? createResponse(diario) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.diarios = db.diarios.map((d: any) => Number(d.id) === id ? { ...d, ...body } : d);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.diarios = db.diarios.filter((d: any) => Number(d.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- FOTOS ---
      if (url.match(/^\/api\/fotos\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.fotos));
        }
        if (method === 'POST') {
          const newFoto = injectEmpresaId({ ...body, id: Date.now() });
          db.fotos.push(newFoto);
          await saveDb(db);
          return createResponse({ id: newFoto.id });
        }
      }
      if (url.match(/^\/api\/fotos\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const fotos = filterByEmpresa(db.fotos).filter((f: any) => Number(f.obra_id) === obraId);
          return createResponse(fotos);
        }
        if (method === 'DELETE') {
          db.fotos = db.fotos.filter((f: any) => Number(f.obra_id) !== obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/fotos\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const foto = filterByEmpresa(db.fotos).find((f: any) => Number(f.id) === id);
          return foto ? createResponse(foto) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.fotos = db.fotos.map((f: any) => Number(f.id) === id ? { ...f, ...body } : f);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.fotos = db.fotos.filter((f: any) => Number(f.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- CONTAS BANCARIAS ---
      if (url.match(/^\/api\/contas-bancarias\/?$/)) {
        if (method === 'GET') {
          const enrichedContas = filterByEmpresa(db.contasBancarias).map((c: any) => {
            const titulosConta = filterByEmpresa(db.financeiro).filter((f: any) => Number(f.conta_id) === Number(c.id) && f.status === 'Pago');
            const receitas = titulosConta.filter((f: any) => f.tipo === 'receber').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
            const despesas = titulosConta.filter((f: any) => f.tipo === 'pagar').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
            return {
              ...c,
              saldo_atual: Number(c.saldo_inicial || 0) + receitas - despesas
            };
          });
          return createResponse(enrichedContas);
        }
        if (method === 'POST') {
          const newConta = injectEmpresaId({ ...body, id: Date.now() });
          db.contasBancarias.push(newConta);
          await saveDb(db);
          return createResponse({ id: newConta.id });
        }
      }
      if (url.match(/^\/api\/contas-bancarias\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.contasBancarias = db.contasBancarias.map((c: any) => Number(c.id) === id ? { ...c, ...body } : c);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.contasBancarias = db.contasBancarias.filter((c: any) => Number(c.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- FINANCEIRO ---
      if (url.match(/^\/api\/financeiro\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.financeiro).map((f: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(f.obra_id));
            const conta = db.contasBancarias.find((c: any) => c.id === Number(f.conta_id));
            return {
              ...f,
              obra_nome: obra?.nome,
              conta_nome: conta?.nome
            };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newFin = injectEmpresaId({ ...body, id: Math.floor(Date.now() + Math.random() * 1000) });
          db.financeiro.push(newFin);
          await saveDb(db);
          return createResponse({ id: newFin.id });
        }
      }
      if (url.match(/^\/api\/financeiro\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.financeiro = db.financeiro.map((f: any) => Number(f.id) === id ? { ...f, ...body } : f);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.financeiro = db.financeiro.filter((f: any) => Number(f.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- PLANILHAS ---
      // Planilhas
      if (url.match(/^\/api\/planilhas\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.planilhas));
        }
      }

      if (url.match(/^\/api\/planilhas\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const planilhas = filterByEmpresa(db.planilhas).filter((p: any) => Number(p.obra_id) === obraId);
          return createResponse(planilhas);
        }
        if (method === 'POST') {
          const existing = filterByEmpresa(db.planilhas).find((p: any) => Number(p.obra_id) === obraId);
          if (existing) {
            existing.itens = body.itens;
            await saveDb(db);
            return createResponse({ id: existing.id });
          }
          const newPlanilha = injectEmpresaId({ ...body, obra_id: obraId, id: Date.now() });
          db.planilhas.push(newPlanilha);
          await saveDb(db);
          return createResponse({ id: newPlanilha.id });
        }
      }

      // --- MEDICOES ---
      if (url.match(/^\/api\/medicoes\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.medicoes));
        }
        if (method === 'POST') {
          const newMedicao = injectEmpresaId({ ...body, id: Date.now() });
          db.medicoes.push(newMedicao);
          await saveDb(db);
          return createResponse({ id: newMedicao.id });
        }
      }
      if (url.match(/^\/api\/medicoes\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const medicoes = filterByEmpresa(db.medicoes).filter((m: any) => Number(m.obra_id) === obraId);
          return createResponse(medicoes);
        }
        if (method === 'DELETE') {
          db.medicoes = db.medicoes.filter((m: any) => Number(m.obra_id) !== obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/medicoes\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const medicao = filterByEmpresa(db.medicoes).find((m: any) => Number(m.id) === id);
          return medicao ? createResponse(medicao) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.medicoes = db.medicoes.map((m: any) => Number(m.id) === id ? { ...m, ...body } : m);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.medicoes = db.medicoes.filter((m: any) => Number(m.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- DOCUMENTOS LISTAS ---
      if (url.match(/^\/api\/documentos-listas\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.documentosListas));
        }
        if (method === 'POST') {
          const newList = injectEmpresaId({ ...body, id: Date.now(), created_at: new Date().toISOString() });
          db.documentosListas.push(newList);
          await saveDb(db);
          return createResponse({ id: newList.id });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const listas = filterByEmpresa(db.documentosListas).filter((l: any) => Number(l.obra_id) === obraId);
          return createResponse(listas);
        }
      }
      if (url.match(/^\/api\/documentos-listas\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.documentosListas = db.documentosListas.map((l: any) => Number(l.id) === id ? { ...l, ...body } : l);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.documentosListas = db.documentosListas.filter((l: any) => Number(l.id) !== id);
          db.documentosCards = db.documentosCards.filter((c: any) => Number(c.lista_id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/reorder$/)) {
        if (method === 'PUT') {
          const { items } = body;
          items.forEach((item: any) => {
            db.documentosListas = db.documentosListas.map((l: any) => Number(l.id) === item.id ? { ...l, ordem: item.ordem } : l);
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- DOCUMENTOS CARDS ---
      if (url.match(/^\/api\/documentos-cards\/?$/)) {
        if (method === 'GET') {
          return createResponse(filterByEmpresa(db.documentosCards));
        }
        if (method === 'POST') {
          const newCard = injectEmpresaId({ ...body, id: Date.now(), created_at: new Date().toISOString() });
          db.documentosCards.push(newCard);
          await saveDb(db);
          return createResponse({ id: newCard.id });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/obra\/[\d.]+$/)) {
        const obraId = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const cards = filterByEmpresa(db.documentosCards).filter((c: any) => Number(c.obra_id) === obraId);
          return createResponse(cards);
        }
      }
      if (url.match(/^\/api\/documentos-cards\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.documentosCards = db.documentosCards.map((c: any) => Number(c.id) === id ? { ...c, ...body } : c);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.documentosCards = db.documentosCards.filter((c: any) => Number(c.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/reorder$/)) {
        if (method === 'PUT') {
          const { items } = body;
          items.forEach((item: any) => {
            db.documentosCards = db.documentosCards.map((c: any) => Number(c.id) === item.id ? { ...c, lista_id: item.lista_id, ordem: item.ordem } : c);
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- FORNECEDORES ---
      if (url.match(/^\/api\/fornecedores\/?$/)) {
        if (method === 'GET') return createResponse(filterByEmpresa(db.fornecedores));
        if (method === 'POST') {
          const newFornecedor = injectEmpresaId({ ...body, id: Date.now() });
          db.fornecedores.push(newFornecedor);
          await saveDb(db);
          return createResponse(newFornecedor);
        }
      }
      if (url.match(/^\/api\/fornecedores\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.fornecedores = db.fornecedores.map((f: any) => Number(f.id) === id ? { ...f, ...body } : f);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.fornecedores = db.fornecedores.filter((f: any) => Number(f.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- MAPAS DE COTACAO ---
      if (url.match(/^\/api\/mapas-cotacao\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.mapasCotacao).map((m: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(m.obra_id));
            return { ...m, obra_nome: obra?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const numero_mapa = `MC-${Date.now().toString().slice(-6)}`;
          const newMapa = injectEmpresaId({ ...body, id: Date.now(), numero_mapa, data_criacao: new Date().toISOString() });
          db.mapasCotacao.push(newMapa);
          
          // Save items to history
          if (body.fornecedores) {
            body.fornecedores.forEach((f: any) => {
              if (f.itens) {
                f.itens.forEach((item: any) => {
                  db.historicoItens.push(injectEmpresaId({
                    id: Math.floor(Date.now() + Math.random() * 1000),
                    produto: item.produto,
                    quantidade: item.quantidade,
                    unidade: item.unidade,
                    preco_unitario: item.preco,
                    fornecedor_nome: f.nome,
                    data_cotacao: new Date().toISOString()
                  }));
                });
              }
            });
          }

          await saveDb(db);
          return createResponse(newMapa);
        }
      }
      if (url.match(/^\/api\/mapas-cotacao\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const mapa = filterByEmpresa(db.mapasCotacao).find((m: any) => Number(m.id) === id);
          return mapa ? createResponse(mapa) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.mapasCotacao = db.mapasCotacao.map((m: any) => Number(m.id) === id ? { ...m, ...body } : m);
          
          // Save items to history
          if (body.fornecedores) {
            body.fornecedores.forEach((f: any) => {
              if (f.itens) {
                f.itens.forEach((item: any) => {
                  db.historicoItens.push(injectEmpresaId({
                    id: Math.floor(Date.now() + Math.random() * 1000),
                    produto: item.produto,
                    quantidade: item.quantidade,
                    unidade: item.unidade,
                    preco_unitario: item.preco,
                    fornecedor_nome: f.nome,
                    data_cotacao: new Date().toISOString()
                  }));
                });
              }
            });
          }

          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.mapasCotacao = db.mapasCotacao.filter((m: any) => Number(m.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- PRODUTOS SEARCH ---
      if (url.match(/^\/api\/produtos\/search/) && method === 'GET') {
        const q = searchParams.get('q')?.toLowerCase() || '';
        const products = filterByEmpresa(db.historicoItens)
          .filter((item: any) => item.produto.toLowerCase().includes(q))
          .map((item: any) => ({
            nome: item.produto,
            unidade: item.unidade
          }))
          // Remove duplicates
          .filter((v: any, i: number, a: any[]) => a.findIndex(t => t.nome === v.nome) === i);
        
        return createResponse(products);
      }

      // --- PEDIDOS DE COMPRA ---
      if (url.match(/^\/api\/pedidos-compra\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.pedidosCompra).map((p: any) => {
            const fornecedor = db.fornecedores.find((f: any) => f.id === Number(p.fornecedor_id));
            return { ...p, fornecedor_nome: fornecedor?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26));
          const numbers = Math.floor(10000 + Math.random() * 90000).toString();
          const pos = Math.floor(Math.random() * 6);
          const numero_pedido = numbers.slice(0, pos) + letter + numbers.slice(pos);
          
          const newPedido = injectEmpresaId({ 
            ...body, 
            id: Date.now(), 
            data_pedido: new Date().toISOString(), 
            numero_pedido: body.numero_pedido || numero_pedido,
            status: body.status || 'Pendente'
          });
          db.pedidosCompra.push(newPedido);
          await saveDb(db);
          return createResponse(newPedido);
        }
      }
      if (url.match(/^\/api\/pedidos-compra\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const pedido = filterByEmpresa(db.pedidosCompra).find((p: any) => Number(p.id) === id);
          return pedido ? createResponse(pedido) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.pedidosCompra = db.pedidosCompra.map((p: any) => {
            if (Number(p.id) === id) {
              const updatedPedido = { ...p, ...body };
              
              // If status changes to 'Autorizado', check if it's linked to a solicitation
              if (updatedPedido.status === 'Autorizado' && updatedPedido.solicitacao_id) {
                db.solicitacoesMateriais = db.solicitacoesMateriais.map((s: any) => 
                  Number(s.id) === Number(updatedPedido.solicitacao_id) ? { ...s, status: 'Aprovado' } : s
                );
              }
              
              return updatedPedido;
            }
            return p;
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.pedidosCompra = db.pedidosCompra.filter((p: any) => Number(p.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- SOLICITACOES DE MATERIAIS ---
      if (url.match(/^\/api\/solicitacoes-materiais\/?$/)) {
        if (method === 'GET') {
          const enriched = filterByEmpresa(db.solicitacoesMateriais).map((s: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(s.obra_id));
            const requisitante = db.usuarios.find((u: any) => u.id === Number(s.requisitante_id));
            return {
              ...s,
              obra_nome: obra?.nome,
              requisitante_nome: requisitante?.nome
            };
          }).sort((a: any, b: any) => new Date(b.data_solicitacao).getTime() - new Date(a.data_solicitacao).getTime());
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const numero = `SM-${Date.now().toString().slice(-6)}`;
          const newSolicitacao = injectEmpresaId({ 
            ...body, 
            id: Date.now(), 
            numero, 
            data_solicitacao: new Date().toISOString(),
            status: body.status || 'Pendente'
          });
          db.solicitacoesMateriais.push(newSolicitacao);
          await saveDb(db);
          return createResponse(newSolicitacao);
        }
      }
      if (url.match(/^\/api\/solicitacoes-materiais\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const solicitacao = filterByEmpresa(db.solicitacoesMateriais).find((s: any) => Number(s.id) === id);
          if (solicitacao) {
            const obra = db.obras.find((o: any) => o.id === Number(solicitacao.obra_id));
            const requisitante = db.usuarios.find((u: any) => u.id === Number(solicitacao.requisitante_id));
            return createResponse({
              ...solicitacao,
              obra_nome: obra?.nome,
              requisitante_nome: requisitante?.nome
            });
          }
          return createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.solicitacoesMateriais = db.solicitacoesMateriais.map((s: any) => Number(s.id) === id ? { ...s, ...body } : s);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const solicitacao = db.solicitacoesMateriais.find((s: any) => Number(s.id) === id);
          if (solicitacao && (solicitacao.status === 'Pendente' || solicitacao.status === 'Rascunho')) {
            db.solicitacoesMateriais = db.solicitacoesMateriais.filter((s: any) => Number(s.id) !== id);
            await saveDb(db);
            return createResponse({ success: true });
          }
          return createResponse({ error: 'Não é possível excluir uma solicitação que já saiu do status Pendente.' }, 400);
        }
      }

      // --- HISTORICO DE ITENS ---
      if (url.match(/^\/api\/historico-itens\/?$/)) {
        if (method === 'GET') return createResponse(filterByEmpresa(db.historicoItens));
        if (method === 'POST') {
          const newItem = injectEmpresaId({ ...body, id: Date.now(), data_cotacao: new Date().toISOString() });
          db.historicoItens.push(newItem);
          await saveDb(db);
          return createResponse(newItem);
        }
      }

      // --- ESTOQUES ---
      if (url.match(/^\/api\/estoques\/?$/)) {
        if (method === 'GET') {
          const obraId = searchParams.get('obra_id');
          
          let estoques = filterByEmpresa(db.estoques);
          if (obraId) {
            estoques = estoques.filter((e: any) => Number(e.obra_id) === Number(obraId));
          }

          const enriched = estoques.map((e: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(e.obra_id));
            const produtos = filterByEmpresa(db.estoqueProdutos).filter((p: any) => p.estoque_id === e.id);
            const valorTotal = produtos.reduce((acc: number, p: any) => acc + (p.estoque_atual * (p.custo_unitario || 0)), 0);
            const totalUnidades = produtos.reduce((acc: number, p: any) => acc + (p.estoque_atual || 0), 0);
            const itensComEstoque = produtos.filter((p: any) => p.estoque_atual > 0).length;
            return {
              ...e,
              obra_nome: obra?.nome || 'Sede',
              total_itens: itensComEstoque,
              total_unidades: totalUnidades,
              valor_total: valorTotal
            };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          // Check if already exists
          const exists = filterByEmpresa(db.estoques).find((e: any) => e.obra_id === body.obra_id);
          if (exists) return createResponse({ error: 'Estoque já existe para esta obra' }, 400);
          
          const newEstoque = injectEmpresaId({ ...body, id: Date.now(), created_at: new Date().toISOString() });
          db.estoques.push(newEstoque);
          await saveDb(db);
          return createResponse(newEstoque);
        }
      }
      if (url.match(/^\/api\/estoques\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'GET') {
          const estoque = filterByEmpresa(db.estoques).find((e: any) => Number(e.id) === id);
          if (estoque) {
            const obra = db.obras.find((o: any) => o.id === Number(estoque.obra_id));
            return createResponse({
              ...estoque,
              obra_nome: obra?.nome || 'Sede'
            });
          }
          return createResponse({ error: 'Not found' }, 404);
        }
      }

      // --- ESTOQUE PRODUTOS ---
      if (url.match(/^\/api\/estoque-produtos\/?$/)) {
        if (method === 'GET') {
          const estoqueId = searchParams.get('estoque_id');
          let produtos = filterByEmpresa(db.estoqueProdutos);
          if (estoqueId) {
            produtos = produtos.filter((p: any) => p.estoque_id === Number(estoqueId));
          }
          return createResponse(produtos);
        }
        if (method === 'POST') {
          // Check if product with same code exists in this estoque
          const exists = filterByEmpresa(db.estoqueProdutos).find((p: any) => p.estoque_id === body.estoque_id && p.codigo === body.codigo);
          if (exists) {
            // Update quantity
            exists.estoque_atual += Number(body.estoque_atual || 0);
            exists.updated_at = new Date().toISOString();
            await saveDb(db);
            return createResponse(exists);
          } else {
            const newProduto = injectEmpresaId({ ...body, id: Math.floor(Date.now() + Math.random() * 1000), created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
            db.estoqueProdutos.push(newProduto);
            await saveDb(db);
            return createResponse(newProduto);
          }
        }
      }
      if (url.match(/^\/api\/estoque-produtos\/[\d.]+$/)) {
        const id = Number(url.split('/').pop()!);
        if (method === 'PUT') {
          db.estoqueProdutos = db.estoqueProdutos.map((p: any) => Number(p.id) === id ? { ...p, ...body, updated_at: new Date().toISOString() } : p);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.estoqueProdutos = db.estoqueProdutos.filter((p: any) => Number(p.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- ESTOQUE MOVIMENTACOES ---
      if (url.match(/^\/api\/estoque-movimentacoes\/?$/)) {
        if (method === 'GET') {
          const estoqueId = searchParams.get('estoque_id');
          let movs = filterByEmpresa(db.estoqueMovimentacoes);
          if (estoqueId) {
            movs = movs.filter((m: any) => m.estoque_id === Number(estoqueId));
          }
          // Enrich
          const enriched = movs.map((m: any) => {
            const produto = db.estoqueProdutos.find((p: any) => p.id === m.produto_id);
            const usuario = db.usuarios.find((u: any) => u.id === m.usuario_id);
            return {
              ...m,
              produto_nome: produto?.nome,
              produto_codigo: produto?.codigo,
              usuario_nome: usuario?.nome
            };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newMov = injectEmpresaId({ ...body, id: Date.now(), data_movimentacao: new Date().toISOString() });
          db.estoqueMovimentacoes.push(newMov);
          
          // Update product quantity
          const produto = db.estoqueProdutos.find((p: any) => p.id === body.produto_id);
          if (produto) {
            const tipo = (body.tipo || '').toLowerCase();
            const subtipo = (body.subtipo || '').toLowerCase();
            
            if (tipo === 'entrada' || (tipo === 'ajuste' && subtipo === 'entrada')) {
              produto.estoque_atual += Number(body.quantidade);
            } else if (tipo === 'saida' || (tipo === 'ajuste' && subtipo === 'saida')) {
              produto.estoque_atual -= Number(body.quantidade);
            }
            produto.updated_at = new Date().toISOString();
          }
          
          await saveDb(db);
          return createResponse(newMov);
        }
      }

      // --- CAIXAS ---
      if (url.match(/^\/api\/caixas\/?$/) && method === 'GET') {
        return createResponse(filterByEmpresa(db.caixas));
      }

      // --- CATEGORIAS FINANCEIRAS ---
      if (url.match(/^\/api\/categorias-financeiras\/?$/) && method === 'GET') {
        return createResponse(filterByEmpresa(db.categoriasFinanceiras));
      }

      // --- ESTOQUE EXPEDICOES ---
      if (url.match(/^\/api\/estoque-expedicoes\/?$/)) {
        if (method === 'GET') {
          const estoqueId = searchParams.get('estoque_id');
          let exps = filterByEmpresa(db.estoqueExpedicoes);
          if (estoqueId) {
            exps = exps.filter((e: any) => e.estoque_id === Number(estoqueId));
          }
          const enriched = exps.map((e: any) => {
            const req = db.usuarios.find((u: any) => u.id === e.requisitante_id);
            const exp = db.usuarios.find((u: any) => u.id === e.expedidor_id);
            
            // Enrich items with product info
            const enrichedItens = (e.itens || []).map((item: any) => {
              const produto = db.estoqueProdutos.find((p: any) => p.id === item.produto_id);
              return {
                ...item,
                produto_nome: produto?.nome,
                produto_codigo: produto?.codigo,
                produto_unidade: produto?.unidade_medida
              };
            });

            return {
              ...e,
              requisitante_nome: req?.nome,
              expedidor_nome: exp?.nome,
              itens: enrichedItens
            };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          // Generate custom ID: 1 letter and 5 numbers, letter position can vary
          const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
          const randomLetter = letters[Math.floor(Math.random() * letters.length)];
          const randomNumbers = Math.floor(Math.random() * 90000 + 10000).toString(); // 5 digits
          const pos = Math.floor(Math.random() * 6); // 0 to 5
          const customId = randomNumbers.slice(0, pos) + randomLetter + randomNumbers.slice(pos);

          const newExp = injectEmpresaId({ ...body, id: customId, data_expedicao: new Date().toISOString() });
          db.estoqueExpedicoes.push(newExp);
          
          // Process items
          if (body.itens && Array.isArray(body.itens)) {
            for (const item of body.itens) {
              const produto = db.estoqueProdutos.find((p: any) => p.id === item.produto_id);
              if (produto) {
                produto.estoque_atual -= Number(item.quantidade);
                produto.updated_at = new Date().toISOString();
                
                db.estoqueMovimentacoes.push(injectEmpresaId({
                  id: Math.floor(Date.now() + Math.random() * 1000),
                  estoque_id: body.estoque_id,
                  produto_id: item.produto_id,
                  tipo: 'saida',
                  quantidade: item.quantidade,
                  motivo: 'Expedição',
                  usuario_id: body.expedidor_id,
                  data_movimentacao: new Date().toISOString(),
                  expedicao_id: newExp.id
                }));
              }
            }
          }
          
          await saveDb(db);
          return createResponse(newExp);
        }
      }

      return createResponse({ error: 'Not found' }, 404);
    } catch (error) {
      console.error('Mock API Error:', error);
      return createResponse({ error: 'Internal Server Error' }, 500);
    }
  }
});
