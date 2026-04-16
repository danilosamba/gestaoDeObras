<?php
// /models/DocumentoLista.php
require_once __DIR__ . '/BaseModel.php';
class DocumentoLista extends BaseModel {
    protected $table_name = "documentos_listas";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (obra_id, titulo, ordem) VALUES (:obra_id, :titulo, :ordem)";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":titulo", $data->titulo);
        $stmt->bindParam(":ordem", $data->ordem);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
