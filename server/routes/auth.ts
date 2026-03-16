import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from '../db';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-fallback-secret-key';

router.post(['/login', '/auth/login'], (req, res) => {
  const { email, password } = req.body;
  try {
    const user: any = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);

    if (user && bcrypt.compareSync(password, user.senha)) {
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
      const { senha, ...userWithoutPassword } = user;
      return res.json({
        token,
        user: userWithoutPassword
      });
    }
    return res.status(401).json({ error: 'User not found or invalid credentials' });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
