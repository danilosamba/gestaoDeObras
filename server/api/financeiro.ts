import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const { tipo } = req.query;
  let query = 'SELECT * FROM financeiro';
  let params: any[] = [];

  if (tipo) {
    query += ' WHERE tipo = ?';
    params.push(tipo);
  }

  const [rows] = await db.execute(query, params);
  res.json(rows);
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras } = req.body;

  const [result]: any = await db.execute(`
    INSERT INTO financeiro (tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras]);

  await logAction(req.user.id, 'CRIAR_FINANCEIRO', `Título: ${descricao}`);
  res.json({ id: result.insertId });
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras } = req.body;

  await db.execute(`
    UPDATE financeiro
    SET tipo = ?, descricao = ?, pessoa = ?, vencimento = ?, valor_original = ?, recorrente = ?, parcelas = ?, grupo = ?, obra_id = ?, multa_valor = ?, multa_tipo = ?, juros_valor = ?, juros_periodo = ?, status = ?, codigo_barras = ?
    WHERE id = ?
  `, [tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas, grupo, obra_id, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras, id]);

  await logAction(req.user.id, 'EDITAR_FINANCEIRO', `ID: ${id}`);
  res.json({ success: true });
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  await db.execute('DELETE FROM financeiro WHERE id = ?', [id]);
  await logAction(req.user.id, 'EXCLUIR_FINANCEIRO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
