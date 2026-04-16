<?php
// /models/Planilha.php
require_once __DIR__ . '/BaseModel.php';
class Planilha extends BaseModel {
    protected $table_name = "planilhas";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (obra_id, itens) VALUES (:obra_id, :itens)";
        $stmt = $this->conn->prepare($query);
        $itens = json_encode($data->itens ?? []);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":itens", $itens);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
