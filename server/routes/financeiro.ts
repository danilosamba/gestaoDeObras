import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('financeiro').select('*, obras(nome), contas_bancarias(nome)');
  const enriched = data?.map((f: any) => ({
    ...f,
    obra_nome: f.obras?.nome,
    conta_nome: f.contas_bancarias?.nome
  }));
  res.json(enriched || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('financeiro').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('financeiro').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('financeiro').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

// Contas Bancarias (Sharing the same file for simplicity or split if preferred)
// Here we'll just handle them in separate files as planned in server/index.ts
// But for this task I will keep it clean.

export default router;
