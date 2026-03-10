import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const obras = db.prepare('SELECT * FROM obras').all();
  res.json(obras);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor } = req.body;

  const result = db.prepare(`
    INSERT INTO obras (nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor);

  logAction(req.user.id, 'CRIAR_OBRA', `Obra: ${nome}`);
  res.json({ id: result.lastInsertRowid });
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, status } = req.body;

  db.prepare(`
    UPDATE obras
    SET nome = ?, n_contrato = ?, contratante = ?, endereco = ?, cidade = ?, estado = ?, cno = ?, n_art = ?, fiscal = ?, telefone_fiscal = ?, email_fiscal = ?, data_inicio = ?, data_termino = ?, prazo = ?, valor = ?, status = ?
    WHERE id = ?
  `).run(nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, status, id);

  logAction(req.user.id, 'EDITAR_OBRA', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM obras WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_OBRA', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
