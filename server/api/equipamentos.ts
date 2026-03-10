import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows] = await db.execute(`
    SELECT e.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM equipamentos e
    LEFT JOIN obras o ON e.obra_id = o.id
    LEFT JOIN usuarios u ON e.responsavel_id = u.id
  `);
  res.json(rows);
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { nome, tipo, patrimonio, status, obra_id, responsavel_id } = req.body;

  try {
    const [result]: any = await db.execute(`
      INSERT INTO equipamentos (nome, tipo, patrimonio, status, obra_id, responsavel_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [nome, tipo, patrimonio, status, obra_id, responsavel_id]);

    await logAction(req.user.id, 'CRIAR_EQUIPAMENTO', `Equipamento: ${nome}`);
    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { nome, tipo, patrimonio, status, obra_id, responsavel_id } = req.body;

  try {
    await db.execute(`
      UPDATE equipamentos
      SET nome = ?, tipo = ?, patrimonio = ?, status = ?, obra_id = ?, responsavel_id = ?
      WHERE id = ?
    `, [nome, tipo, patrimonio, status, obra_id, responsavel_id, id]);

    await logAction(req.user.id, 'EDITAR_EQUIPAMENTO', `ID: ${id}`);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  await db.execute('DELETE FROM equipamentos WHERE id = ?', [id]);
  await logAction(req.user.id, 'EXCLUIR_EQUIPAMENTO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
