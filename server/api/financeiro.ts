import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const { tipo } = req.query;
  let query = 'SELECT * FROM financeiro';
  let params: any[] = [];

  if (tipo) {
    query += ' WHERE tipo = ?';
    params.push(tipo);
  }

  const titulos = db.prepare(query).all(...params);
  res.json(titulos);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras } = req.body;

  const result = db.prepare(`
    INSERT INTO financeiro (tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras);

  logAction(req.user.id, 'CRIAR_FINANCEIRO', `Título: ${descricao}`);
  res.json({ id: result.lastInsertRowid });
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras } = req.body;

  db.prepare(`
    UPDATE financeiro
    SET tipo = ?, descricao = ?, pessoa = ?, vencimento = ?, valor_original = ?, recorrente = ?, parcelas = ?, grupo = ?, obra_id = ?, multa_valor = ?, multa_tipo = ?, juros_valor = ?, juros_periodo = ?, status = ?, codigo_barras = ?
    WHERE id = ?
  `).run(tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras, id);

  logAction(req.user.id, 'EDITAR_FINANCEIRO', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM financeiro WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_FINANCEIRO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
