import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data } = await supabase.from('empresa').select('*').single();
  res.json(data || {});
});

router.put('/', async (req, res) => {
  const { data: existing } = await supabase.from('empresa').select('id').single();
  let error;
  if (existing) {
    const res = await supabase.from('empresa').update(req.body).eq('id', existing.id);
    error = res.error;
  } else {
    const res = await supabase.from('empresa').insert(req.body);
    error = res.error;
  }
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
