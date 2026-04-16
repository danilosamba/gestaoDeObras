-- Script de criação do banco de dados Gestão de Obras PRO (MySQL)

-- Empresa
CREATE TABLE IF NOT EXISTS empresa (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  razao_social VARCHAR(255),
  nome_fantasia VARCHAR(255),
  cnpj VARCHAR(20),
  endereco TEXT,
  telefone VARCHAR(20),
  email VARCHAR(100),
  logo TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  cpf VARCHAR(20) UNIQUE NOT NULL,
  funcao VARCHAR(100),
  setor VARCHAR(100),
  perfil VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDENTE',
  senha VARCHAR(255) NOT NULL,
  acesso_sistema BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Logs de Acesso
CREATE TABLE IF NOT EXISTS logs_acesso (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    data_acesso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Obras
CREATE TABLE IF NOT EXISTS obras (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  n_contrato VARCHAR(50),
  contratante VARCHAR(255),
  endereco TEXT,
  cidade VARCHAR(100),
  estado VARCHAR(50),
  cno VARCHAR(50),
  n_art VARCHAR(50),
  fiscal VARCHAR(100),
  telefone_fiscal VARCHAR(20),
  email_fiscal VARCHAR(100),
  data_inicio DATE,
  data_termino DATE,
  prazo INTEGER,
  valor NUMERIC(15,2),
  logo_orgao TEXT,
  objeto_contrato TEXT,
  status VARCHAR(50) DEFAULT 'Ativa',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tarefas
CREATE TABLE IF NOT EXISTS tarefas (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  obra_id BIGINT,
  responsavel_id BIGINT,
  data_limite DATE,
  prioridade VARCHAR(50),
  status VARCHAR(50) DEFAULT 'Pendente',
  banner TEXT,
  anexos JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Equipamentos
CREATE TABLE IF NOT EXISTS equipamentos (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  tipo VARCHAR(100),
  patrimonio VARCHAR(100),
  obra_id BIGINT,
  responsavel_id BIGINT,
  status VARCHAR(50) DEFAULT 'Disponível',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Diarios
CREATE TABLE IF NOT EXISTS diarios (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  obra_id BIGINT,
  data DATE NOT NULL,
  clima_manha VARCHAR(50),
  clima_tarde VARCHAR(50),
  condicao_area VARCHAR(100),
  efetivo JSON,
  equipamentos JSON,
  atividades TEXT,
  ocorrencias TEXT,
  anexos JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Relatorios Fotos
CREATE TABLE IF NOT EXISTS relatorios_fotos (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  obra_id BIGINT,
  data DATE NOT NULL,
  n_medicao VARCHAR(50),
  observacao_geral TEXT,
  fotos JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Contas Bancarias
CREATE TABLE IF NOT EXISTS contas_bancarias (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  banco VARCHAR(100),
  agencia VARCHAR(20),
  conta VARCHAR(20),
  saldo_inicial NUMERIC(15,2) DEFAULT 0,
  saldo_atual NUMERIC(15,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Financeiro
CREATE TABLE IF NOT EXISTS financeiro (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  tipo VARCHAR(20) NOT NULL,
  descricao VARCHAR(255) NOT NULL,
  pessoa VARCHAR(255) NOT NULL,
  vencimento DATE NOT NULL,
  valor_original NUMERIC(15,2) NOT NULL,
  recorrente BOOLEAN DEFAULT FALSE,
  parcelas INTEGER DEFAULT 1,
  grupo VARCHAR(100),
  obra_id BIGINT,
  conta_id BIGINT,
  categoria VARCHAR(100),
  multa_valor NUMERIC(15,2) DEFAULT 0,
  multa_tipo VARCHAR(20),
  juros_valor NUMERIC(15,2) DEFAULT 0,
  juros_periodo VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pendente',
  codigo_barras VARCHAR(100),
  anexos JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
  FOREIGN KEY (conta_id) REFERENCES contas_bancarias(id) ON DELETE SET NULL
);

-- Planilhas
CREATE TABLE IF NOT EXISTS planilhas (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  obra_id BIGINT,
  itens JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Medicoes
CREATE TABLE IF NOT EXISTS medicoes (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  obra_id BIGINT,
  numero VARCHAR(50) NOT NULL,
  data_inicio DATE,
  data_fim DATE,
  status VARCHAR(50) DEFAULT 'Em Andamento',
  itens JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Documentos Listas
CREATE TABLE IF NOT EXISTS documentos_listas (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  obra_id BIGINT,
  titulo VARCHAR(255) NOT NULL,
  ordem INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Documentos Cards
CREATE TABLE IF NOT EXISTS documentos_cards (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  lista_id BIGINT,
  obra_id BIGINT,
  titulo VARCHAR(255) NOT NULL,
  descricao TEXT,
  ordem INTEGER DEFAULT 0,
  anexos JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lista_id) REFERENCES documentos_listas(id) ON DELETE CASCADE,
  FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE
);

-- Inserir usuários padrão
-- Senha do super@admin.com: super
INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
VALUES
('Super Admin', 'super@admin.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', '$2y$10$mosoFMyJ96u.ECzo.QQaFuhyE7TNEtuhsK6tRZBj.Ads/.cn1Vphm'),
('Usuário de Teste', 'teste@teste.com', '111.111.111-11', 'Técnico', 'Usuário', 'ATIVO', '$2y$10$S9W5S1WzP0/gY.Z0/pY4p.h7GZ4oPjK2u.J5iO6/W/x/sP6n3p5P2');
