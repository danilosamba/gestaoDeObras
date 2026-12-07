<?php
// backend/api/solicitacoes-materiais.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class SolicitacaoMaterialModel extends BaseModel {
    protected $table_name = "solicitacoes_materiais";
    protected $json_fields = ['itens'];

    public function getAllExtended($empresa_id) {
        $query = "SELECT s.*, o.nome as obra_nome, u.nome as requisitante_nome 
                  FROM " . $this->table_name . " s
                  LEFT JOIN obras o ON s.obra_id = o.id
                  LEFT JOIN usuarios u ON s.requisitante_id = u.id
                  WHERE s.empresa_id = :empresa_id
                  ORDER BY s.id DESC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($results as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $results;
    }

    public function generateNumero($empresa_id) {
        $query = "SELECT COUNT(*) as total FROM " . $this->table_name . " WHERE empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $next = ($row['total'] ?? 0) + 1;
        return date('Ymd') . str_pad($next, 4, '0', STR_PAD_LEFT);
    }
}

$model = new SolicitacaoMaterialModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id, $empresa_id));
        } else {
            echo json_encode($model->getAllExtended($empresa_id));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        if (!isset($data['numero']) || empty($data['numero'])) {
            $data['numero'] = $model->generateNumero($empresa_id);
        }
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao criar solicitação"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Solicitação atualizada."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao atualizar solicitação"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Solicitação deletada."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao deletar solicitação"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
