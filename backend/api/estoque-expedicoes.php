<?php
// backend/api/estoque-expedicoes.php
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

class EstoqueExpedicaoModel extends BaseModel {
    protected $table_name = "estoque_expedicoes";
    protected $json_fields = ['itens'];
}

$model = new EstoqueExpedicaoModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];
$estoque_id = $_GET['estoque_id'] ?? null;

if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    if (isset($data['estoque_id'])) $estoque_id = $data['estoque_id'];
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
            $query = "SELECT e.*, r.nome as requisitante_nome, ex.nome as expedidor_nome 
                      FROM estoque_expedicoes e 
                      LEFT JOIN usuarios r ON e.requisitante_id = r.id 
                      LEFT JOIN usuarios ex ON e.expedidor_id = ex.id 
                      WHERE e.empresa_id = :empresa_id";
            
            if ($estoque_id) $query .= " AND e.estoque_id = :estoque_id";
            
            $query .= " ORDER BY e.data_expedicao DESC";
            
            $stmt = $db->prepare($query);
            $stmt->bindParam(':empresa_id', $empresa_id);
            if ($estoque_id) $stmt->bindParam(':estoque_id', $estoque_id);
            
            $stmt->execute();
            $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rows as &$row) {
                if (isset($row['itens'])) $row['itens'] = json_decode($row['itens'], true);
            }
            echo json_encode($rows);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        $data['id'] = 'EXP-' . strtoupper(substr(uniqid(), -6));
        
        $db->beginTransaction();
        try {
            $itens = $data['itens'];
            
            // Create Expedicao
            $newId = $model->create($data);
            if (!$newId) throw new Exception("Erro ao criar expedição");
            
            // Create Movimentacoes and Update Stock for each item
            foreach ($itens as $item) {
                $movData = [
                    'estoque_id' => $data['estoque_id'],
                    'produto_id' => $item['produto_id'],
                    'tipo' => 'saida',
                    'subtipo' => 'expedicao',
                    'quantidade' => $item['quantidade'],
                    'motivo' => 'Expedição ' . $newId,
                    'usuario_id' => $userData['id'],
                    'expedicao_id' => $newId,
                    'empresa_id' => $empresa_id
                ];
                
                // Create Movimentacao
                $stmtMov = $db->prepare("INSERT INTO estoque_movimentacoes (estoque_id, produto_id, tipo, subtipo, quantidade, motivo, usuario_id, expedicao_id, empresa_id) 
                                         VALUES (:estoque_id, :produto_id, :tipo, :subtipo, :quantidade, :motivo, :usuario_id, :expedicao_id, :empresa_id)");
                $stmtMov->execute($movData);
                
                // Update Product Stock
                $stmtUpdate = $db->prepare("UPDATE estoque_produtos SET estoque_atual = estoque_atual - :quantidade WHERE id = :id");
                $stmtUpdate->execute(['quantidade' => $item['quantidade'], 'id' => $item['produto_id']]);
            }
            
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
