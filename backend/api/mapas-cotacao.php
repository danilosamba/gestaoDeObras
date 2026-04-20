<?php
// backend/api/mapas-cotacao.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class MapaCotacaoModel extends BaseModel {
    protected $table_name = "mapas_cotacao";
    protected $json_fields = ['fornecedores'];

    public function getAllExtended($empresa_id) {
        $query = "SELECT m.*, o.nome as obra_nome, s.titulo as solicitacao_titulo, u.nome as solicitacao_requisitante
                  FROM " . $this->table_name . " m
                  LEFT JOIN obras o ON m.obra_id = o.id
                  LEFT JOIN solicitacoes_materiais s ON m.solicitacao_id = s.id
                  LEFT JOIN usuarios u ON s.requisitante_id = u.id
                  WHERE m.empresa_id = :empresa_id
                  ORDER BY m.id DESC";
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
        $query = "SELECT m.*, o.nome as obra_nome, s.titulo as solicitacao_titulo, u.nome as solicitacao_requisitante
                  FROM " . $this->table_name . " m
                  LEFT JOIN obras o ON m.obra_id = o.id
                  LEFT JOIN solicitacoes_materiais s ON m.solicitacao_id = s.id
                  LEFT JOIN usuarios u ON s.requisitante_id = u.id
                  WHERE m.id = :id AND m.empresa_id = :empresa_id";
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
        return "MC-" . date('Ymd') . "-" . str_pad($next, 3, '0', STR_PAD_LEFT);
    }

    public function syncSolicitacao($id, $empresa_id) {
        $mapa = $this->getById($id, $empresa_id);
        if (!$mapa || empty($mapa['solicitacao_id'])) return;

        $solicitacao_id = $mapa['solicitacao_id'];
        $newStatus = 'Em cotação';
        if ($mapa['status'] === 'Cancelado') $newStatus = 'Cancelado';

        $query = "UPDATE solicitacoes_materiais SET status = :status, motivo_cancelamento = :motivo WHERE id = :id AND empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':status', $newStatus);
        $stmt->bindValue(':motivo', $mapa['motivo_cancelamento'] ?? null);
        $stmt->bindParam(':id', $solicitacao_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
    }
}

$model = new MapaCotacaoModel($db);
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
        if (!isset($data['numero_mapa']) || empty($data['numero_mapa'])) {
            $data['numero_mapa'] = $model->generateNumero($empresa_id);
        }
        try {
            $newId = $model->create($data);
            if ($newId) {
                $model->syncSolicitacao($newId, $empresa_id);
                http_response_code(201);
                echo json_encode(["id" => $newId]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Falha ao criar mapa de cotação"]);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                "error" => "Erro ao criar mapa de cotação",
                "message" => $e->getMessage()
            ]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        try {
            if ($updateId && $model->update($updateId, $data, $empresa_id)) {
                if (isset($data['status'])) {
                    $model->syncSolicitacao($updateId, $empresa_id);
                }
                echo json_encode(["message" => "Mapa de cotação atualizado."]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Falha ao atualizar mapa de cotação"]);
            }
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                "error" => "Erro ao atualizar mapa de cotação",
                "message" => $e->getMessage()
            ]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Mapa de cotação deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao deletar mapa de cotação"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
