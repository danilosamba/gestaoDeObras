import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/empresa', authenticateToken, (req, res) => {
  try {
    const empresa = db.prepare('SELECT * FROM empresa LIMIT 1').get() || {};
    res.json(empresa);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/empresa', authenticateToken, (req, res) => {
  try {
    const fields = Object.keys(req.body).filter(f => f !== 'id');
    if (fields.length === 0) return res.json({ success: true });
    const sets = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => req.body[f]);
    const existing = db.prepare('SELECT id FROM empresa LIMIT 1').get();
    if (existing) {
      db.prepare(`UPDATE empresa SET ${sets} WHERE id = ?`).run(...values, (existing as any).id);
    } else {
      const cols = fields.join(', ');
      const placeholders = fields.map(() => '?').join(', ');
      db.prepare(`INSERT INTO empresa (${cols}) VALUES (${placeholders})`).run(...values);
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/configuracao', authenticateToken, (req, res) => {
  try {
    const configs = db.prepare('SELECT chave, valor FROM configuracao').all() as any[];
    const configObj = configs.reduce((acc, curr) => ({ ...acc, [curr.chave]: JSON.parse(curr.valor) }), {});
    res.json(configObj);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/configuracao', authenticateToken, (req, res) => {
  try {
    const stmt = db.prepare('INSERT INTO configuracao (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = CURRENT_TIMESTAMP');
    const transaction = db.transaction((data) => {
      for (const key of Object.keys(data)) {
        stmt.run(key, JSON.stringify(data[key]));
      }
    });
    transaction(req.body);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
