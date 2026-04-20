<?php
// backend/api/pedidos-compra.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class PedidoCompraModel extends BaseModel {
    protected $table_name = "pedidos_compra";
    protected $json_fields = ['itens'];

    public function syncFinancial($id, $empresa_id) {
        $pedido = $this->getByIdExtended($id, $empresa_id);
        if (!$pedido || $pedido['status'] !== 'Autorizado') return;

        // Delete existing financial records for this pedido to avoid duplicates if re-approved
        $stmt = $this->db->prepare("DELETE FROM financeiro WHERE pedido_compra_id = :id AND empresa_id = :empresa_id");
        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();

        $total = (float)$pedido['valor_total'];
        $prazo_pagamento = (int)($pedido['prazo_pagamento'] ?? 0);
        $primeira_parcela = (int)($pedido['primeira_parcela'] ?? 0);
        $dias_medios = (int)($pedido['dias_medios'] ?? 30);

        if ($prazo_pagamento <= 0) {
            $num_parcelas = 1;
        } else if ($prazo_pagamento <= $primeira_parcela) {
            $num_parcelas = 1;
        } else {
            $num_parcelas = 1 + ceil(($prazo_pagamento - $primeira_parcela) / $dias_medios);
        }

        $valor_parcela = round($total / $num_parcelas, 2);
        $base_date = new DateTime($pedido['data_pedido']);

        for ($i = 0; $i < $num_parcelas; $i++) {
            // Logic: 1st title is 'primeira_parcela' days.
            // Subsequent are calculated based on 'dias_medios' divided by number of titles already calculated.
            // As requested: "os demais devem ser calculados com base nos dias médios preenchidos e dividido pelo número de títulos já calculados"

            if ($i === 0) {
                $dias = $primeira_parcela;
            } else {
                // i is the number of titles already calculated
                $dias_adicionais = $dias_medios / $i;
                $dias += $dias_adicionais;
            }

            $vencimento = clone $base_date;
            $vencimento_dias = round($dias);
            $vencimento->modify("+$vencimento_dias days");

            // Adjustment for the last installment to ensure total value is correct
            if ($i === $num_parcelas - 1) {
                $total_already_billed = $valor_parcela * ($num_parcelas - 1);
                $valor_original = $total - $total_already_billed;
            } else {
                $valor_original = $valor_parcela;
            }

            $financeiroData = [
                'tipo' => 'pagar',
                'descricao' => "Pedido de Compra #{$pedido['numero_pedido']} (" . ($i + 1) . "/$num_parcelas)",
                'pessoa' => $pedido['fornecedor_nome'],
                'vencimento' => $vencimento->format('Y-m-d'),
                'valor_original' => $valor_original,
                'status' => 'Pendente',
                'obra_id' => $pedido['obra_id'],
                'conta_id' => $pedido['caixa_id'] ?? null,
                'categoria' => $pedido['categoria'] ?? 'Materiais',
                'pedido_compra_id' => $id,
                'empresa_id' => $empresa_id
            ];

            // Create financial record
            $fields = array_keys($financeiroData);
            $placeholders = ":" . implode(", :", $fields);
            $field_list = implode(", ", $fields);
            $query = "INSERT INTO financeiro ($field_list) VALUES ($placeholders)";
            $stmtF = $this->db->prepare($query);
            foreach ($financeiroData as $key => $val) {
                $stmtF->bindValue(":" . $key, $val);
            }
            $stmtF->execute();
        }
    }

    public function getAllExtended($empresa_id) {
        $query = "SELECT p.*, f.nome as fornecedor_nome, o.nome as obra_nome
                  FROM " . $this->table_name . " p
                  LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
                  LEFT JOIN obras o ON p.obra_id = o.id
                  WHERE p.empresa_id = :empresa_id
                  ORDER BY p.id DESC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($results as &$row) {
            $row = $this->decodeJsonFields($row);
        }
        return $results;
    }

    public function getByIdExtended($id, $empresa_id) {
        $query = "SELECT p.*, f.nome as fornecedor_nome, f.email as fornecedor_email, f.telefone as fornecedor_telefone, o.nome as obra_nome
                  FROM " . $this->table_name . " p
                  LEFT JOIN fornecedores f ON p.fornecedor_id = f.id
                  LEFT JOIN obras o ON p.obra_id = o.id
                  WHERE p.id = :id AND p.empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $this->decodeJsonFields($row);
    }

    public function generateNumero($empresa_id) {
        $query = "SELECT COUNT(*) as total FROM " . $this->table_name . " WHERE empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $next = ($row['total'] ?? 0) + 1;
        return "PC-" . date('Ymd') . "-" . str_pad($next, 3, '0', STR_PAD_LEFT);
    }

    public function syncSolicitacao($id, $empresa_id) {
        $pedido = $this->getById($id, $empresa_id);
        if (!$pedido || empty($pedido['solicitacao_id'])) return;

        $solicitacao_id = $pedido['solicitacao_id'];
        $newStatus = 'Em cotação';
        if ($pedido['status'] === 'Autorizado') $newStatus = 'Aprovado';
        if ($pedido['status'] === 'Cancelado') $newStatus = 'Cancelado';

        $query = "UPDATE solicitacoes_materiais SET status = :status, motivo_cancelamento = :motivo WHERE id = :id AND empresa_id = :empresa_id";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':status', $newStatus);
        $stmt->bindValue(':motivo', $pedido['motivo_cancelamento'] ?? null);
        $stmt->bindParam(':id', $solicitacao_id);
        $stmt->bindParam(':empresa_id', $empresa_id);
        $stmt->execute();
    }
}

$model = new PedidoCompraModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$empresa_id = $userData['empresa_id'];

switch ($method) {
    case 'GET':
        if ($id) {
            echo json_encode($model->getByIdExtended($id, $empresa_id));
        } else {
            echo json_encode($model->getAllExtended($empresa_id));
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        $data['empresa_id'] = $empresa_id;
        if (!isset($data['numero_pedido']) || empty($data['numero_pedido'])) {
            $data['numero_pedido'] = $model->generateNumero($empresa_id);
        }
        $newId = $model->create($data);
        if ($newId) {
            $model->syncSolicitacao($newId, $empresa_id);
            http_response_code(201);
            echo json_encode(["id" => $newId]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao criar pedido de compra"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);

        // Prevent editing if already approved, unless it's just a status change (though UI prevents it)
        $current = $model->getById($updateId, $empresa_id);
        if ($current && $current['status'] === 'Autorizado' && (!isset($data['status']) || $data['status'] === 'Autorizado')) {
            // If it's already authorized, we only allow changing status back to Pendente/Cancelado if really needed,
            // but the requirement says "after approved it's not possible to make any changes".
            // Let's stick to the requirement.
            http_response_code(403);
            echo json_encode(["error" => "Pedidos autorizados não podem ser alterados."]);
            break;
        }

        if ($updateId && $model->update($updateId, $data, $empresa_id)) {
            if (isset($data['status'])) {
                if ($data['status'] === 'Autorizado') {
                    $model->syncFinancial($updateId, $empresa_id);
                }
                $model->syncSolicitacao($updateId, $empresa_id);
            }
            echo json_encode(["message" => "Pedido de compra atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao atualizar pedido de compra"]);
        }
        break;

    case 'DELETE':
        // Check profile
        $perfil = $userData['perfil'];
        if ($perfil !== 'Diretor' && $perfil !== 'Administrador do Sistema' && $perfil !== 'Super Admin') {
            http_response_code(403);
            echo json_encode(["error" => "Apenas Diretor ou Administrador do Sistema podem excluir pedidos."]);
            break;
        }

        if ($id) {
            // Remove associated financial records first
            $stmt = $db->prepare("DELETE FROM financeiro WHERE pedido_compra_id = :id AND empresa_id = :empresa_id");
            $stmt->bindParam(':id', $id);
            $stmt->bindParam(':empresa_id', $empresa_id);
            $stmt->execute();

            if ($model->delete($id, $empresa_id)) {
                echo json_encode(["message" => "Pedido de compra e lançamentos financeiros deletados."]);
            } else {
                http_response_code(400);
                echo json_encode(["error" => "Falha ao deletar pedido de compra"]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["error" => "ID não informado"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
