<?php
// /models/RelatorioFoto.php
require_once __DIR__ . '/BaseModel.php';
class RelatorioFoto extends BaseModel {
    protected $table_name = "relatorios_fotos";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (obra_id, data, n_medicao, observacao_geral, fotos) VALUES (:obra_id, :data, :n_medicao, :observacao_geral, :fotos)";
        $stmt = $this->conn->prepare($query);
        $fotos = json_encode($data->fotos ?? []);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":data", $data->data);
        $stmt->bindParam(":n_medicao", $data->n_medicao);
        $stmt->bindParam(":observacao_geral", $data->observacao_geral);
        $stmt->bindParam(":fotos", $fotos);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
