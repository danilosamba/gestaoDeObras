import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('tarefas').select('*, obras(nome), usuarios(nome)');
  const enriched = data?.map((t: any) => ({
    ...t,
    obra_nome: t.obras?.nome,
    responsavel_nome: t.usuarios?.nome
  }));
  res.json(enriched || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('tarefas').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('tarefas').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('tarefas').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
