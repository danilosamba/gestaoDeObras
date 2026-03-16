import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/medicoes', authenticateToken, (req, res) => {
  try {
    const m = db.prepare('SELECT * FROM medicoes').all();
    res.json(m.map((i: any) => ({ ...i, itens: JSON.parse(i.itens || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/medicoes/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const m = db.prepare('SELECT * FROM medicoes WHERE obra_id = ?').all(req.params.obraId);
    res.json(m.map((i: any) => ({ ...i, itens: JSON.parse(i.itens || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/medicoes/:id', authenticateToken, (req, res) => {
  try {
    const m: any = db.prepare('SELECT * FROM medicoes WHERE id = ?').get(req.params.id);
    if (!m) return res.status(404).json({ error: 'Not found' });
    res.json({ ...m, itens: JSON.parse(m.itens || '[]') });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/medicoes', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.itens) data.itens = JSON.stringify(data.itens);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO medicoes (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/medicoes/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.itens) data.itens = JSON.stringify(data.itens);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE medicoes SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/medicoes/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM medicoes WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/medicoes/obra/:obraId', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM medicoes WHERE obra_id = ?').run(req.params.obraId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
