import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data, error } = await supabase.from('obras').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('obras').insert([{ ...req.body, status: 'Ativa' }]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.get('/:id', async (req, res) => {
  const { data, error } = await supabase.from('obras').select('*').eq('id', req.params.id).single();
  if (error) return res.status(404).json({ error: 'Obra não encontrada' });
  res.json(data);
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('obras').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('obras').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
