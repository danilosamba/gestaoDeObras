<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Tarefa.php';
handleCors();
authenticate();
$database = new Database();
$db = $database->getConnection();
$model = new Tarefa($db);
$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $row = $model->getById($_GET['id'])->fetch(PDO::FETCH_ASSOC);
            if($row) $row['anexos'] = json_decode($row['anexos']);
            echo json_encode($row ?: ["error" => "Não encontrado"]);
        } else {
            $rows = $model->getAll()->fetchAll(PDO::FETCH_ASSOC);
            foreach($rows as &$row) $row['anexos'] = json_decode($row['anexos']);
            echo json_encode($rows);
        }
        break;
    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        $id = $model->create($data);
        echo $id ? json_encode(["message" => "Sucesso", "id" => $id]) : json_encode(["error" => "Erro"]);
        break;
}
?>
