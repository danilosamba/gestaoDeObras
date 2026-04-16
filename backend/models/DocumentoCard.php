<?php
// /models/DocumentoCard.php
require_once __DIR__ . '/BaseModel.php';
class DocumentoCard extends BaseModel {
    protected $table_name = "documentos_cards";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (lista_id, obra_id, titulo, descricao, ordem, anexos) VALUES (:lista_id, :obra_id, :titulo, :descricao, :ordem, :anexos)";
        $stmt = $this->conn->prepare($query);
        $anexos = json_encode($data->anexos ?? []);
        $stmt->bindParam(":lista_id", $data->lista_id);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":titulo", $data->titulo);
        $stmt->bindParam(":descricao", $data->descricao);
        $stmt->bindParam(":ordem", $data->ordem);
        $stmt->bindParam(":anexos", $anexos);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
