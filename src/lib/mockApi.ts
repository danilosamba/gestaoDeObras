import { supabase } from './supabase';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const originalFetch = window.fetch;

function sanitizePayload(payload: any): any {
  if (!payload || typeof payload !== 'object') return payload;
  if (Array.isArray(payload)) return payload.map(sanitizePayload);

  const sanitized = { ...payload };
  const keysToRemove = [
    'id', 'created_at', 'updated_at', 'obra_nome', 'responsavel_nome',
    'conta_nome', 'obra', 'responsavel', 'conta', 'lista', 'auth_id'
  ];
  keysToRemove.forEach(key => {
    if (key in sanitized) delete sanitized[key];
  });
  return sanitized;
}

async function uploadBase64Image(base64Str: any): Promise<any> {
  if (typeof base64Str !== 'string' || !base64Str.startsWith('data:')) return base64Str;
  
  try {
    const matches = base64Str.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) return base64Str;
    
    const contentType = matches[1];
    const byteCharacters = atob(matches[2]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: contentType });

    const ext = contentType.split('/')[1] || 'bin';
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

    const { data, error } = await supabase.storage
      .from('fotos')
      .upload(fileName, blob, { contentType });

    if (error) {
      console.error('Error uploading image:', error);
      return base64Str;
    }

    const { data: publicUrlData } = supabase.storage
      .from('fotos')
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  } catch (e) {
    console.error('Failed to upload base64 image', e);
    return base64Str;
  }
}

Object.defineProperty(window, 'fetch', {
  value: async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.toString());
    const urlObj = new URL(url, window.location.origin);
    const path = urlObj.pathname;
    
    if (!path.startsWith('/api/')) {
      // For any other requests, including direct calls to Supabase,
      // ensure the apikey and Authorization headers are present if needed.
      const supabaseUrl = 'https://xteyaaslwgeqempyonxx.supabase.co';
      if (url.startsWith(supabaseUrl)) {
        const headers = new Headers(init?.headers);
        const anonKey = 'sb_publishable_hEjnuMr5jb16g6SuZBdrzg_L2h6DqP3';
        if (!headers.has('apikey')) headers.set('apikey', anonKey);
        if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${anonKey}`);

        return originalFetch(input, { ...init, headers });
      }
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
      return new Response(JSON.stringify(data, (_, v) => typeof v === 'bigint' ? Number(v) : v), {
        status,
        headers: { 'Content-Type': 'application/json' }
      });
    };

    try {
      // --- DASHBOARD ---
      if (path === '/api/dashboard' && method === 'GET') {
        const { count: obrasAtivas } = await supabase.from('obras').select('*', { count: 'exact', head: true }).eq('status', 'Ativa');
        const { count: totalFuncionarios } = await supabase.from('usuarios').select('*', { count: 'exact', head: true });
        const { data: financeiro } = await supabase.from('financeiro').select('valor_original, tipo, status');
        
        let saldoMensal = 0;
        if (financeiro) {
          financeiro.forEach(f => {
            if (f.status === 'Pago') {
              if (f.tipo === 'receber') saldoMensal += Number(f.valor_original);
              else saldoMensal -= Number(f.valor_original);
            }
          });
        }

        return createResponse({
          obrasAtivas: obrasAtivas || 0,
          totalFuncionarios: totalFuncionarios || 0,
          saldoMensal: saldoMensal
        });
      }

      // --- EMPRESA ---
      if (path === '/api/empresa' || path === '/api/configuracao') {
        if (method === 'GET') {
          const { data } = await supabase.from('empresa').select('*').single();
          const empresa = data || {};
          return createResponse(path === '/api/configuracao' ? { empresa } : empresa);
        }
        if (method === 'PUT') {
          let updateData = sanitizePayload(body) || {};
          
          if (updateData.logo && updateData.logo.startsWith('data:')) {
            updateData.logo = await uploadBase64Image(updateData.logo);
          }

          const { data: existing, error: selectError } = await supabase.from('empresa').select('id').maybeSingle();
          
          if (existing) {
            const { error } = await supabase.from('empresa').update(updateData).eq('id', existing.id);
            if (error) {
              console.error('Error updating empresa:', error);
              return createResponse({ error: error.message }, 400);
            }
          } else {
            const { error } = await supabase.from('empresa').insert(updateData);
            if (error) {
              console.error('Error inserting empresa:', error);
              return createResponse({ error: error.message }, 400);
            }
          }
          return createResponse({ success: true });
        }
      }

      // --- OBRAS ---
      if (path.match(/^\/api\/obras\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('obras').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          const { data } = await supabase.from('obras').insert({ ...payload, status: 'Ativa' }).select().single();
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/obras\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('obras').select('*').eq('id', id).single();
          return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          await supabase.from('obras').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('obras').delete().eq('id', id);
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
          const payload = sanitizePayload(body) || {};
          if (!payload.senha) payload.senha = '142536';
          const { data, error } = await supabase.from('usuarios').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/usuarios\/\d+\/reset-password$/)) {
        const parts = path.split('/').filter(Boolean);
        const id = parseInt(parts[2]);
        if (method === 'POST') {
          await supabase.from('usuarios').update({ senha: '142536' }).eq('id', id);
          return createResponse({ success: true });
        }
      }
      if (path.match(/^\/api\/usuarios\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          await supabase.from('usuarios').update(payload).eq('id', id);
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
          const { data } = await supabase.from('tarefas').select(`
            *,
            obra:obras(nome),
            responsavel:usuarios(nome)
          `);
          const enriched = (data || []).map((t: any) => ({
            ...t,
            obra_nome: t.obra?.nome,
            responsavel_nome: t.responsavel?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          // Process arquivos/anexos if they contain base64
          const filesField = payload.arquivos ? 'arquivos' : (payload.anexos ? 'anexos' : null);
          if (filesField && Array.isArray(payload[filesField])) {
            for (let i = 0; i < payload[filesField].length; i++) {
              if (payload[filesField][i]?.data && payload[filesField][i].data.startsWith('data:')) {
                payload[filesField][i].data = await uploadBase64Image(payload[filesField][i].data);
              }
            }
          }
          if (payload.banner && payload.banner.startsWith('data:')) {
            payload.banner = await uploadBase64Image(payload.banner);
          }
          const { data, error } = await supabase.from('tarefas').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/tarefas\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          const filesField = payload.arquivos ? 'arquivos' : (payload.anexos ? 'anexos' : null);
          if (filesField && Array.isArray(payload[filesField])) {
            for (let i = 0; i < payload[filesField].length; i++) {
              if (payload[filesField][i]?.data && payload[filesField][i].data.startsWith('data:')) {
                payload[filesField][i].data = await uploadBase64Image(payload[filesField][i].data);
              }
            }
          }
          if (payload.banner && payload.banner.startsWith('data:')) {
            payload.banner = await uploadBase64Image(payload.banner);
          }
          await supabase.from('tarefas').update(payload).eq('id', id);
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
          const { data } = await supabase.from('equipamentos').select(`
            *,
            obra:obras(nome),
            responsavel:usuarios(nome)
          `);
          const enriched = (data || []).map((e: any) => ({
            ...e,
            obra_nome: e.obra?.nome,
            responsavel_nome: e.responsavel?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          const { data, error } = await supabase.from('equipamentos').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/equipamentos\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          await supabase.from('equipamentos').update(payload).eq('id', id);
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
          const { data } = await supabase.from('diarios').select(`
            *,
            obra:obras(nome)
          `);
          const enriched = (data || []).map((d: any) => ({
            ...d,
            obra_nome: d.obra?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('diarios').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/diarios\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('diarios').select(`
            *,
            obra:obras(nome, contratante, n_contrato, data_inicio, fiscal, n_art, cno, logo_orgao, objeto_contrato)
          `).eq('obra_id', obraId).order('data', { ascending: false });
          const enriched = (data || []).map((d: any) => ({
            ...d,
            obra_nome: d.obra?.nome,
            contratante: d.obra?.contratante,
            n_contrato: d.obra?.n_contrato,
            data_inicio: d.obra?.data_inicio,
            fiscal: d.obra?.fiscal,
            n_art: d.obra?.n_art,
            cno: d.obra?.cno,
            logo_orgao: d.obra?.logo_orgao,
            objeto_contrato: d.obra?.objeto_contrato
          }));
          return createResponse(enriched);
        }
      }
      if (path.match(/^\/api\/diarios\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          await supabase.from('diarios').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('diarios').delete().eq('id', id);
          return createResponse({ success: true });
        }
      }

      // --- RELATORIOS FOTOS ---
      if (path.match(/^\/api\/fotos\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('relatorios_fotos').select(`
            *,
            obra:obras(nome)
          `);
          const enriched = (data || []).map((f: any) => ({
            ...f,
            obra_nome: f.obra?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          if (payload.fotos && Array.isArray(payload.fotos)) {
            for (let i = 0; i < payload.fotos.length; i++) {
              if (payload.fotos[i]?.url && payload.fotos[i].url.startsWith('data:')) {
                payload.fotos[i].url = await uploadBase64Image(payload.fotos[i].url);
              }
            }
          }
          const { data, error } = await supabase.from('relatorios_fotos').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/fotos\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('relatorios_fotos').select(`
            *,
            obra:obras(nome, contratante, n_contrato, data_inicio, prazo, fiscal, telefone_fiscal, endereco, n_art, cno, logo_orgao, objeto_contrato)
          `).eq('obra_id', obraId).order('data', { ascending: true });
          
          const enriched = (data || []).map((f: any) => ({
            ...f,
            obra_nome: f.obra?.nome,
            contratante: f.obra?.contratante,
            n_contrato: f.obra?.n_contrato,
            data_inicio: f.obra?.data_inicio,
            prazo: f.obra?.prazo,
            fiscal: f.obra?.fiscal,
            telefone_fiscal: f.obra?.telefone_fiscal,
            endereco: f.obra?.endereco,
            art: f.obra?.n_art,
            cno: f.obra?.cno,
            logo_orgao: f.obra?.logo_orgao,
            objeto_contrato: f.obra?.objeto_contrato
          }));
          return createResponse(enriched);
        }
        if (method === 'DELETE') {
          await supabase.from('relatorios_fotos').delete().eq('obra_id', obraId);
          return createResponse({ success: true });
        }
      }
      if (path.match(/^\/api\/fotos\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          if (payload.fotos && Array.isArray(payload.fotos)) {
            for (let i = 0; i < payload.fotos.length; i++) {
              if (payload.fotos[i]?.url && payload.fotos[i].url.startsWith('data:')) {
                payload.fotos[i].url = await uploadBase64Image(payload.fotos[i].url);
              }
            }
          }
          await supabase.from('relatorios_fotos').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('relatorios_fotos').delete().eq('id', id);
          return createResponse({ success: true });
        }
      }

      // --- CAIXA (CONTAS BANCÁRIAS) ---
      if (path.match(/^\/api\/contas-bancarias\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('contas_bancarias').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          const { data, error } = await supabase.from('contas_bancarias').insert({ ...payload, saldo_atual: payload.saldo_inicial || 0 }).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/contas-bancarias\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          await supabase.from('contas_bancarias').update(payload).eq('id', id);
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
          const { data } = await supabase.from('financeiro').select(`
            *,
            conta:contas_bancarias(nome),
            obra:obras(nome)
          `);
          const enriched = (data || []).map((f: any) => ({
            ...f,
            conta_nome: f.conta?.nome,
            obra_nome: f.obra?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('financeiro').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/financeiro\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          await supabase.from('financeiro').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('financeiro').delete().eq('id', id);
          return createResponse({ success: true });
        }
      }

      // --- MEDIÇÕES E PLANILHAS ---
      if (path.match(/^\/api\/planilhas\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('planilhas').select('*').eq('obra_id', obraId).single();
          return createResponse(data || { itens: [] });
        }
        if (method === 'POST') {
          const { data: existing } = await supabase.from('planilhas').select('id').eq('obra_id', obraId).single();
          if (existing) {
            await supabase.from('planilhas').update({ itens: body.itens }).eq('id', existing.id);
          } else {
            await supabase.from('planilhas').insert({ obra_id: obraId, itens: body.itens });
          }
          return createResponse({ success: true });
        }
      }

      if (path.match(/^\/api\/medicoes\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('medicoes').select(`
            *,
            obra:obras(nome)
          `);
          const enriched = (data || []).map((m: any) => ({
            ...m,
            obra_nome: m.obra?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const payload = sanitizePayload(body);
          const { data, error } = await supabase.from('medicoes').insert(payload).select().single();
          if (error) {
            console.error('Error creating medicao:', error);
            return createResponse({ error: error.message }, 400);
          }
          return createResponse({ id: data?.id });
        }
      }

      if (path.match(/^\/api\/medicoes\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('medicoes').select('*').eq('obra_id', obraId).order('numero', { ascending: true });
          return createResponse(data || []);
        }
        if (method === 'DELETE') {
          await supabase.from('medicoes').delete().eq('obra_id', obraId);
          return createResponse({ success: true });
        }
      }

      if (path.match(/^\/api\/medicoes\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          const { error } = await supabase.from('medicoes').update(payload).eq('id', id);
          if (error) {
            console.error('Error updating medicao:', error);
            return createResponse({ error: error.message }, 400);
          }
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
          const payload = sanitizePayload(body) || {};
          const { data, error } = await supabase.from('documentos_listas').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/documentos-listas\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_listas').select('*').eq('obra_id', obraId).order('ordem', { ascending: true });
          return createResponse(data || []);
        }
      }
      if (path.match(/^\/api\/documentos-listas\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          await supabase.from('documentos_listas').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('documentos_listas').delete().eq('id', id);
          return createResponse({ success: true });
        }
      }
      if (path.match(/^\/api\/documentos-listas\/reorder$/)) {
        if (method === 'PUT') {
          for (const update of body) {
            await supabase.from('documentos_listas').update({ ordem: update.ordem }).eq('id', update.id);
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
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('documentos_cards').insert(payload).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (path.match(/^\/api\/documentos-cards\/obra\/\d+$/)) {
        const obraId = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_cards').select('*').eq('obra_id', obraId).order('ordem', { ascending: true });
          return createResponse(data || []);
        }
      }
      if (path.match(/^\/api\/documentos-cards\/\d+$/)) {
        const id = parseInt(path.split('/').filter(Boolean).pop()!);
        if (method === 'PUT') {
          const payload = sanitizePayload(body) || {};
          if (payload.anexos && Array.isArray(payload.anexos)) {
            for (let i = 0; i < payload.anexos.length; i++) {
              if (payload.anexos[i]?.data && payload.anexos[i].data.startsWith('data:')) {
                payload.anexos[i].data = await uploadBase64Image(payload.anexos[i].data);
              }
            }
          }
          await supabase.from('documentos_cards').update(payload).eq('id', id);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          await supabase.from('documentos_cards').delete().eq('id', id);
          return createResponse({ success: true });
        }
      }
      if (path.match(/^\/api\/documentos-cards\/reorder$/)) {
        if (method === 'PUT') {
          for (const update of body) {
            await supabase.from('documentos_cards').update({ ordem: update.ordem, lista_id: update.lista_id }).eq('id', update.id);
          }
          return createResponse({ success: true });
        }
      }

      return createResponse({ error: 'Not found' }, 404);
    } catch (error: any) {
      console.error('API Error at ' + url + ':', error);
      if (error?.stack) console.error(error.stack);

      const status = error?.status || 500;
      const message = error?.message || 'Internal Server Error';

      return createResponse({
        error: status === 401 ? 'Unauthorized - Check Supabase RLS and API Key' : 'Internal Server Error',
        message: message,
        url: url,
        details: error?.details || error
      }, status);
    }
  }
});
