<?php
// /models/Diario.php
require_once __DIR__ . '/BaseModel.php';
class Diario extends BaseModel {
    protected $table_name = "diarios";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (obra_id, data, clima_manha, clima_tarde, condicao_area, efetivo, equipamentos, atividades, ocorrencias, anexos) VALUES (:obra_id, :data, :clima_manha, :clima_tarde, :condicao_area, :efetivo, :equipamentos, :atividades, :ocorrencias, :anexos)";
        $stmt = $this->conn->prepare($query);
        $efetivo = json_encode($data->efetivo ?? []);
        $equipamentos = json_encode($data->equipamentos ?? []);
        $anexos = json_encode($data->anexos ?? []);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":data", $data->data);
        $stmt->bindParam(":clima_manha", $data->clima_manha);
        $stmt->bindParam(":clima_tarde", $data->clima_tarde);
        $stmt->bindParam(":condicao_area", $data->condicao_area);
        $stmt->bindParam(":efetivo", $efetivo);
        $stmt->bindParam(":equipamentos", $equipamentos);
        $stmt->bindParam(":atividades", $data->atividades);
        $stmt->bindParam(":ocorrencias", $data->ocorrencias);
        $stmt->bindParam(":anexos", $anexos);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
