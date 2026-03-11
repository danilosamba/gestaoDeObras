import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../../db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-gestao-pro';

router.post('/login', async (req: any, res: any) => {
  const { email, password } = req.body;

  try {
    const [rows]: any = await pool.query('SELECT * FROM usuarios WHERE email = ? OR nome = ?', [email, email]);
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

    const token = jwt.sign(
      { id: user.id, email: user.email, perfil: user.perfil, status: user.status },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil, status: user.status }
    });
  } catch (error: any) {
    console.error('Login error:', error);
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({
      error: 'Erro interno no servidor',
      details: isDev ? error.message : undefined,
      code: isDev ? error.code : undefined,
      stack: isDev ? error.stack : undefined
    });
  }
});

export const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.status(403).json({ error: 'Token inválido ou expirado' });
      }
      req.user = user;
      next();
    });
  } else {
    res.status(401).json({ error: 'Autenticação necessária' });
  }
};

router.post('/change-password', authenticate, async (req: any, res: any) => {
  const { newPassword } = req.body;
  const hash = bcrypt.hashSync(newPassword, 10);

  try {
    await pool.query('UPDATE usuarios SET senha = ?, status = ? WHERE id = ?', [hash, 'ATIVO', req.user.id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao alterar senha' });
  }
});

export default router;
