import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('usuarios').select('*');
  res.json(data || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('usuarios').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('usuarios').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('usuarios').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.put('/:id/reset-password', async (req, res) => {
  const { error } = await supabase.from('usuarios').update({ senha: req.body.senha }).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
