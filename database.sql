-- Comprehensive MySQL Database Schema for Gestão de Obras PRO
-- This script resets the database by dropping and recreating all tables.

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS logs_acesso;
DROP TABLE IF EXISTS mensagens_ticket;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS estoque_expedicoes;
DROP TABLE IF EXISTS estoque_movimentacoes;
DROP TABLE IF EXISTS estoque_produtos;
DROP TABLE IF EXISTS estoques;
DROP TABLE IF EXISTS solicitacoes_materiais;
DROP TABLE IF EXISTS pedidos_compra;
DROP TABLE IF EXISTS mapas_cotacao;
DROP TABLE IF EXISTS fornecedores;
DROP TABLE IF EXISTS documentos_cards;
DROP TABLE IF EXISTS documentos_listas;
DROP TABLE IF EXISTS medicoes;
DROP TABLE IF EXISTS orcamentos;
DROP TABLE IF EXISTS cronogramas;
DROP TABLE IF EXISTS planilhas;
DROP TABLE IF EXISTS financeiro;
DROP TABLE IF EXISTS categorias_financeiras;
DROP TABLE IF EXISTS contas_bancarias;
DROP TABLE IF EXISTS relatorios_fotos;
DROP TABLE IF EXISTS diarios;
DROP TABLE IF EXISTS equipamentos;
DROP TABLE IF EXISTS tarefas;
DROP TABLE IF EXISTS obras;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS configuracao_acesso_setores;
DROP TABLE IF EXISTS configuracao_acesso_individual;
DROP TABLE IF EXISTS configuracao_geral;
DROP TABLE IF EXISTS empresa;
DROP TABLE IF EXISTS planos;

SET FOREIGN_KEY_CHECKS = 1;

-- Planos
CREATE TABLE planos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    modulos LONGTEXT, -- JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Empresa
CREATE TABLE empresa (
    id INT AUTO_INCREMENT PRIMARY KEY,
    razao_social VARCHAR(255),
    nome_fantasia VARCHAR(255),
    cnpj VARCHAR(20),
    cnae VARCHAR(20),
    endereco TEXT,
    telefone VARCHAR(20),
    email VARCHAR(100),
    responsavel_tecnico VARCHAR(255),
    registro_responsavel_tecnico VARCHAR(100),
    tipo_documento VARCHAR(20),
    numero_registro VARCHAR(100),
    logo LONGTEXT,
    plano_id INT,
    categoria VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Ativo',
    data_inicio DATE,
    data_termino DATE,
    modalidade VARCHAR(50),
    modulos_personalizados LONGTEXT, -- JSON
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (plano_id) REFERENCES planos(id) ON DELETE SET NULL
);

-- Obras
CREATE TABLE obras (
    id INT AUTO_INCREMENT PRIMARY KEY,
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
    valor DECIMAL(15,2),
    quantidade_obra DECIMAL(15,2),
    unidade_medida VARCHAR(50),
    logo_orgao LONGTEXT,
    anexo_art LONGTEXT,
    objeto_contrato TEXT,
    status VARCHAR(50) DEFAULT 'Ativa',
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Usuarios
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    cpf VARCHAR(20) UNIQUE,
    funcao VARCHAR(100),
    setor VARCHAR(100),
    telefone VARCHAR(20),
    data_admissao DATE,
    perfil VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDENTE',
    senha VARCHAR(255) NOT NULL,
    empresa_id INT,
    obra_id INT,
    acesso_sistema BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE SET NULL
);

-- Tarefas
CREATE TABLE tarefas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    obra_id INT,
    responsavel_id INT,
    data_limite DATE,
    prioridade VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Pendente',
    lido_pelo_responsavel TINYINT(1) DEFAULT 0,
    banner LONGTEXT,
    anexos LONGTEXT, -- JSON
    criado_por INT,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (responsavel_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (criado_por) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Equipamentos
CREATE TABLE equipamentos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    tipo VARCHAR(100),
    patrimonio VARCHAR(100),
    obra_id INT,
    responsavel_id INT,
    status VARCHAR(50) DEFAULT 'Disponível',
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (responsavel_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Diarios
CREATE TABLE diarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    data DATE NOT NULL,
    condicao_climatica VARCHAR(100),
    clima_manha VARCHAR(50),
    clima_tarde VARCHAR(50),
    condicao_area LONGTEXT,
    efetivo LONGTEXT, -- JSON
    mao_de_obra LONGTEXT, -- JSON
    atividades LONGTEXT,
    descricao_servicos LONGTEXT,
    entrega_materiais LONGTEXT,
    ocorrencias LONGTEXT,
    observacoes_fiscalizacao LONGTEXT,
    equipamentos LONGTEXT, -- JSON
    anexos LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Relatorios Fotos
CREATE TABLE relatorios_fotos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    data DATE NOT NULL,
    n_medicao VARCHAR(50),
    observacao_geral TEXT,
    fotos LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Contas Bancarias
CREATE TABLE contas_bancarias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    banco VARCHAR(100),
    agencia VARCHAR(20),
    conta VARCHAR(20),
    saldo_inicial DECIMAL(15,2) DEFAULT 0,
    saldo_atual DECIMAL(15,2) DEFAULT 0,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Categorias Financeiras
CREATE TABLE categorias_financeiras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    tipo ENUM('receita', 'despesa') NOT NULL,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Financeiro
CREATE TABLE financeiro (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('pagar', 'receber') NOT NULL,
    descricao VARCHAR(255) NOT NULL,
    pessoa VARCHAR(255) NOT NULL,
    vencimento DATE NOT NULL,
    valor_original DECIMAL(15,2) NOT NULL,
    valor_atualizado DECIMAL(15,2),
    recorrente BOOLEAN DEFAULT FALSE,
    parcelas INT DEFAULT 1,
    grupo VARCHAR(100),
    obra_id INT,
    conta_id INT,
    categoria_id INT,
    pedido_compra_id INT,
    multa_valor DECIMAL(15,2) DEFAULT 0,
    multa_tipo VARCHAR(20),
    juros_valor DECIMAL(15,2) DEFAULT 0,
    juros_periodo VARCHAR(50),
    status VARCHAR(50) DEFAULT 'pendente',
    codigo_barras VARCHAR(255),
    anexos LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (conta_id) REFERENCES contas_bancarias(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Planilhas
CREATE TABLE planilhas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    itens LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Cronogramas
CREATE TABLE cronogramas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    periodo_dias INT,
    num_parcelas INT,
    data LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Orçamentos
CREATE TABLE orcamentos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    parametros LONGTEXT, -- JSON
    itens LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Medicoes
CREATE TABLE medicoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    numero VARCHAR(50) NOT NULL,
    data_inicio DATE,
    data_fim DATE,
    status VARCHAR(50) DEFAULT 'Em Andamento',
    itens LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Documentos Listas
CREATE TABLE documentos_listas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    ordem INT DEFAULT 0,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Documentos Cards
CREATE TABLE documentos_cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lista_id INT NOT NULL,
    obra_id INT NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    observacoes TEXT,
    ordem INT DEFAULT 0,
    anexos LONGTEXT, -- JSON
    possui_validade BOOLEAN DEFAULT FALSE,
    data_validade DATE,
    tags LONGTEXT, -- JSON
    comentarios LONGTEXT, -- JSON
    checklist LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lista_id) REFERENCES documentos_listas(id) ON DELETE CASCADE,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Fornecedores
CREATE TABLE fornecedores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    telefone VARCHAR(20),
    email VARCHAR(100),
    endereco TEXT,
    uf VARCHAR(2),
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Mapas Cotacao
CREATE TABLE mapas_cotacao (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_mapa VARCHAR(50) NOT NULL,
    titulo VARCHAR(255),
    responsavel VARCHAR(255),
    centro_custo VARCHAR(100),
    data_cotacao DATE,
    dias_medios INT DEFAULT 30,
    primeira_parcela INT DEFAULT 30,
    calc_in_percentage BOOLEAN DEFAULT TRUE,
    consider_taxes BOOLEAN DEFAULT TRUE,
    is_manual_ranking BOOLEAN DEFAULT FALSE,
    solicitacao_id INT,
    obra_id INT,
    status VARCHAR(50) DEFAULT 'Pendente',
    motivo_cancelamento TEXT,
    fornecedores LONGTEXT, -- JSON
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Pedidos Compra
CREATE TABLE pedidos_compra (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_pedido VARCHAR(50) NOT NULL,
    fornecedor_id INT,
    obra_id INT,
    solicitacao_id INT,
    centro_custo VARCHAR(100),
    data_cotacao DATE,
    dias_medios INT,
    primeira_parcela INT,
    prazo_entrega INT,
    prazo_pagamento INT,
    frete DECIMAL(15,2) DEFAULT 0,
    caixa_id INT,
    categoria VARCHAR(100),
    data_pedido DATETIME DEFAULT CURRENT_TIMESTAMP,
    valor_total DECIMAL(15,2),
    status VARCHAR(50) DEFAULT 'Pendente',
    motivo_cancelamento TEXT,
    itens LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id) ON DELETE SET NULL,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Solicitacoes Materiais
CREATE TABLE solicitacoes_materiais (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero VARCHAR(50) NOT NULL,
    titulo VARCHAR(255),
    obra_id INT,
    requisitante_id INT,
    data_solicitacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'Pendente',
    motivo_cancelamento TEXT,
    itens LONGTEXT, -- JSON
    observacao TEXT,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (requisitante_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Estoques
CREATE TABLE estoques (
    id INT AUTO_INCREMENT PRIMARY KEY,
    obra_id INT, -- NULL for "Sede"
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Estoque Produtos
CREATE TABLE estoque_produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estoque_id INT NOT NULL,
    codigo VARCHAR(50),
    nome VARCHAR(255) NOT NULL,
    unidade_medida VARCHAR(20),
    estoque_atual DECIMAL(15,2) DEFAULT 0,
    estoque_minimo DECIMAL(15,2) DEFAULT 0,
    custo_unitario DECIMAL(15,2) DEFAULT 0,
    empresa_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Estoque Movimentacoes
CREATE TABLE estoque_movimentacoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    estoque_id INT NOT NULL,
    produto_id INT NOT NULL,
    tipo ENUM('entrada', 'saida', 'ajuste') NOT NULL,
    subtipo VARCHAR(50),
    quantidade DECIMAL(15,2) NOT NULL,
    motivo TEXT,
    usuario_id INT,
    data_movimentacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    expedicao_id VARCHAR(50),
    empresa_id INT NOT NULL,
    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
    FOREIGN KEY (produto_id) REFERENCES estoque_produtos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Estoque Expedicoes
CREATE TABLE estoque_expedicoes (
    id VARCHAR(50) PRIMARY KEY,
    estoque_id INT NOT NULL,
    requisitante_id INT,
    expedidor_id INT,
    data_expedicao DATETIME DEFAULT CURRENT_TIMESTAMP,
    itens LONGTEXT, -- JSON
    empresa_id INT NOT NULL,
    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
    FOREIGN KEY (requisitante_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (expedidor_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Tickets Support
CREATE TABLE tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(20) NOT NULL,
    topico VARCHAR(100),
    titulo VARCHAR(255) NOT NULL,
    descricao TEXT,
    status VARCHAR(50) DEFAULT 'Em análise',
    prioridade VARCHAR(50),
    empresa_id INT,
    empresa_nome VARCHAR(255),
    usuario_id INT,
    usuario_nome VARCHAR(255),
    lido_pelo_usuario BOOLEAN DEFAULT TRUE,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Mensagens Support
CREATE TABLE mensagens_ticket (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_id INT NOT NULL,
    remetente_id INT,
    remetente_nome VARCHAR(100),
    remetente_tipo ENUM('Suporte', 'Usuario') NOT NULL,
    mensagem TEXT NOT NULL,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
);

-- Logs Acesso
CREATE TABLE logs_acesso (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    data_acesso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Configuração de Acesso
CREATE TABLE configuracao_acesso_setores (
    empresa_id INT PRIMARY KEY,
    dados LONGTEXT NOT NULL, -- JSON
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

CREATE TABLE configuracao_acesso_individual (
    empresa_id INT PRIMARY KEY,
    dados LONGTEXT NOT NULL, -- JSON
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

CREATE TABLE configuracao_geral (
    empresa_id INT PRIMARY KEY,
    dados LONGTEXT NOT NULL, -- JSON
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Initial Data
INSERT INTO planos (nome, modulos) VALUES
('Starter', '["Dashboard", "Obras", "Tarefas"]'),
('Profissional', '["Dashboard", "Obras", "Diário de Obra", "Relatório Fotográfico", "Tarefas", "Equipe", "Equipamentos", "Caixa", "Financeiro"]'),
('Enterprise', '["Dashboard", "Obras", "Diário de Obra", "Relatório Fotográfico", "Medição de Obra", "Orçamento", "Compras", "Estoque", "Documentos", "Tarefas", "Equipe", "Gestão de Equipe", "Equipamentos", "Caixa", "Financeiro", "Configurações"]');

INSERT INTO empresa (razao_social, nome_fantasia, cnpj, status, plano_id, categoria) VALUES
('Empresa Master', 'GestãoPRO Master', '00.000.000/0001-00', 'Ativo', 3, 'Enterprise');

-- default password: 'super'
-- fallback password: '142536' -> $2y$10$w8.b/cR2.pZ.vT.H.E.L.O.u.b.c.d.e.f.g.h.i.j.k.l.m.n.o.p.q.r.s.t.u.v.w.x.y.z
INSERT INTO usuarios (nome, email, senha, perfil, status, empresa_id) VALUES
('Super Admin', 'super@admin.com', '$2y$10$mZIZFD1IcLhIsx5VOxG3felqOatHq/GARc6zLH9hHSBV8rw4h3fs.', 'Super Admin', 'ATIVO', NULL),
('Admin Teste', 'admin@gestaopro.com', '$2y$10$mZIZFD1IcLhIsx5VOxG3felqOatHq/GARc6zLH9hHSBV8rw4h3fs.', 'Administrador do Sistema', 'ATIVO', 1);
