<?php
// backend/api/index.php
require_once __DIR__ . '/../config/database.php';

// Força que a resposta seja no formato JSON
header("Content-Type: application/json; charset=UTF-8");

// Report errors for diagnostics
error_reporting(E_ALL);
ini_set('display_errors', 0); // Do not display as HTML, we will catch them

// Convert errors to exceptions
set_error_handler(function($severity, $message, $file, $line) {
    if (!(error_reporting() & $severity)) return;
    throw new ErrorException($message, 0, $severity, $file, $line);
});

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

    // Auto-update schema logic (Self-healing)
    if (strpos($route, 'usuarios') !== false || strpos($route, 'empresa') !== false || strpos($route, 'obras') !== false || strpos($route, 'diarios') !== false || strpos($route, 'tarefas') !== false || strpos($route, 'fotos') !== false || strpos($route, 'planilhas') !== false || strpos($route, 'cronogramas') !== false || strpos($route, 'orcamentos') !== false || strpos($route, 'fornecedores') !== false || strpos($route, 'solicitacoes-materiais') !== false || strpos($route, 'mapas-cotacao') !== false || strpos($route, 'pedidos-compra') !== false || strpos($route, 'configuracao') !== false || strpos($route, 'tickets') !== false || strpos($route, 'estoque') !== false || strpos($route, 'documentos') !== false) {
        try {
            $database = new Database();
            $db = $database->getConnection();

            // Table: usuarios
            if (strpos($route, 'usuarios') !== false) {
                $stmt = $db->query("DESCRIBE usuarios");
                $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);

                if (!in_array('obra_id', $columns)) {
                    $db->exec("ALTER TABLE usuarios ADD COLUMN obra_id INT");
                    // Add foreign key constraint for obra_id
                    try {
                        $db->exec("ALTER TABLE usuarios ADD CONSTRAINT fk_usuarios_obra FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE SET NULL");
                    } catch (Exception $e) {
                        // Ignore if constraint already exists or if it fails
                    }
                }
                if (!in_array('telefone', $columns)) {
                    $db->exec("ALTER TABLE usuarios ADD COLUMN telefone VARCHAR(20)");
                }
                if (!in_array('data_admissao', $columns)) {
                    $db->exec("ALTER TABLE usuarios ADD COLUMN data_admissao DATE");
                }
            }

            // Table: orcamentos
            if (strpos($route, 'orcamentos') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS orcamentos (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    obra_id INT NOT NULL,
                    parametros LONGTEXT,
                    itens LONGTEXT,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )");
            }

            // Table: planilhas
            if (strpos($route, 'planilhas') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS planilhas (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    obra_id INT NOT NULL,
                    itens LONGTEXT,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )");
            }

            // Table: cronogramas
            if (strpos($route, 'cronogramas') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS cronogramas (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    obra_id INT NOT NULL,
                    periodo_dias INT,
                    num_parcelas INT,
                    data LONGTEXT,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )");
            }

            // Grouping Purchasing related tables for synchronized schema check
            if (strpos($route, 'fornecedores') !== false || strpos($route, 'solicitacoes-materiais') !== false || strpos($route, 'mapas-cotacao') !== false || strpos($route, 'pedidos-compra') !== false) {

                try {
                    // Fornecedores
                    $db->exec("CREATE TABLE IF NOT EXISTS fornecedores (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        nome VARCHAR(255) NOT NULL,
                        telefone VARCHAR(20),
                        email VARCHAR(100),
                        endereco TEXT,
                        uf VARCHAR(2),
                        empresa_id INT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )");

                    // Solicitacoes
                    $db->exec("CREATE TABLE IF NOT EXISTS solicitacoes_materiais (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        numero VARCHAR(50) NOT NULL,
                        titulo VARCHAR(255),
                        obra_id INT,
                        requisitante_id INT,
                        data_solicitacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                        status VARCHAR(50) DEFAULT 'Pendente',
                        itens LONGTEXT,
                        observacao TEXT,
                        empresa_id INT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )");

                    $stmt = $db->query("DESCRIBE solicitacoes_materiais");
                    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
                    if (!in_array('titulo', $cols)) $db->exec("ALTER TABLE solicitacoes_materiais ADD COLUMN titulo VARCHAR(255)");
                    if (!in_array('observacao', $cols)) $db->exec("ALTER TABLE solicitacoes_materiais ADD COLUMN observacao TEXT");
                    if (!in_array('motivo_cancelamento', $cols)) $db->exec("ALTER TABLE solicitacoes_materiais ADD COLUMN motivo_cancelamento TEXT");
                    $db->exec("ALTER TABLE solicitacoes_materiais MODIFY COLUMN itens LONGTEXT");

                    // Mapas Cotacao
                    $db->exec("CREATE TABLE IF NOT EXISTS mapas_cotacao (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        numero_mapa VARCHAR(50) NOT NULL,
                        obra_id INT,
                        status VARCHAR(50) DEFAULT 'Pendente',
                        fornecedores LONGTEXT,
                        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                        empresa_id INT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )");

                    $stmt = $db->query("DESCRIBE mapas_cotacao");
                    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
                    $mapa_updates = [
                        'titulo' => "VARCHAR(255)",
                        'responsavel' => "VARCHAR(255)",
                        'centro_custo' => "VARCHAR(100)",
                        'data_cotacao' => "DATE",
                        'dias_medios' => "INT DEFAULT 30",
                        'primeira_parcela' => "INT DEFAULT 30",
                        'calc_in_percentage' => "BOOLEAN DEFAULT TRUE",
                        'consider_taxes' => "BOOLEAN DEFAULT TRUE",
                        'is_manual_ranking' => "BOOLEAN DEFAULT FALSE",
                        'solicitacao_id' => "INT",
                        'motivo_cancelamento' => "TEXT"
                    ];
                    foreach ($mapa_updates as $col => $type) {
                        if (!in_array($col, $cols)) $db->exec("ALTER TABLE mapas_cotacao ADD COLUMN $col $type");
                    }
                    $db->exec("ALTER TABLE mapas_cotacao MODIFY COLUMN fornecedores LONGTEXT");

                    // Pedidos Compra
                    $db->exec("CREATE TABLE IF NOT EXISTS pedidos_compra (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        numero_pedido VARCHAR(50) NOT NULL,
                        fornecedor_id INT,
                        obra_id INT,
                        solicitacao_id INT,
                        data_pedido DATETIME DEFAULT CURRENT_TIMESTAMP,
                        valor_total DECIMAL(15,2),
                        status VARCHAR(50) DEFAULT 'Pendente',
                        itens LONGTEXT,
                        empresa_id INT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )");

                    $stmt = $db->query("DESCRIBE pedidos_compra");
                    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
                    $pedido_updates = [
                        'centro_custo' => "VARCHAR(100)",
                        'data_cotacao' => "DATE",
                        'dias_medios' => "INT",
                        'primeira_parcela' => "INT",
                        'prazo_entrega' => "INT",
                        'prazo_pagamento' => "INT",
                        'frete' => "DECIMAL(15,2) DEFAULT 0",
                        'caixa_id' => "INT",
                        'categoria' => "VARCHAR(100)",
                        'motivo_cancelamento' => "TEXT"
                    ];
                    foreach ($pedido_updates as $col => $type) {
                        if (!in_array($col, $cols)) $db->exec("ALTER TABLE pedidos_compra ADD COLUMN $col $type");
                    }
                    $db->exec("ALTER TABLE pedidos_compra MODIFY COLUMN itens LONGTEXT");

                    // Financeiro Integration check
                    $stmt = $db->query("DESCRIBE financeiro");
                    $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
                    if (!in_array('pedido_compra_id', $cols)) $db->exec("ALTER TABLE financeiro ADD COLUMN pedido_compra_id INT");
                } catch (Exception $e) {
                    error_log("Erro no self-healing de compras: " . $e->getMessage());
                    throw $e; // Re-throw to be caught by global exception handler
                }
            }

            // Table: empresa
            if (strpos($route, 'empresa') !== false) {
                $stmt = $db->query("DESCRIBE empresa");
                $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
                $colNames = array_column($cols, 'Field');

                $updates = [
                    'cnae' => "VARCHAR(20)",
                    'responsavel_tecnico' => "VARCHAR(255)",
                    'registro_responsavel_tecnico' => "VARCHAR(100)",
                    'tipo_documento' => "VARCHAR(20)",
                    'numero_registro' => "VARCHAR(100)",
                    'modalidade' => "VARCHAR(50)"
                ];

                foreach ($updates as $col => $type) {
                    if (!in_array($col, $colNames)) {
                        $db->exec("ALTER TABLE empresa ADD COLUMN $col $type");
                    }
                }

                // Ensure logo is LONGTEXT
                $db->exec("ALTER TABLE empresa MODIFY COLUMN logo LONGTEXT");
            }

            // Table: obras
            if (strpos($route, 'obras') !== false) {
                $stmt = $db->query("DESCRIBE obras");
                $colNames = $stmt->fetchAll(PDO::FETCH_COLUMN);
                if (in_array('logo_orgao', $colNames)) {
                    $db->exec("ALTER TABLE obras MODIFY COLUMN logo_orgao LONGTEXT");
                }
                if (!in_array('quantidade_obra', $colNames)) {
                    $db->exec("ALTER TABLE obras ADD COLUMN quantidade_obra DECIMAL(15,2)");
                }
                if (!in_array('unidade_medida', $colNames)) {
                    $db->exec("ALTER TABLE obras ADD COLUMN unidade_medida VARCHAR(50)");
                }
                if (!in_array('anexo_art', $colNames)) {
                    $db->exec("ALTER TABLE obras ADD COLUMN anexo_art LONGTEXT");
                }
            }

            // Table: tarefas
            if (strpos($route, 'tarefas') !== false) {
                $stmt = $db->query("DESCRIBE tarefas");
                $colNames = $stmt->fetchAll(PDO::FETCH_COLUMN);
                if (in_array('banner', $colNames)) {
                    $db->exec("ALTER TABLE tarefas MODIFY COLUMN banner LONGTEXT");
                }
                if (!in_array('criado_por', $colNames)) {
                    $db->exec("ALTER TABLE tarefas ADD COLUMN criado_por INT");
                    $db->exec("ALTER TABLE tarefas ADD CONSTRAINT fk_tarefas_criado_por FOREIGN KEY (criado_por) REFERENCES usuarios(id) ON DELETE SET NULL");
                }
                if (!in_array('lido_pelo_responsavel', $colNames)) {
                    $db->exec("ALTER TABLE tarefas ADD COLUMN lido_pelo_responsavel TINYINT(1) DEFAULT 0");
                }
            }

            // Table: relatorios_fotos
            if (strpos($route, 'fotos') !== false) {
                $stmt = $db->query("DESCRIBE relatorios_fotos");
                $colNames = $stmt->fetchAll(PDO::FETCH_COLUMN);
                if (in_array('fotos', $colNames)) {
                    $db->exec("ALTER TABLE relatorios_fotos MODIFY COLUMN fotos LONGTEXT");
                }
            }


            // Table: configuracao
            if (strpos($route, 'configuracao') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS configuracao_acesso_setores (
                    empresa_id INT PRIMARY KEY,
                    dados JSON NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS configuracao_acesso_individual (
                    empresa_id INT PRIMARY KEY,
                    dados JSON NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS configuracao_geral (
                    empresa_id INT PRIMARY KEY,
                    dados JSON NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");
            }

            // Table: tickets
            if (strpos($route, 'tickets') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS tickets (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    codigo VARCHAR(20) NOT NULL,
                    topico VARCHAR(100),
                    titulo VARCHAR(255) NOT NULL,
                    descricao TEXT,
                    status VARCHAR(50) DEFAULT 'Em análise',
                    prioridade VARCHAR(50),
                    empresa_id INT,
                    empresa_nome VARCHAR(255),
                    usuario_id INT,
                    usuario_nome VARCHAR(255),
                    lido_pelo_usuario BOOLEAN DEFAULT TRUE,
                    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS mensagens_ticket (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    ticket_id INT NOT NULL,
                    remetente_id INT,
                    remetente_nome VARCHAR(100),
                    remetente_tipo ENUM('Suporte', 'Usuario') NOT NULL,
                    mensagem TEXT NOT NULL,
                    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
                )");

                // Self-healing columns for tickets
                $stmt = $db->query("DESCRIBE tickets");
                $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);

                if (!in_array('topico', $columns)) {
                    $db->exec("ALTER TABLE tickets ADD COLUMN topico VARCHAR(100)");
                }
                if (!in_array('titulo', $columns)) {
                    $db->exec("ALTER TABLE tickets ADD COLUMN titulo VARCHAR(255)");
                }
                if (!in_array('descricao', $columns)) {
                    $db->exec("ALTER TABLE tickets ADD COLUMN descricao TEXT");
                }
            }

            // Table: estoque
            if (strpos($route, 'estoque') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS estoques (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    obra_id INT,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (obra_id) REFERENCES obras(id) ON DELETE CASCADE,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS estoque_produtos (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    estoque_id INT NOT NULL,
                    codigo VARCHAR(50),
                    nome VARCHAR(255) NOT NULL,
                    unidade_medida VARCHAR(20),
                    estoque_atual DECIMAL(15,2) DEFAULT 0,
                    estoque_minimo DECIMAL(15,2) DEFAULT 0,
                    custo_unitario DECIMAL(15,2) DEFAULT 0,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS estoque_movimentacoes (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    estoque_id INT NOT NULL,
                    produto_id INT NOT NULL,
                    tipo ENUM('entrada', 'saida', 'ajuste') NOT NULL,
                    subtipo VARCHAR(50),
                    quantidade DECIMAL(15,2) NOT NULL,
                    motivo TEXT,
                    usuario_id INT,
                    data_movimentacao DATETIME DEFAULT CURRENT_TIMESTAMP,
                    expedicao_id VARCHAR(50),
                    empresa_id INT NOT NULL,
                    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
                    FOREIGN KEY (produto_id) REFERENCES estoque_produtos(id) ON DELETE CASCADE,
                    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS estoque_expedicoes (
                    id VARCHAR(50) PRIMARY KEY,
                    estoque_id INT NOT NULL,
                    requisitante_id INT,
                    expedidor_id INT,
                    data_expedicao DATETIME DEFAULT CURRENT_TIMESTAMP,
                        itens LONGTEXT,
                    empresa_id INT NOT NULL,
                    FOREIGN KEY (estoque_id) REFERENCES estoques(id) ON DELETE CASCADE,
                    FOREIGN KEY (requisitante_id) REFERENCES usuarios(id) ON DELETE SET NULL,
                    FOREIGN KEY (expedidor_id) REFERENCES usuarios(id) ON DELETE SET NULL,
                    FOREIGN KEY (empresa_id) REFERENCES empresa(id) ON DELETE CASCADE
                )");

                    $db->exec("ALTER TABLE estoque_expedicoes MODIFY COLUMN itens LONGTEXT");
            }

            // Table: documentos
            if (strpos($route, 'documentos') !== false) {
                $db->exec("CREATE TABLE IF NOT EXISTS documentos_listas (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    obra_id INT NOT NULL,
                    ordem INT DEFAULT 0,
                    titulo VARCHAR(255) NOT NULL,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )");

                $db->exec("CREATE TABLE IF NOT EXISTS documentos_cards (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    lista_id INT NOT NULL,
                    obra_id INT NOT NULL,
                    ordem INT DEFAULT 0,
                    titulo VARCHAR(255) NOT NULL,
                    descricao TEXT,
                    observacoes TEXT,
                    possui_validade BOOLEAN DEFAULT FALSE,
                    data_validade DATE,
                    tags LONGTEXT,
                    anexos LONGTEXT,
                    comentarios LONGTEXT,
                    checklist LONGTEXT,
                    empresa_id INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )");

                $stmt = $db->query("DESCRIBE documentos_cards");
                $cols = $stmt->fetchAll(PDO::FETCH_COLUMN);
                $json_cols = ['tags', 'anexos', 'comentarios', 'checklist'];
                foreach ($json_cols as $col) {
                    if (in_array($col, $cols)) {
                        $db->exec("ALTER TABLE documentos_cards MODIFY COLUMN $col LONGTEXT");
                    }
                }
            }

            // Table: diarios
            if (strpos($route, 'diarios') !== false) {
                $stmt = $db->query("DESCRIBE diarios");
                $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);

                $diario_updates = [
                    'condicao_climatica' => "VARCHAR(100)",
                    'clima_manha' => "VARCHAR(50)",
                    'clima_tarde' => "VARCHAR(50)",
                    'mao_de_obra' => "LONGTEXT",
                    'descricao_servicos' => "LONGTEXT",
                    'entrega_materiais' => "LONGTEXT",
                    'ocorrencias' => "LONGTEXT",
                    'observacoes_fiscalizacao' => "LONGTEXT",
                    'equipamentos' => "LONGTEXT",
                    'anexos' => "LONGTEXT",
                    'empresa_id' => "INT",
                    'condicao_area' => "LONGTEXT",
                    'efetivo' => "LONGTEXT",
                    'atividades' => "LONGTEXT"
                ];

                foreach ($diario_updates as $col => $type) {
                    if (!in_array($col, $columns)) {
                        $db->exec("ALTER TABLE diarios ADD COLUMN $col $type");
                    } else if (in_array($type, ["LONGTEXT", "TEXT", "JSON"])) {
                        // Ensure large fields are indeed LONGTEXT
                        $db->exec("ALTER TABLE diarios MODIFY COLUMN $col LONGTEXT");
                    }
                }
            }
        } catch (Exception $e) {
            // Silently fail if schema update fails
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
        'planilhas' => 'planilhas.php',
        'cronogramas' => 'cronogramas.php',
        'orcamentos' => 'orcamentos.php',
        'fornecedores' => 'fornecedores.php',
        'solicitacoes-materiais' => 'solicitacoes-materiais.php',
        'mapas-cotacao' => 'mapas-cotacao.php',
        'pedidos-compra' => 'pedidos-compra.php',
        'tickets' => 'tickets.php',
        'estoque-expedicoes' => 'estoque-expedicoes.php',
        'estoque-movimentacoes' => 'estoque-movimentacoes.php',
        'estoque-produtos' => 'estoque-produtos.php',
        'estoques' => 'estoques.php',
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
