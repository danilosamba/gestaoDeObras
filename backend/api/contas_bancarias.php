<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ContaBancaria.php';
handleCors(); authenticate();
$database = new Database(); $db = $database->getConnection(); $model = new ContaBancaria($db);
switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if (isset($_GET['id'])) echo json_encode($model->getById($_GET['id'])->fetch(PDO::FETCH_ASSOC) ?: ["error" => "Não encontrado"]);
        else echo json_encode($model->getAll()->fetchAll(PDO::FETCH_ASSOC));
        break;
}
?>
