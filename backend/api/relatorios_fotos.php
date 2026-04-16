<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/RelatorioFoto.php';
handleCors();
authenticate();
$database = new Database(); $db = $database->getConnection(); $model = new RelatorioFoto($db);
$method = $_SERVER['REQUEST_METHOD'];
switch ($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            $row = $model->getById($_GET['id'])->fetch(PDO::FETCH_ASSOC);
            if($row) $row['fotos'] = json_decode($row['fotos']);
            echo json_encode($row ?: ["error" => "Não encontrado"]);
        } else {
            $rows = $model->getAll()->fetchAll(PDO::FETCH_ASSOC);
            foreach($rows as &$row) $row['fotos'] = json_decode($row['fotos']);
            echo json_encode($rows);
        }
        break;
}
?>
