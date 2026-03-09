-- Script de criação do banco de dados Gestão de Obras PRO
-- Este arquivo contém a estrutura de todas as tabelas necessárias para o sistema.

CREATE TABLE IF NOT EXISTS empresa (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  razao_social TEXT,
  nome_fantasia TEXT,
  cnpj TEXT,
  endereco TEXT,
  telefone TEXT,
  email TEXT,
  logo TEXT
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  cpf TEXT UNIQUE NOT NULL,
  funcao TEXT,
  perfil TEXT NOT NULL,
  status TEXT DEFAULT 'PENDENTE',
  senha TEXT NOT NULL,
  data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS obras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  n_contrato TEXT,
  contratante TEXT,
  endereco TEXT,
  cidade TEXT,
  estado TEXT,
  cno TEXT,
  n_art TEXT,
  fiscal TEXT,
  telefone_fiscal TEXT,
  email_fiscal TEXT,
  data_inicio DATE,
  data_termino DATE,
  prazo INTEGER,
  valor REAL,
  logo_orgao TEXT,
  status TEXT DEFAULT 'Ativa'
);

CREATE TABLE IF NOT EXISTS tarefas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  descricao TEXT,
  obra_id INTEGER,
  responsavel_id INTEGER,
  data_limite DATE,
  prioridade TEXT,
  status TEXT DEFAULT 'Pendente',
  FOREIGN KEY (obra_id) REFERENCES obras(id),
  FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS financeiro (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL, -- 'pagar' ou 'receber'
  descricao TEXT NOT NULL,
  pessoa TEXT NOT NULL, -- fornecedor ou pagador
  vencimento DATE NOT NULL,
  valor_original REAL NOT NULL,
  recorrente BOOLEAN DEFAULT 0,
  parcelas INTEGER DEFAULT 1,
  grupo TEXT,
  obra_id INTEGER,
  multa_valor REAL DEFAULT 0,
  multa_tipo TEXT, -- 'fixo' ou '%'
  juros_valor REAL DEFAULT 0,
  juros_periodo TEXT, -- 'dia', 'mes', 'ano'
  status TEXT DEFAULT 'pendente',
  codigo_barras TEXT,
  anexo TEXT,
  FOREIGN KEY (obra_id) REFERENCES obras(id)
);

CREATE TABLE IF NOT EXISTS auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER,
  acao TEXT NOT NULL,
  detalhes TEXT,
  data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Inserir usuário administrador padrão (senha: 142536)
-- INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
-- VALUES ('Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', '$2a$10$w8.b/cR2.pZ.vT.H.E.L.O.u.b.c.d.e.f.g.h.i.j.k.l.m.n.o.p.q.r.s.t.u.v.w.x.y.z');
