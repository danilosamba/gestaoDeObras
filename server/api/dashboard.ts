import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows1]: any = await db.execute("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'");
  const [rows2]: any = await db.execute("SELECT COUNT(*) as count FROM usuarios WHERE status = 'ATIVO'");

  // Mock financial data for now
  const saldoMensal = 245000;

  res.json({
    obrasAtivas: rows1[0].count,
    totalFuncionarios: rows2[0].count,
    saldoMensal
  });
});

export default router;
