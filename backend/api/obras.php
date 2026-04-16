<?php
// /api/obras.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Obra.php';

handleCors();
authenticate();

$database = new Database();
$db = $database->getConnection();
$model = new Obra($db);
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $stmt = $model->getById($_GET['id']);
            $res = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode($res ? $res : ["error" => "Não encontrado"]);
        } else {
            $stmt = $model->getAll();
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        $id = $model->create($data);
        if ($id) {
            http_response_code(201);
            echo json_encode(["message" => "Criado com sucesso", "id" => $id]);
        } else {
            http_response_code(500);
            echo json_encode(["error" => "Erro ao criar"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        if ($model->update($data)) {
            echo json_encode(["message" => "Atualizado com sucesso"]);
        } else {
            http_response_code(500);
            echo json_encode(["error" => "Erro ao atualizar"]);
        }
        break;

    case 'DELETE':
        $id = $_GET['id'] ?? json_decode(file_get_contents("php://input"))->id ?? null;
        if ($id && $model->delete($id)) {
            echo json_encode(["message" => "Deletado com sucesso"]);
        } else {
            http_response_code(500);
            echo json_encode(["error" => "Erro ao deletar"]);
        }
        break;
}
?>
