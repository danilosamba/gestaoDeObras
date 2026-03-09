import express from 'express';
import { createServer as createViteServer } from 'vite';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db, { initDB } from './db.js';

import authRouter, { authenticate } from './server/api/auth.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-gestao-pro';

const app = express();
app.use(express.json());

// Set up uploads directory
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

app.use('/uploads', express.static(uploadDir));

// Initialize DB
initDB();

// --- AUTH ROUTES ---
app.use('/api/auth', authRouter);

// --- DASHBOARD ROUTES ---
app.get('/api/dashboard', authenticate, (req: any, res: any) => {
  const obrasCount = db.prepare("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'").get() as { count: number };
  const usersCount = db.prepare("SELECT COUNT(*) as count FROM usuarios WHERE status = 'ATIVO'").get() as { count: number };
  
  // Mock financial data for now
  const saldoMensal = 245000;
  
  res.json({
    obrasAtivas: obrasCount.count,
    totalFuncionarios: usersCount.count,
    saldoMensal
  });
});

// --- OBRAS ROUTES ---
app.get('/api/obras', authenticate, (req: any, res: any) => {
  const obras = db.prepare('SELECT * FROM obras').all();
  res.json(obras);
});

app.post('/api/obras', authenticate, (req: any, res: any) => {
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor } = req.body;
  
  const result = db.prepare(`
    INSERT INTO obras (nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor);
  
  res.json({ id: result.lastInsertRowid });
});

// --- USUARIOS ROUTES ---
app.get('/api/usuarios', authenticate, (req: any, res: any) => {
  const usuarios = db.prepare('SELECT id, nome, email, cpf, funcao, perfil, status, data_criacao FROM usuarios').all();
  res.json(usuarios);
});

app.post('/api/usuarios', authenticate, (req: any, res: any) => {
  const { nome, email, cpf, funcao, perfil } = req.body;
  const hash = bcrypt.hashSync('142536', 10); // Default password
  
  try {
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, perfil, senha)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(nome, email, cpf, funcao, perfil, hash);
    
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- TAREFAS ROUTES ---
app.get('/api/tarefas', authenticate, (req: any, res: any) => {
  const tarefas = db.prepare(`
    SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome 
    FROM tarefas t 
    LEFT JOIN obras o ON t.obra_id = o.id 
    LEFT JOIN usuarios u ON t.responsavel_id = u.id
  `).all();
  res.json(tarefas);
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
