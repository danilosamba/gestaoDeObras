<?php
// /models/Financeiro.php
require_once __DIR__ . '/BaseModel.php';
class Financeiro extends BaseModel {
    protected $table_name = "financeiro";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (tipo, descricao, pessoa, vencimento, valor_original, recorrente, parcelas, grupo, obra_id, conta_id, categoria, multa_valor, multa_tipo, juros_valor, juros_periodo, status, codigo_barras, anexos) VALUES (:tipo, :descricao, :pessoa, :vencimento, :valor_original, :recorrente, :parcelas, :grupo, :obra_id, :conta_id, :categoria, :multa_valor, :multa_tipo, :juros_valor, :juros_periodo, :status, :codigo_barras, :anexos)";
        $stmt = $this->conn->prepare($query);
        $anexos = json_encode($data->anexos ?? []);
        $stmt->bindParam(":tipo", $data->tipo);
        $stmt->bindParam(":descricao", $data->descricao);
        $stmt->bindParam(":pessoa", $data->pessoa);
        $stmt->bindParam(":vencimento", $data->vencimento);
        $stmt->bindParam(":valor_original", $data->valor_original);
        $stmt->bindParam(":recorrente", $data->recorrente, PDO::PARAM_INT);
        $stmt->bindParam(":parcelas", $data->parcelas);
        $stmt->bindParam(":grupo", $data->grupo);
        $stmt->bindParam(":obra_id", $data->obra_id);
        $stmt->bindParam(":conta_id", $data->conta_id);
        $stmt->bindParam(":categoria", $data->categoria);
        $stmt->bindParam(":multa_valor", $data->multa_valor);
        $stmt->bindParam(":multa_tipo", $data->multa_tipo);
        $stmt->bindParam(":juros_valor", $data->juros_valor);
        $stmt->bindParam(":juros_periodo", $data->juros_periodo);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":codigo_barras", $data->codigo_barras);
        $stmt->bindParam(":anexos", $anexos);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
