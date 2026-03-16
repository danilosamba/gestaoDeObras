import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// --- CONTAS BANCARIAS ---
router.get('/contas-bancarias', authenticateToken, (req, res) => {
  try {
    const contas = db.prepare('SELECT * FROM contas_bancarias').all() as any[];
    const financeiro = db.prepare("SELECT * FROM financeiro WHERE status = 'Pago'").all() as any[];
    const enriched = contas.map(c => {
      const titulosConta = financeiro.filter(f => f.conta_id == c.id);
      const receitas = titulosConta.filter(f => f.tipo === 'receber').reduce((acc, f) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
      const despesas = titulosConta.filter(f => f.tipo === 'pagar').reduce((acc, f) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
      return { ...c, saldo_atual: Number(c.saldo_inicial || 0) + receitas - despesas };
    });
    res.json(enriched);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/contas-bancarias', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => req.body[f]);
    const result = db.prepare(`INSERT INTO contas_bancarias (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/contas-bancarias/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE contas_bancarias SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/contas-bancarias/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM contas_bancarias WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- FINANCEIRO ---
router.get('/financeiro', authenticateToken, (req, res) => {
  try {
    const fin = db.prepare('SELECT f.*, o.nome as obra_nome, c.nome as conta_nome FROM financeiro f LEFT JOIN obras o ON f.obra_id = o.id LEFT JOIN contas_bancarias c ON f.conta_id = c.id').all();
    res.json(fin.map((f: any) => ({ ...f, anexos: JSON.parse(f.anexos || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/financeiro', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO financeiro (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/financeiro/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome; delete data.conta_nome;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE financeiro SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/financeiro/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM financeiro WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
