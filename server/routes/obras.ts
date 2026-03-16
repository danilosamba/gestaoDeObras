import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/obras', authenticateToken, (req, res) => {
  try {
    const obras = db.prepare('SELECT * FROM obras').all();
    res.json(obras);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/obras/:id', authenticateToken, (req, res) => {
  try {
    const obra = db.prepare('SELECT * FROM obras WHERE id = ?').get(req.params.id);
    obra ? res.json(obra) : res.status(404).json({ error: 'Not found' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/obras', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => req.body[f]);
    const result = db.prepare(`INSERT INTO obras (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/obras/:id', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body).filter(f => f !== 'id');
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => req.body[f]);
    db.prepare(`UPDATE obras SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/obras/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM obras WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
