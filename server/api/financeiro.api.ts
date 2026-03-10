import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const { tipo } = req.query;
  try {
    let query = 'SELECT * FROM financeiro';
    let params: any[] = [];

    if (tipo) {
      query += ' WHERE tipo = ?';
      params.push(tipo);
    }

    const [rows]: any = await pool.query(query, params);
    res.json(rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar dados financeiros' });
  }
});

// Full CRUD for completeness
router.post('/', authenticate, async (req: any, res: any) => {
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, status } = req.body;
  try {
    const [result]: any = await pool.query(`
      INSERT INTO financeiro (tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas || 1, grupo, obra_id, status || 'pendente']);
    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { tipo, descricao, pessoa, vencimento, valor_original, status } = req.body;
  try {
    await pool.query(`
      UPDATE financeiro
      SET tipo = ?, descricao = ?, pessoa = ?, vencimento = ?, valor_original = ?, status = ?
      WHERE id = ?
    `, [tipo, descricao, pessoa, vencimento, valor_original, status, id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM financeiro WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
