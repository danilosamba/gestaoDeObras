<?php
// /models/Equipamento.php
require_once __DIR__ . '/BaseModel.php';
class Equipamento extends BaseModel {
    protected $table_name = "equipamentos";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (nome, tipo, patrimonio, obra_id, responsavel_id, status) VALUES (:nome, :tipo, :patrimonio, :obra_id, :responsavel_id, :status)";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":tipo", $data->tipo);
        $stmt->bindParam(":patrimonio", $data->patrimonio);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":responsavel_id", $data->responsavel_id);
        $stmt->bindParam(":status", $data->status);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
    public function update($data) {
        $query = "UPDATE " . $this->table_name . " SET nome = :nome, tipo = :tipo, patrimonio = :patrimonio, obra_id = :obra_id, responsavel_id = :responsavel_id, status = :status WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":tipo", $data->tipo);
        $stmt->bindParam(":patrimonio", $data->patrimonio);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":responsavel_id", $data->responsavel_id);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":id", $data->id);
        return $stmt->execute();
    }
}
?>
