<?php
// backend/api/auth-helper.php

function getModulePermission($db, $userData, $moduleName) {
    if ($userData['perfil'] === 'Administrador' || $userData['perfil'] === 'Administrador do Sistema' || $userData['perfil'] === 'Super Admin') {
        return 'Total';
    }

    $empresa_id = $userData['empresa_id'];
    $user_id = $userData['id'];
    $setor = $userData['setor'] ?? null;

    // Check individual access
    $stmt = $db->prepare("SELECT dados FROM configuracao_acesso_individual WHERE empresa_id = ?");
    $stmt->execute([$empresa_id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row) {
        $dados = json_decode($row['dados'], true);
        if (isset($dados[$user_id]) && isset($dados[$user_id][$moduleName])) {
            return $dados[$user_id][$moduleName];
        }
    }

    // Check sector access
    $stmt = $db->prepare("SELECT dados FROM configuracao_acesso_setores WHERE empresa_id = ?");
    $stmt->execute([$empresa_id]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if ($row && $setor) {
        $dados = json_decode($row['dados'], true);
        if (isset($dados[$moduleName]) && isset($dados[$moduleName][$setor])) {
            return $dados[$moduleName][$setor];
        }
    }

    // Check if there is any configuration at all
    $stmt = $db->prepare("SELECT 1 FROM configuracao_acesso_setores WHERE empresa_id = ? LIMIT 1");
    $stmt->execute([$empresa_id]);
    $hasSectorConfig = $stmt->fetch();

    $stmt = $db->prepare("SELECT 1 FROM configuracao_acesso_individual WHERE empresa_id = ? LIMIT 1");
    $stmt->execute([$empresa_id]);
    $hasIndividualConfig = $stmt->fetch();

    if (!$hasSectorConfig && !$hasIndividualConfig) {
        return 'Total';
    }

    return 'Nenhum';
}

function checkStockPermission($db, $userData, $method, $obra_id = null) {
    $permission = getModulePermission($db, $userData, 'Estoque');
    
    // 1. users with 'Nenhum' (None) permission cannot access at all
    if ($permission === 'Nenhum') {
        return false;
    }

    // 2. users with 'Consulta' (Read-only) can only use GET
    if ($permission === 'Consulta' && $method !== 'GET') {
        return false;
    }

    // 3. Privileged profiles can access any obra if they have 'Total' access
    $privilegedProfiles = ['Administrador', 'Administrador do Sistema', 'Super Admin', 'Eng. Responsável Técnico', 'Diretor / Sócio', 'Gerente de Projetos', 'Financeiro'];
    if (in_array($userData['perfil'], $privilegedProfiles)) {
        return true;
    }

    // 4. Other profiles are restricted to their assigned obra
    if ($obra_id !== null && $userData['obra_id'] != $obra_id) {
        return false;
    }

    return true;
}
?>
