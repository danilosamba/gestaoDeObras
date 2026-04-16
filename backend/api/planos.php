<?php
// backend/api/planos.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

// Apenas Super Admin pode gerenciar planos
if ($userData['perfil'] !== 'Super Admin') {
    http_response_code(403);
    echo json_encode(["error" => "Acesso negado."]);
    exit;
}

$database = new Database();
$db = $database->getConnection();

class PlanoModel extends BaseModel {
    protected $table_name = "planos";
    protected $json_fields = ['modulos'];
}

$model = new PlanoModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id));
        } else {
            echo json_encode($model->getAll());
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);

        // Se for um array de planos (como enviado pelo handleSavePlanos no frontend)
        if (isset($data[0]) && is_array($data[0])) {
            $success = true;
            foreach ($data as $plano) {
                $pId = $plano['id'];
                unset($plano['id']);
                if (!$model->update($pId, $plano)) {
                    $success = false;
                }
            }
            if ($success) {
                echo json_encode(["message" => "Planos atualizados."]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Erro ao atualizar alguns planos."]);
            }
        } else {
            // Update individual
            $updateId = $data['id'] ?? $id;
            unset($data['id']);
            if ($updateId && $model->update($updateId, $data)) {
                echo json_encode(["message" => "Plano atualizado."]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Erro ao atualizar plano."]);
            }
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao criar plano."]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id)) {
            echo json_encode(["message" => "Plano removido."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao remover plano."]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
