import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const obrasCount = db.prepare("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'").get() as { count: number };
  const usersCount = db.prepare("SELECT COUNT(*) as count FROM usuarios WHERE status = 'ATIVO'").get() as { count: number };

  // Mock financial data for now
  const saldoMensal = 245000;

  res.json({
    obrasAtivas: obrasCount.count,
    totalFuncionarios: usersCount.count,
    saldoMensal
  });
});

export default router;
