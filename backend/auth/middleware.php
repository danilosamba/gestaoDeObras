<?php
// /auth/middleware.php
require_once __DIR__ . '/jwt.php';

/**
 * Lida com as restrições de CORS para aceitar requisições de outros domínios
 * e define o cabeçalho padrão de JSON.
 */
if (!function_exists('handleCors')) {
    function handleCors() {
        header("Access-Control-Allow-Origin: *");
        header("Content-Type: application/json; charset=UTF-8");
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
        header("Access-Control-Max-Age: 3600");
        header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

        // Lida com a requisição de 'preflight' (OPTIONS)
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(200);
            exit();
        }
    }
}

/**
 * Função de autenticação usando JWT.
 * Valida o token e retorna o payload caso seja válido.
 * Interrompe a execução com um erro 401 caso não seja válido.
 */
function authenticate() {
    $authorization = '';

    // Coleta do cabeçalho de diferentes fontes de acordo com o servidor (Apache/Nginx/etc)
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (isset($headers['Authorization'])) {
            $authorization = $headers['Authorization'];
        } elseif (isset($headers['authorization'])) {
            $authorization = $headers['authorization'];
        }
    }
    
    if (empty($authorization) && isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authorization = $_SERVER['HTTP_AUTHORIZATION'];
    }

    if (!empty($authorization) && preg_match('/Bearer\s(\S+)/', $authorization, $matches)) {
        $token = $matches[1];
        
        $decoded = JWT::decode($token);

        if ($decoded) {
            return $decoded; // Retorna os dados do token (payload)
        }
    }

    // Se falhar, encerramos a requisição com 401
    http_response_code(401);
    echo json_encode(["error" => "Não autorizado. Token ausente, expirado ou inválido."]);
    exit;
}
?>
