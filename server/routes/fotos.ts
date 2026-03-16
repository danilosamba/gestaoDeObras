import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('fotos').select('*');
  res.json(data || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('fotos').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.get('/obra/:obraId', async (req, res) => {
  const { data } = await supabase.from('fotos').select('*').eq('obra_id', req.params.obraId);
  res.json(data || []);
});

router.get('/:id', async (req, res) => {
  const { data } = await supabase.from('fotos').select('*').eq('id', req.params.id).single();
  if (!data) return res.status(404).json({ error: 'Relatório não encontrado' });
  res.json(data);
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('fotos').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('fotos').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/obra/:obraId', async (req, res) => {
  const { error } = await supabase.from('fotos').delete().eq('obra_id', req.params.obraId);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
