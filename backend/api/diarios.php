<?php
// backend/api/diarios.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class DiarioModel extends BaseModel {
    protected $table_name = "diarios";
    protected $json_fields = ['mao_de_obra', 'equipamentos', 'anexos', 'efetivo'];

    public function getByObraId($obra_id, $empresa_id) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE obra_id = :obra_id AND empresa_id = :empresa_id ORDER BY data DESC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':obra_id', $obra_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $rows;
    }
}

$model = new DiarioModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

// Check for obra_id in URL for GET requests (e.g., /api/diarios/obra/123)
$requestUri = $_SERVER['REQUEST_URI'];
if (preg_match('/diarios\/obra\/(\d+)/', $requestUri, $matches)) {
    $obra_id = $matches[1];
    if ($method === 'GET') {
        echo json_encode($model->getByObraId($obra_id, $empresa_id));
        exit;
    }
}

$id = $_GET['id'] ?? null;

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id, $empresa_id));
        } else {
            echo json_encode($model->getAll($empresa_id));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;

        // Verificar se já existe um diário para esta data e obra
        $checkQuery = "SELECT id FROM diarios WHERE obra_id = :obra_id AND data = :data AND empresa_id = :empresa_id";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->bindParam(':obra_id', $data['obra_id']);
        $checkStmt->bindParam(':data', $data['data']);
        $checkStmt->bindParam(':empresa_id', $empresa_id);
        $checkStmt->execute();

        if ($checkStmt->fetch()) {
            http_response_code(409);
            echo json_encode(["error" => "Já existe um diário para esta data."]);
            exit;
        }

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
            echo json_encode(["message" => "Diário atualizado."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Diário deletado."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
