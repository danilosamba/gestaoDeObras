<?php
// /models/Medicao.php
require_once __DIR__ . '/BaseModel.php';
class Medicao extends BaseModel {
    protected $table_name = "medicoes";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (obra_id, numero, data_inicio, data_fim, status, itens) VALUES (:obra_id, :numero, :data_inicio, :data_fim, :status, :itens)";
        $stmt = $this->conn->prepare($query);
        $itens = json_encode($data->itens ?? []);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":numero", $data->numero);
        $stmt->bindParam(":data_inicio", $data->data_inicio);
        $stmt->bindParam(":data_fim", $data->data_fim);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":itens", $itens);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
