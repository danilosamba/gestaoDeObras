import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [obras]: any = await pool.query('SELECT * FROM obras');
    res.json(obras);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar obras' });
  }
});

router.post('/', authenticate, async (req: any, res: any) => {
  const {
    nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art,
    fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino,
    prazo, valor, logo_orgao, status
  } = req.body;

  try {
    const [result]: any = await pool.query(`
      INSERT INTO obras (
        nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art,
        fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino,
        prazo, valor, logo_orgao, status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art,
      fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino,
      prazo, valor, logo_orgao, status || 'Ativa'
    ]);

    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    const [rows]: any = await pool.query('SELECT * FROM obras WHERE id = ?', [id]);
    const obra = rows[0];
    if (!obra) {
      return res.status(404).json({ error: 'Obra não encontrada' });
    }
    res.json(obra);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar obra' });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const {
    nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art,
    fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino,
    prazo, valor, logo_orgao, status
  } = req.body;

  try {
    await pool.query(`
      UPDATE obras
      SET nome = ?, n_contrato = ?, contratante = ?, endereco = ?, cidade = ?, estado = ?, cno = ?, n_art = ?,
          fiscal = ?, telefone_fiscal = ?, email_fiscal = ?, data_inicio = ?, data_termino = ?,
          prazo = ?, valor = ?, logo_orgao = ?, status = ?
      WHERE id = ?
    `, [
      nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art,
      fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino,
      prazo, valor, logo_orgao, status, id
    ]);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM obras WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
