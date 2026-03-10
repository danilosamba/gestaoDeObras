import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows] = await db.execute('SELECT * FROM obras');
  res.json(rows);
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor } = req.body;

  const [result]: any = await db.execute(`
    INSERT INTO obras (nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor]);

  await logAction(req.user.id, 'CRIAR_OBRA', `Obra: ${nome}`);
  res.json({ id: result.insertId });
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, status } = req.body;

  await db.execute(`
    UPDATE obras
    SET nome = ?, n_contrato = ?, contratante = ?, endereco = ?, cidade = ?, estado = ?, cno = ?, n_art = ?, fiscal = ?, telefone_fiscal = ?, email_fiscal = ?, data_inicio = ?, data_termino = ?, prazo = ?, valor = ?, status = ?
    WHERE id = ?
  `, [nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, status, id]);

  await logAction(req.user.id, 'EDITAR_OBRA', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  await db.execute('DELETE FROM obras WHERE id = ?', [id]);
  await logAction(req.user.id, 'EXCLUIR_OBRA', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
