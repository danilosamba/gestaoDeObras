import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import db, { initDb } from './db';

dotenv.config();

initDb();

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-fallback-secret-key';

app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// --- AUTH ---
app.post(['/api/login', '/api/auth/login'], (req, res) => {
  const { email, password } = req.body;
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
});

const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.sendStatus(401);
  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- USUARIOS ---
app.get('/api/usuarios', authenticateToken, (req, res) => {
  const users = db.prepare('SELECT id, nome, email, cpf, funcao, setor, perfil, status, acesso_sistema, created_at FROM usuarios').all();
  res.json(users);
});
app.post('/api/usuarios', authenticateToken, (req, res) => {
  const { nome, email, cpf, funcao, setor, perfil, status, senha, acesso_sistema } = req.body;
  const hashedPassword = bcrypt.hashSync(senha || '123456', 10);
  try {
    const result = db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, setor, perfil, status, senha, acesso_sistema)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(nome, email, cpf, funcao, setor, perfil, status || 'PENDENTE', hashedPassword, acesso_sistema ? 1 : 0);
    res.json({ id: result.lastInsertRowid });
  } catch (error: any) { res.status(400).json({ error: error.message }); }
});
app.put('/api/usuarios/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const fields = Object.keys(req.body).filter(f => f !== 'id' && f !== 'senha');
  if (fields.length === 0) return res.json({ success: true });
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => req.body[f]);
  try {
    db.prepare(`UPDATE usuarios SET ${sets} WHERE id = ?`).run(...values, id);
    res.json({ success: true });
  } catch (error: any) { res.status(400).json({ error: error.message }); }
});
app.put('/api/usuarios/:id/reset-password', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { senha } = req.body;
  const hashedPassword = bcrypt.hashSync(senha, 10);
  try {
    db.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(hashedPassword, id);
    res.json({ success: true });
  } catch (error: any) { res.status(400).json({ error: error.message }); }
});
app.delete('/api/usuarios/:id', authenticateToken, (req, res) => {
  try {
    db.prepare('DELETE FROM usuarios WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (error: any) { res.status(400).json({ error: error.message }); }
});

// --- EMPRESA ---
app.get('/api/empresa', authenticateToken, (req, res) => {
  const empresa = db.prepare('SELECT * FROM empresa LIMIT 1').get() || {};
  res.json(empresa);
});
app.put('/api/empresa', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body).filter(f => f !== 'id');
  if (fields.length === 0) return res.json({ success: true });
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => req.body[f]);
  const existing = db.prepare('SELECT id FROM empresa LIMIT 1').get();
  if (existing) {
    db.prepare(`UPDATE empresa SET ${sets} WHERE id = ?`).run(...values, (existing as any).id);
  } else {
    const cols = fields.join(', ');
    const placeholders = fields.map(() => '?').join(', ');
    db.prepare(`INSERT INTO empresa (${cols}) VALUES (${placeholders})`).run(...values);
  }
  res.json({ success: true });
});

// --- CONFIGURACAO ---
app.get('/api/configuracao', authenticateToken, (req, res) => {
  const configs = db.prepare('SELECT chave, valor FROM configuracao').all() as any[];
  const configObj = configs.reduce((acc, curr) => ({ ...acc, [curr.chave]: JSON.parse(curr.valor) }), {});
  res.json(configObj);
});
app.put('/api/configuracao', authenticateToken, (req, res) => {
  const stmt = db.prepare('INSERT INTO configuracao (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = CURRENT_TIMESTAMP');
  const transaction = db.transaction((data) => {
    for (const key of Object.keys(data)) {
      stmt.run(key, JSON.stringify(data[key]));
    }
  });
  transaction(req.body);
  res.json({ success: true });
});

// --- OBRAS ---
app.get('/api/obras', authenticateToken, (req, res) => {
  res.json(db.prepare('SELECT * FROM obras').all());
});
app.get('/api/obras/:id', authenticateToken, (req, res) => {
  const obra = db.prepare('SELECT * FROM obras WHERE id = ?').get(req.params.id);
  obra ? res.json(obra) : res.status(404).json({ error: 'Not found' });
});
app.post('/api/obras', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => req.body[f]);
  const result = db.prepare(`INSERT INTO obras (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/obras/:id', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body).filter(f => f !== 'id');
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => req.body[f]);
  db.prepare(`UPDATE obras SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/obras/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM obras WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- TAREFAS ---
app.get('/api/tarefas', authenticateToken, (req, res) => {
  const tarefas = db.prepare('SELECT t.*, o.nome as obra_nome, u.nome as responsavel_nome FROM tarefas t LEFT JOIN obras o ON t.obra_id = o.id LEFT JOIN usuarios u ON t.responsavel_id = u.id').all();
  res.json(tarefas.map((t: any) => ({ ...t, anexos: JSON.parse(t.anexos || '[]') })));
});
app.post('/api/tarefas', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO tarefas (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/tarefas/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome; delete data.responsavel_nome;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE tarefas SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/tarefas/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM tarefas WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- EQUIPAMENTOS ---
app.get('/api/equipamentos', authenticateToken, (req, res) => {
  res.json(db.prepare('SELECT e.*, o.nome as obra_nome FROM equipamentos e LEFT JOIN obras o ON e.obra_id = o.id').all());
});
app.post('/api/equipamentos', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => req.body[f]);
  const result = db.prepare(`INSERT INTO equipamentos (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/equipamentos/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome;
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE equipamentos SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/equipamentos/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM equipamentos WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- DIARIOS ---
app.get('/api/diarios', authenticateToken, (req, res) => {
  const diarios = db.prepare('SELECT * FROM diarios').all();
  res.json(diarios.map((d: any) => ({ ...d, efetivo: JSON.parse(d.efetivo || '[]'), equipamentos: JSON.parse(d.equipamentos || '[]'), anexos: JSON.parse(d.anexos || '[]') })));
});
app.get('/api/diarios/obra/:obraId', authenticateToken, (req, res) => {
  const diarios = db.prepare('SELECT * FROM diarios WHERE obra_id = ?').all(req.params.obraId);
  res.json(diarios.map((d: any) => ({ ...d, efetivo: JSON.parse(d.efetivo || '[]'), equipamentos: JSON.parse(d.equipamentos || '[]'), anexos: JSON.parse(d.anexos || '[]') })));
});
app.get('/api/diarios/:id', authenticateToken, (req, res) => {
  const d: any = db.prepare('SELECT * FROM diarios WHERE id = ?').get(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json({ ...d, efetivo: JSON.parse(d.efetivo || '[]'), equipamentos: JSON.parse(d.equipamentos || '[]'), anexos: JSON.parse(d.anexos || '[]') });
});
app.post('/api/diarios', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.efetivo) data.efetivo = JSON.stringify(data.efetivo);
  if (data.equipamentos) data.equipamentos = JSON.stringify(data.equipamentos);
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO diarios (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/diarios/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.efetivo) data.efetivo = JSON.stringify(data.efetivo);
  if (data.equipamentos) data.equipamentos = JSON.stringify(data.equipamentos);
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE diarios SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/diarios/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM diarios WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- FOTOS ---
app.get('/api/fotos', authenticateToken, (req, res) => {
  const fotos = db.prepare('SELECT * FROM relatorios_fotos').all();
  res.json(fotos.map((f: any) => ({ ...f, fotos: JSON.parse(f.fotos || '[]') })));
});
app.get('/api/fotos/obra/:obraId', authenticateToken, (req, res) => {
  const fotos = db.prepare('SELECT * FROM relatorios_fotos WHERE obra_id = ?').all(req.params.obraId);
  res.json(fotos.map((f: any) => ({ ...f, fotos: JSON.parse(f.fotos || '[]') })));
});
app.get('/api/fotos/:id', authenticateToken, (req, res) => {
  const f: any = db.prepare('SELECT * FROM relatorios_fotos WHERE id = ?').get(req.params.id);
  if (!f) return res.status(404).json({ error: 'Not found' });
  res.json({ ...f, fotos: JSON.parse(f.fotos || '[]') });
});
app.post('/api/fotos', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.fotos) data.fotos = JSON.stringify(data.fotos);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO relatorios_fotos (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/fotos/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.fotos) data.fotos = JSON.stringify(data.fotos);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE relatorios_fotos SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/fotos/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM relatorios_fotos WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});
app.delete('/api/fotos/obra/:obraId', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM relatorios_fotos WHERE obra_id = ?').run(req.params.obraId);
  res.json({ success: true });
});

// --- CONTAS BANCARIAS ---
app.get('/api/contas-bancarias', authenticateToken, (req, res) => {
  const contas = db.prepare('SELECT * FROM contas_bancarias').all() as any[];
  const financeiro = db.prepare("SELECT * FROM financeiro WHERE status = 'Pago'").all() as any[];
  const enriched = contas.map(c => {
    const titulosConta = financeiro.filter(f => f.conta_id == c.id);
    const receitas = titulosConta.filter(f => f.tipo === 'receber').reduce((acc, f) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
    const despesas = titulosConta.filter(f => f.tipo === 'pagar').reduce((acc, f) => acc + Number(f.valor_atualizado || f.valor_original || 0), 0);
    return { ...c, saldo_atual: Number(c.saldo_inicial || 0) + receitas - despesas };
  });
  res.json(enriched);
});
app.post('/api/contas-bancarias', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => req.body[f]);
  const result = db.prepare(`INSERT INTO contas_bancarias (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/contas-bancarias/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE contas_bancarias SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/contas-bancarias/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM contas_bancarias WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- FINANCEIRO ---
app.get('/api/financeiro', authenticateToken, (req, res) => {
  const fin = db.prepare('SELECT f.*, o.nome as obra_nome, c.nome as conta_nome FROM financeiro f LEFT JOIN obras o ON f.obra_id = o.id LEFT JOIN contas_bancarias c ON f.conta_id = c.id').all();
  res.json(fin.map((f: any) => ({ ...f, anexos: JSON.parse(f.anexos || '[]') })));
});
app.post('/api/financeiro', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO financeiro (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/financeiro/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id; delete data.obra_nome; delete data.conta_nome;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE financeiro SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/financeiro/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM financeiro WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- PLANILHAS ---
app.get('/api/planilhas/obra/:obraId', authenticateToken, (req, res) => {
  const p: any = db.prepare('SELECT * FROM planilhas WHERE obra_id = ?').get(req.params.obraId);
  res.json(p ? { ...p, itens: JSON.parse(p.itens || '[]') } : { itens: [] });
});
app.post('/api/planilhas/obra/:obraId', authenticateToken, (req, res) => {
  const itens = JSON.stringify(req.body.itens || []);
  const existing = db.prepare('SELECT id FROM planilhas WHERE obra_id = ?').get(req.params.obraId);
  if (existing) {
    db.prepare('UPDATE planilhas SET itens = ? WHERE id = ?').run(itens, (existing as any).id);
    res.json({ id: (existing as any).id });
  } else {
    const result = db.prepare('INSERT INTO planilhas (obra_id, itens) VALUES (?, ?)').run(req.params.obraId, itens);
    res.json({ id: result.lastInsertRowid });
  }
});

// --- MEDICOES ---
app.get('/api/medicoes', authenticateToken, (req, res) => {
  const m = db.prepare('SELECT * FROM medicoes').all();
  res.json(m.map((i: any) => ({ ...i, itens: JSON.parse(i.itens || '[]') })));
});
app.get('/api/medicoes/obra/:obraId', authenticateToken, (req, res) => {
  const m = db.prepare('SELECT * FROM medicoes WHERE obra_id = ?').all(req.params.obraId);
  res.json(m.map((i: any) => ({ ...i, itens: JSON.parse(i.itens || '[]') })));
});
app.get('/api/medicoes/:id', authenticateToken, (req, res) => {
  const m: any = db.prepare('SELECT * FROM medicoes WHERE id = ?').get(req.params.id);
  if (!m) return res.status(404).json({ error: 'Not found' });
  res.json({ ...m, itens: JSON.parse(m.itens || '[]') });
});
app.post('/api/medicoes', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.itens) data.itens = JSON.stringify(data.itens);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO medicoes (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/medicoes/:id', authenticateToken, (req, res) => {
  const data = { ...req.body };
  delete data.id;
  if (data.itens) data.itens = JSON.stringify(data.itens);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE medicoes SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/medicoes/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM medicoes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});
app.delete('/api/medicoes/obra/:obraId', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM medicoes WHERE obra_id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- DOCUMENTOS LISTAS ---
app.get('/api/documentos-listas/obra/:obraId', authenticateToken, (req, res) => {
  res.json(db.prepare('SELECT * FROM documentos_listas WHERE obra_id = ?').all(req.params.obraId));
});
app.post('/api/documentos-listas', authenticateToken, (req, res) => {
  const fields = Object.keys(req.body);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => req.body[f]);
  const result = db.prepare(`INSERT INTO documentos_listas (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/documentos-listas/reorder', authenticateToken, (req, res) => {
  const stmt = db.prepare('UPDATE documentos_listas SET ordem = ? WHERE id = ?');
  const transaction = db.transaction((list) => { for (const item of list) stmt.run(item.ordem, item.id); });
  transaction(req.body.items);
  res.json({ success: true });
});
app.put('/api/documentos-listas/:id', authenticateToken, (req, res) => {
  const data = { ...req.body }; delete data.id;
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE documentos_listas SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/documentos-listas/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM documentos_cards WHERE lista_id = ?').run(req.params.id);
  db.prepare('DELETE FROM documentos_listas WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- DOCUMENTOS CARDS ---
app.get('/api/documentos-cards/obra/:obraId', authenticateToken, (req, res) => {
  const cards = db.prepare('SELECT * FROM documentos_cards WHERE obra_id = ?').all(req.params.obraId);
  res.json(cards.map((c: any) => ({ ...c, anexos: JSON.parse(c.anexos || '[]') })));
});
app.post('/api/documentos-cards', authenticateToken, (req, res) => {
  const data = { ...req.body };
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const cols = fields.join(', ');
  const placeholders = fields.map(() => '?').join(', ');
  const values = fields.map(f => data[f]);
  const result = db.prepare(`INSERT INTO documentos_cards (${cols}) VALUES (${placeholders})`).run(...values);
  res.json({ id: result.lastInsertRowid });
});
app.put('/api/documentos-cards/reorder', authenticateToken, (req, res) => {
  const stmt = db.prepare('UPDATE documentos_cards SET lista_id = ?, ordem = ? WHERE id = ?');
  const transaction = db.transaction((list) => { for (const item of list) stmt.run(item.lista_id, item.ordem, item.id); });
  transaction(req.body.items);
  res.json({ success: true });
});
app.put('/api/documentos-cards/:id', authenticateToken, (req, res) => {
  const data = { ...req.body }; delete data.id;
  if (data.anexos) data.anexos = JSON.stringify(data.anexos);
  const fields = Object.keys(data);
  const sets = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => data[f]);
  db.prepare(`UPDATE documentos_cards SET ${sets} WHERE id = ?`).run(...values, req.params.id);
  res.json({ success: true });
});
app.delete('/api/documentos-cards/:id', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM documentos_cards WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- DASHBOARD ---
app.get('/api/dashboard', authenticateToken, (req, res) => {
  const obrasAtivas = db.prepare("SELECT COUNT(*) as count FROM obras WHERE status = 'Ativa'").get() as any;
  const totalFuncionarios = db.prepare("SELECT COUNT(*) as count FROM usuarios").get() as any;
  res.json({ obrasAtivas: obrasAtivas.count, totalFuncionarios: totalFuncionarios.count, saldoMensal: 0 });
});

app.listen(PORT, () => { console.log(`Server running on http://localhost:${PORT}`); });
