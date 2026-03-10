import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [tarefas]: any = await pool.query(`
      SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome
      FROM tarefas t
      LEFT JOIN obras o ON t.obra_id = o.id
      LEFT JOIN usuarios u ON t.responsavel_id = u.id
    `);
    res.json(tarefas);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar tarefas' });
  }
});

export default router;
