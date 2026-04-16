<?php
// /models/ContaBancaria.php
require_once __DIR__ . '/BaseModel.php';
class ContaBancaria extends BaseModel {
    protected $table_name = "contas_bancarias";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (nome, banco, agencia, conta, saldo_inicial, saldo_atual) VALUES (:nome, :banco, :agencia, :conta, :saldo_inicial, :saldo_atual)";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":banco", $data->banco);
        $stmt->bindParam(":agencia", $data->agencia);
        $stmt->bindParam(":conta", $data->conta);
        $stmt->bindParam(":saldo_inicial", $data->saldo_inicial);
        $stmt->bindParam(":saldo_atual", $data->saldo_atual);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
}
?>
