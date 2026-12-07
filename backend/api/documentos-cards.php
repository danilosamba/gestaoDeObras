<?php
// backend/api/documentos-cards.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class DocumentoCardModel extends BaseModel {
    protected $table_name = "documentos_cards";
    protected $json_fields = ['tags', 'anexos', 'comentarios', 'checklist'];

    public function getByObraId($obra_id, $empresa_id) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE obra_id = :obra_id AND empresa_id = :empresa_id ORDER BY ordem ASC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':obra_id', $obra_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $rows;
    }
}

$model = new DocumentoCardModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];

$requestUri = $_SERVER['REQUEST_URI'];
if (preg_match('/documentos-cards\/obra\/(\d+)/', $requestUri, $matches)) {
    $obra_id = $matches[1];
    if ($method === 'GET') {
        echo json_encode($model->getByObraId($obra_id, $empresa_id));
        exit;
    }
}

$id = $_GET['id'] ?? null;

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id, $empresa_id));
        } else {
            echo json_encode($model->getAll($empresa_id, "ordem ASC"));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        if (strpos($requestUri, 'reorder') !== false) {
             $items = $data['items'] ?? [];
             foreach ($items as $item) {
                 $model->update($item['id'], ['lista_id' => $item['lista_id'], 'ordem' => $item['ordem']], $empresa_id);
             }
             echo json_encode(["success" => true]);
             exit;
        }
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            echo json_encode(["message" => "Card atualizado."]);
        } else {
            http_response_code(400);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Card deletado."]);
        } else {
            http_response_code(400);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
