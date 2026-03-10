import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  const [rows] = await db.execute('SELECT id, nome, email, cpf, funcao, perfil, status, data_criacao FROM usuarios');
  res.json(rows);
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { nome, email, cpf, funcao, perfil } = req.body;
  const hash = bcrypt.hashSync('142536', 10); // Default password

  try {
    const [result]: any = await db.execute(`
      INSERT INTO usuarios (nome, email, cpf, funcao, perfil, senha)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [nome, email, cpf, funcao, perfil, hash]);

    await logAction(req.user.id, 'CRIAR_USUARIO', `Usuário: ${email}`);
    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { nome, email, cpf, funcao, perfil, status } = req.body;

  try {
    await db.execute(`
      UPDATE usuarios
      SET nome = ?, email = ?, cpf = ?, funcao = ?, perfil = ?, status = ?
      WHERE id = ?
    `, [nome, email, cpf, funcao, perfil, status, id]);

    await logAction(req.user.id, 'EDITAR_USUARIO', `ID: ${id}`);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  await db.execute('DELETE FROM usuarios WHERE id = ?', [id]);
  await logAction(req.user.id, 'EXCLUIR_USUARIO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
