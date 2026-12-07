<?php
// backend/api/financeiro.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class FinanceiroModel extends BaseModel {
    protected $table_name = "financeiro";
    protected $json_fields = ["anexos"];

    public function getAll($empresa_id = null, $order = "f.id DESC") {
        $query = "SELECT f.*, o.nome as obra_nome 
                  FROM " . $this->table_name . " f 
                  LEFT JOIN obras o ON f.obra_id = o.id";

        if ($empresa_id !== null) {
            $query .= " WHERE f.empresa_id = :empresa_id";
        }

        $query .= " ORDER BY " . $order;
        $stmt = $this->db->prepare($query);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($rows as &$row) {
            $row = $this->decodeJsonFields($row);
        }

        return $rows;
    }

    public function getById($id, $empresa_id = null) {
        $query = "SELECT f.*, o.nome as obra_nome 
                  FROM " . $this->table_name . " f 
                  LEFT JOIN obras o ON f.obra_id = o.id 
                  WHERE f.id = :id";

        if ($empresa_id !== null) {
            $query .= " AND f.empresa_id = :empresa_id";
        }

        $query .= " LIMIT 0,1";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $this->decodeJsonFields($row);
    }
}

$model = new FinanceiroModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];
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
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Registro financeiro atualizado."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Registro financeiro deletado."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
