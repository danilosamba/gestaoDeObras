<?php
// backend/api/estoque-movimentacoes.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';
require_once __DIR__ . '/auth-helper.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class EstoqueMovimentacaoModel extends BaseModel {
    protected $table_name = "estoque_movimentacoes";
}

$model = new EstoqueMovimentacaoModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];
$estoque_id = $_GET['estoque_id'] ?? null;
$produto_id = $_GET['produto_id'] ?? null;

// Resolve estoque_id from produto if not provided
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    if (isset($data['estoque_id'])) $estoque_id = $data['estoque_id'];
    else if (isset($data['produto_id'])) {
        $stmt = $db->prepare("SELECT estoque_id FROM estoque_produtos WHERE id = ? AND empresa_id = ?");
        $stmt->execute([$data['produto_id'], $empresa_id]);
        $prod = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($prod) $estoque_id = $prod['estoque_id'];
    }
}

$obra_id = null;
if ($estoque_id) {
    $stmt = $db->prepare("SELECT obra_id FROM estoques WHERE id = ? AND empresa_id = ?");
    $stmt->execute([$estoque_id, $empresa_id]);
    $estoque = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($estoque) $obra_id = $estoque['obra_id'];
}

if (!checkStockPermission($db, $userData, $method, $obra_id)) {
    http_response_code(403);
    echo json_encode(["error" => "Você não tem permissão para esta ação no módulo de estoque."]);
    exit;
}

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getById($id, $empresa_id));
        } else {
            $query = "SELECT m.*, p.nome as produto_nome, p.codigo as produto_codigo, u.nome as usuario_nome 
                      FROM estoque_movimentacoes m 
                      LEFT JOIN estoque_produtos p ON m.produto_id = p.id 
                      LEFT JOIN usuarios u ON m.usuario_id = u.id 
                      WHERE m.empresa_id = :empresa_id";
            
            if ($estoque_id) $query .= " AND m.estoque_id = :estoque_id";
            if ($produto_id) $query .= " AND m.produto_id = :produto_id";
            
            $query .= " ORDER BY m.data_movimentacao DESC";
            
            $stmt = $db->prepare($query);
            $stmt->bindParam(':empresa_id', $empresa_id);
            if ($estoque_id) $stmt->bindParam(':estoque_id', $estoque_id);
            if ($produto_id) $stmt->bindParam(':produto_id', $produto_id);
            
            $stmt->execute();
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        $data['usuario_id'] = $userData['id'];
        
        $db->beginTransaction();
        try {
            $newId = $model->create($data);
            if (!$newId) throw new Exception("Erro ao criar movimentação");
            
            // Update product stock
            $quantidade = floatval($data['quantidade']);
            $tipo = $data['tipo'];
            $produto_id = $data['produto_id'];
            
            $updateQuery = "UPDATE estoque_produtos SET estoque_atual = ";
            if ($tipo == 'entrada') {
                $updateQuery .= "estoque_atual + :quantidade";
            } else if ($tipo == 'saida') {
                $updateQuery .= "estoque_atual - :quantidade";
            } else if ($tipo == 'ajuste') {
                $updateQuery .= ":quantidade";
            }
            $updateQuery .= " WHERE id = :produto_id";
            
            $stmt = $db->prepare($updateQuery);
            $stmt->bindParam(':quantidade', $quantidade);
            $stmt->bindParam(':produto_id', $produto_id);
            $stmt->execute();
            
            $db->commit();
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } catch (Exception $e) {
            $db->rollBack();
            http_response_code(400);
            echo json_encode(["error" => $e->getMessage()]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
