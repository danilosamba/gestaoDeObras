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
    protected $json_fields = ['modulos_personalizados'];
}

$model = new EmpresaModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

$empresa_id = $userData['empresa_id'] ?? null;

switch ($method) {
    case 'GET':
        if ($userData['perfil'] === 'Super Admin' && !$id) {
            echo json_encode($model->getAll());
            break;
        }

        $targetId = ($userData['perfil'] === 'Super Admin') ? $id : $empresa_id;

        if (!$targetId) {
            http_response_code(403);
            echo json_encode(["error" => "Empresa não identificada."]);
            break;
        }

        $empresa = $model->getById($targetId);
        if ($empresa) {
            // Determinar módulos permitidos
            if (!empty($empresa['modulos_personalizados'])) {
                $empresa['modulos_permitidos'] = is_string($empresa['modulos_personalizados'])
                    ? json_decode($empresa['modulos_personalizados'], true)
                    : $empresa['modulos_personalizados'];
            } else if (!empty($empresa['plano_id'])) {
                $stmtPlano = $db->prepare("SELECT nome, modulos FROM planos WHERE id = ?");
                $stmtPlano->execute([$empresa['plano_id']]);
                $plano = $stmtPlano->fetch(PDO::FETCH_ASSOC);
                if ($plano) {
                    $empresa['plano_nome'] = $plano['nome'];
                    $empresa['modulos_permitidos'] = json_decode($plano['modulos'], true) ?: [];
                }
            }

            if (!isset($empresa['modulos_permitidos'])) {
                $empresa['modulos_permitidos'] = [];
            }

            echo json_encode($empresa);
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Empresa não encontrada."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = ($userData['perfil'] === 'Super Admin') ? ($data['id'] ?? $id) : $empresa_id;

        if (!$updateId) {
            http_response_code(400);
            echo json_encode(["error" => "ID da empresa não identificado."]);
            exit;
        }

        unset($data['id']);

        // Sync categoria with plano if plano_id is provided
        if (isset($data['plano_id'])) {
            $stmtPlano = $db->prepare("SELECT nome FROM planos WHERE id = ?");
            $stmtPlano->execute([$data['plano_id']]);
            $plano = $stmtPlano->fetch(PDO::FETCH_ASSOC);
            if ($plano) {
                $data['categoria'] = $plano['nome'];
            }
        }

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

        // Sync categoria with plano if plano_id is provided
        if (isset($data['plano_id'])) {
            $stmtPlano = $db->prepare("SELECT nome FROM planos WHERE id = ?");
            $stmtPlano->execute([$data['plano_id']]);
            $plano = $stmtPlano->fetch(PDO::FETCH_ASSOC);
            if ($plano) {
                $data['categoria'] = $plano['nome'];
            }
        }

        $newId = $model->create($data);
        if ($newId) {
            // Criar usuário administrador automaticamente
            if (!empty($data['email'])) {
                $userData = [
                    'nome' => 'Admin ' . ($data['nome_fantasia'] ?? $data['razao_social'] ?? 'Novo Cliente'),
                    'email' => $data['email'],
                    'senha' => password_hash('142536', PASSWORD_DEFAULT),
                    'perfil' => 'Administrador do Sistema',
                    'status' => 'ATIVO',
                    'empresa_id' => $newId,
                    'acesso_sistema' => 1
                ];
                $db->prepare("INSERT INTO usuarios (nome, email, senha, perfil, status, empresa_id, acesso_sistema) VALUES (?, ?, ?, ?, ?, ?, ?)")
                   ->execute(array_values($userData));
            }

            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao criar empresa."]);
        }
        break;

    case 'DELETE':
        if ($userData['perfil'] !== 'Super Admin') {
            http_response_code(403);
            exit;
        }
        if ($id && $model->delete($id)) {
            echo json_encode(["message" => "Empresa removida."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Erro ao remover empresa ou ID não fornecido."]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
