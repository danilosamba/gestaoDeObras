-- SQL para inserir usuários de teste no banco de dados
-- Senha para super@admin.com: super
-- Senha para teste@gestaopro.com: 123456

-- Certifique-se de que a tabela usuarios existe antes de rodar este script
-- Você pode rodar estes comandos no seu gerenciador de banco de dados (phpMyAdmin, etc)

INSERT INTO usuarios (nome, email, senha, perfil, status)
VALUES ('Super Admin', 'super@admin.com', '$2y$10$0MPT8Wzpme3df14ufuz/BOpVJAT88bChDq9IoLD.vmbjuEu5PHkXy', 'Super Admin', 'ATIVO')
ON DUPLICATE KEY UPDATE senha = VALUES(senha), perfil = VALUES(perfil), status = VALUES(status);

INSERT INTO usuarios (nome, email, senha, perfil, status)
VALUES ('Usuário de Teste', 'teste@gestaopro.com', '$2y$10$NywzOr2HFB33lc5si4QD1OR1y8CioE0L.r9J8NezVQwvB/b6aqwLK', 'Colaborador', 'ATIVO')
ON DUPLICATE KEY UPDATE senha = VALUES(senha), perfil = VALUES(perfil), status = VALUES(status);
