<?php
// backend/api/configuracoes.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

// Determine which table to use based on the route
$requestUri = $_SERVER['REQUEST_URI'];
$table = "";
if (strpos($requestUri, 'configuracao-acesso-setores') !== false) {
    $table = "configuracao_acesso_setores";
} elseif (strpos($requestUri, 'configuracao-acesso-individual') !== false) {
    $table = "configuracao_acesso_individual";
} elseif (strpos($requestUri, 'configuracao') !== false) {
    $table = "configuracao_geral";
}

if (!$table || !$empresa_id) {
    http_response_code(400);
    echo json_encode(["error" => "Requisição inválida ou empresa não identificada."]);
    exit;
}

switch ($method) {
    case 'GET':
        $stmt = $db->prepare("SELECT dados FROM $table WHERE empresa_id = ?");
        $stmt->execute([$empresa_id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row) {
            echo $row['dados']; // Já está em JSON no banco
        } else {
            echo json_encode(new stdClass()); // Retorna objeto vazio
        }
        break;

    case 'PUT':
        $data = file_get_contents("php://input");
        // Verifica se já existe
        $stmtCheck = $db->prepare("SELECT 1 FROM $table WHERE empresa_id = ?");
        $stmtCheck->execute([$empresa_id]);
        if ($stmtCheck->fetch()) {
            $stmt = $db->prepare("UPDATE $table SET dados = ? WHERE empresa_id = ?");
            $success = $stmt->execute([$data, $empresa_id]);
        } else {
            $stmt = $db->prepare("INSERT INTO $table (empresa_id, dados) VALUES (?, ?)");
            $success = $stmt->execute([$empresa_id, $data]);
        }

        if ($success) {
            echo json_encode(["message" => "Configurações atualizadas."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao atualizar configurações."]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
