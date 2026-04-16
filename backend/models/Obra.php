<?php
// /models/Obra.php
require_once __DIR__ . '/BaseModel.php';

class Obra extends BaseModel {
    protected $table_name = "obras";

    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . "
                (nome, n_contrato, contratante, endereco, cidade, estado, cno, n_art, fiscal, telefone_fiscal, email_fiscal, data_inicio, data_termino, prazo, valor, logo_orgao, objeto_contrato, status)
                VALUES (:nome, :n_contrato, :contratante, :endereco, :cidade, :estado, :cno, :n_art, :fiscal, :telefone_fiscal, :email_fiscal, :data_inicio, :data_termino, :prazo, :valor, :logo_orgao, :objeto_contrato, :status)";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":n_contrato", $data->n_contrato);
        $stmt->bindParam(":contratante", $data->contratante);
        $stmt->bindParam(":endereco", $data->endereco);
        $stmt->bindParam(":cidade", $data->cidade);
        $stmt->bindParam(":estado", $data->estado);
        $stmt->bindParam(":cno", $data->cno);
        $stmt->bindParam(":n_art", $data->n_art);
        $stmt->bindParam(":fiscal", $data->fiscal);
        $stmt->bindParam(":telefone_fiscal", $data->telefone_fiscal);
        $stmt->bindParam(":email_fiscal", $data->email_fiscal);
        $stmt->bindParam(":data_inicio", $data->data_inicio);
        $stmt->bindParam(":data_termino", $data->data_termino);
        $stmt->bindParam(":prazo", $data->prazo);
        $stmt->bindParam(":valor", $data->valor);
        $stmt->bindParam(":logo_orgao", $data->logo_orgao);
        $stmt->bindParam(":objeto_contrato", $data->objeto_contrato);
        $stmt->bindParam(":status", $data->status);

        if($stmt->execute()) {
            return $this->conn->lastInsertId();
        }
        return false;
    }

    public function update($data) {
        $query = "UPDATE " . $this->table_name . " SET
                    nome = :nome, n_contrato = :n_contrato, contratante = :contratante, endereco = :endereco, cidade = :cidade, estado = :estado, cno = :cno, n_art = :n_art, fiscal = :fiscal, telefone_fiscal = :telefone_fiscal, email_fiscal = :email_fiscal, data_inicio = :data_inicio, data_termino = :data_termino, prazo = :prazo, valor = :valor, logo_orgao = :logo_orgao, objeto_contrato = :objeto_contrato, status = :status
                  WHERE id = :id";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":n_contrato", $data->n_contrato);
        $stmt->bindParam(":contratante", $data->contratante);
        $stmt->bindParam(":endereco", $data->endereco);
        $stmt->bindParam(":cidade", $data->cidade);
        $stmt->bindParam(":estado", $data->estado);
        $stmt->bindParam(":cno", $data->cno);
        $stmt->bindParam(":n_art", $data->n_art);
        $stmt->bindParam(":fiscal", $data->fiscal);
        $stmt->bindParam(":telefone_fiscal", $data->telefone_fiscal);
        $stmt->bindParam(":email_fiscal", $data->email_fiscal);
        $stmt->bindParam(":data_inicio", $data->data_inicio);
        $stmt->bindParam(":data_termino", $data->data_termino);
        $stmt->bindParam(":prazo", $data->prazo);
        $stmt->bindParam(":valor", $data->valor);
        $stmt->bindParam(":logo_orgao", $data->logo_orgao);
        $stmt->bindParam(":objeto_contrato", $data->objeto_contrato);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":id", $data->id);

        if($stmt->execute()) {
            return true;
        }
        return false;
    }
}
?>
