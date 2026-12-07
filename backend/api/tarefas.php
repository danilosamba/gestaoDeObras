<?php
// backend/api/tarefas.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class TarefaModel extends BaseModel {
    protected $table_name = "tarefas";

    public function getAll($empresa_id = null, $order = "t.id DESC") {
        $query = "SELECT t.*, u.nome as responsavel_nome, c.nome as criador_nome, o.nome as obra_nome
                 FROM " . $this->table_name . " t
                 LEFT JOIN usuarios u ON t.responsavel_id = u.id
                 LEFT JOIN usuarios c ON t.criado_por = c.id
                 LEFT JOIN obras o ON t.obra_id = o.id";

        if ($empresa_id !== null) {
            $query .= " WHERE t.empresa_id = :empresa_id";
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
        $query = "SELECT t.*, u.nome as responsavel_nome, c.nome as criador_nome, o.nome as obra_nome
                 FROM " . $this->table_name . " t
                 LEFT JOIN usuarios u ON t.responsavel_id = u.id
                 LEFT JOIN usuarios c ON t.criado_por = c.id
                 LEFT JOIN obras o ON t.obra_id = o.id
                 WHERE t.id = :id";

        if ($empresa_id !== null) {
            $query .= " AND t.empresa_id = :empresa_id";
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

$model = new TarefaModel($db);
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
        $data['criado_por'] = $userData['id'];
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

        if (!$updateId) {
            http_response_code(400);
            echo json_encode(["error" => "ID não fornecido"]);
            break;
        }

        $tarefaAtual = $model->getById($updateId, $empresa_id);
        if (!$tarefaAtual) {
            http_response_code(404);
            echo json_encode(["error" => "Tarefa não encontrada"]);
            break;
        }

        $isCriador = ($tarefaAtual['criado_por'] == $userData['id']);
        $isResponsavel = ($tarefaAtual['responsavel_id'] == $userData['id']);

        // Se for apenas alteração de status ou lido_pelo_responsavel
        $allowedKeysForResponsavel = ['status', 'lido_pelo_responsavel'];
        $isAllowedSubset = true;
        foreach (array_keys($data) as $key) {
            if (!in_array($key, $allowedKeysForResponsavel)) {
                $isAllowedSubset = false;
                break;
            }
        }

        if ($isCriador) {
            // Se o criador estiver mudando o responsável, reseta o status de lido
            if (isset($data['responsavel_id']) && $data['responsavel_id'] != $tarefaAtual['responsavel_id']) {
                $data['lido_pelo_responsavel'] = 0;
            }
        } elseif ($isResponsavel && $isAllowedSubset) {
            // Responsável só pode alterar status e lido_pelo_responsavel
        } else {
            http_response_code(403);
            echo json_encode(["error" => "Acesso negado. Apenas o criador pode alterar dados da tarefa."]);
            break;
        }

        if ($model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Tarefa atualizada."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if (!$id) {
            http_response_code(400);
            break;
        }

        $tarefaAtual = $model->getById($id, $empresa_id);
        if (!$tarefaAtual) {
            http_response_code(404);
            break;
        }

        if ($tarefaAtual['criado_por'] != $userData['id']) {
            http_response_code(403);
            echo json_encode(["error" => "Acesso negado. Apenas o criador pode excluir a tarefa."]);
            break;
        }

        if ($model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Tarefa deletada."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
