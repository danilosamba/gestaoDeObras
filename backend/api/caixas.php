<?php
// backend/api/caixas.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

// In the database.sql, 'caixas' wasn't explicitly a table, it was using 'contas_bancarias' or similar.
// But some frontend parts fetch from /api/caixas.
// I'll reuse 'contas_bancarias' table for this endpoint.

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class CaixaModel extends BaseModel {
    protected $table_name = "contas_bancarias";
}

$model = new CaixaModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

switch ($method) {
    case 'GET':
        echo json_encode($model->getAll($empresa_id));
        break;
    default:
        http_response_code(405);
        break;
}
?>
