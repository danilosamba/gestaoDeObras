import express from 'express';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [obrasCountRows]: any = await pool.query("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'");
    const [usersCountRows]: any = await pool.query("SELECT COUNT(*) as count FROM usuarios WHERE status = 'ATIVO'");

    const obrasCount = obrasCountRows[0].count;
    const usersCount = usersCountRows[0].count;

    // Mock financial data for now (as in original server.ts)
    const saldoMensal = 245000;

    res.json({
      obrasAtivas: obrasCount,
      totalFuncionarios: usersCount,
      saldoMensal
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao carregar dashboard' });
  }
});

export default router;
