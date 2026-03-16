import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// --- LISTAS ---
router.get('/documentos-listas/obra/:obraId', authenticateToken, (req, res) => {
  try {
    res.json(db.prepare('SELECT * FROM documentos_listas WHERE obra_id = ?').all(req.params.obraId));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/documentos-listas', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => req.body[f]);
    const result = db.prepare(`INSERT INTO documentos_listas (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/documentos-listas/reorder', authenticateToken, (req, res) => {
  try {
    const stmt = db.prepare('UPDATE documentos_listas SET ordem = ? WHERE id = ?');
    const transaction = db.transaction((list) => { for (const item of list) stmt.run(item.ordem, item.id); });
    transaction(req.body.items);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/documentos-listas/:id', authenticateToken, (req, res) => {
  try {
    const data = { ...req.body }; delete data.id;
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE documentos_listas SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/documentos-listas/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM documentos_cards WHERE lista_id = ?').run(req.params.id);
    db.prepare('DELETE FROM documentos_listas WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- CARDS ---
router.get('/documentos-cards/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const cards = db.prepare('SELECT * FROM documentos_cards WHERE obra_id = ?').all(req.params.obraId);
    res.json(cards.map((c: any) => ({ ...c, anexos: JSON.parse(c.anexos || '[]') })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/documentos-cards', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    const values = fields.map(f => data[f]);
    const result = db.prepare(`INSERT INTO documentos_cards (${cols}) VALUES (${placeholders})`).run(...values);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/documentos-cards/reorder', authenticateToken, (req, res) => {
  try {
    const stmt = db.prepare('UPDATE documentos_cards SET lista_id = ?, ordem = ? WHERE id = ?');
    const transaction = db.transaction((list) => { for (const item of list) stmt.run(item.lista_id, item.ordem, item.id); });
    transaction(req.body.items);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/documentos-cards/:id', authenticateToken, (req, res) => {
  const data = { ...req.body }; delete data.id;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  try {
    const fields = Object.keys(data);
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);
    db.prepare(`UPDATE documentos_cards SET ${sets} WHERE id = ?`).run(...values, req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/documentos-cards/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM documentos_cards WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
