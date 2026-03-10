import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows] = await db.execute(`
    SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM tarefas t
    LEFT JOIN obras o ON t.obra_id = o.id
    LEFT JOIN usuarios u ON t.responsavel_id = u.id
  `);
  res.json(rows);
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { titulo, descricao, obra_id, responsavel_id, data_limite, prioridade } = req.body;

  const [result]: any = await db.execute(`
    INSERT INTO tarefas (titulo, descricao, obra_id, responsavel_id, data_limite, prioridade)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [titulo, descricao, obra_id, responsavel_id, data_limite, prioridade]);

  await logAction(req.user.id, 'CRIAR_TAREFA', `Tarefa: ${titulo}`);
  res.json({ id: result.insertId });
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { titulo, descricao, obra_id, responsavel_id, data_limite, prioridade, status } = req.body;

  await db.execute(`
    UPDATE tarefas
    SET titulo = ?, descricao = ?, obra_id = ?, responsavel_id = ?, data_limite = ?, prioridade = ?, status = ?
    WHERE id = ?
  `, [titulo, descricao, obra_id, responsavel_id, data_limite, prioridade, status, id]);

  await logAction(req.user.id, 'EDITAR_TAREFA', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  await db.execute('DELETE FROM tarefas WHERE id = ?', [id]);
  await logAction(req.user.id, 'EXCLUIR_TAREFA', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
