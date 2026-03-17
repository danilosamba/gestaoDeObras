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
      return memoryDb;
    } catch (e) {
      console.error('Failed to parse mock_db', e);
    }
  }
  
  memoryDb = {
    usuarios: [
      { id: 1, nome: 'Admin', email: 'admin@admin.com', senha: 'admin', perfil: 'Administrador', status: 'ATIVO' }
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
    historicoItens: [
      { id: 1, produto: 'Cimento CP-II 50kg', quantidade: 100, unidade: 'Saco', preco_unitario: 32.50, fornecedor_nome: 'Engenharia & Cia', data_cotacao: '2026-02-15T10:00:00Z' },
      { id: 2, produto: 'Areia Média', quantidade: 10, unidade: 'm3', preco_unitario: 110.00, fornecedor_nome: 'Materiais Construção Silva', data_cotacao: '2026-02-20T14:30:00Z' },
      { id: 3, produto: 'Brita 1', quantidade: 8, unidade: 'm3', preco_unitario: 95.00, fornecedor_nome: 'Materiais Construção Silva', data_cotacao: '2026-02-20T14:30:00Z' },
      { id: 4, produto: 'Aço CA-50 10mm', quantidade: 50, unidade: 'Barra', preco_unitario: 58.90, fornecedor_nome: 'Ferro & Aço Brasil', data_cotacao: '2026-03-01T09:15:00Z' }
    ],
    empresa: {},
    configuracao: {}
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
    const url = typeof input === 'string' ? input : input.toString();
    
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

    await delay(300);

    try {
      // --- LOGIN ---
      if ((url === '/api/login' || url === '/api/auth/login') && method === 'POST') {
        const user = db.usuarios.find((u: any) => u.email === body.email && u.senha === body.password);
        if (user) {
          return createResponse({
            token: 'mock-token-123',
            user
          });
        }
        return createResponse({ error: 'User not found or invalid credentials' }, 401);
      }

      // --- DASHBOARD ---
      if (url === '/api/dashboard' && method === 'GET') {
        const obrasAtivas = db.obras.filter((o: any) => o.status === 'Ativa').length;
        const totalFuncionarios = db.usuarios.length;
        
        return createResponse({
          obrasAtivas,
          totalFuncionarios,
          saldoMensal: 0
        });
      }

      // --- EMPRESA ---
      if (url === '/api/empresa') {
        if (method === 'GET') {
          return createResponse(db.empresa || {});
        }
        if (method === 'PUT') {
          db.empresa = { ...db.empresa, ...body };
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- OBRAS ---
      if (url.match(/^\/api\/obras\/?$/)) {
        if (method === 'GET') {
          return createResponse(db.obras);
        }
        if (method === 'POST') {
          const newObra = { ...body, id: Date.now(), status: 'Ativa' };
          db.obras.push(newObra);
          await saveDb(db);
          return createResponse({ id: newObra.id });
        }
      }
      if (url.match(/^\/api\/obras\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const obra = db.obras.find((o: any) => Number(o.id) === id);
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

      // --- CONFIGURACAO ---
      if (url === '/api/configuracao') {
        if (method === 'GET') {
          return createResponse(db.configuracao || {});
        }
        if (method === 'PUT') {
          db.configuracao = { ...db.configuracao, ...body };
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- USUARIOS ---
      if (url.match(/^\/api\/usuarios\/?$/)) {
        if (method === 'GET') {
          return createResponse(db.usuarios);
        }
        if (method === 'POST') {
          const newUser = { ...body, id: Date.now() };
          db.usuarios.push(newUser);
          await saveDb(db);
          return createResponse({ id: newUser.id });
        }
      }
      if (url.match(/^\/api\/usuarios\/\d+\/reset-password$/)) {
        const id = parseInt(url.split('/')[3]);
        if (method === 'PUT') {
          db.usuarios = db.usuarios.map((u: any) => Number(u.id) === id ? { ...u, senha: body.senha } : u);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/usuarios\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          db.usuarios = db.usuarios.map((u: any) => Number(u.id) === id ? { ...u, ...body } : u);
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
          const enriched = db.tarefas.map((t: any) => {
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
          const newTarefa = { ...body, id: Date.now() };
          db.tarefas.push(newTarefa);
          await saveDb(db);
          return createResponse({ id: newTarefa.id });
        }
      }
      if (url.match(/^\/api\/tarefas\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
          const enriched = db.equipamentos.map((e: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(e.obra_id));
            return { ...e, obra_nome: obra?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newEq = { ...body, id: Date.now() };
          db.equipamentos.push(newEq);
          await saveDb(db);
          return createResponse({ id: newEq.id });
        }
      }
      if (url.match(/^\/api\/equipamentos\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
          return createResponse(db.diarios);
        }
        if (method === 'POST') {
          const newDiario = { ...body, id: Date.now() };
          db.diarios.push(newDiario);
          await saveDb(db);
          return createResponse({ id: newDiario.id });
        }
      }
      if (url.match(/^\/api\/diarios\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const diarios = db.diarios.filter((d: any) => Number(d.obra_id) === obraId);
          return createResponse(diarios);
        }
      }
      if (url.match(/^\/api\/diarios\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const diario = db.diarios.find((d: any) => Number(d.id) === id);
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
          return createResponse(db.fotos);
        }
        if (method === 'POST') {
          const newFoto = { ...body, id: Date.now() };
          db.fotos.push(newFoto);
          await saveDb(db);
          return createResponse({ id: newFoto.id });
        }
      }
      if (url.match(/^\/api\/fotos\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const fotos = db.fotos.filter((f: any) => Number(f.obra_id) === obraId);
          return createResponse(fotos);
        }
        if (method === 'DELETE') {
          db.fotos = db.fotos.filter((f: any) => Number(f.obra_id) !== obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/fotos\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const foto = db.fotos.find((f: any) => Number(f.id) === id);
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
          const enrichedContas = db.contasBancarias.map((c: any) => {
            const titulosConta = db.financeiro.filter((f: any) => Number(f.conta_id) === Number(c.id) && f.status === 'Pago');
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
          const newConta = { ...body, id: Date.now() };
          db.contasBancarias.push(newConta);
          await saveDb(db);
          return createResponse({ id: newConta.id });
        }
      }
      if (url.match(/^\/api\/contas-bancarias\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
          const enriched = db.financeiro.map((f: any) => {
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
          const newFin = { ...body, id: Date.now() };
          db.financeiro.push(newFin);
          await saveDb(db);
          return createResponse({ id: newFin.id });
        }
      }
      if (url.match(/^\/api\/financeiro\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
      if (url.match(/^\/api\/planilhas\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const planilhas = db.planilhas.filter((p: any) => Number(p.obra_id) === obraId);
          return createResponse(planilhas);
        }
        if (method === 'POST') {
          const newPlanilha = { ...body, obra_id: obraId, id: Date.now() };
          db.planilhas.push(newPlanilha);
          await saveDb(db);
          return createResponse({ id: newPlanilha.id });
        }
      }

      // --- MEDICOES ---
      if (url.match(/^\/api\/medicoes\/?$/)) {
        if (method === 'GET') {
          return createResponse(db.medicoes);
        }
        if (method === 'POST') {
          const newMedicao = { ...body, id: Date.now() };
          db.medicoes.push(newMedicao);
          await saveDb(db);
          return createResponse({ id: newMedicao.id });
        }
      }
      if (url.match(/^\/api\/medicoes\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const medicoes = db.medicoes.filter((m: any) => Number(m.obra_id) === obraId);
          return createResponse(medicoes);
        }
        if (method === 'DELETE') {
          db.medicoes = db.medicoes.filter((m: any) => Number(m.obra_id) !== obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/medicoes\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const medicao = db.medicoes.find((m: any) => Number(m.id) === id);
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
          return createResponse(db.documentosListas);
        }
        if (method === 'POST') {
          const newList = { ...body, id: Date.now(), created_at: new Date().toISOString() };
          db.documentosListas.push(newList);
          await saveDb(db);
          return createResponse({ id: newList.id });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const listas = db.documentosListas.filter((l: any) => Number(l.obra_id) === obraId);
          return createResponse(listas);
        }
      }
      if (url.match(/^\/api\/documentos-listas\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
          return createResponse(db.documentosCards);
        }
        if (method === 'POST') {
          const newCard = { ...body, id: Date.now(), created_at: new Date().toISOString() };
          db.documentosCards.push(newCard);
          await saveDb(db);
          return createResponse({ id: newCard.id });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const cards = db.documentosCards.filter((c: any) => Number(c.obra_id) === obraId);
          return createResponse(cards);
        }
      }
      if (url.match(/^\/api\/documentos-cards\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
        if (method === 'GET') return createResponse(db.fornecedores);
        if (method === 'POST') {
          const newFornecedor = { ...body, id: Date.now() };
          db.fornecedores.push(newFornecedor);
          await saveDb(db);
          return createResponse(newFornecedor);
        }
      }
      if (url.match(/^\/api\/fornecedores\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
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
          const enriched = db.mapasCotacao.map((m: any) => {
            const obra = db.obras.find((o: any) => o.id === Number(m.obra_id));
            return { ...m, obra_nome: obra?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newMapa = { ...body, id: Date.now(), data_criacao: new Date().toISOString() };
          db.mapasCotacao.push(newMapa);
          
          // Save items to history
          if (body.fornecedores) {
            body.fornecedores.forEach((f: any) => {
              if (f.itens) {
                f.itens.forEach((item: any) => {
                  db.historicoItens.push({
                    id: Date.now() + Math.random(),
                    produto: item.produto,
                    quantidade: item.quantidade,
                    unidade: item.unidade,
                    preco_unitario: item.preco,
                    fornecedor_nome: f.nome,
                    data_cotacao: new Date().toISOString()
                  });
                });
              }
            });
          }

          await saveDb(db);
          return createResponse(newMapa);
        }
      }
      if (url.match(/^\/api\/mapas-cotacao\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const mapa = db.mapasCotacao.find((m: any) => Number(m.id) === id);
          return mapa ? createResponse(mapa) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.mapasCotacao = db.mapasCotacao.map((m: any) => Number(m.id) === id ? { ...m, ...body } : m);
          
          // Save items to history
          if (body.fornecedores) {
            body.fornecedores.forEach((f: any) => {
              if (f.itens) {
                f.itens.forEach((item: any) => {
                  db.historicoItens.push({
                    id: Date.now() + Math.random(),
                    produto: item.produto,
                    quantidade: item.quantidade,
                    unidade: item.unidade,
                    preco_unitario: item.preco,
                    fornecedor_nome: f.nome,
                    data_cotacao: new Date().toISOString()
                  });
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
        const q = new URL(url, 'http://localhost').searchParams.get('q')?.toLowerCase() || '';
        const products = db.historicoItens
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
          const enriched = db.pedidosCompra.map((p: any) => {
            const fornecedor = db.fornecedores.find((f: any) => f.id === Number(p.fornecedor_id));
            return { ...p, fornecedor_nome: fornecedor?.nome };
          });
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const newPedido = { ...body, id: Date.now(), data_pedido: new Date().toISOString(), numero_pedido: `PC-${Date.now()}` };
          db.pedidosCompra.push(newPedido);
          await saveDb(db);
          return createResponse(newPedido);
        }
      }
      if (url.match(/^\/api\/pedidos-compra\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const pedido = db.pedidosCompra.find((p: any) => Number(p.id) === id);
          return pedido ? createResponse(pedido) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.pedidosCompra = db.pedidosCompra.map((p: any) => Number(p.id) === id ? { ...p, ...body } : p);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.pedidosCompra = db.pedidosCompra.filter((p: any) => Number(p.id) !== id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- HISTORICO DE ITENS ---
      if (url.match(/^\/api\/historico-itens\/?$/)) {
        if (method === 'GET') return createResponse(db.historicoItens);
        if (method === 'POST') {
          const newItem = { ...body, id: Date.now(), data_cotacao: new Date().toISOString() };
          db.historicoItens.push(newItem);
          await saveDb(db);
          return createResponse(newItem);
        }
      }

      return createResponse({ error: 'Not found' }, 404);
    } catch (error) {
      console.error('Mock API Error:', error);
      return createResponse({ error: 'Internal Server Error' }, 500);
    }
  }
});
