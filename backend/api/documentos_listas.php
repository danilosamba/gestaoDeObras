<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/DocumentoLista.php';
handleCors(); authenticate();
$database = new Database(); $db = $database->getConnection(); $model = new DocumentoLista($db);
switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        echo json_encode($model->getAll()->fetchAll(PDO::FETCH_ASSOC));
        break;
}
?>
