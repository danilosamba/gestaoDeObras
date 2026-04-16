<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Equipamento.php';
handleCors();
authenticate();
$database = new Database();
$db = $database->getConnection();
$model = new Equipamento($db);
$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            echo json_encode($model->getById($_GET['id'])->fetch(PDO::FETCH_ASSOC) ?: ["error" => "Não encontrado"]);
        } else {
            echo json_encode($model->getAll()->fetchAll(PDO::FETCH_ASSOC));
        }
        break;
    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        $id = $model->create($data);
        echo $id ? json_encode(["message" => "Sucesso", "id" => $id]) : json_encode(["error" => "Erro"]);
        break;
}
?>
