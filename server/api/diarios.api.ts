import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [diarios]: any = await pool.query(`
      SELECT d.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo
      FROM diarios d
      JOIN obras o ON d.obra_id = o.id
      ORDER BY d.data DESC
    `);
    res.json(diarios);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar diários' });
  }
});

router.get('/obra/:obraId', authenticate, async (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    const [diarios]: any = await pool.query(`
      SELECT d.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo
      FROM diarios d
      JOIN obras o ON d.obra_id = o.id
      WHERE d.obra_id = ?
      ORDER BY d.data ASC
    `, [obraId]);
    res.json(diarios);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar diários da obra' });
  }
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { obra_id, data, clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao } = req.body;

  try {
    const [result]: any = await pool.query(`
      INSERT INTO diarios (obra_id, data, clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [obra_id, data, clima_manha, clima_tarde, JSON.stringify(mao_de_obra), descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao]);

    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao } = req.body;

  try {
    await pool.query(`
      UPDATE diarios
      SET clima_manha = ?, clima_tarde = ?, mao_de_obra = ?, descricao_servicos = ?, entrega_materiais = ?, ocorrencias = ?, observacoes_fiscalizacao = ?
      WHERE id = ?
    `, [clima_manha, clima_tarde, JSON.stringify(mao_de_obra), descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao, id]);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM diarios WHERE id = ?', [id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/obra/:obraId', authenticate, async (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    await pool.query('DELETE FROM diarios WHERE obra_id = ?', [obraId]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
