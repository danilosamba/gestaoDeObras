<?php
// /config/database.php

/**
 * Classe para gerenciar a conexão com o banco de dados MySQL via PDO.
 */
class Database {
    private $host = "localhost";
    private $db_name = "inoves66_adgestaopro";
    private $username = "inoves66_gestaoproad";
    private $password = "U55wgan@";
    public $conn;

    /**
     * Retorna a conexão com o banco ou finaliza o script enviando erro em JSON.
     */
    public function getConnection() {
        $this->conn = null;

        try {
            // Evita a injeção de dependências no charset para suporte total ao UTF-8
            $this->conn = new PDO("mysql:host=" . $this->host . ";dbname=" . $this->db_name . ";charset=utf8mb4", $this->username, $this->password);
            
            // Define o modo de erro como exceção para facilitar o debug/try-catch
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch(PDOException $exception) {
            http_response_code(500);
            echo json_encode(["error" => "Erro de conexão com o banco de dados."]);
            exit;
        }

        return $this->conn;
    }
}
?>
