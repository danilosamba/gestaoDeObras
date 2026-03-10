import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-gestao-pro';

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  const [rows]: any = await db.execute('SELECT * FROM usuarios WHERE email = ? OR nome = ?', [email, email]);
  const user = rows[0];

  if (!user) {
    return res.status(401).json({ error: 'Usuário ou senha inválidos' });
  }

  if (user.status === 'INATIVO') {
    return res.status(403).json({ error: 'Usuário inativo' });
  }

  const validPassword = bcrypt.compareSync(password, user.senha);
  if (!validPassword) {
    return res.status(401).json({ error: 'Usuário ou senha inválidos' });
  }

  const token = jwt.sign({ id: user.id, email: user.email, perfil: user.perfil, status: user.status }, JWT_SECRET, { expiresIn: '24h' });
  
  res.json({ token, user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil, status: user.status } });
});

router.post('/change-password', authenticate, async (req: any, res: any) => {
  const { newPassword } = req.body;
  const hash = bcrypt.hashSync(newPassword, 10);
  
  await db.execute('UPDATE usuarios SET senha = ?, status = ? WHERE id = ?', [hash, 'ATIVO', req.user.id]);
  
  res.json({ success: true });
});

export default router;
