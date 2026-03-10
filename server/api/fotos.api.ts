import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [relatorios]: any = await pool.query(`
      SELECT r.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo, o.fiscal, o.telefone_fiscal, o.endereco, o.n_art as art, o.cno
      FROM relatorios_fotos r
      JOIN obras o ON r.obra_id = o.id
      ORDER BY r.data DESC
    `);
    res.json(relatorios);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar relatórios de fotos' });
  }
});

router.get('/obra/:obraId', authenticate, async (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    const [relatorios]: any = await pool.query(`
      SELECT r.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo, o.fiscal, o.telefone_fiscal, o.endereco, o.n_art as art, o.cno
      FROM relatorios_fotos r
      JOIN obras o ON r.obra_id = o.id
      WHERE r.obra_id = ?
      ORDER BY r.data ASC
    `, [obraId]);
    res.json(relatorios);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar relatórios de fotos da obra' });
  }
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { obra_id, data, observacao_geral, fotos } = req.body;

  try {
    const [result]: any = await pool.query(`
      INSERT INTO relatorios_fotos (obra_id, data, observacao_geral, fotos)
      VALUES (?, ?, ?, ?)
    `, [obra_id, data, observacao_geral || '', JSON.stringify(fotos || [])]);

    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { observacao_geral, fotos } = req.body;

  try {
    await pool.query(`
      UPDATE relatorios_fotos
      SET observacao_geral = ?, fotos = ?
      WHERE id = ?
    `, [observacao_geral, JSON.stringify(fotos), id]);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM relatorios_fotos WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/obra/:obraId', authenticate, async (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    await pool.query('DELETE FROM relatorios_fotos WHERE obra_id = ?', [obraId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
