import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data, error } = await supabase.from('configuracao').select('value').eq('key', 'general').single();
  res.json(data?.value || {});
});

router.put('/', async (req, res) => {
  const { error } = await supabase.from('configuracao').upsert({ key: 'general', value: req.body }, { onConflict: 'key' });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
