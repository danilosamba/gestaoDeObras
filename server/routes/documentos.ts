import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

// Listas
router.get('/obra/:obraId', async (req, res) => {
  const { data } = await supabase.from('documentos_listas').select('*').eq('obra_id', req.params.obraId);
  res.json(data || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('documentos_listas').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('documentos_listas').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('documentos_listas').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.put('/reorder', async (req, res) => {
  const { items } = req.body;
  for (const item of items) {
    await supabase.from('documentos_listas').update({ ordem: item.ordem }).eq('id', item.id);
  }
  res.json({ success: true });
});

// Cards (Note: for simplicity handling both in this route file as they are closely related)
// But the index.ts has them split, so I will handle both endpoints here

router.get('/cards/obra/:obraId', async (req, res) => {
  const { data } = await supabase.from('documentos_cards').select('*').eq('obra_id', req.params.obraId);
  res.json(data || []);
});

router.post('/cards', async (req, res) => {
  const { data, error } = await supabase.from('documentos_cards').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/cards/:id', async (req, res) => {
  const { error } = await supabase.from('documentos_cards').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/cards/:id', async (req, res) => {
  const { error } = await supabase.from('documentos_cards').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.put('/cards/reorder', async (req, res) => {
  const { items } = req.body;
  for (const item of items) {
    await supabase.from('documentos_cards').update({ lista_id: item.lista_id, ordem: item.ordem }).eq('id', item.id);
  }
  res.json({ success: true });
});

export default router;
