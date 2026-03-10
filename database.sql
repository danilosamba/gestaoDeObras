-- Script de criação do banco de dados Gestão de Obras PRO
-- Este arquivo contém a estrutura de todas as tabelas necessárias para o sistema.

CREATE TABLE IF NOT EXISTS empresa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  razao_social VARCHAR(255),
  nome_fantasia VARCHAR(255),
  cnpj VARCHAR(20),
  endereco VARCHAR(255),
  telefone VARCHAR(20),
  email VARCHAR(255),
  logo TEXT
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  cpf VARCHAR(20) UNIQUE NOT NULL,
  funcao VARCHAR(100),
  setor VARCHAR(50),
  perfil VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDENTE',
  senha VARCHAR(255) NOT NULL,
  acesso_sistema BOOLEAN DEFAULT 1,
  data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS obras (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  n_contrato VARCHAR(100),
  contratante VARCHAR(255),
  endereco VARCHAR(255),
  cidade VARCHAR(100),
  estado VARCHAR(2),
  cno VARCHAR(50),
  n_art VARCHAR(50),
  fiscal VARCHAR(255),
  telefone_fiscal VARCHAR(20),
  email_fiscal VARCHAR(255),
  data_inicio DATE,
  data_termino DATE,
  prazo INT,
  valor DECIMAL(15,2),
  logo_orgao TEXT,
  status VARCHAR(50) DEFAULT 'Ativa'
);

CREATE TABLE IF NOT EXISTS tarefas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  obra_id INT,
  responsavel_id INT,
  data_limite DATE,
  prioridade VARCHAR(20),
  status VARCHAR(50) DEFAULT 'Pendente',
  FOREIGN KEY (obra_id) REFERENCES obras(id),
  FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS financeiro (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo VARCHAR(20) NOT NULL, -- 'pagar' ou 'receber'
  descricao VARCHAR(255) NOT NULL,
  pessoa VARCHAR(255) NOT NULL, -- fornecedor ou pagador
  vencimento DATE NOT NULL,
  valor_original DECIMAL(15,2) NOT NULL,
  recorrente BOOLEAN DEFAULT 0,
  parcelas INT DEFAULT 1,
  grupo VARCHAR(100),
  obra_id INT,
  multa_valor DECIMAL(15,2) DEFAULT 0,
  multa_tipo VARCHAR(20), -- 'fixo' ou '%'
  juros_valor DECIMAL(15,2) DEFAULT 0,
  juros_periodo VARCHAR(20), -- 'dia', 'mes', 'ano'
  status VARCHAR(50) DEFAULT 'pendente',
  codigo_barras VARCHAR(255),
  anexo TEXT,
  FOREIGN KEY (obra_id) REFERENCES obras(id)
);

CREATE TABLE IF NOT EXISTS auditoria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT,
  acao VARCHAR(255) NOT NULL,
  detalhes TEXT,
  data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- Inserir usuário administrador padrão (senha: 142536)
-- INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
-- VALUES ('Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', '$2a$10$w8.b/cR2.pZ.vT.H.E.L.O.u.b.c.d.e.f.g.h.i.j.k.l.m.n.o.p.q.r.s.t.u.v.w.x.y.z');
