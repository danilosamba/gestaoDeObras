<?php
// /models/Tarefa.php
require_once __DIR__ . '/BaseModel.php';
class Tarefa extends BaseModel {
    protected $table_name = "tarefas";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (titulo, descricao, obra_id, responsavel_id, data_limite, prioridade, status, banner, anexos) VALUES (:titulo, :descricao, :obra_id, :responsavel_id, :data_limite, :prioridade, :status, :banner, :anexos)";
        $stmt = $this->conn->prepare($query);
        $anexos = json_encode($data->anexos ?? []);
        $stmt->bindParam(":titulo", $data->titulo);
        $stmt->bindParam(":descricao", $data->descricao);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":responsavel_id", $data->responsavel_id);
        $stmt->bindParam(":data_limite", $data->data_limite);
        $stmt->bindParam(":prioridade", $data->prioridade);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":banner", $data->banner);
        $stmt->bindParam(":anexos", $anexos);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
    public function update($data) {
        $query = "UPDATE " . $this->table_name . " SET titulo = :titulo, descricao = :descricao, obra_id = :obra_id, responsavel_id = :responsavel_id, data_limite = :data_limite, prioridade = :prioridade, status = :status, banner = :banner, anexos = :anexos WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $anexos = json_encode($data->anexos ?? []);
        $stmt->bindParam(":titulo", $data->titulo);
        $stmt->bindParam(":descricao", $data->descricao);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":responsavel_id", $data->responsavel_id);
        $stmt->bindParam(":data_limite", $data->data_limite);
        $stmt->bindParam(":prioridade", $data->prioridade);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":banner", $data->banner);
        $stmt->bindParam(":anexos", $anexos);
        $stmt->bindParam(":id", $data->id);
        return $stmt->execute();
    }
}
?>
