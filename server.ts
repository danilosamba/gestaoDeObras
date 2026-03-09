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

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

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

// --- FINANCEIRO ROUTES ---
app.get('/api/financeiro', authenticate, (req: any, res: any) => {
  const { tipo } = req.query;
  let query = 'SELECT * FROM financeiro';
  let params: any[] = [];

  if (tipo) {
    query += ' WHERE tipo = ?';
    params.push(tipo);
  }

  const titulos = db.prepare(query).all(...params);
  res.json(titulos);
});

app.post('/api/financeiro', authenticate, (req: any, res: any) => {
  const { tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id } = req.body;

  const result = db.prepare(`
    INSERT INTO financeiro (tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(tipo, descricao, pessoa, vencimento, valor_original, recorrente ? 1 : 0, parcelas, grupo, obra_id);

  res.json({ id: result.lastInsertRowid });
});

// --- EMPRESA ROUTES ---
app.get('/api/empresa', authenticate, (req: any, res: any) => {
  const empresa = db.prepare('SELECT * FROM empresa LIMIT 1').get();
  res.json(empresa || {});
});

app.post('/api/empresa', authenticate, (req: any, res: any) => {
  const { razao_social, nome_fantasia, cnpj, endereco, telefone, email } = req.body;

  const empresa = db.prepare('SELECT id FROM empresa LIMIT 1').get() as { id: number } | undefined;

  if (empresa) {
    db.prepare(`
      UPDATE empresa
      SET razao_social = ?, nome_fantasia = ?, cnpj = ?, endereco = ?, telefone = ?, email = ?
      WHERE id = ?
    `).run(razao_social, nome_fantasia, cnpj, endereco, telefone, email, empresa.id);
    res.json({ success: true });
  } else {
    const result = db.prepare(`
      INSERT INTO empresa (razao_social, nome_fantasia, cnpj, endereco, telefone, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(razao_social, nome_fantasia, cnpj, endereco, telefone, email);
    res.json({ id: result.lastInsertRowid });
  }
});

// --- DIARIOS ROUTES ---
app.get('/api/diarios', authenticate, (req: any, res: any) => {
  const { obra_id } = req.query;
  let query = `
    SELECT d.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM diarios d
    LEFT JOIN obras o ON d.obra_id = o.id
    LEFT JOIN usuarios u ON d.responsavel_id = u.id
  `;
  let params: any[] = [];

  if (obra_id) {
    query += ' WHERE d.obra_id = ?';
    params.push(obra_id);
  }

  const diarios = db.prepare(query).all(...params);
  res.json(diarios);
});

app.post('/api/diarios', authenticate, (req: any, res: any) => {
  const { obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes } = req.body;

  const result = db.prepare(`
    INSERT INTO diarios (obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(obra_id, data, responsavel_id, clima, mao_de_obra, equipamentos, atividades, observacoes);

  res.json({ id: result.lastInsertRowid });
});

// --- EQUIPAMENTOS ROUTES ---
app.get('/api/equipamentos', authenticate, (req: any, res: any) => {
  const equipamentos = db.prepare(`
    SELECT e.*, o.nome as obra_nome, u.nome as responsavel_nome
    FROM equipamentos e
    LEFT JOIN obras o ON e.obra_id = o.id
    LEFT JOIN usuarios u ON e.responsavel_id = u.id
  `).all();
  res.json(equipamentos);
});

app.post('/api/equipamentos', authenticate, (req: any, res: any) => {
  const { nome, tipo, patrimonio, status, obra_id, responsavel_id } = req.body;

  try {
    const result = db.prepare(`
      INSERT INTO equipamentos (nome, tipo, patrimonio, status, obra_id, responsavel_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(nome, tipo, patrimonio, status, obra_id, responsavel_id);

    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- FOTOS ROUTES ---
app.get('/api/fotos', authenticate, (req: any, res: any) => {
  const { obra_id, diario_id } = req.query;
  let query = 'SELECT * FROM fotos';
  let params: any[] = [];

  if (obra_id && diario_id) {
    query += ' WHERE obra_id = ? AND diario_id = ?';
    params.push(obra_id, diario_id);
  } else if (obra_id) {
    query += ' WHERE obra_id = ?';
    params.push(obra_id);
  } else if (diario_id) {
    query += ' WHERE diario_id = ?';
    params.push(diario_id);
  }

  const fotos = db.prepare(query).all(...params);
  res.json(fotos);
});

app.post('/api/fotos', authenticate, upload.single('foto'), (req: any, res: any) => {
  const { obra_id, diario_id, descricao } = req.body;
  const url = req.file ? `/uploads/${req.file.filename}` : '';

  if (!url) {
    return res.status(400).json({ error: 'Nenhuma foto enviada' });
  }

  const result = db.prepare(`
    INSERT INTO fotos (obra_id, diario_id, url, descricao)
    VALUES (?, ?, ?, ?)
  `).run(obra_id, diario_id, url, descricao);

  res.json({ id: result.lastInsertRowid, url });
});

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: 'Erro interno no servidor. Tente novamente mais tarde.' });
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
    console.log('Database connection established and tables initialized.');
  });
}

startServer();
