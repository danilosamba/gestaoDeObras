import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/equipamentos', authenticateToken, (req, res) => {
  try {
    const eqs = db.prepare('SELECT e.*, o.nome as obra_nome FROM equipamentos e LEFT JOIN obras o ON e.obra_id = o.id').all();
    res.json(eqs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/equipamentos', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => req.body[f]);
    const result = db.prepare(`INSERT INTO equipamentos (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/equipamentos/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome;
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE equipamentos SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/equipamentos/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM equipamentos WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
