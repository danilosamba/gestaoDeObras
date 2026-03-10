import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const { obra_id } = req.query;
  let query = `
    SELECT d.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM diarios d
    LEFT JOIN obras o ON d.obra_id = o.id
    LEFT JOIN usuarios u ON d.responsavel_id = u.id
  `;
  let params: any[] = [];

  if (obra_id) {
    query += ' WHERE d.obra_id = ?';
    params.push(obra_id);
  }

  const diarios = db.prepare(query).all(...params);
  res.json(diarios);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes } = req.body;

  const result = db.prepare(`
    INSERT INTO diarios (obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes);

  logAction(req.user.id, 'CRIAR_DIARIO', `ID Obra: ${obra_id}, Data: ${data}`);
  res.json({ id: result.lastInsertRowid });
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes, status } = req.body;

  db.prepare(`
    UPDATE diarios
    SET obra_id = ?, data = ?, responsavel_id = ?, clima = ?, mao_de_obra = ?, equipamentos = ?, atividades = ?, observacoes = ?, status = ?
    WHERE id = ?
  `).run(obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes, status, id);

  logAction(req.user.id, 'EDITAR_DIARIO', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM diarios WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_DIARIO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
