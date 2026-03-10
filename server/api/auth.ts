import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../../db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-gestao-pro';

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  const user = db.prepare('SELECT * FROM usuarios WHERE email = ? OR nome = ?').get(email, email) as any;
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

export const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.sendStatus(403);
      }
      req.user = user;
      next();
    });
  } else {
    res.sendStatus(401);
  }
};

router.post('/change-password', authenticate, (req: any, res: any) => {
  const { newPassword } = req.body;
  const hash = bcrypt.hashSync(newPassword, 10);
  
  db.prepare('UPDATE usuarios SET senha = ?, status = ? WHERE id = ?').run(hash, 'ATIVO', req.user.id);
  
  res.json({ success: true });
});

export default router;
