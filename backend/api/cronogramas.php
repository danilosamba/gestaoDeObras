<?php
// backend/api/cronogramas.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class CronogramaModel extends BaseModel {
    protected $table_name = "cronogramas";
    protected $json_fields = ['data'];

    public function getByObraId($obra_id, $empresa_id) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE obra_id = :obra_id AND empresa_id = :empresa_id ORDER BY created_at DESC LIMIT 1";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':obra_id', $obra_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $this->decodeJsonFields($row);
    }
}

$model = new CronogramaModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

$requestUri = $_SERVER['REQUEST_URI'];

// Handle /api/cronogramas/obra/{id}
if (preg_match('/cronogramas\/obra\/(\d+)/', $requestUri, $matches)) {
    $obra_id = $matches[1];
    if ($method === 'GET') {
        echo json_encode($model->getByObraId($obra_id, $empresa_id));
        return;
    }
    if ($method === 'POST') {
        $data = json_decode(file_get_contents("php://input"), true);
        $data['obra_id'] = $obra_id;
        $data['empresa_id'] = $empresa_id;
        
        // Check if exists to update or create new
        $existing = $model->getByObraId($obra_id, $empresa_id);
        if ($existing) {
            if ($model->update($existing['id'], $data, $empresa_id)) {
                echo json_encode(["message" => "Cronograma atualizado."]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Erro ao atualizar cronograma"]);
            }
        } else {
            $newId = $model->create($data);
            if ($newId) {
                http_response_code(201);
                echo json_encode(["id" => $newId]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Erro ao criar cronograma"]);
            }
        }
        return;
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
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao criar cronograma"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Cronograma atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao atualizar cronograma"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Cronograma deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao deletar cronograma"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
