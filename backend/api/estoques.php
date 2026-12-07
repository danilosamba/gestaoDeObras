<?php
// backend/api/estoques.php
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

class EstoqueModel extends BaseModel {
    protected $table_name = "estoques";
}

$model = new EstoqueModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];
$obra_id = $_GET['obra_id'] ?? null;

// Permission check
if ($id) {
    $existing = $model->getById($id, $empresa_id);
    if ($existing) $obra_id = $existing['obra_id'];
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
        } else if ($obra_id) {
            $query = "SELECT * FROM estoques WHERE obra_id = :obra_id AND empresa_id = :empresa_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':obra_id', $obra_id);
            $stmt->bindParam(':empresa_id', $empresa_id);
            $stmt->execute();
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        } else {
            // Filter getAll for non-privileged users? 
            // The prompt says "can create for any obra" but implicitly for view too.
            // If restricted, only show their obra.
            $privilegedProfiles = ['Administrador', 'Administrador do Sistema', 'Super Admin', 'Eng. Responsável Técnico', 'Diretor / Sócio', 'Gerente de Projetos', 'Financeiro'];
            if (in_array($userData['perfil'], $privilegedProfiles)) {
                echo json_encode($model->getAll($empresa_id));
            } else {
                $query = "SELECT * FROM estoques WHERE (obra_id = :obra_id OR obra_id IS NULL) AND empresa_id = :empresa_id";
                $stmt = $db->prepare($query);
                $stmt->bindParam(':obra_id', $userData['obra_id']);
                $stmt->bindParam(':empresa_id', $empresa_id);
                $stmt->execute();
                echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
            }
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        // Re-check permission with the obra_id from payload
        if (!checkStockPermission($db, $userData, $method, $data['obra_id'] ?? null)) {
            http_response_code(403);
            echo json_encode(["error" => "Você não tem permissão para criar estoque nesta obra."]);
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
            echo json_encode(["message" => "Estoque atualizado."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Estoque deletado."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
