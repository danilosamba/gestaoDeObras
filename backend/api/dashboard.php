<?php
// backend/api/dashboard.php
require_once __DIR__ . '/../auth/middleware.php';
require_once __DIR__ . '/../config/database.php';

handleCors();
header("Content-Type: application/json; charset=UTF-8");

$userAuthInfo = authenticate();
$userData = $userAuthInfo['data'];

$database = new Database();
$db = $database->getConnection();

$empresa_id = $userData['empresa_id'];

try {
    // Obras Ativas
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM obras WHERE empresa_id = ? AND status = 'Em andamento'");
    $stmt->execute([$empresa_id]);
    $obrasAtivas = $stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

    // Total Funcionários
    $stmt = $db->prepare("SELECT COUNT(*) as total FROM usuarios WHERE empresa_id = ? AND status = 'ATIVO'");
    $stmt->execute([$empresa_id]);
    $totalFuncionarios = $stmt->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

    // Saldo Mensal (Simplificado: soma do que foi pago/recebido no mês atual)
    $currentMonth = date('m');
    $currentYear = date('Y');
    
    $stmt = $db->prepare("SELECT 
        SUM(CASE WHEN tipo = 'receber' AND status = 'Pago' THEN valor_atualizado ELSE 0 END) - 
        SUM(CASE WHEN tipo = 'pagar' AND status = 'Pago' THEN valor_atualizado ELSE 0 END) as saldo
        FROM financeiro 
        WHERE empresa_id = ? 
        AND MONTH(vencimento) = ? 
        AND YEAR(vencimento) = ?");
    $stmt->execute([$empresa_id, $currentMonth, $currentYear]);
    $saldoMensal = $stmt->fetch(PDO::FETCH_ASSOC)['saldo'] ?? 0;

    echo json_encode([
        "obrasAtivas" => (int)$obrasAtivas,
        "totalFuncionarios" => (int)$totalFuncionarios,
        "saldoMensal" => (float)$saldoMensal
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["error" => "Internal Server Error", "message" => $e->getMessage()]);
}
?>
