<?php
// /auth/middleware.php
require_once __DIR__ . '/jwt.php';

function handleCors() {
    header("Access-Control-Allow-Origin: *");
    header("Content-Type: application/json; charset=UTF-8");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Max-Age: 3600");
    header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit();
    }
}

function authenticate() {
    $authorization = '';

    if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authorization = $_SERVER['HTTP_AUTHORIZATION'];
    } elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $authorization = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    } elseif (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (isset($headers['Authorization'])) {
            $authorization = $headers['Authorization'];
        }
    }

    if (!empty($authorization) && preg_match('/Bearer\s(\S+)/', $authorization, $matches)) {
        $token = $matches[1];
        $decoded = JWT::decode($token);
        if ($decoded) {
            return $decoded;
        }
    }

    http_response_code(401);
    echo json_encode(["error" => "Não autorizado. Token inválido ou ausente."]);
    exit;
}
?>
