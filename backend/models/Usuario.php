<?php
// /models/Usuario.php
require_once __DIR__ . '/BaseModel.php';

class Usuario extends BaseModel {
    protected $table_name = "usuarios";

    public function create($data) {
        $query = "INSERT INTO " . $this->table_name . "
                (nome, email, cpf, funcao, setor, perfil, status, senha, acesso_sistema)
                VALUES (:nome, :email, :cpf, :funcao, :setor, :perfil, :status, :senha, :acesso_sistema)";

        $stmt = $this->conn->prepare($query);

        $senha_hash = password_hash($data->senha, PASSWORD_DEFAULT);

        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":cpf", $data->cpf);
        $stmt->bindParam(":funcao", $data->funcao);
        $stmt->bindParam(":setor", $data->setor);
        $stmt->bindParam(":perfil", $data->perfil);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":senha", $senha_hash);
        $stmt->bindParam(":acesso_sistema", $data->acesso_sistema, PDO::PARAM_BOOL);

        if($stmt->execute()) {
            return $this->conn->lastInsertId();
        }
        return false;
    }

    public function update($data) {
        $query = "UPDATE " . $this->table_name . " SET
                    nome = :nome,
                    email = :email,
                    cpf = :cpf,
                    funcao = :funcao,
                    setor = :setor,
                    perfil = :perfil,
                    status = :status,
                    acesso_sistema = :acesso_sistema";

        if (!empty($data->senha)) {
            $query .= ", senha = :senha";
        }

        $query .= " WHERE id = :id";

        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":nome", $data->nome);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":cpf", $data->cpf);
        $stmt->bindParam(":funcao", $data->funcao);
        $stmt->bindParam(":setor", $data->setor);
        $stmt->bindParam(":perfil", $data->perfil);
        $stmt->bindParam(":status", $data->status);
        $stmt->bindParam(":acesso_sistema", $data->acesso_sistema, PDO::PARAM_BOOL);
        $stmt->bindParam(":id", $data->id);

        if (!empty($data->senha)) {
            $senha_hash = password_hash($data->senha, PASSWORD_DEFAULT);
            $stmt->bindParam(":senha", $senha_hash);
        }

        if($stmt->execute()) {
            return true;
        }
        return false;
    }

    public function login($email, $senha) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE email = ? LIMIT 0,1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(1, $email);
        $stmt->execute();

        if($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if(password_verify($senha, $row['senha'])) {
                return $row;
            }
        }
        return false;
    }

    public function logAccess($usuario_id, $ip) {
        $query = "INSERT INTO logs_acesso (usuario_id, ip_address) VALUES (?, ?)";
        $stmt = $this->conn->prepare($query);
        $stmt->execute([$usuario_id, $ip]);
    }
}
?>
