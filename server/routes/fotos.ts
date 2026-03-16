import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/fotos', authenticateToken, (req, res) => {
  try {
    const fotos = db.prepare('SELECT * FROM relatorios_fotos').all();
    res.json(fotos.map((f: any) => ({ ...f, fotos: JSON.parse(f.fotos || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/fotos/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const fotos = db.prepare('SELECT * FROM relatorios_fotos WHERE obra_id = ?').all(req.params.obraId);
    res.json(fotos.map((f: any) => ({ ...f, fotos: JSON.parse(f.fotos || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/fotos/:id', authenticateToken, (req, res) => {
  try {
    const f: any = db.prepare('SELECT * FROM relatorios_fotos WHERE id = ?').get(req.params.id);
    if (!f) return res.status(404).json({ error: 'Not found' });
    res.json({ ...f, fotos: JSON.parse(f.fotos || '[]') });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/fotos', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.fotos) data.fotos = JSON.stringify(data.fotos);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO relatorios_fotos (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/fotos/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.fotos) data.fotos = JSON.stringify(data.fotos);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE relatorios_fotos SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/fotos/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM relatorios_fotos WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/fotos/obra/:obraId', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM relatorios_fotos WHERE obra_id = ?').run(req.params.obraId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
