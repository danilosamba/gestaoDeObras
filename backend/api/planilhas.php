<?php
// backend/api/planilhas.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class PlanilhaModel extends BaseModel {
    protected $table_name = "planilhas";
    protected $json_fields = ['itens'];

    public function getByObraId($obra_id, $empresa_id) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE obra_id = :obra_id AND empresa_id = :empresa_id ORDER BY created_at DESC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':obra_id', $obra_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($results as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $results;
    }
}

$model = new PlanilhaModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

$requestUri = $_SERVER['REQUEST_URI'];

// Handle /api/planilhas/obra/{id}
if (preg_match('/planilhas\/obra\/(\d+)/', $requestUri, $matches)) {
    $obra_id = $matches[1];
    if ($method === 'GET') {
        echo json_encode($model->getByObraId($obra_id, $empresa_id));
        return;
    }
    if ($method === 'POST') {
        $data = json_decode(file_get_contents("php://input"), true);
        $data['obra_id'] = $obra_id;
        $data['empresa_id'] = $empresa_id;
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao criar planilha"]);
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
            echo json_encode(["error" => "Erro ao criar planilha"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Planilha atualizada."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao atualizar planilha"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Planilha deletada."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao deletar planilha"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
