const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const initStorage = (key: string, defaultValue: any) => {
  if (!localStorage.getItem(key)) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
  }
};

const safeParse = (data: string | null, defaultValue: any) => {
  if (!data) return defaultValue;
  try {
    return JSON.parse(data);
  } catch (e) {
    console.warn('Failed to parse localStorage data', e);
    return defaultValue;
  }
};

// Initialize mock data
initStorage('obras', [
  {
    id: 1,
    nome: 'Reforma Escola Municipal',
    n_contrato: '123/2023',
    contratante: 'Prefeitura Municipal',
    endereco: 'Rua das Flores, 123',
    cidade: 'São Paulo',
    estado: 'SP',
    cno: '12.345.67890/12',
    n_art: '123456789',
    fiscal: 'João Silva',
    telefone_fiscal: '(11) 99999-9999',
    email_fiscal: 'joao@email.com',
    data_inicio: '2023-01-01',
    data_termino: '2023-12-31',
    prazo: 365,
    valor: 1500000,
    status: 'Ativa'
  }
]);

initStorage('usuarios', [
  {
    id: 1,
    nome: 'Admin',
    email: 'admin@admin.com',
    cpf: '000.000.000-00',
    funcao: 'Administrador',
    perfil: 'Super Admin',
    status: 'ATIVO',
    acesso_sistema: true
  }
]);

initStorage('tarefas', []);
initStorage('financeiro', []);
initStorage('diarios', []);
initStorage('relatorios_fotos', []);
initStorage('equipamentos', []);
initStorage('planilhas', []);
initStorage('medicoes', []);
initStorage('documentos_listas', []);
initStorage('documentos_cards', []);
initStorage('empresa', {
  razao_social: 'Empresa Mock LTDA',
  nome_fantasia: 'Mock Construtora',
  cnpj: '00.000.000/0001-00',
  endereco: 'Rua Mock, 123',
  telefone: '(00) 0000-0000',
  email: 'contato@mock.com'
});

const getNextId = (table: string) => {
  const data = JSON.parse(localStorage.getItem(table) || '[]');
  return data.length > 0 ? Math.max(...data.map((item: any) => item.id)) + 1 : 1;
};

const originalFetch = window.fetch;

Object.defineProperty(window, 'fetch', {
  value: async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    
    if (!url.startsWith('/api/')) {
      return originalFetch(input, init);
    }

  await delay(300); // Simulate network latency

  const method = init?.method || 'GET';
  let body = null;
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

  // --- LOGIN ---
  if (url === '/api/login' && method === 'POST') {
    return createResponse({
      token: 'mock-token-123',
      user: {
        id: 1,
        nome: 'Usuário Mock',
        email: body.email,
        perfil: 'Super Admin'
      }
    });
  }

  // --- DASHBOARD ---
  if (url === '/api/dashboard' && method === 'GET') {
    const obras = JSON.parse(localStorage.getItem('obras') || '[]');
    const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    
    return createResponse({
      obrasAtivas: obras.filter((o: any) => o.status === 'Ativa').length,
      totalFuncionarios: usuarios.length,
      saldoMensal: 0
    });
  }

  // --- EMPRESA ---
  if (url === '/api/empresa') {
    if (method === 'GET') {
      return createResponse(JSON.parse(localStorage.getItem('empresa') || '{}'));
    }
    if (method === 'PUT') {
      localStorage.setItem('empresa', JSON.stringify(body));
      return createResponse({ success: true });
    }
  }

  // --- OBRAS ---
  if (url.match(/^\/api\/obras\/?$/)) {
    if (method === 'GET') {
      return createResponse(JSON.parse(localStorage.getItem('obras') || '[]'));
    }
    if (method === 'POST') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const newObra = { ...body, id: getNextId('obras'), status: 'Ativa' };
      obras.push(newObra);
      localStorage.setItem('obras', JSON.stringify(obras));
      return createResponse({ id: newObra.id });
    }
  }
  if (url.match(/^\/api\/obras\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const obras = JSON.parse(localStorage.getItem('obras') || '[]');
    
    if (method === 'GET') {
      const obra = obras.find((o: any) => o.id === id);
      return obra ? createResponse(obra) : createResponse({ error: 'Not found' }, 404);
    }
    if (method === 'PUT') {
      const index = obras.findIndex((o: any) => o.id === id);
      if (index !== -1) {
        obras[index] = { ...obras[index], ...body };
        localStorage.setItem('obras', JSON.stringify(obras));
        return createResponse({ success: true });
      }
      return createResponse({ error: 'Not found' }, 404);
    }
    if (method === 'DELETE') {
      const filtered = obras.filter((o: any) => o.id !== id);
      localStorage.setItem('obras', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- USUARIOS ---
  if (url.match(/^\/api\/usuarios\/?$/)) {
    if (method === 'GET') {
      return createResponse(JSON.parse(localStorage.getItem('usuarios') || '[]'));
    }
    if (method === 'POST') {
      const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
      const newUser = { ...body, id: getNextId('usuarios'), data_criacao: new Date().toISOString() };
      usuarios.push(newUser);
      localStorage.setItem('usuarios', JSON.stringify(usuarios));
      return createResponse({ id: newUser.id });
    }
  }
  if (url.match(/^\/api\/usuarios\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
    
    if (method === 'PUT') {
      const index = usuarios.findIndex((u: any) => u.id === id);
      if (index !== -1) {
        usuarios[index] = { ...usuarios[index], ...body };
        localStorage.setItem('usuarios', JSON.stringify(usuarios));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = usuarios.filter((u: any) => u.id !== id);
      localStorage.setItem('usuarios', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- TAREFAS ---
  if (url.match(/^\/api\/tarefas\/?$/)) {
    const tarefas = JSON.parse(localStorage.getItem('tarefas') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
      
      const enriched = tarefas.map((t: any) => ({
        ...t,
        obra_nome: obras.find((o: any) => o.id === Number(t.obra_id))?.nome,
        responsavel_nome: usuarios.find((u: any) => u.id === Number(t.responsavel_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newTarefa = { ...body, obra_id: Number(body.obra_id), responsavel_id: Number(body.responsavel_id), id: getNextId('tarefas'), status: 'Pendente' };
      tarefas.push(newTarefa);
      localStorage.setItem('tarefas', JSON.stringify(tarefas));
      return createResponse({ id: newTarefa.id });
    }
  }
  if (url.match(/^\/api\/tarefas\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const tarefas = JSON.parse(localStorage.getItem('tarefas') || '[]');
    
    if (method === 'PUT') {
      const index = tarefas.findIndex((t: any) => t.id === id);
      if (index !== -1) {
        tarefas[index] = { ...tarefas[index], ...body };
        localStorage.setItem('tarefas', JSON.stringify(tarefas));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = tarefas.filter((t: any) => t.id !== id);
      localStorage.setItem('tarefas', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- EQUIPAMENTOS ---
  if (url.match(/^\/api\/equipamentos\/?$/)) {
    const equipamentos = JSON.parse(localStorage.getItem('equipamentos') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const usuarios = JSON.parse(localStorage.getItem('usuarios') || '[]');
      const enriched = equipamentos.map((e: any) => ({
        ...e,
        obra_nome: obras.find((o: any) => o.id === Number(e.obra_id))?.nome,
        responsavel_nome: usuarios.find((u: any) => u.id === Number(e.responsavel_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newEq = { ...body, obra_id: Number(body.obra_id), responsavel_id: Number(body.responsavel_id), id: getNextId('equipamentos') };
      equipamentos.push(newEq);
      localStorage.setItem('equipamentos', JSON.stringify(equipamentos));
      return createResponse({ id: newEq.id });
    }
  }
  if (url.match(/^\/api\/equipamentos\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const equipamentos = JSON.parse(localStorage.getItem('equipamentos') || '[]');
    
    if (method === 'PUT') {
      const index = equipamentos.findIndex((e: any) => e.id === id);
      if (index !== -1) {
        equipamentos[index] = { ...equipamentos[index], ...body };
        localStorage.setItem('equipamentos', JSON.stringify(equipamentos));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = equipamentos.filter((e: any) => e.id !== id);
      localStorage.setItem('equipamentos', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- DIARIOS ---
  if (url.match(/^\/api\/diarios\/?$/)) {
    const diarios = JSON.parse(localStorage.getItem('diarios') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const enriched = diarios.map((d: any) => ({
        ...d,
        obra_nome: obras.find((o: any) => o.id === Number(d.obra_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newDiario = { ...body, obra_id: Number(body.obra_id), id: getNextId('diarios'), created_at: new Date().toISOString() };
      diarios.push(newDiario);
      localStorage.setItem('diarios', JSON.stringify(diarios));
      return createResponse({ id: newDiario.id });
    }
  }
  if (url.match(/^\/api\/diarios\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const diarios = JSON.parse(localStorage.getItem('diarios') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const obra = obras.find((o: any) => o.id === obraId);
      const filtered = diarios.filter((d: any) => Number(d.obra_id) === obraId).map((d: any) => ({
        ...d,
        obra_nome: obra?.nome,
        contratante: obra?.contratante,
        n_contrato: obra?.n_contrato,
        data_inicio: obra?.data_inicio,
        prazo: obra?.prazo,
        logo_orgao: obra?.logo_orgao,
        objeto_contrato: obra?.objeto_contrato,
        cno: obra?.cno,
        n_art: obra?.n_art,
        fiscal: obra?.fiscal
      })).sort((a: any, b: any) => new Date(a.data).getTime() - new Date(b.data).getTime());
      return createResponse(filtered);
    }
    if (method === 'DELETE') {
      const filtered = diarios.filter((d: any) => Number(d.obra_id) !== obraId);
      localStorage.setItem('diarios', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }
  if (url.match(/^\/api\/diarios\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const diarios = JSON.parse(localStorage.getItem('diarios') || '[]');
    if (method === 'PUT') {
      const index = diarios.findIndex((d: any) => d.id === id);
      if (index !== -1) {
        diarios[index] = { ...diarios[index], ...body };
        localStorage.setItem('diarios', JSON.stringify(diarios));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = diarios.filter((d: any) => d.id !== id);
      localStorage.setItem('diarios', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- RELATORIOS FOTOS ---
  if (url.match(/^\/api\/fotos\/?$/)) {
    const fotos = JSON.parse(localStorage.getItem('relatorios_fotos') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const enriched = fotos.map((f: any) => ({
        ...f,
        obra_nome: obras.find((o: any) => o.id === Number(f.obra_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newFoto = { ...body, obra_id: Number(body.obra_id), id: getNextId('relatorios_fotos'), created_at: new Date().toISOString() };
      fotos.push(newFoto);
      localStorage.setItem('relatorios_fotos', JSON.stringify(fotos));
      return createResponse({ id: newFoto.id });
    }
  }
  if (url.match(/^\/api\/fotos\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const fotos = JSON.parse(localStorage.getItem('relatorios_fotos') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const obra = obras.find((o: any) => o.id === obraId);
      const filtered = fotos.filter((f: any) => Number(f.obra_id) === obraId).map((f: any) => ({
        ...f,
        obra_nome: obra?.nome,
        contratante: obra?.contratante,
        n_contrato: obra?.n_contrato,
        data_inicio: obra?.data_inicio,
        prazo: obra?.prazo,
        fiscal: obra?.fiscal,
        telefone_fiscal: obra?.telefone_fiscal,
        endereco: obra?.endereco,
        art: obra?.n_art,
        cno: obra?.cno,
        logo_orgao: obra?.logo_orgao,
        objeto_contrato: obra?.objeto_contrato
      })).sort((a: any, b: any) => new Date(a.data).getTime() - new Date(b.data).getTime());
      return createResponse(filtered);
    }
    if (method === 'DELETE') {
      const filtered = fotos.filter((f: any) => Number(f.obra_id) !== obraId);
      localStorage.setItem('relatorios_fotos', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }
  if (url.match(/^\/api\/fotos\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const fotos = JSON.parse(localStorage.getItem('relatorios_fotos') || '[]');
    if (method === 'PUT') {
      const index = fotos.findIndex((f: any) => f.id === id);
      if (index !== -1) {
        fotos[index] = { ...fotos[index], ...body };
        localStorage.setItem('relatorios_fotos', JSON.stringify(fotos));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = fotos.filter((f: any) => f.id !== id);
      localStorage.setItem('relatorios_fotos', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- CAIXA (CONTAS BANCÁRIAS) ---
  if (url.match(/^\/api\/contas-bancarias\/?$/)) {
    const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
    if (method === 'GET') {
      return createResponse(contas);
    }
    if (method === 'POST') {
      const newConta = { ...body, id: getNextId('contas_bancarias'), saldo_atual: body.saldo_inicial || 0 };
      contas.push(newConta);
      localStorage.setItem('contas_bancarias', JSON.stringify(contas));
      return createResponse({ id: newConta.id });
    }
  }
  if (url.match(/^\/api\/contas-bancarias\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
    if (method === 'PUT') {
      const index = contas.findIndex((c: any) => c.id === id);
      if (index !== -1) {
        contas[index] = { ...contas[index], ...body };
        localStorage.setItem('contas_bancarias', JSON.stringify(contas));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = contas.filter((c: any) => c.id !== id);
      localStorage.setItem('contas_bancarias', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  // --- FINANCEIRO ---
  if (url.match(/^\/api\/financeiro\/?$/)) {
    const financeiro = JSON.parse(localStorage.getItem('financeiro') || '[]');
    if (method === 'GET') {
      const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const enriched = financeiro.map((f: any) => ({
        ...f,
        conta_nome: contas.find((c: any) => c.id === Number(f.conta_id))?.nome,
        obra_nome: obras.find((o: any) => o.id === Number(f.obra_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newLancamento = { ...body, id: getNextId('financeiro'), data_criacao: new Date().toISOString(), obra_id: Number(body.obra_id) };
      
      // Update bank account balance if status is Pago
      if (newLancamento.status === 'Pago' && newLancamento.conta_id) {
        const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
        const contaIndex = contas.findIndex((c: any) => c.id === Number(newLancamento.conta_id));
        if (contaIndex !== -1) {
          const valor = Number(newLancamento.valor_atualizado || newLancamento.valor_original);
          if (newLancamento.tipo === 'receber') {
            contas[contaIndex].saldo_atual += valor;
          } else {
            contas[contaIndex].saldo_atual -= valor;
          }
          localStorage.setItem('contas_bancarias', JSON.stringify(contas));
        }
      }

      financeiro.push(newLancamento);
      localStorage.setItem('financeiro', JSON.stringify(financeiro));
      return createResponse({ id: newLancamento.id });
    }
  }
  if (url.match(/^\/api\/financeiro\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const financeiro = JSON.parse(localStorage.getItem('financeiro') || '[]');
    if (method === 'PUT') {
      const index = financeiro.findIndex((f: any) => f.id === id);
      if (index !== -1) {
        const oldLancamento = financeiro[index];
        const newLancamento = { ...oldLancamento, ...body, obra_id: Number(body.obra_id || oldLancamento.obra_id) };
        
        // Handle bank account balance changes if status changed to/from Pago
        if (oldLancamento.status !== 'Pago' && newLancamento.status === 'Pago' && newLancamento.conta_id) {
          const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
          const contaIndex = contas.findIndex((c: any) => c.id === Number(newLancamento.conta_id));
          if (contaIndex !== -1) {
            const valor = Number(newLancamento.valor_atualizado || newLancamento.valor_original);
            if (newLancamento.tipo === 'receber') {
              contas[contaIndex].saldo_atual += valor;
            } else {
              contas[contaIndex].saldo_atual -= valor;
            }
            localStorage.setItem('contas_bancarias', JSON.stringify(contas));
          }
        } else if (oldLancamento.status === 'Pago' && newLancamento.status !== 'Pago' && oldLancamento.conta_id) {
          const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
          const contaIndex = contas.findIndex((c: any) => c.id === Number(oldLancamento.conta_id));
          if (contaIndex !== -1) {
            const valor = Number(oldLancamento.valor_atualizado || oldLancamento.valor_original);
            if (oldLancamento.tipo === 'receber') {
              contas[contaIndex].saldo_atual -= valor;
            } else {
              contas[contaIndex].saldo_atual += valor;
            }
            localStorage.setItem('contas_bancarias', JSON.stringify(contas));
          }
        }

        financeiro[index] = newLancamento;
        localStorage.setItem('financeiro', JSON.stringify(financeiro));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const index = financeiro.findIndex((f: any) => f.id === id);
      if (index !== -1) {
        const lancamento = financeiro[index];
        // Revert balance if it was paid
        if (lancamento.status === 'Pago' && lancamento.conta_id) {
          const contas = JSON.parse(localStorage.getItem('contas_bancarias') || '[]');
          const contaIndex = contas.findIndex((c: any) => c.id === Number(lancamento.conta_id));
          if (contaIndex !== -1) {
            const valor = Number(lancamento.valor_atualizado || lancamento.valor_original);
            if (lancamento.tipo === 'receber') {
              contas[contaIndex].saldo_atual -= valor;
            } else {
              contas[contaIndex].saldo_atual += valor;
            }
            localStorage.setItem('contas_bancarias', JSON.stringify(contas));
          }
        }
        const filtered = financeiro.filter((f: any) => f.id !== id);
        localStorage.setItem('financeiro', JSON.stringify(filtered));
        return createResponse({ success: true });
      }
    }
  }

  // --- MEDIÇÕES E PLANILHAS ---
  if (url.match(/^\/api\/planilhas\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const planilhas = JSON.parse(localStorage.getItem('planilhas') || '[]');
    if (method === 'GET') {
      const planilha = planilhas.find((p: any) => p.obra_id === obraId);
      return createResponse(planilha || { itens: [] });
    }
    if (method === 'POST') {
      const index = planilhas.findIndex((p: any) => p.obra_id === obraId);
      const newPlanilha = { obra_id: obraId, itens: body.itens };
      if (index !== -1) {
        planilhas[index] = newPlanilha;
      } else {
        planilhas.push(newPlanilha);
      }
      localStorage.setItem('planilhas', JSON.stringify(planilhas));
      return createResponse({ success: true });
    }
  }

  if (url.match(/^\/api\/medicoes\/?$/)) {
    const medicoes = JSON.parse(localStorage.getItem('medicoes') || '[]');
    if (method === 'GET') {
      const obras = JSON.parse(localStorage.getItem('obras') || '[]');
      const enriched = medicoes.map((m: any) => ({
        ...m,
        obra_nome: obras.find((o: any) => o.id === Number(m.obra_id))?.nome
      }));
      return createResponse(enriched);
    }
    if (method === 'POST') {
      const newMedicao = { ...body, id: getNextId('medicoes'), created_at: new Date().toISOString() };
      medicoes.push(newMedicao);
      localStorage.setItem('medicoes', JSON.stringify(medicoes));
      return createResponse({ id: newMedicao.id });
    }
  }

  if (url.match(/^\/api\/medicoes\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const medicoes = JSON.parse(localStorage.getItem('medicoes') || '[]');
    if (method === 'GET') {
      const filtered = medicoes.filter((m: any) => Number(m.obra_id) === obraId).sort((a: any, b: any) => a.numero - b.numero);
      return createResponse(filtered);
    }
    if (method === 'DELETE') {
      const filtered = medicoes.filter((m: any) => Number(m.obra_id) !== obraId);
      localStorage.setItem('medicoes', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }

  if (url.match(/^\/api\/medicoes\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const medicoes = JSON.parse(localStorage.getItem('medicoes') || '[]');
    if (method === 'PUT') {
      const index = medicoes.findIndex((m: any) => m.id === id);
      if (index !== -1) {
        medicoes[index] = { ...medicoes[index], ...body };
        localStorage.setItem('medicoes', JSON.stringify(medicoes));
        return createResponse({ success: true });
      }
    }
  }

  // --- DOCUMENTOS LISTAS ---
  if (url.match(/^\/api\/documentos-listas\/?$/)) {
    const listas = JSON.parse(localStorage.getItem('documentos_listas') || '[]');
    if (method === 'GET') {
      return createResponse(listas);
    }
    if (method === 'POST') {
      const newList = { ...body, id: getNextId('documentos_listas') };
      listas.push(newList);
      localStorage.setItem('documentos_listas', JSON.stringify(listas));
      return createResponse({ id: newList.id });
    }
  }
  if (url.match(/^\/api\/documentos-listas\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const listas = JSON.parse(localStorage.getItem('documentos_listas') || '[]');
    if (method === 'GET') {
      const filtered = listas.filter((l: any) => Number(l.obra_id) === obraId).sort((a: any, b: any) => a.ordem - b.ordem);
      return createResponse(filtered);
    }
  }
  if (url.match(/^\/api\/documentos-listas\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const listas = JSON.parse(localStorage.getItem('documentos_listas') || '[]');
    if (method === 'PUT') {
      const index = listas.findIndex((l: any) => l.id === id);
      if (index !== -1) {
        listas[index] = { ...listas[index], ...body };
        localStorage.setItem('documentos_listas', JSON.stringify(listas));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = listas.filter((l: any) => l.id !== id);
      localStorage.setItem('documentos_listas', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }
  if (url.match(/^\/api\/documentos-listas\/reorder$/)) {
    if (method === 'PUT') {
      const listas = JSON.parse(localStorage.getItem('documentos_listas') || '[]');
      body.forEach((update: any) => {
        const index = listas.findIndex((l: any) => l.id === update.id);
        if (index !== -1) {
          listas[index].ordem = update.ordem;
        }
      });
      localStorage.setItem('documentos_listas', JSON.stringify(listas));
      return createResponse({ success: true });
    }
  }

  // --- DOCUMENTOS CARDS ---
  if (url.match(/^\/api\/documentos-cards\/?$/)) {
    const cards = JSON.parse(localStorage.getItem('documentos_cards') || '[]');
    if (method === 'GET') {
      return createResponse(cards);
    }
    if (method === 'POST') {
      const newCard = { ...body, id: getNextId('documentos_cards'), created_at: new Date().toISOString() };
      cards.push(newCard);
      localStorage.setItem('documentos_cards', JSON.stringify(cards));
      return createResponse({ id: newCard.id });
    }
  }
  if (url.match(/^\/api\/documentos-cards\/obra\/\d+$/)) {
    const obraId = parseInt(url.split('/').pop()!);
    const cards = JSON.parse(localStorage.getItem('documentos_cards') || '[]');
    if (method === 'GET') {
      const filtered = cards.filter((c: any) => Number(c.obra_id) === obraId).sort((a: any, b: any) => a.ordem - b.ordem);
      return createResponse(filtered);
    }
  }
  if (url.match(/^\/api\/documentos-cards\/\d+$/)) {
    const id = parseInt(url.split('/').pop()!);
    const cards = JSON.parse(localStorage.getItem('documentos_cards') || '[]');
    if (method === 'PUT') {
      const index = cards.findIndex((c: any) => c.id === id);
      if (index !== -1) {
        cards[index] = { ...cards[index], ...body };
        localStorage.setItem('documentos_cards', JSON.stringify(cards));
        return createResponse({ success: true });
      }
    }
    if (method === 'DELETE') {
      const filtered = cards.filter((c: any) => c.id !== id);
      localStorage.setItem('documentos_cards', JSON.stringify(filtered));
      return createResponse({ success: true });
    }
  }
  if (url.match(/^\/api\/documentos-cards\/reorder$/)) {
    if (method === 'PUT') {
      const cards = JSON.parse(localStorage.getItem('documentos_cards') || '[]');
      body.forEach((update: any) => {
        const index = cards.findIndex((c: any) => c.id === update.id);
        if (index !== -1) {
          cards[index].lista_id = update.lista_id;
          cards[index].ordem = update.ordem;
        }
      });
      localStorage.setItem('documentos_cards', JSON.stringify(cards));
      return createResponse({ success: true });
    }
  }

  console.warn('Unhandled mock API route:', method, url);
  return createResponse({ error: 'Not found' }, 404);
  },
  writable: true,
  configurable: true
});
