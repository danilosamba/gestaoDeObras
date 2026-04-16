<?php
// /api/usuarios.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';

// Lida com CORS
handleCors();

// Somente JSON
header("Content-Type: application/json; charset=UTF-8");

// Protege rota exigindo Token Válido
$userAuthInfo = authenticate();
$userData = $userAuthInfo['data']; // Dados do usuário autenticado

$database = new Database();
$db = $database->getConnection();
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Busca único por ID
        if (isset($_GET['id'])) {
            $query = "SELECT id, nome, email, nivel_acesso, created_at FROM usuarios WHERE id = :id LIMIT 1";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':id', $_GET['id']);
            $stmt->execute();
            
            if ($stmt->rowCount() > 0) {
                http_response_code(200);
                echo json_encode($stmt->fetch(PDO::FETCH_ASSOC));
            } else {
                http_response_code(404);
                echo json_encode(["error" => "Usuário não encontrado."]);
            }
        } 
        // Lista geral
        else {
            $query = "SELECT id, nome, email, nivel_acesso, created_at FROM usuarios ORDER BY id DESC";
            $stmt = $db->prepare($query);
            $stmt->execute();
            
            http_response_code(200);
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        // Regra: Somente administradores cadastram na API diretamente
        // ou você pode definir de outra forma a seu critério.
        if ($userData['nivel_acesso'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["error" => "Apenas administradores podem criar usuários."]);
            exit;
        }

        $data = json_decode(file_get_contents("php://input"));
        
        if (!empty($data->nome) && !empty($data->email) && !empty($data->senha)) {
            $query = "INSERT INTO usuarios (nome, email, senha, nivel_acesso) VALUES (:nome, :email, :senha, :nivel_acesso)";
            $stmt = $db->prepare($query);

            // Gera hash da senha via password_hash
            $senha_hash = password_hash($data->senha, PASSWORD_DEFAULT);
            $nivel = isset($data->nivel_acesso) ? $data->nivel_acesso : 'usuario'; // level padrão

            $stmt->bindParam(':nome', $data->nome);
            $stmt->bindParam(':email', $data->email);
            $stmt->bindParam(':senha', $senha_hash);
            $stmt->bindParam(':nivel_acesso', $nivel);

            try {
                if ($stmt->execute()) {
                    http_response_code(201);
                    echo json_encode(["message" => "Usuário criado com sucesso.", "id" => $db->lastInsertId()]);
                }
            } catch (PDOException $e) {
                // Muito provável de ser dado duplicado, ex: e-mail UNIQUE
                http_response_code(400); 
                echo json_encode(["error" => "Não foi possível criar o usuário. Ele já pode estar cadastrado."]);
            }
        } else {
            http_response_code(400); // Dados imcompletos
            echo json_encode(["error" => "Dados incompletos (nome, e-mail e senha são obrigatórios)."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        
        // Verifica se foi fornecido o ID na carga (body)
        if (empty($data->id)) {
            http_response_code(400);
            echo json_encode(["error" => "O campo id é obrigatório para atualização."]);
            exit;
        }

        // Regra de segurança: O usuário só pode alterar a si mesmo, e o admin pode alterar todos
        if ($userData['nivel_acesso'] !== 'admin' && $userData['id'] != $data->id) {
            http_response_code(403);
            echo json_encode(["error" => "Permissão negada. Você não pode alterar as informações de outros."]);
            exit;
        }

        $query = "UPDATE usuarios SET nome = :nome, email = :email";
        
        // Altera a senha somente se foi enviada (novo valor)
        if (!empty($data->senha)) {
            $query .= ", senha = :senha";
        }
        
        // Altera o nível somente se ele tem flag de admin
        if (!empty($data->nivel_acesso) && $userData['nivel_acesso'] === 'admin') {
            $query .= ", nivel_acesso = :nivel_acesso";
        }
        
        $query .= " WHERE id = :id";
        $stmt = $db->prepare($query);

        $stmt->bindParam(':nome', $data->nome);
        $stmt->bindParam(':email', $data->email);
        $stmt->bindParam(':id', $data->id);
        
        if (!empty($data->senha)) {
            $senha_hash = password_hash($data->senha, PASSWORD_DEFAULT);
            $stmt->bindParam(':senha', $senha_hash);
        }
        if (!empty($data->nivel_acesso) && $userData['nivel_acesso'] === 'admin') {
            $stmt->bindParam(':nivel_acesso', $data->nivel_acesso);
        }

        if ($stmt->execute()) {
            http_response_code(200);
            echo json_encode(["message" => "O registro do usuário foi atualizado com sucesso."]);
        } else {
            http_response_code(500);
            echo json_encode(["error" => "Erro ao aplicar a atualização."]);
        }
        break;

    case 'DELETE':
        if ($userData['nivel_acesso'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["error" => "Permissão negada. Só admins podem excluir registros."]);
            exit;
        }
        
        $id = isset($_GET['id']) ? $_GET['id'] : null;
        if (empty($id)) {
            // Permite pegar no JSON raw para delete
            $data = json_decode(file_get_contents("php://input"));
            $id = $data->id ?? null;
        }

        if (!empty($id)) {
            // Evita deletar si mesmo
            if ($id == $userData['id']) {
                http_response_code(403);
                echo json_encode(["error" => "Você não pode excluir sua própria conta por segurança."]);
                exit;
            }

            $query = "DELETE FROM usuarios WHERE id = :id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':id', $id);

            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Usuário deletado."]);
            } else {
                http_response_code(500);
                echo json_encode(["error" => "Um erro ocorreu e o usuário não foi apagado."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["error" => "ID do usuário não foi enviado."]);
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(["error" => "Método $method não é suportado."]);
        break;
}
?>
