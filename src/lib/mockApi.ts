import { supabase } from './supabase';

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const originalFetch = window.fetch;

async function uploadBase64Image(base64Str: string): Promise<string> {
  if (!base64Str || !base64Str.startsWith('data:')) return base64Str;
  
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

    try {
      // --- LOGIN ---
      if ((url === '/api/login' || url === '/api/auth/login') && method === 'POST') {
        const { data, error } = await supabase.from('usuarios').select('*').eq('email', body.email).single();
        if (error || !data) {
          return createResponse({ error: 'Usuário não encontrado' }, 401);
        }
        const passwordToCheck = body.password || body.senha;
        if (data.senha !== passwordToCheck) {
          return createResponse({ error: 'Senha incorreta' }, 401);
        }
        return createResponse({
          token: 'mock-token-123',
          user: data
        });
      }

      // --- DASHBOARD ---
      if (url === '/api/dashboard' && method === 'GET') {
        const { count: obrasAtivas } = await supabase.from('obras').select('*', { count: 'exact', head: true }).eq('status', 'Ativa');
        const { count: totalFuncionarios } = await supabase.from('usuarios').select('*', { count: 'exact', head: true });
        
        return createResponse({
          obrasAtivas: obrasAtivas || 0,
          totalFuncionarios: totalFuncionarios || 0,
          saldoMensal: 0
        });
      }

      // --- EMPRESA ---
      if (url === '/api/empresa') {
        if (method === 'GET') {
          const { data } = await supabase.from('empresa').select('*').single();
          return createResponse(data || {});
        }
        if (method === 'PUT') {
          const { id: _, ...updateData } = body;
          
          if (updateData.logo && updateData.logo.startsWith('data:')) {
            updateData.logo = await uploadBase64Image(updateData.logo);
          }

          const { data: existing, error: selectError } = await supabase.from('empresa').select('id').maybeSingle();
          
          if (existing) {
            const { error } = await supabase.from('empresa').update(updateData).eq('id', existing.id);
            if (error) {
              if (error.code === 'PGRST204') {
                const { logo, ...dataWithoutLogo } = updateData;
                const retry = await supabase.from('empresa').update(dataWithoutLogo).eq('id', existing.id);
                if (retry.error) return createResponse({ error: retry.error.message }, 400);
              } else {
                console.error('Error updating empresa:', error);
                return createResponse({ error: error.message }, 400);
              }
            }
          } else {
            const { error } = await supabase.from('empresa').insert(updateData);
            if (error) {
              if (error.code === 'PGRST204') {
                const { logo, ...dataWithoutLogo } = updateData;
                const retry = await supabase.from('empresa').insert(dataWithoutLogo);
                if (retry.error) return createResponse({ error: retry.error.message }, 400);
              } else {
                console.error('Error inserting empresa:', error);
                return createResponse({ error: error.message }, 400);
              }
            }
          }
          return createResponse({ success: true });
        }
      }

      // --- OBRAS ---
      if (url.match(/^\/api\/obras\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('obras').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const { data, error } = await supabase.from('obras').insert({ ...body, status: 'Ativa' }).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/obras\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('obras').select('*').eq('id', id).single();
          return data ? createResponse(data) : createResponse({ error: 'Not found' }, 404);
        }
        if (method === 'PUT') {
          const { error } = await supabase.from('obras').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('obras').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- USUARIOS ---
      if (url.match(/^\/api\/usuarios\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('usuarios').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const userData = { ...body };
          if (userData.acesso_sistema && !userData.senha) {
            userData.senha = '142536';
          }
          const { data, error } = await supabase.from('usuarios').insert(userData).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/usuarios\/\d+\/reset-password$/)) {
        const id = parseInt(url.split('/')[3]!);
        if (method === 'POST') {
          const { error } = await supabase.from('usuarios').update({ senha: '142536' }).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/usuarios\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          const userData = { ...body };
          if (userData.acesso_sistema && !userData.senha) {
            // We check if they already have a password in the DB
            const { data: existingUser } = await supabase.from('usuarios').select('senha').eq('id', id).single();
            if (!existingUser?.senha) {
              userData.senha = '142536';
            }
          }
          const { error } = await supabase.from('usuarios').update(userData).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('usuarios').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- TAREFAS ---
      if (url.match(/^\/api\/tarefas\/?$/)) {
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
          // Process anexos if they contain base64
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('tarefas').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/tarefas\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { error } = await supabase.from('tarefas').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('tarefas').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- EQUIPAMENTOS ---
      if (url.match(/^\/api\/equipamentos\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('equipamentos').select(`
            *,
            obra:obras(nome)
          `);
          const enriched = (data || []).map((e: any) => ({
            ...e,
            obra_nome: e.obra?.nome
          }));
          return createResponse(enriched);
        }
        if (method === 'POST') {
          const { data, error } = await supabase.from('equipamentos').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/equipamentos\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          const { error } = await supabase.from('equipamentos').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('equipamentos').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- DIARIOS ---
      if (url.match(/^\/api\/diarios\/?$/)) {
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
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('diarios').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/diarios\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('diarios').select('*').eq('obra_id', obraId).order('data', { ascending: false });
          return createResponse(data || []);
        }
      }
      if (url.match(/^\/api\/diarios\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { error } = await supabase.from('diarios').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('diarios').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- RELATORIOS FOTOS ---
      if (url.match(/^\/api\/fotos\/?$/)) {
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
          if (body.fotos && Array.isArray(body.fotos)) {
            for (let i = 0; i < body.fotos.length; i++) {
              if (body.fotos[i].url && body.fotos[i].url.startsWith('data:')) {
                body.fotos[i].url = await uploadBase64Image(body.fotos[i].url);
              }
            }
          }
          const { data, error } = await supabase.from('relatorios_fotos').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/fotos\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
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
          const { error } = await supabase.from('relatorios_fotos').delete().eq('obra_id', obraId);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/fotos\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          if (body.fotos && Array.isArray(body.fotos)) {
            for (let i = 0; i < body.fotos.length; i++) {
              if (body.fotos[i].url && body.fotos[i].url.startsWith('data:')) {
                body.fotos[i].url = await uploadBase64Image(body.fotos[i].url);
              }
            }
          }
          const { error } = await supabase.from('relatorios_fotos').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('relatorios_fotos').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- CAIXA (CONTAS BANCÁRIAS) ---
      if (url.match(/^\/api\/contas-bancarias\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('contas_bancarias').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const { data, error } = await supabase.from('contas').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/contas-bancarias\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          const { error } = await supabase.from('contas').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('contas').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- FINANCEIRO ---
      if (url.match(/^\/api\/financeiro\/?$/)) {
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
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('financeiro').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/financeiro\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { error } = await supabase.from('financeiro').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('financeiro').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      // --- MEDIÇÕES E PLANILHAS ---
      if (url.match(/^\/api\/planilhas\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('planilhas').select('*').eq('obra_id', obraId).single();
          return createResponse(data || { itens: [] });
        }
        if (method === 'POST') {
          const { data: existing } = await supabase.from('planilhas').select('id').eq('obra_id', obraId).single();
          if (existing) {
            const { error } = await supabase.from('planilhas').update({ itens: body.itens }).eq('id', existing.id);
          if (error) return createResponse({ error: error.message }, 400);
          } else {
            await supabase.from('planilhas').insert({ obra_id: obraId, itens: body.itens });
          }
          return createResponse({ success: true });
        }
      }

      if (url.match(/^\/api\/medicoes\/?$/)) {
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
          const { id: _, created_at: __, obra_nome: ___, ...insertData } = body;
          const { data, error } = await supabase.from('medicoes').insert(insertData).select().single();
          if (error) {
            console.error('Error creating medicao:', error);
            return createResponse({ error: error.message }, 400);
          }
          return createResponse({ id: data?.id });
        }
      }

      if (url.match(/^\/api\/medicoes\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('medicoes').select('*').eq('obra_id', obraId).order('numero', { ascending: true });
          return createResponse(data || []);
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('medicoes').delete().eq('obra_id', obraId);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }

      if (url.match(/^\/api\/medicoes\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          const { id: _, created_at: __, obra_nome: ___, ...updateData } = body;
          const { error } = await supabase.from('medicoes').update(updateData).eq('id', id);
          if (error) {
            console.error('Error updating medicao:', error);
            return createResponse({ error: error.message }, 400);
          }
          return createResponse({ success: true });
        }
      }

      // --- DOCUMENTOS LISTAS ---
      if (url.match(/^\/api\/documentos-listas\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_listas').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          const { data, error } = await supabase.from('documentos').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_listas').select('*').eq('obra_id', obraId).order('ordem', { ascending: true });
          return createResponse(data || []);
        }
      }
      if (url.match(/^\/api\/documentos-listas\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          const { error } = await supabase.from('documentos').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('documentos').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-listas\/reorder$/)) {
        if (method === 'PUT') {
          for (const update of body) {
            const { error } = await supabase.from('documentos_listas').update({ ordem: update.ordem }).eq('id', update.id);
          if (error) return createResponse({ error: error.message }, 400);
          }
          return createResponse({ success: true });
        }
      }

      // --- DOCUMENTOS CARDS ---
      if (url.match(/^\/api\/documentos-cards\/?$/)) {
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_cards').select('*');
          return createResponse(data || []);
        }
        if (method === 'POST') {
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { data, error } = await supabase.from('documentos').insert(body).select().single();
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ id: data?.id });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/obra\/\d+$/)) {
        const obraId = parseInt(url.split('/').pop()!);
        if (method === 'GET') {
          const { data } = await supabase.from('documentos_cards').select('*').eq('obra_id', obraId).order('ordem', { ascending: true });
          return createResponse(data || []);
        }
      }
      if (url.match(/^\/api\/documentos-cards\/\d+$/)) {
        const id = parseInt(url.split('/').pop()!);
        if (method === 'PUT') {
          if (body.anexos && Array.isArray(body.anexos)) {
            for (let i = 0; i < body.anexos.length; i++) {
              if (body.anexos[i].data && body.anexos[i].data.startsWith('data:')) {
                body.anexos[i].data = await uploadBase64Image(body.anexos[i].data);
              }
            }
          }
          const { error } = await supabase.from('documentos').update(body).eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
        if (method === 'DELETE') {
          const { error } = await supabase.from('documentos_cards').delete().eq('id', id);
          if (error) return createResponse({ error: error.message }, 400);
          return createResponse({ success: true });
        }
      }
      if (url.match(/^\/api\/documentos-cards\/reorder$/)) {
        if (method === 'PUT') {
          for (const update of body) {
            const { error } = await supabase.from('documentos_cards').update({ ordem: update.ordem, lista_id: update.lista_id }).eq('id', update.id);
          if (error) return createResponse({ error: error.message }, 400);
          }
          return createResponse({ success: true });
        }
      }

      return createResponse({ error: 'Not found' }, 404);
    } catch (error) {
      console.error('API Error:', error);
      return createResponse({ error: 'Internal Server Error' }, 500);
    }
  }
});
