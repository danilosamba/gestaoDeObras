import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const tarefas = db.prepare(`
    SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM tarefas t
    LEFT JOIN obras o ON t.obra_id = o.id
    LEFT JOIN usuarios u ON t.responsavel_id = u.id
  `).all();
  res.json(tarefas);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { titulo, descricao, obra_id, responsavel_id, data_limite, prioridade } = req.body;

  const result = db.prepare(`
    INSERT INTO tarefas (titulo, descricao, obra_id, responsavel_id, data_limite, prioridade)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(titulo, descricao, obra_id, responsavel_id, data_limite, prioridade);

  logAction(req.user.id, 'CRIAR_TAREFA', `Tarefa: ${titulo}`);
  res.json({ id: result.lastInsertRowid });
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { titulo, descricao, obra_id, responsavel_id, data_limite, prioridade, status } = req.body;

  db.prepare(`
    UPDATE tarefas
    SET titulo = ?, descricao = ?, obra_id = ?, responsavel_id = ?, data_limite = ?, prioridade = ?, status = ?
    WHERE id = ?
  `).run(titulo, descricao, obra_id, responsavel_id, data_limite, prioridade, status, id);

  logAction(req.user.id, 'EDITAR_TAREFA', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM tarefas WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_TAREFA', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
