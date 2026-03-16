import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/planilhas/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const p: any = db.prepare('SELECT * FROM planilhas WHERE obra_id = ?').get(req.params.obraId);
    res.json(p ? { ...p, itens: JSON.parse(p.itens || '[]') } : { itens: [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/planilhas/obra/:obraId', authenticateToken, (req, res) => {
  try {
    const itens = JSON.stringify(req.body.itens || []);
    const existing = db.prepare('SELECT id FROM planilhas WHERE obra_id = ?').get(req.params.obraId);
    if (existing) {
      db.prepare('UPDATE planilhas SET itens = ? WHERE id = ?').run(itens, (existing as any).id);
      res.json({ id: (existing as any).id });
    } else {
      const result = db.prepare('INSERT INTO planilhas (obra_id, itens) VALUES (?, ?)').run(req.params.obraId, itens);
      res.json({ id: result.lastInsertRowid });
    }
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
