<?php
// backend/api/fornecedores.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class FornecedorModel extends BaseModel {
    protected $table_name = "fornecedores";
}

$model = new FornecedorModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];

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
            echo json_encode(["error" => "Falha ao criar fornecedor"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Fornecedor atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao atualizar fornecedor"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Fornecedor deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao deletar fornecedor"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
