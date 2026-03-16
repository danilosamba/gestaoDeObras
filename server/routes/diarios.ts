import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/diarios', authenticateToken, (req, res) => {
  try {
    const diarios = db.prepare('SELECT * FROM diarios').all();
    res.json(diarios.map((d: any) => ({
      ...d,
      efetivo: JSON.parse(d.efetivo || '[]'),
      equipamentos: JSON.parse(d.equipamentos || '[]'),
      anexos: JSON.parse(d.anexos || '[]')
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/diarios/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const diarios = db.prepare('SELECT * FROM diarios WHERE obra_id = ?').all(req.params.obraId);
    res.json(diarios.map((d: any) => ({
      ...d,
      efetivo: JSON.parse(d.efetivo || '[]'),
      equipamentos: JSON.parse(d.equipamentos || '[]'),
      anexos: JSON.parse(d.anexos || '[]')
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/diarios/:id', authenticateToken, (req, res) => {
  try {
    const d: any = db.prepare('SELECT * FROM diarios WHERE id = ?').get(req.params.id);
    if (!d) return res.status(404).json({ error: 'Not found' });
    res.json({
      ...d,
      efetivo: JSON.parse(d.efetivo || '[]'),
      equipamentos: JSON.parse(d.equipamentos || '[]'),
      anexos: JSON.parse(d.anexos || '[]')
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/diarios', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.efetivo) data.efetivo = JSON.stringify(data.efetivo);
  if (data.equipamentos) data.equipamentos = JSON.stringify(data.equipamentos);
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO diarios (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/diarios/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.efetivo) data.efetivo = JSON.stringify(data.efetivo);
  if (data.equipamentos) data.equipamentos = JSON.stringify(data.equipamentos);
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE diarios SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/diarios/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM diarios WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
