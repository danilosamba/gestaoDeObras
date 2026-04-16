<?php
// backend/api/usuarios.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class UsuarioModel extends BaseModel {
    protected $table_name = "usuarios";
}

$model = new UsuarioModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? $_GET['id'] : null;
$empresa_id = $userData['perfil'] === 'Super Admin' ? null : $userData['empresa_id'];

switch ($method) {
    case 'GET':
        if ($id) {
            $res = $model->getById($id, $empresa_id);
            if ($res) {
                unset($res['senha']);
                echo json_encode($res);
            } else {
                http_response_code(404);
                echo json_encode(["error" => "Usuário não encontrado."]);
            }
        } else {
            $res = $model->getAll($empresa_id);
            foreach ($res as &$u) unset($u['senha']);
            echo json_encode($res);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        if (!empty($data['senha'])) {
            $data['senha'] = password_hash($data['senha'], PASSWORD_DEFAULT);
        }
        if ($empresa_id) {
            $data['empresa_id'] = $empresa_id;
        }
        
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["message" => "Usuário criado.", "id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao criar usuário."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        if (!$updateId) {
            http_response_code(400);
            echo json_encode(["error" => "ID não fornecido."]);
            exit;
        }

        // Handle reset-password special case
        if (strpos($_SERVER['REQUEST_URI'], 'reset-password') !== false) {
            $novaSenha = $data['senha'] ?? null;
            if (empty($novaSenha)) {
                http_response_code(400);
                echo json_encode(["error" => "Nova senha não fornecida."]);
                exit;
            }

            $updateData = [
                'senha' => password_hash($novaSenha, PASSWORD_DEFAULT),
                'status' => 'ATIVO',
                'acesso_sistema' => 1
            ];

            if ($model->update($updateId, $updateData, $empresa_id)) {
                $updatedUser = $model->getById($updateId, $empresa_id);
                if ($updatedUser) {
                    unset($updatedUser['senha']);
                }
                echo json_encode([
                    "message" => "Senha redefinida com sucesso!",
                    "user" => $updatedUser
                ]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Erro ao redefinir senha."]);
            }
            exit;
        }

        if (!empty($data['senha'])) {
            $data['senha'] = password_hash($data['senha'], PASSWORD_DEFAULT);
        } else {
            unset($data['senha']);
        }

        unset($data['id']);
        if ($model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Usuário atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao atualizar usuário."]);
        }
        break;

    case 'DELETE':
        if (!$id) {
            $data = json_decode(file_get_contents("php://input"), true);
            $id = $data['id'] ?? null;
        }
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Usuário deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao deletar usuário."]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
