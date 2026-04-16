-- Migração para tabelas de configuração de acesso
-- Migração para tabelas de configuração de acesso e ajustes na tabela empresa

-- Adicionar campos faltantes na tabela empresa para compatibilidade com o frontend
ALTER TABLE empresa
ADD COLUMN IF NOT EXISTS cnae VARCHAR(20) AFTER cnpj,
ADD COLUMN IF NOT EXISTS responsavel_tecnico VARCHAR(255) AFTER email,
ADD COLUMN IF NOT EXISTS registro_responsavel_tecnico VARCHAR(100) AFTER responsavel_tecnico,
ADD COLUMN IF NOT EXISTS tipo_documento VARCHAR(20) AFTER registro_responsavel_tecnico,
ADD COLUMN IF NOT EXISTS numero_registro VARCHAR(100) AFTER tipo_documento,
ADD COLUMN IF NOT EXISTS modalidade VARCHAR(50) AFTER data_termino;

-- Ajustar ENUM de status na empresa se necessário
ALTER TABLE empresa MODIFY COLUMN status VARCHAR(50) DEFAULT 'Ativo';

CREATE TABLE IF NOT EXISTS configuracao_acesso_setores (
    empresa_id INT PRIMARY KEY,
    dados JSON NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS configuracao_acesso_individual (
    empresa_id INT PRIMARY KEY,
    dados JSON NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);

-- Tabela genérica para outras configurações da empresa
CREATE TABLE IF NOT EXISTS configuracao_geral (
    empresa_id INT PRIMARY KEY,
    dados JSON NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
);
