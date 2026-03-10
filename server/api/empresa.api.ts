import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [rows]: any = await pool.query('SELECT * FROM empresa LIMIT 1');
    const empresa = rows[0];
    res.json(empresa || {});
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar dados da empresa' });
  }
});

export default router;
