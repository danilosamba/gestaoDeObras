import { Router } from 'express';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/dashboard', authenticateToken, (req, res) => {
  try {
    const obrasAtivas = db.prepare("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'").get() as any;
    const totalFuncionarios = db.prepare("SELECT COUNT(*) as count FROM usuarios").get() as any;
    res.json({ obrasAtivas: obrasAtivas.count, totalFuncionarios: totalFuncionarios.count, saldoMensal: 0 });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
