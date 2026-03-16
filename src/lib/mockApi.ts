import { supabase } from './supabase';

const originalFetch = window.fetch;

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const urlString = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

  // Create a URL object to easily extract the path
  let path = '';
  try {
    if (urlString.startsWith('http')) {
      path = new URL(urlString).pathname;
    } else {
      // Relative URL, add a dummy base
      path = new URL(urlString, 'http://localhost').pathname;
    }
  } catch (e) {
    path = urlString;
  }

  if (!path.startsWith('/api/')) {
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

  try {
    // --- LOGIN ---
    if ((path === '/api/login' || path === '/api/auth/login') && method === 'POST') {
      const { data: user, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', body.email)
        .eq('senha', body.password)
        .single();

      if (user && !error) {
        return createResponse({
          token: 'supabase-token-' + user.id,
          user
        });
      }
      return createResponse({ error: 'User not found or invalid credentials' }, 401);
    }

    // --- DASHBOARD ---
    if (path === '/api/dashboard' && method === 'GET') {
      const { count: obrasAtivas } = await supabase
        .from('obras')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'Ativa');

      const { count: totalFuncionarios } = await supabase
        .from('usuarios')
        .select('*', { count: 'exact', head: true });

      return createResponse({
        obrasAtivas: obrasAtivas || 0,
        totalFuncionarios: totalFuncionarios || 0,
        saldoMensal: 0
      });
    }

    // --- EMPRESA ---
    if (path === '/api/empresa') {
      if (method === 'GET') {
        const { data } = await supabase.from('empresa').select('*').single();
        return createResponse(data || {});
      }
      if (method === 'PUT') {
        const { data: existing } = await supabase.from('empresa').select('id').single();
        if (existing) {
          await supabase.from('empresa').upsert({ id: existing.id, ...body });
        } else {
          await supabase.from('empresa').insert(body);
        }
        return createResponse({ success: true });
      }
    }

    // --- OBRAS ---
    if (path.match(/^\/api\/obras\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('obras').select('*').order('created_at', { ascending: false });
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('obras').insert([{ ...body, status: 'Ativa' }]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/obras\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('obras').select('*').eq('id', id).single();
        return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
      }
      if (method === 'PUT') {
        await supabase.from('obras').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('obras').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- CONFIGURACAO ---
    if (path === '/api/configuracao') {
      if (method === 'GET') {
        const { data } = await supabase.from('configuracao').select('value').eq('key', 'general').single();
        return createResponse(data?.value || {});
      }
      if (method === 'PUT') {
        await supabase.from('configuracao').upsert({ key: 'general', value: body }, { onConflict: 'key' });
        return createResponse({ success: true });
      }
    }

    // --- USUARIOS ---
    if (path.match(/^\/api\/usuarios\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('usuarios').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('usuarios').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/usuarios\/\d+\/reset-password$/)) {
      const id = path.split('/')[3];
      if (method === 'PUT') {
        await supabase.from('usuarios').update({ senha: body.senha }).eq('id', id);
        return createResponse({ success: true });
      }
    }
    if (path.match(/^\/api\/usuarios\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('usuarios').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('usuarios').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- TAREFAS ---
    if (path.match(/^\/api\/tarefas\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('tarefas').select('*, obras(nome), usuarios(nome)');
        const enriched = data?.map((t: any) => ({
          ...t,
          obra_nome: t.obras?.nome,
          responsavel_nome: t.usuarios?.nome
        }));
        return createResponse(enriched || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('tarefas').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/tarefas\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('tarefas').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('tarefas').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- EQUIPAMENTOS ---
    if (path.match(/^\/api\/equipamentos\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('equipamentos').select('*, obras(nome)');
        const enriched = data?.map((e: any) => ({
          ...e,
          obra_nome: e.obras?.nome
        }));
        return createResponse(enriched || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('equipamentos').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/equipamentos\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('equipamentos').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('equipamentos').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- DIARIOS ---
    if (path.match(/^\/api\/diarios\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('diarios').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('diarios').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/diarios\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('diarios').select('*').eq('obra_id', obraId);
        return createResponse(data || []);
      }
    }
    if (path.match(/^\/api\/diarios\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('diarios').select('*').eq('id', id).single();
        return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
      }
      if (method === 'PUT') {
        await supabase.from('diarios').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('diarios').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- FOTOS ---
    if (path.match(/^\/api\/fotos\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('fotos').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('fotos').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/fotos\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('fotos').select('*').eq('obra_id', obraId);
        return createResponse(data || []);
      }
      if (method === 'DELETE') {
        await supabase.from('fotos').delete().eq('obra_id', obraId);
        return createResponse({ success: true });
      }
    }
    if (path.match(/^\/api\/fotos\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('fotos').select('*').eq('id', id).single();
        return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
      }
      if (method === 'PUT') {
        await supabase.from('fotos').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('fotos').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- CONTAS BANCARIAS ---
    if (path.match(/^\/api\/contas-bancarias\/?$/)) {
      if (method === 'GET') {
        const { data: contas } = await supabase.from('contas_bancarias').select('*');
        const { data: fin } = await supabase.from('financeiro').select('*').eq('status', 'Pago');

        const enrichedContas = contas?.map((c: any) => {
          const titulosConta = fin?.filter((f: any) => f.conta_id == c.id) || [];
          const receitas = titulosConta.filter((f: any) => f.tipo === 'receber').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
          const despesas = titulosConta.filter((f: any) => f.tipo === 'pagar').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
          return {
            ...c,
            saldo_atual: Number(c.saldo_inicial || 0) + receitas - despesas
          };
        });
        return createResponse(enrichedContas || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('contas_bancarias').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/contas-bancarias\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('contas_bancarias').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('contas_bancarias').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- FINANCEIRO ---
    if (path.match(/^\/api\/financeiro\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('financeiro').select('*, obras(nome), contas_bancarias(nome)');
        const enriched = data?.map((f: any) => ({
          ...f,
          obra_nome: f.obras?.nome,
          conta_nome: f.contas_bancarias?.nome
        }));
        return createResponse(enriched || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('financeiro').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/financeiro\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('financeiro').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('financeiro').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- PLANILHAS ---
    if (path.match(/^\/api\/planilhas\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('planilhas').select('*').eq('obra_id', obraId).single();
        return createResponse(data || { itens: [] });
      }
      if (method === 'POST') {
        await supabase.from('planilhas').upsert({ obra_id: Number(obraId), ...body }, { onConflict: 'obra_id' });
        return createResponse({ success: true });
      }
    }

    // --- MEDICOES ---
    if (path.match(/^\/api\/medicoes\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('medicoes').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('medicoes').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/medicoes\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('medicoes').select('*').eq('obra_id', obraId);
        return createResponse(data || []);
      }
      if (method === 'DELETE') {
        await supabase.from('medicoes').delete().eq('obra_id', obraId);
        return createResponse({ success: true });
      }
    }
    if (path.match(/^\/api\/medicoes\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('medicoes').select('*').eq('id', id).single();
        return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
      }
      if (method === 'PUT') {
        await supabase.from('medicoes').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('medicoes').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }

    // --- DOCUMENTOS LISTAS ---
    if (path.match(/^\/api\/documentos-listas\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('documentos_listas').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('documentos_listas').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/documentos-listas\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('documentos_listas').select('*').eq('obra_id', obraId);
        return createResponse(data || []);
      }
    }
    if (path.match(/^\/api\/documentos-listas\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('documentos_listas').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('documentos_listas').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }
    if (path.match(/^\/api\/documentos-listas\/reorder$/)) {
      if (method === 'PUT') {
        const { items } = body;
        for (const item of items) {
           await supabase.from('documentos_listas').update({ ordem: item.ordem }).eq('id', item.id);
        }
        return createResponse({ success: true });
      }
    }

    // --- DOCUMENTOS CARDS ---
    if (path.match(/^\/api\/documentos-cards\/?$/)) {
      if (method === 'GET') {
        const { data } = await supabase.from('documentos_cards').select('*');
        return createResponse(data || []);
      }
      if (method === 'POST') {
        const { data, error } = await supabase.from('documentos_cards').insert([body]).select().single();
        if (error) throw error;
        return createResponse({ id: data.id });
      }
    }
    if (path.match(/^\/api\/documentos-cards\/obra\/\d+$/)) {
      const obraId = path.split('/').pop()!;
      if (method === 'GET') {
        const { data } = await supabase.from('documentos_cards').select('*').eq('obra_id', obraId);
        return createResponse(data || []);
      }
    }
    if (path.match(/^\/api\/documentos-cards\/\d+$/)) {
      const id = path.split('/').pop()!;
      if (method === 'PUT') {
        await supabase.from('documentos_cards').update(body).eq('id', id);
        return createResponse({ success: true });
      }
      if (method === 'DELETE') {
        await supabase.from('documentos_cards').delete().eq('id', id);
        return createResponse({ success: true });
      }
    }
    if (path.match(/^\/api\/documentos-cards\/reorder$/)) {
      if (method === 'PUT') {
        const { items } = body;
        for (const item of items) {
          await supabase.from('documentos_cards').update({ lista_id: item.lista_id, ordem: item.ordem }).eq('id', item.id);
        }
        return createResponse({ success: true });
      }
    }

    return createResponse({ error: 'Not found' }, 404);
  } catch (error) {
    console.error('Mock API Error:', error);
    return createResponse({ error: 'Internal Server Error' }, 500);
  }
};
