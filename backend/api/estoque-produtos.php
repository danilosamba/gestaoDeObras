<?php
// backend/api/estoque-produtos.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';
require_once __DIR__ . '/auth-helper.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class EstoqueProdutoModel extends BaseModel {
    protected $table_name = "estoque_produtos";
}

$model = new EstoqueProdutoModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];
$estoque_id = $_GET['estoque_id'] ?? null;

// Get obra_id from estoque
if ($id) {
    $existing = $model->getById($id, $empresa_id);
    if ($existing) $estoque_id = $existing['estoque_id'];
}

$obra_id = null;
if ($estoque_id) {
    $stmt = $db->prepare("SELECT obra_id FROM estoques WHERE id = ? AND empresa_id = ?");
    $stmt->execute([$estoque_id, $empresa_id]);
    $estoque = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($estoque) $obra_id = $estoque['obra_id'];
}

if (!checkStockPermission($db, $userData, $method, $obra_id)) {
    http_response_code(403);
    echo json_encode(["error" => "Você não tem permissão para esta ação no módulo de estoque."]);
    exit;
}

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id, $empresa_id));
        } else if ($estoque_id) {
            $query = "SELECT * FROM estoque_produtos WHERE estoque_id = :estoque_id AND empresa_id = :empresa_id ORDER BY nome ASC";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':estoque_id', $estoque_id);
            $stmt->bindParam(':empresa_id', $empresa_id);
            $stmt->execute();
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        } else {
            echo json_encode($model->getAll($empresa_id, "nome ASC"));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Produto atualizado."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Produto deletado."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
