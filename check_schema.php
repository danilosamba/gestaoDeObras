<?php
require_once __DIR__ . '/backend/config/database.php';

$database = new Database();
$db = $database->getConnection();

if (!$db) {
    echo "Connection failed\n";
    exit;
}

$tables = ['empresa', 'obras', 'tarefas'];
foreach ($tables as $table) {
    echo "Table: $table\n";
    try {
        $stmt = $db->query("DESCRIBE $table");
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            if (in_array($row['Field'], ['logo', 'logo_orgao', 'banner'])) {
                print_r($row);
            }
        }
    } catch (Exception $e) {
        echo "Error describing $table: " . $e->getMessage() . "\n";
    }
    echo "-------------------\n";
}
