<?php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/Usuario.php';

handleCors();

$database = new Database();
$db = $database->getConnection();
$usuarioModel = new Usuario($db);

$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->senha)) {
    $user = $usuarioModel->login($data->email, $data->senha);

    if ($user) {
        $usuarioModel->logAccess($user['id'], $_SERVER['REMOTE_ADDR']);

        $payload = [
            "iat" => time(),
            "exp" => time() + (60 * 60 * 24),
            "data" => [
                "id" => $user['id'],
                "nome" => $user['nome'],
                "email" => $user['email'],
                "perfil" => $user['perfil'] ?? 'usuario'
            ]
        ];

        $token = JWT::encode($payload);

        http_response_code(200);
        echo json_encode(["message" => "Login realizado com sucesso.", "token" => $token, "user" => $payload['data']]);
    } else {
        http_response_code(401);
        echo json_encode(["error" => "E-mail ou senha incorretos."]);
    }
} else {
    http_response_code(400);
    echo json_encode(["error" => "Dados incompletos."]);
}
?>
