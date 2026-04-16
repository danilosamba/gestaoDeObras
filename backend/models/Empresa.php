<?php
// /models/Empresa.php
require_once __DIR__ . '/BaseModel.php';
class Empresa extends BaseModel {
    protected $table_name = "empresa";
    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . " (razao_social, nome_fantasia, cnpj, endereco, telefone, email, logo) VALUES (:razao_social, :nome_fantasia, :cnpj, :endereco, :telefone, :email, :logo)";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":razao_social", $data->razao_social);
        $stmt->bindParam(":nome_fantasia", $data->nome_fantasia);
        $stmt->bindParam(":cnpj", $data->cnpj);
        $stmt->bindParam(":endereco", $data->endereco);
        $stmt->bindParam(":telefone", $data->telefone);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":logo", $data->logo);
        return $stmt->execute() ? $this->conn->lastInsertId() : false;
    }
    public function update($data) {
        $query = "UPDATE " . $this->table_name . " SET razao_social = :razao_social, nome_fantasia = :nome_fantasia, cnpj = :cnpj, endereco = :endereco, telefone = :telefone, email = :email, logo = :logo WHERE id = :id";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":razao_social", $data->razao_social);
        $stmt->bindParam(":nome_fantasia", $data->nome_fantasia);
        $stmt->bindParam(":cnpj", $data->cnpj);
        $stmt->bindParam(":endereco", $data->endereco);
        $stmt->bindParam(":telefone", $data->telefone);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":logo", $data->logo);
        $stmt->bindParam(":id", $data->id);
        return $stmt->execute();
    }
}
?>
