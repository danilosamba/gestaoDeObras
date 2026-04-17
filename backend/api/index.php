<?php
// backend/api/index.php
require_once __DIR__ . '/../config/database.php';

// Força que a resposta seja no formato JSON
header("Content-Type: application/json; charset=UTF-8");

// Report errors for diagnostics
error_reporting(E_ALL);
ini_set('display_errors', 0); // Do not display as HTML, we will catch them

set_exception_handler(function($e) {
    http_response_code(500);
    echo json_encode([
        "error" => "Internal Server Error",
        "message" => $e->getMessage(),
        "file" => $e->getFile(),
        "line" => $e->getLine(),
        "trace" => $e->getTraceAsString()
    ]);
    exit;
});

// Lida com CORS
if (!function_exists('handleCors')) {
    function handleCors() {
        header("Access-Control-Allow-Origin: *");
        header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
        header("Access-Control-Max-Age: 3600");
        header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(200);
            exit();
        }
    }
}
handleCors();

try {
    // Define basic paths
    $request = $_SERVER['REQUEST_URI'];
    $basePath = '/api/';

    // Remove query string for routing
    $path = parse_url($request, PHP_URL_PATH);

    // Tenta encontrar a parte da rota após /api/
    if (strpos($path, $basePath) !== false) {
        $route = substr($path, strpos($path, $basePath) + strlen($basePath));
    } else {
        // Fallback para quando o arquivo é chamado diretamente ou de outra forma
        $route = ltrim($path, '/');
    }

    $route = rtrim($route, '/');

    // Auto-update schema for 'empresa' if needed (Self-healing)
    if (strpos($route, 'super-admin/empresas') !== false || strpos($route, 'empresas') !== false) {
        try {
            $database = new Database();
            $db = $database->getConnection();
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS cnae VARCHAR(20) AFTER cnpj");
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS responsavel_tecnico VARCHAR(255) AFTER email");
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS registro_responsavel_tecnico VARCHAR(100) AFTER responsavel_tecnico");
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS tipo_documento VARCHAR(20) AFTER registro_responsavel_tecnico");
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS numero_registro VARCHAR(100) AFTER tipo_documento");
            $db->exec("ALTER TABLE empresa ADD COLUMN IF NOT EXISTS modalidade VARCHAR(50) AFTER data_termino");
        } catch (Exception $e) {
            // Silently fail if ALTER TABLE fails (e.g. column already exists but IF NOT EXISTS is not supported)
        }
    }

    // Auto-update schema for 'diarios' if needed (Self-healing)
    if (strpos($route, 'diarios') !== false) {
        try {
            $database = new Database();
            $db = $database->getConnection();
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS clima_manha VARCHAR(50) AFTER condicao_climatica");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS clima_tarde VARCHAR(50) AFTER clima_manha");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS mao_de_obra JSON AFTER clima_tarde");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS descricao_servicos TEXT AFTER mao_de_obra");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS entrega_materiais TEXT AFTER descricao_servicos");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS ocorrencias TEXT AFTER entrega_materiais");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS observacoes_fiscalizacao TEXT AFTER ocorrencias");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS equipamentos JSON AFTER observacoes_fiscalizacao");
            $db->exec("ALTER TABLE diarios ADD COLUMN IF NOT EXISTS anexos JSON AFTER equipamentos");
        } catch (Exception $e) {
            // Silently fail
        }
    }

    // Extração de ID da URL (ex: /api/usuarios/123/reset-password -> $_GET['id'] = 123)
    $routeParts = explode('/', $route);
    $newRouteParts = [];
    foreach ($routeParts as $part) {
        if (is_numeric($part) && !isset($_GET['id'])) {
            $_GET['id'] = $part;
        } else {
            $newRouteParts[] = $part;
        }
    }
    $route = implode('/', $newRouteParts);

    // Simple routing logic
    $routes = [
        'auth/login' => 'login.php',
        'login' => 'login.php',
        'usuarios/reset-password' => 'usuarios.php',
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
        'documentos-cards' => 'documentos-cards.php',
        'super-admin/empresas' => 'empresa.php',
        'super-admin/planos' => 'planos.php',
        'empresas' => 'empresa.php',
        'planos' => 'planos.php',
        'configuracao-acesso-setores' => 'configuracoes.php',
        'configuracao-acesso-individual' => 'configuracoes.php',
        'configuracao' => 'configuracoes.php',
        'seed' => 'seed.php'
    ];

    // Handle exact matches and prefixes
    $handler = null;
    foreach ($routes as $pattern => $file) {
        if ($route === $pattern || strpos($route, $pattern . '/') === 0) {
            $handler = $file;
            break;
        }
    }

    // Fallback: Tenta encontrar arquivo .php com o nome da rota se não houver handler explícito
    if (!$handler) {
        $firstPart = explode('/', $route)[0];
        if (file_exists(__DIR__ . '/' . $firstPart . '.php')) {
            $handler = $firstPart . '.php';
        }
    }

    if ($handler && file_exists(__DIR__ . '/' . $handler)) {
        require_once __DIR__ . '/' . $handler;
    } else {
        http_response_code(404);
        echo json_encode([
            "error" => "Endpoint not found",
            "route" => $route,
            "path" => $path,
            "handler_attempted" => $handler,
            "available_routes" => array_keys($routes)
        ]);
    }
} catch (Throwable $t) {
    http_response_code(500);
    echo json_encode([
        "error" => "Internal Server Error",
        "message" => $t->getMessage(),
        "file" => $t->getFile(),
        "line" => $t->getLine()
    ]);
}
?>
