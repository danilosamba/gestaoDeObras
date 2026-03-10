import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows]: any = await db.execute('SELECT * FROM empresa LIMIT 1');
  res.json(rows[0] || {});
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { razao_social, nome_fantasia, cnpj, endereco, telefone, email } = req.body;

  const [rows]: any = await db.execute('SELECT id FROM empresa LIMIT 1');
  const empresa = rows[0];

  if (empresa) {
    await db.execute(`
      UPDATE empresa
      SET razao_social = ?, nome_fantasia = ?, cnpj = ?, endereco = ?, telefone = ?, email = ?
      WHERE id = ?
    `, [razao_social, nome_fantasia, cnpj, endereco, telefone, email, empresa.id]);
    await logAction(req.user.id, 'EDITAR_EMPRESA', 'Dados da empresa atualizados');
    res.json({ success: true });
  } else {
    const [result]: any = await db.execute(`
      INSERT INTO empresa (razao_social, nome_fantasia, cnpj, endereco, telefone, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [razao_social, nome_fantasia, cnpj, endereco, telefone, email]);
    await logAction(req.user.id, 'CRIAR_EMPRESA', 'Dados da empresa criados');
    res.json({ id: result.insertId });
  }
});

export default router;
