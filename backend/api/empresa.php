<?php
// backend/api/empresa.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class EmpresaModel extends BaseModel {
    protected $table_name = "empresa";
}

$model = new EmpresaModel($db);
$method = $_SERVER['REQUEST_METHOD'];

$empresa_id = $userData['empresa_id'] ?? null;

switch ($method) {
    case 'GET':
        if ($userData['perfil'] === 'Super Admin') {
            $id = $_GET['id'] ?? null;
            if ($id) {
                echo json_encode($model->getById($id));
            } else {
                echo json_encode($model->getAll());
            }
        } else {
            if ($empresa_id) {
                echo json_encode($model->getById($empresa_id));
            } else {
                http_response_code(403);
                echo json_encode(["error" => "Empresa não encontrada para este usuário."]);
            }
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $empresa_id;

        if ($userData['perfil'] === 'Super Admin') {
            $updateId = $data['id'] ?? null;
        }

        if (!$updateId) {
            http_response_code(400);
            echo json_encode(["error" => "ID da empresa não identificado."]);
            exit;
        }

        unset($data['id']);
        if ($model->update($updateId, $data)) {
            echo json_encode(["message" => "Empresa atualizada."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao atualizar empresa."]);
        }
        break;

    case 'POST':
        if ($userData['perfil'] !== 'Super Admin') {
            http_response_code(403);
            exit;
        }
        $data = json_decode(file_get_contents("php://input"), true);
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($userData['perfil'] !== 'Super Admin') {
            http_response_code(403);
            exit;
        }
        $id = $_GET['id'] ?? null;
        if ($id && $model->delete($id)) {
            echo json_encode(["message" => "Empresa removida."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
