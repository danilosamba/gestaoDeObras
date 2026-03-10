import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const equipamentos = db.prepare(`
    SELECT e.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM equipamentos e
    LEFT JOIN obras o ON e.obra_id = o.id
    LEFT JOIN usuarios u ON e.responsavel_id = u.id
  `).all();
  res.json(equipamentos);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { nome, tipo, patrimonio, status, obra_id, responsavel_id } = req.body;

  try {
    const result = db.prepare(`
      INSERT INTO equipamentos (nome, tipo, patrimonio, status, obra_id, responsavel_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(nome, tipo, patrimonio, status, obra_id, responsavel_id);

    logAction(req.user.id, 'CRIAR_EQUIPAMENTO', `Equipamento: ${nome}`);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { nome, tipo, patrimonio, status, obra_id, responsavel_id } = req.body;

  try {
    db.prepare(`
      UPDATE equipamentos
      SET nome = ?, tipo = ?, patrimonio = ?, status = ?, obra_id = ?, responsavel_id = ?
      WHERE id = ?
    `).run(nome, tipo, patrimonio, status, obra_id, responsavel_id, id);

    logAction(req.user.id, 'EDITAR_EQUIPAMENTO', `ID: ${id}`);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM equipamentos WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_EQUIPAMENTO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
