<?php
// backend/api/diag.php
require_once __DIR__ . '/../config/database.php';

header("Content-Type: application/json; charset=UTF-8");

try {
    $database = new Database();
    $db = $database->getConnection();

    $tables = ['empresa', 'planos', 'usuarios', 'configuracao_acesso_setores', 'configuracao_acesso_individual', 'configuracao_geral'];
    $results = [];

    foreach ($tables as $table) {
        try {
            $stmt = $db->prepare("DESCRIBE $table");
            $stmt->execute();
            $results[$table] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            $results[$table] = "ERRO: " . $e->getMessage();
        }
    }

    echo json_encode([
        "status" => "success",
        "database" => "connected",
        "tables" => $results
    ], JSON_PRETTY_PRINT);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "message" => $e->getMessage()
    ]);
}
?>
