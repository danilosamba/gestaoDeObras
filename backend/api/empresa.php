<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Empresa.php';
handleCors();
authenticate();
$database = new Database();
$db = $database->getConnection();
$model = new Empresa($db);
$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $stmt = $model->getById($_GET['id']);
            echo json_encode($stmt->fetch(PDO::FETCH_ASSOC) ?: ["error" => "Não encontrado"]);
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
