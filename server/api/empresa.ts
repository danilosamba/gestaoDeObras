import express from 'express';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const empresa = db.prepare('SELECT * FROM empresa LIMIT 1').get();
  res.json(empresa || {});
});

router.post('/', authenticate, (req: any, res: any) => {
  const { razao_social, nome_fantasia, cnpj, endereco, telefone, email } = req.body;

  const empresa = db.prepare('SELECT id FROM empresa LIMIT 1').get() as { id: number } | undefined;

  if (empresa) {
    db.prepare(`
      UPDATE empresa
      SET razao_social = ?, nome_fantasia = ?, cnpj = ?, endereco = ?, telefone = ?, email = ?
      WHERE id = ?
    `).run(razao_social, nome_fantasia, cnpj, endereco, telefone, email, empresa.id);
    logAction(req.user.id, 'EDITAR_EMPRESA', 'Dados da empresa atualizados');
    res.json({ success: true });
  } else {
    const result = db.prepare(`
      INSERT INTO empresa (razao_social, nome_fantasia, cnpj, endereco, telefone, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(razao_social, nome_fantasia, cnpj, endereco, telefone, email);
    logAction(req.user.id, 'CRIAR_EMPRESA', 'Dados da empresa criados');
    res.json({ id: result.lastInsertRowid });
  }
});

export default router;
