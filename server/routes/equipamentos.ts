import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('equipamentos').select('*, obras(nome)');
  const enriched = data?.map((e: any) => ({
    ...e,
    obra_nome: e.obras?.nome
  }));
  res.json(enriched || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('equipamentos').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('equipamentos').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('equipamentos').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
