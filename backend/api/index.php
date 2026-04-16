<?php
// backend/api/index.php

// Define basic paths
$request = $_SERVER['REQUEST_URI'];
$basePath = '/api/';

// Remove query string for routing
$path = parse_url($request, PHP_URL_PATH);
if (strpos($path, $basePath) === 0) {
    $route = substr($path, strlen($basePath));
} else {
    $route = ltrim($path, '/');
}

// Simple routing logic
$routes = [
    'auth/login' => 'login.php',
    'login' => 'login.php',
    'usuarios' => 'usuarios.php',
    'empresa' => 'empresa.php',
    'obras' => 'obras.php',
    'diarios' => 'diarios.php',
    'fotos' => 'fotos.php',
    'medicoes' => 'medicoes.php',
    'financeiro' => 'financeiro.php',
    'contas-bancarias' => 'contas-bancarias.php',
    'caixas' => 'caixas.php',
    'tarefas' => 'tarefas.php',
    'equipamentos' => 'equipamentos.php',
    'documentos-listas' => 'documentos-listas.php',
    'documentos-cards' => 'documentos-cards.php'
];

// Handle exact matches and prefixes
$handler = null;
foreach ($routes as $pattern => $file) {
    if ($route === $pattern || strpos($route, $pattern . '/') === 0) {
        $handler = $file;
        break;
    }
}

if ($handler && file_exists(__DIR__ . '/' . $handler)) {
    require_once __DIR__ . '/' . $handler;
} else {
    http_response_code(404);
    echo json_encode(["error" => "Endpoint not found", "route" => $route]);
}
?>
