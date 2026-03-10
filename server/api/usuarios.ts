import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

router.get('/', authenticate, (req: any, res: any) => {
  const usuarios = db.prepare('SELECT id, nome, email, cpf, funcao, perfil, status, data_criacao FROM usuarios').all();
  res.json(usuarios);
});

router.post('/', authenticate, (req: any, res: any) => {
  const { nome, email, cpf, funcao, perfil } = req.body;
  const hash = bcrypt.hashSync('142536', 10); // Default password

  try {
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, perfil, senha)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(nome, email, cpf, funcao, perfil, hash);

    logAction(req.user.id, 'CRIAR_USUARIO', `Usuário: ${email}`);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { nome, email, cpf, funcao, perfil, status } = req.body;

  try {
    db.prepare(`
      UPDATE usuarios
      SET nome = ?, email = ?, cpf = ?, funcao = ?, perfil = ?, status = ?
      WHERE id = ?
    `).run(nome, email, cpf, funcao, perfil, status, id);

    logAction(req.user.id, 'EDITAR_USUARIO', `ID: ${id}`);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_USUARIO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
