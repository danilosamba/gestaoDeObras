<?php
// backend/api/seed.php
require_once __DIR__ . '/../config/database.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    $database = new Database();
    $db = $database->getConnection();

    echo "Corrigindo schema da tabela 'empresa'...\n";

    $sql_schema = "
    ALTER TABLE empresa
    ADD COLUMN IF NOT EXISTS cnae VARCHAR(20) AFTER cnpj,
    ADD COLUMN IF NOT EXISTS responsavel_tecnico VARCHAR(255) AFTER email,
    ADD COLUMN IF NOT EXISTS registro_responsavel_tecnico VARCHAR(100) AFTER responsavel_tecnico,
    ADD COLUMN IF NOT EXISTS tipo_documento VARCHAR(20) AFTER registro_responsavel_tecnico,
    ADD COLUMN IF NOT EXISTS numero_registro VARCHAR(100) AFTER tipo_documento,
    ADD COLUMN IF NOT EXISTS modalidade VARCHAR(50) AFTER data_termino;

    ALTER TABLE empresa MODIFY COLUMN status VARCHAR(50) DEFAULT 'Ativo';
    ";

    $db->exec($sql_schema);
    echo "Schema da tabela 'empresa' atualizado com sucesso.\n";

    echo "Limpando e reiniciando tabela 'planos'...\n";
    $db->exec("SET FOREIGN_KEY_CHECKS = 0;");
    $db->exec("TRUNCATE TABLE planos;");

    $planos = [
        ['Starter', json_encode(['Dashboard', 'Obras', 'Tarefas'])],
        ['Profissional', json_encode(['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Tarefas', 'Equipe', 'Equipamentos', 'Caixa', 'Financeiro'])],
        ['Enterprise', json_encode(['Dashboard', 'Obras', 'Diário de Obra', 'Relatório Fotográfico', 'Medição de Obra', 'Orçamento', 'Compras', 'Estoque', 'Documentos', 'Tarefas', 'Equipe', 'Gestão de Equipe', 'Equipamentos', 'Caixa', 'Financeiro', 'Configurações'])]
    ];

    $stmt = $db->prepare("INSERT INTO planos (nome, modulos) VALUES (?, ?)");
    foreach ($planos as $plano) {
        $stmt->execute($plano);
    }
    echo "Tabela 'planos' populada com sucesso.\n";

    echo "Verificando Empresa Master...\n";
    $stmt = $db->prepare("SELECT id FROM empresa WHERE id = 1");
    $stmt->execute();
    if (!$stmt->fetch()) {
        $db->exec("INSERT INTO empresa (id, razao_social, nome_fantasia, cnpj, status, plano_id, categoria) VALUES (1, 'Empresa Master', 'GestãoPRO Master', '00.000.000/0001-00', 'Ativo', 3, 'Enterprise')");
        echo "Empresa Master criada.\n";
    }

    echo "Verificando Super Admin...\n";
    $stmt = $db->prepare("SELECT id FROM usuarios WHERE email = 'super@admin.com'");
    $stmt->execute();
    if (!$stmt->fetch()) {
        // password is 'super'
        $db->exec("INSERT INTO usuarios (nome, email, senha, perfil, status, empresa_id, acesso_sistema) VALUES ('Super Admin', 'super@admin.com', '$2y$10$mZIZFD1IcLhIsx5VOxG3felqOatHq/GARc6zLH9hHSBV8rw4h3fs.', 'Super Admin', 'ATIVO', NULL, 1)");
        echo "Super Admin criado.\n";
    }

    $db->exec("SET FOREIGN_KEY_CHECKS = 1;");

    echo "\nSemeio concluído com sucesso!";

} catch (Exception $e) {
    http_response_code(500);
    echo "ERRO: " . $e->getMessage();
}
?>
