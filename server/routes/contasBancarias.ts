import { Router } from 'express';
import { supabase } from '../supabase';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  const { data: contas } = await supabase.from('contas_bancarias').select('*');
  const { data: fin } = await supabase.from('financeiro').select('*').eq('status', 'Pago');

  const enrichedContas = contas?.map((c: any) => {
    const titulosConta = fin?.filter((f: any) => f.conta_id == c.id) || [];
    const receitas = titulosConta.filter((f: any) => f.tipo === 'receber').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
    const despesas = titulosConta.filter((f: any) => f.tipo === 'pagar').reduce((acc: number, f: any) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
    return {
      ...c,
      saldo_atual: Number(c.saldo_inicial || 0) + receitas - despesas
    };
  });
  res.json(enrichedContas || []);
});

router.post('/', async (req, res) => {
  const { data, error } = await supabase.from('contas_bancarias').insert([req.body]).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ id: data.id });
});

router.put('/:id', async (req, res) => {
  const { error } = await supabase.from('contas_bancarias').update(req.body).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  const { error } = await supabase.from('contas_bancarias').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

export default router;
