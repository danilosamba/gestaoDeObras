<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Planilha.php';
handleCors(); authenticate();
$database = new Database(); $db = $database->getConnection(); $model = new Planilha($db);
switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        if (isset($_GET['id'])) {
            $row = $model->getById($_GET['id'])->fetch(PDO::FETCH_ASSOC);
            if($row) $row['itens'] = json_decode($row['itens']);
            echo json_encode($row ?: ["error" => "Não encontrado"]);
        } else {
            $rows = $model->getAll()->fetchAll(PDO::FETCH_ASSOC);
            foreach($rows as &$row) $row['itens'] = json_decode($row['itens']);
            echo json_encode($rows);
        }
        break;
}
?>
