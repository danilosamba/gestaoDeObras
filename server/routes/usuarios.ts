import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/usuarios', authenticateToken, (req, res) => {
  try {
    const users = db.prepare('SELECT id, nome, email, cpf, funcao, setor, perfil, status, acesso_sistema, created_at FROM usuarios').all();
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/usuarios', authenticateToken, (req, res) => {
  const { nome, email, cpf, funcao, setor, perfil, status, senha, acesso_sistema } = req.body;
  const hashedPassword = bcrypt.hashSync(senha || '123456', 10);
  try {
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, setor, perfil, status, senha, acesso_sistema)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(nome, email, cpf, funcao, setor, perfil, status || 'PENDENTE', hashedPassword, acesso_sistema ? 1 : 0);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/usuarios/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const fields = Object.keys(req.body).filter(f => f !== 'id' && f !== 'senha');
  if (fields.length === 0) return res.json({ success: true });

  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => req.body[f]);

  try {
    db.prepare(`UPDATE usuarios SET ${sets} WHERE id = ?`).run(...values, id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/usuarios/:id/reset-password', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { senha } = req.body;
  const hashedPassword = bcrypt.hashSync(senha, 10);
  try {
    db.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(hashedPassword, id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/usuarios/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM usuarios WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
