<?php
// /api/login.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../auth/jwt.php';

// O frontend envia 'email' e 'password'
$data = json_decode(file_get_contents("php://input"));
$email = $data->email ?? '';
$senha = $data->password ?? ($data->senha ?? '');

if (!empty($email) && !empty($senha)) {
    $database = new Database();
    $db = $database->getConnection();

    // Utilizamos SELECT * para evitar erros de colunas inexistentes na query
    $query = "SELECT * FROM usuarios WHERE email = :email LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $email);
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($row) {
        // Normaliza campos que podem estar ausentes no banco de dados
        $row['perfil'] = $row['perfil'] ?? ($row['funcao'] ?? 'Colaborador');
        $row['status'] = $row['status'] ?? 'ATIVO';
        $row['acesso_sistema'] = isset($row['acesso_sistema']) ? (bool)$row['acesso_sistema'] : true;
        $row['empresa_id'] = $row['empresa_id'] ?? null;

        // Verifica a senha recebida batendo com o hash gerado no DB
        if (password_verify($senha, $row['senha'])) {
            
            if (!$row['acesso_sistema']) {
                http_response_code(403);
                echo json_encode(["error" => "Usuário sem acesso ao sistema"]);
                exit;
            }

            if ($row['empresa_id']) {
                $empQuery = "SELECT status FROM empresa WHERE id = :empresa_id";
                $empStmt = $db->prepare($empQuery);
                $empStmt->bindParam(':empresa_id', $row['empresa_id']);
                $empStmt->execute();
                $empRow = $empStmt->fetch(PDO::FETCH_ASSOC);
                if ($empRow && isset($empRow['status']) && $empRow['status'] !== 'Ativo') {
                    http_response_code(403);
                    echo json_encode(["error" => "Sua assinatura está suspensa", "suspended" => true]);
                    exit;
                }
            }

            // Grava o log de acesso se a tabela existir
            try {
                $ip_address = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
                $logQuery = "INSERT INTO logs_acesso (usuario_id, ip_address) VALUES (:usuario_id, :ip_address)";
                $logStmt = $db->prepare($logQuery);
                $logStmt->bindParam(':usuario_id', $row['id']);
                $logStmt->bindParam(':ip_address', $ip_address);
                $logStmt->execute();
            } catch (PDOException $e) {
                // Silenciosamente falha se a tabela de logs não existir
            }

            // Se estava pendente, ativa
            if ($row['status'] === 'PENDENTE') {
                try {
                    $updateQuery = "UPDATE usuarios SET status = 'ATIVO' WHERE id = :id";
                    $updateStmt = $db->prepare($updateQuery);
                    $updateStmt->bindParam(':id', $row['id']);
                    $updateStmt->execute();
                    $row['status'] = 'ATIVO';
                } catch (PDOException $e) {
                    // Ignora erro se a coluna status não for editável ou houver outro problema
                }
            }

            // Monta dados do Token
            $payload = [
                "iat" => time(), // Data de Criação
                "exp" => time() + (60 * 60 * 24), // Validade: 24 horas
                "data" => [
                    "id" => $row['id'],
                    "nome" => $row['nome'],
                    "email" => $row['email'],
                    "perfil" => $row['perfil'],
                    "empresa_id" => $row['empresa_id']
                ]
            ];

            $token = JWT::encode($payload);
            
            // O frontend espera o objeto 'user' completo
            unset($row['senha']);

            http_response_code(200);
            echo json_encode([
                "message" => "Login realizado com sucesso.", 
                "token" => $token,
                "user" => $row,
                "requirePasswordReset" => ($senha === '142536')
            ]);
            exit;
        }
    }
    
    // Fallback: se não encontrou ou a senha errada
    http_response_code(401);
    echo json_encode(["error" => "E-mail ou senha incorretos."]);
} else {
    http_response_code(400); // Bad Request
    echo json_encode(["error" => "Por favor, envie o e-mail e a senha no corpo da requisição."]);
}
?>
