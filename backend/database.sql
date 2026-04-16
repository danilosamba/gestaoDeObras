-- Criar banco de dados se não existir
-- CREATE DATABASE IF NOT EXISTS inoves66_adgestaopro;
-- USE inoves66_adgestaopro;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    nivel_acesso ENUM('admin', 'usuario') DEFAULT 'usuario',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS logs_acesso (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    data_acesso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- Senhas criadas com password_hash() do PHP
-- A senha 'super' do admin fixo
-- A senha 'teste' do usuário
INSERT INTO usuarios (nome, email, senha, nivel_acesso) VALUES
('Super Admin', 'super@admin.com', '$2y$10$w8.hC72Wd0B3S/b.M7L99u6I454x89nF3rI1619wD8/8iFf5d6fR.', 'admin'),
('Usuário de Teste', 'teste@teste.com', '$2y$10$S9W5S1WzP0/gY.Z0/pY4p.h7GZ4oPjK2u.J5iO6/W/x/sP6n3p5P2', 'usuario');
