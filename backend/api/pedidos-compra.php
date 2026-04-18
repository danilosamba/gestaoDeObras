<?php
// backend/api/pedidos-compra.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class PedidoCompraModel extends BaseModel {
    protected $table_name = "pedidos_compra";
    protected $json_fields = ['itens'];

    public function getAllExtended($empresa_id) {
        $query = "SELECT p.*, f.nome as fornecedor_nome, o.nome as obra_nome
                  FROM " . $this->table_name . " p
                  LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
                  LEFT JOIN obras o ON p.obra_id = o.id
                  WHERE p.empresa_id = :empresa_id
                  ORDER BY p.id DESC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($results as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $results;
    }

    public function getByIdExtended($id, $empresa_id) {
        $query = "SELECT p.*, f.nome as fornecedor_nome, f.email as fornecedor_email, f.telefone as fornecedor_telefone, o.nome as obra_nome
                  FROM " . $this->table_name . " p
                  LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
                  LEFT JOIN obras o ON p.obra_id = o.id
                  WHERE p.id = :id AND p.empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $this->decodeJsonFields($row);
    }

    public function generateNumero($empresa_id) {
        $query = "SELECT COUNT(*) as total FROM " . $this->table_name . " WHERE empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $next = ($row['total'] ?? 0) + 1;
        return "PC-" . date('Ymd') . "-" . str_pad($next, 3, '0', STR_PAD_LEFT);
    }
}

$model = new PedidoCompraModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getByIdExtended($id, $empresa_id));
        } else {
            echo json_encode($model->getAllExtended($empresa_id));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        if (!isset($data['numero_pedido']) || empty($data['numero_pedido'])) {
            $data['numero_pedido'] = $model->generateNumero($empresa_id);
        }
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao criar pedido de compra"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Pedido de compra atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao atualizar pedido de compra"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Pedido de compra deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao deletar pedido de compra"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
