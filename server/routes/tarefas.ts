import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/tarefas', authenticateToken, (req, res) => {
  try {
    const tarefas = db.prepare(`
      SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome
      FROM tarefas t
      LEFT JOIN obras o ON t.obra_id = o.id
      LEFT JOIN usuarios u ON t.responsavel_id = u.id
    `).all();
    res.json(tarefas.map((t: any) => ({ ...t, anexos: JSON.parse(t.anexos || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/tarefas', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO tarefas (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/tarefas/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome; delete data.responsavel_nome;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE tarefas SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/tarefas/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM tarefas WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
