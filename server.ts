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

// --- EMPRESA ROUTES ---
app.get('/api/empresa', authenticate, (req: any, res: any) => {
  const empresa = db.prepare('SELECT * FROM empresa LIMIT 1').get();
  res.json(empresa || {});
});

// --- OBRAS ROUTES ---
app.get('/api/obras', authenticate, (req: any, res: any) => {
  const obras = db.prepare('SELECT * FROM obras').all();
  res.json(obras);
});

app.post('/api/obras', authenticate, (req: any, res: any) => {
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao } = req.body;
  
  const result = db.prepare(`
    INSERT INTO obras (nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao);
  
  res.json({ id: result.lastInsertRowid });
});

app.get('/api/obras/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const obra = db.prepare('SELECT * FROM obras WHERE id = ?').get(id);
  if (!obra) {
    return res.status(404).json({ error: 'Obra não encontrada' });
  }
  res.json(obra);
});

app.put('/api/obras/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao } = req.body;
  
  try {
    db.prepare(`
      UPDATE obras 
      SET nome = ?, n_contrato = ?, contratante = ?, endereco = ?, cidade = ?, estado = ?, cno = ?, n_art = ?, fiscal = ?, telefone_fiscal = ?, email_fiscal = ?, data_inicio = ?, data_termino = ?, prazo = ?, valor = ?, logo_orgao = ?
      WHERE id = ?
    `).run(nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao, id);
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- USUARIOS ROUTES ---
app.get('/api/usuarios', authenticate, (req: any, res: any) => {
  const usuarios = db.prepare('SELECT id, nome, email, cpf, funcao, setor, perfil, status, acesso_sistema, data_criacao FROM usuarios').all();
  res.json(usuarios);
});

app.post('/api/usuarios', authenticate, (req: any, res: any) => {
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
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, setor, perfil, senha, acesso_sistema, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(nome, email, cpf, funcao, setor, perfil, hash, acesso_sistema ? 1 : 0, status);
    
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/usuarios/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { nome, email, cpf, funcao, setor, perfil, acesso_sistema } = req.body;
  
  try {
    // Check if user exists
    const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id) as any;
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    let status = user.status;
    let hash = user.senha;

    if (acesso_sistema && !user.acesso_sistema) {
      // Granting access
      hash = bcrypt.hashSync('142536', 10);
      status = 'PENDENTE';
    } else if (!acesso_sistema && user.acesso_sistema) {
      // Revoking access
      hash = '';
      status = 'SEM_ACESSO';
    }

    db.prepare(`
      UPDATE usuarios 
      SET nome = ?, email = ?, cpf = ?, funcao = ?, setor = ?, perfil = ?, acesso_sistema = ?, status = ?, senha = ?
      WHERE id = ?
    `).run(nome, email, cpf, funcao, setor, perfil, acesso_sistema ? 1 : 0, status, hash, id);
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/usuarios/:id/reset-password', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  try {
    const hash = bcrypt.hashSync('142536', 10);
    db.prepare('UPDATE usuarios SET senha = ?, status = ? WHERE id = ?').run(hash, 'PENDENTE', id);
    res.json({ success: true });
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

// --- DIARIOS ROUTES ---
app.get('/api/diarios', authenticate, (req: any, res: any) => {
  const diarios = db.prepare(`
    SELECT d.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo
    FROM diarios d
    JOIN obras o ON d.obra_id = o.id
    ORDER BY d.data DESC
  `).all();
  res.json(diarios);
});

app.get('/api/diarios/obra/:obraId', authenticate, (req: any, res: any) => {
  const { obraId } = req.params;
  const diarios = db.prepare(`
    SELECT d.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo
    FROM diarios d
    JOIN obras o ON d.obra_id = o.id
    WHERE d.obra_id = ?
    ORDER BY d.data ASC
  `).all(obraId);
  res.json(diarios);
});

app.post('/api/diarios', authenticate, (req: any, res: any) => {
  const { obra_id, data, clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao } = req.body;
  
  try {
    const result = db.prepare(`
      INSERT INTO diarios (obra_id, data, clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(obra_id, data, clima_manha, clima_tarde, JSON.stringify(mao_de_obra), descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao);
    
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/diarios/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { clima_manha, clima_tarde, mao_de_obra, descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao } = req.body;
  
  try {
    db.prepare(`
      UPDATE diarios 
      SET clima_manha = ?, clima_tarde = ?, mao_de_obra = ?, descricao_servicos = ?, entrega_materiais = ?, ocorrencias = ?, observacoes_fiscalizacao = ?
      WHERE id = ?
    `).run(clima_manha, clima_tarde, JSON.stringify(mao_de_obra), descricao_servicos, entrega_materiais, ocorrencias, observacoes_fiscalizacao, id);
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/diarios/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  try {
    db.prepare('DELETE FROM diarios WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/diarios/obra/:obraId', authenticate, (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    db.prepare('DELETE FROM diarios WHERE obra_id = ?').run(obraId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- RELATORIOS FOTOS ROUTES ---
app.get('/api/fotos', authenticate, (req: any, res: any) => {
  const relatorios = db.prepare(`
    SELECT r.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo, o.fiscal, o.telefone_fiscal, o.endereco, o.n_art as art, o.cno
    FROM relatorios_fotos r
    JOIN obras o ON r.obra_id = o.id
    ORDER BY r.data DESC
  `).all();
  res.json(relatorios);
});

app.get('/api/fotos/obra/:obraId', authenticate, (req: any, res: any) => {
  const { obraId } = req.params;
  const relatorios = db.prepare(`
    SELECT r.*, o.nome as obra_nome, o.logo_orgao, o.contratante, o.n_contrato, o.data_inicio, o.prazo, o.fiscal, o.telefone_fiscal, o.endereco, o.n_art as art, o.cno
    FROM relatorios_fotos r
    JOIN obras o ON r.obra_id = o.id
    WHERE r.obra_id = ?
    ORDER BY r.data ASC
  `).all(obraId);
  res.json(relatorios);
});

app.post('/api/fotos', authenticate, (req: any, res: any) => {
  const { obra_id, data, observacao_geral, fotos } = req.body;
  
  try {
    const result = db.prepare(`
      INSERT INTO relatorios_fotos (obra_id, data, observacao_geral, fotos)
      VALUES (?, ?, ?, ?)
    `).run(obra_id, data, observacao_geral || '', JSON.stringify(fotos || []));
    
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.put('/api/fotos/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  const { observacao_geral, fotos } = req.body;
  
  try {
    db.prepare(`
      UPDATE relatorios_fotos 
      SET observacao_geral = ?, fotos = ?
      WHERE id = ?
    `).run(observacao_geral, JSON.stringify(fotos), id);
    
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/fotos/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;
  try {
    db.prepare('DELETE FROM relatorios_fotos WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/fotos/obra/:obraId', authenticate, (req: any, res: any) => {
  const { obraId } = req.params;
  try {
    db.prepare('DELETE FROM relatorios_fotos WHERE obra_id = ?').run(obraId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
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
