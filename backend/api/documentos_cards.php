<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/DocumentoCard.php';
handleCors(); authenticate();
$database = new Database(); $db = $database->getConnection(); $model = new DocumentoCard($db);
switch ($_SERVER['REQUEST_METHOD']) {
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
}
?>
