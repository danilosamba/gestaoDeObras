import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../../db.js';
import { authenticate } from './auth.api.js';

const router = express.Router();

router.get('/', authenticate, async (req: any, res: any) => {
  try {
    const [usuarios]: any = await pool.query('SELECT id, nome, email, cpf, funcao, setor, perfil, status, acesso_sistema, data_criacao FROM usuarios');
    res.json(usuarios);
  } catch (error: any) {
    res.status(500).json({ error: 'Erro ao buscar usuários' });
  }
});

router.post('/', authenticate, async (req: any, res: any) => {
  const { nome, email, cpf, funcao, setor, perfil, acesso_sistema } = req.body;

  let hash = '';
  let status = 'PENDENTE';

  if (acesso_sistema) {
    hash = bcrypt.hashSync('142536', 10); // Default password
  } else {
    hash = ''; // No password
    status = 'SEM_ACESSO';
  }

  try {
    const [result]: any = await pool.query(`
      INSERT INTO usuarios (nome, email, cpf, funcao, setor, perfil, senha, acesso_sistema, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [nome, email, cpf, funcao, setor, perfil, hash, acesso_sistema ? 1 : 0, status]);

    res.json({ id: result.insertId });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/:id', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  const { nome, email, cpf, funcao, setor, perfil, acesso_sistema } = req.body;

  try {
    const [rows]: any = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
    const user = rows[0];
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    let status = user.status;
    let hash = user.senha;

    if (acesso_sistema && !user.acesso_sistema) {
      hash = bcrypt.hashSync('142536', 10);
      status = 'PENDENTE';
    } else if (!acesso_sistema && user.acesso_sistema) {
      hash = '';
      status = 'SEM_ACESSO';
    }

    await pool.query(`
      UPDATE usuarios
      SET nome = ?, email = ?, cpf = ?, funcao = ?, setor = ?, perfil = ?, acesso_sistema = ?, status = ?, senha = ?
      WHERE id = ?
    `, [nome, email, cpf, funcao, setor, perfil, acesso_sistema ? 1 : 0, status, hash, id]);

    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:id/reset-password', authenticate, async (req: any, res: any) => {
  const { id } = req.params;
  try {
    const hash = bcrypt.hashSync('142536', 10);
    await pool.query('UPDATE usuarios SET senha = ?, status = ? WHERE id = ?', [hash, 'PENDENTE', id]);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
