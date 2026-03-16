import { saveMockDB, loadMockDB } from './indexedDb';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const originalFetch = window.fetch;

let memoryDb: any = null;

const getDb = async () => {
  if (memoryDb) return memoryDb;

  const dbData = await loadMockDB();
  if (dbData) {
    memoryDb = dbData;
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
    memoryDb.empresa = memoryDb.empresa || {};
    memoryDb.configuracao = memoryDb.configuracao || {};
    return memoryDb;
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
    empresa: {},
    configuracao: {}
  };

  try {
    await saveMockDB(memoryDb);
  } catch (e) {
    console.warn('Failed to save initial db to IndexedDB', e);
  }

  return memoryDb;
};

const saveDb = async (db: any) => {
  memoryDb = db;
  try {
    await saveMockDB(db);
  } catch (e) {
    console.error('CRITICAL: Failed to save mock database to IndexedDB. Changes will NOT persist across reloads.', e);
  }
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
        const id = url.split('/').pop()!;
        if (method === 'GET') {
          const obra = db.obras.find((o: any) => o.id == id);
          return obra ? createResponse(obra) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.obras = db.obras.map((o: any) => o.id == id ? { ...o, ...body } : o);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.obras = db.obras.filter((o: any) => o.id != id);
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
        const id = url.split('/')[3];
        if (method === 'PUT') {
          db.usuarios = db.usuarios.map((u: any) => u.id == id ? { ...u, senha: body.senha } : u);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/usuarios\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.usuarios = db.usuarios.map((u: any) => u.id == id ? { ...u, ...body } : u);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.usuarios = db.usuarios.filter((u: any) => u.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- TAREFAS ---
      if (url.match(/^\/api\/tarefas\/?$/)) {
        if (method === 'GET') {
          const enriched = db.tarefas.map((t: any) => {
            const obra = db.obras.find((o: any) => o.id == t.obra_id);
            const responsavel = db.usuarios.find((u: any) => u.id == t.responsavel_id);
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
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.tarefas = db.tarefas.map((t: any) => t.id == id ? { ...t, ...body } : t);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.tarefas = db.tarefas.filter((t: any) => t.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- EQUIPAMENTOS ---
      if (url.match(/^\/api\/equipamentos\/?$/)) {
        if (method === 'GET') {
          const enriched = db.equipamentos.map((e: any) => {
            const obra = db.obras.find((o: any) => o.id == e.obra_id);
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
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.equipamentos = db.equipamentos.map((e: any) => e.id == id ? { ...e, ...body } : e);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.equipamentos = db.equipamentos.filter((e: any) => e.id != id);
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
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const diarios = db.diarios.filter((d: any) => d.obra_id == obraId);
          return createResponse(diarios);
        }
      }
      if (url.match(/^\/api\/diarios\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'GET') {
          const diario = db.diarios.find((d: any) => d.id == id);
          return diario ? createResponse(diario) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.diarios = db.diarios.map((d: any) => d.id == id ? { ...d, ...body } : d);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.diarios = db.diarios.filter((d: any) => d.id != id);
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
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const fotos = db.fotos.filter((f: any) => f.obra_id == obraId);
          return createResponse(fotos);
        }
        if (method === 'DELETE') {
          db.fotos = db.fotos.filter((f: any) => f.obra_id != obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/fotos\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'GET') {
          const foto = db.fotos.find((f: any) => f.id == id);
          return foto ? createResponse(foto) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.fotos = db.fotos.map((f: any) => f.id == id ? { ...f, ...body } : f);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.fotos = db.fotos.filter((f: any) => f.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- CONTAS BANCARIAS ---
      if (url.match(/^\/api\/contas-bancarias\/?$/)) {
        if (method === 'GET') {
          const enrichedContas = db.contasBancarias.map((c: any) => {
            const titulosConta = db.financeiro.filter((f: any) => f.conta_id == c.id && f.status === 'Pago');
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
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.contasBancarias = db.contasBancarias.map((c: any) => c.id == id ? { ...c, ...body } : c);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.contasBancarias = db.contasBancarias.filter((c: any) => c.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- FINANCEIRO ---
      if (url.match(/^\/api\/financeiro\/?$/)) {
        if (method === 'GET') {
          const enriched = db.financeiro.map((f: any) => {
            const obra = db.obras.find((o: any) => o.id == f.obra_id);
            const conta = db.contasBancarias.find((c: any) => c.id == f.conta_id);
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
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.financeiro = db.financeiro.map((f: any) => f.id == id ? { ...f, ...body } : f);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.financeiro = db.financeiro.filter((f: any) => f.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      // --- PLANILHAS ---
      if (url.match(/^\/api\/planilhas\/obra\/\d+$/)) {
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const planilha = db.planilhas.find((p: any) => p.obra_id == obraId);
          return createResponse(planilha || { itens: [] });
        }
        if (method === 'POST') {
          const index = db.planilhas.findIndex((p: any) => p.obra_id == obraId);
          if (index !== -1) {
            db.planilhas[index] = { ...db.planilhas[index], ...body };
            await saveDb(db);
            return createResponse({ id: db.planilhas[index].id });
          } else {
            const newPlanilha = { ...body, obra_id: Number(obraId), id: Date.now() };
            db.planilhas.push(newPlanilha);
            await saveDb(db);
            return createResponse({ id: newPlanilha.id });
          }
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
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const medicoes = db.medicoes.filter((m: any) => m.obra_id == obraId);
          return createResponse(medicoes);
        }
        if (method === 'DELETE') {
          db.medicoes = db.medicoes.filter((m: any) => m.obra_id != obraId);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/medicoes\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'GET') {
          const medicao = db.medicoes.find((m: any) => m.id == id);
          return medicao ? createResponse(medicao) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          db.medicoes = db.medicoes.map((m: any) => m.id == id ? { ...m, ...body } : m);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.medicoes = db.medicoes.filter((m: any) => m.id != id);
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
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const listas = db.documentosListas.filter((l: any) => l.obra_id == obraId);
          return createResponse(listas);
        }
      }
      if (url.match(/^\/api\/documentos-listas\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.documentosListas = db.documentosListas.map((l: any) => l.id == id ? { ...l, ...body } : l);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.documentosListas = db.documentosListas.filter((l: any) => l.id != id);
          db.documentosCards = db.documentosCards.filter((c: any) => c.lista_id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/reorder$/)) {
        if (method === 'PUT') {
          const { items } = body;
          items.forEach((item: any) => {
            db.documentosListas = db.documentosListas.map((l: any) => l.id == item.id ? { ...l, ordem: item.ordem } : l);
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
        const obraId = url.split('/').pop()!;
        if (method === 'GET') {
          const cards = db.documentosCards.filter((c: any) => c.obra_id == obraId);
          return createResponse(cards);
        }
      }
      if (url.match(/^\/api\/documentos-cards\/\d+$/)) {
        const id = url.split('/').pop()!;
        if (method === 'PUT') {
          db.documentosCards = db.documentosCards.map((c: any) => c.id == id ? { ...c, ...body } : c);
          await saveDb(db);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          db.documentosCards = db.documentosCards.filter((c: any) => c.id != id);
          await saveDb(db);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/reorder$/)) {
        if (method === 'PUT') {
          const { items } = body;
          items.forEach((item: any) => {
            db.documentosCards = db.documentosCards.map((c: any) => c.id == item.id ? { ...c, lista_id: item.lista_id, ordem: item.ordem } : c);
          });
          await saveDb(db);
          return createResponse({ success: true });
        }
      }

      return createResponse({ error: 'Not found' }, 404);
    } catch (error) {
      console.error('Mock API Error:', error);
      return createResponse({ error: 'Internal Server Error' }, 500);
    }
  }
});
