<?php
// backend/api/tickets.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/BaseModel.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

class TicketModel extends BaseModel {
    protected $table_name = "tickets";

    public function getAllWithMessages($empresa_id = null) {
        $query = "SELECT * FROM " . $this->table_name;
        $params = [];

        if ($empresa_id !== null) {
            $query .= " WHERE empresa_id = :empresa_id";
            $params[':empresa_id'] = $empresa_id;
        }

        $query .= " ORDER BY id DESC";
        $stmt = $this->db->prepare($query);
        foreach ($params as $key => $val) {
            $stmt->bindValue($key, $val);
        }
        $stmt->execute();
        $tickets = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($tickets as &$ticket) {
            $ticket['mensagens'] = $this->getMessages($ticket['id']);
            // Convert types if necessary
            $ticket['lido_pelo_usuario'] = (bool)$ticket['lido_pelo_usuario'];
        }

        return $tickets;
    }

    public function getByIdWithMessages($id, $empresa_id = null) {
        $ticket = $this->getById($id, $empresa_id);
        if ($ticket) {
            $ticket['mensagens'] = $this->getMessages($id);
            $ticket['lido_pelo_usuario'] = (bool)$ticket['lido_pelo_usuario'];
        }
        return $ticket;
    }

    public function getMessages($ticket_id) {
        $query = "SELECT * FROM mensagens_ticket WHERE ticket_id = :ticket_id ORDER BY data_criacao ASC";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':ticket_id', $ticket_id);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function addMessage($data) {
        $query = "INSERT INTO mensagens_ticket (ticket_id, remetente_id, remetente_nome, remetente_tipo, mensagem) 
                  VALUES (:ticket_id, :remetente_id, :remetente_nome, :remetente_tipo, :mensagem)";
        $stmt = $this->db->prepare($query);
        $stmt->bindValue(':ticket_id', $data['ticket_id']);
        $stmt->bindValue(':remetente_id', $data['remetente_id']);
        $stmt->bindValue(':remetente_nome', $data['remetente_nome']);
        $stmt->bindValue(':remetente_tipo', $data['remetente_tipo']);
        $stmt->bindValue(':mensagem', $data['mensagem']);

        if ($stmt->execute()) {
            return $this->db->lastInsertId();
        }
        return false;
    }

    public function generateTicketCode() {
        $prefix = "TK" . date('Y');
        $query = "SELECT COUNT(*) as total FROM " . $this->table_name . " WHERE codigo LIKE :prefix";
        $stmt = $this->db->prepare($query);
        $searchPrefix = $prefix . "%";
        $stmt->bindParam(':prefix', $searchPrefix);
        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $count = $row['total'] + 1;
        return $prefix . str_pad($count, 4, '0', STR_PAD_LEFT);
    }
}

$model = new TicketModel($db);
$method = $_SERVER['REQUEST_METHOD'];
$empresa_id = $userData['empresa_id'];
$id = $_GET['id'] ?? null;

// Handle messages sub-route: /api/tickets/{id}/mensagens
$requestUri = $_SERVER['REQUEST_URI'];
if (preg_match('/tickets\/(\d+)\/mensagens/', $requestUri, $matches)) {
    $ticketId = $matches[1];
    if ($method === 'POST') {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Prepare message data
        $msgData = [
            'ticket_id' => $ticketId,
            'remetente_id' => $userData['id'],
            'remetente_nome' => $userData['nome'],
            'remetente_tipo' => ($userData['perfil'] === 'Super Admin') ? 'Suporte' : 'Usuario',
            'mensagem' => $data['mensagem']
        ];

        $newMsgId = $model->addMessage($msgData);
        if ($newMsgId) {
            // If User is replying, set status back to 'Em análise' and lido_pelo_usuario to true
            if ($msgData['remetente_tipo'] === 'Usuario') {
                $model->update($ticketId, [
                    'status' => 'Em análise',
                    'lido_pelo_usuario' => 1
                ]);
            } else {
                // If Suporte is replying, set lido_pelo_usuario to false
                $model->update($ticketId, [
                    'lido_pelo_usuario' => 0
                ]);
            }

            http_response_code(201);
            // Return the created message
            $query = "SELECT * FROM mensagens_ticket WHERE id = :id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':id', $newMsgId);
            $stmt->execute();
            echo json_encode($stmt->fetch(PDO::FETCH_ASSOC));
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao enviar mensagem"]);
        }
        exit;
    }
}

switch ($method) {
    case 'GET':
        if ($id) {
            $ticket = $model->getByIdWithMessages($id, $empresa_id);
            if ($ticket) {
                echo json_encode($ticket);
            } else {
                http_response_code(404);
            }
        } else {
            // Super Admin sees all tickets (except drafts)
            if ($userData['perfil'] === 'Super Admin') {
                echo json_encode($model->getAllWithMessages(null));
            } else {
                echo json_encode($model->getAllWithMessages($empresa_id));
            }
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Fetch company name if not provided (it usually isn't from frontend)
        if (!isset($data['empresa_nome'])) {
            $stmt = $db->prepare("SELECT nome_fantasia FROM empresa WHERE id = :id");
            $stmt->bindParam(':id', $empresa_id);
            $stmt->execute();
            $emp = $stmt->fetch(PDO::FETCH_ASSOC);
            $data['empresa_nome'] = $emp['nome_fantasia'] ?? 'N/A';
        }

        $data['empresa_id'] = $empresa_id;
        $data['usuario_id'] = $userData['id'];
        $data['usuario_nome'] = $userData['nome'];
        $data['codigo'] = $model->generateTicketCode();
        $data['lido_pelo_usuario'] = 1;

        $newId = $model->create($data);
        if ($newId) {
            http_response_code(201);
            echo json_encode(["id" => $newId, "codigo" => $data['codigo']]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao criar ticket"]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"), true);
        $updateId = $data['id'] ?? $id;
        unset($data['id']);
        
        if ($updateId && $model->update($updateId, $data, ($userData['perfil'] === 'Super Admin' ? null : $empresa_id))) {
            echo json_encode(["message" => "Ticket atualizado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao atualizar ticket"]);
        }
        break;

    case 'DELETE':
        if ($id && $model->delete($id, $empresa_id)) {
            echo json_encode(["message" => "Ticket deletado."]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Falha ao deletar ticket"]);
        }
        break;

    default:
        http_response_code(405);
        break;
}
?>
