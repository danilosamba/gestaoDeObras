import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/obra/:obraId', async (req, res) => {
  const { data } = await supabase.from('planilhas').select('*').eq('obra_id', req.params.obraId).single();
  res.json(data || { itens: [] });
});

router.post('/obra/:obraId', async (req, res) => {
  const { error } = await supabase.from('planilhas').upsert({ obra_id: Number(req.params.obraId), ...req.body }, { onConflict: 'obra_id' });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
