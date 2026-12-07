<?php
// backend/models/BaseModel.php

class BaseModel {
    protected $db;
    protected $table_name;
    protected $json_fields = [];

    public function __construct($db) {
        $this->db = $db;
    }

    protected function decodeJsonFields($row) {
        if (!$row || empty($this->json_fields)) return $row;
        foreach ($this->json_fields as $field) {
            if (isset($row[$field]) && is_string($row[$field])) {
                $decoded = json_decode($row[$field], true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $row[$field] = $decoded;
                }
            }
        }
        return $row;
    }

    /**
     * Retorna apenas as colunas que realmente existem na tabela.
     * Evita erros de "Unknown column" quando o frontend envia campos extras.
     */
    protected function filterDataBySchema($data) {
        if (!is_array($data)) return [];
        try {
            $stmt = $this->db->prepare("DESCRIBE " . $this->table_name);
            $stmt->execute();
            $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

            if (!$columns) return $data;

            $schema = [];
            foreach ($columns as $col) {
                $schema[$col['Field']] = [
                    'Type' => strtolower($col['Type']),
                    'Null' => strtolower($col['Null'] ?? '') === 'yes'
                ];
            }

            $filtered = [];
            foreach ($data as $key => $value) {
                if (array_key_exists($key, $schema)) {
                    // Transforma strings vazias em NULL para colunas numéricas ou de data que permitem NULL.
                    // Isso evita erros de "Integrity constraint violation" em chaves estrangeiras.
                    if ($value === "") {
                        $type = $schema[$key]['Type'];
                        $isNullable = $schema[$key]['Null'];
                        
                        $isNumeric = strpos($type, 'int') !== false || strpos($type, 'decimal') !== false || strpos($type, 'float') !== false || strpos($type, 'double') !== false;
                        $isDate = strpos($type, 'date') !== false || strpos($type, 'time') !== false;
                        
                        if ($isNullable && ($isNumeric || $isDate)) {
                            $value = null;
                        }
                    }
                    $filtered[$key] = $value;
                }
            }
            return $filtered;
        } catch (Exception $e) {
            error_log("Erro no filterDataBySchema para {$this->table_name}: " . $e->getMessage());
            return $data;
        }
    }

    public function getAll($empresa_id = null, $order = "id DESC") {
        $query = "SELECT * FROM " . $this->table_name;

        if ($empresa_id !== null) {
            $query .= " WHERE empresa_id = :empresa_id";
        } else {
            // Se empresa_id for null, pode ser um Super Admin.
            // Dependendo da lógica de negócio, Super Admin vê TUDO ou nada vinculado a empresa.
            // Vamos assumir que se for null, ele vê registros onde empresa_id também é null.
            // Para ver TUDO, não deveria passar nada no WHERE.
            // Como a maioria das tabelas TEM empresa_id, se for Super Admin (null), talvez ele queira ver todos.
            // Ajuste: Se empresa_id for estritamente null, não filtramos por empresa_id para permitir que Super Admin veja tudo.
        }

        $query .= " ORDER BY " . $order;
        $stmt = $this->db->prepare($query);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        $stmt->execute();
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($rows as &$row) {
            $row = $this->decodeJsonFields($row);
        }

        return $rows;
    }

    public function getById($id, $empresa_id = null) {
        $query = "SELECT * FROM " . $this->table_name . " WHERE id = :id";

        if ($empresa_id !== null) {
            $query .= " AND empresa_id = :empresa_id";
        }

        $query .= " LIMIT 0,1";
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        $stmt->execute();
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $this->decodeJsonFields($row);
    }

    public function create($data) {
        $originalData = $data;
        $data = $this->filterDataBySchema($data);
        $fields = array_keys($data);
        $placeholders = ":" . implode(", :", $fields);
        $field_list = implode(", ", $fields);

        $query = "INSERT INTO " . $this->table_name . " ($field_list) VALUES ($placeholders)";
        $stmt = $this->db->prepare($query);

        foreach ($data as $key => $val) {
            if (is_array($val) || is_object($val)) {
                $val = json_encode($val);
            }
            $stmt->bindValue(":" . $key, $val);
        }

        try {
            if ($stmt->execute()) {
                $lastId = $this->db->lastInsertId();
                return $lastId ?: ($originalData['id'] ?? true);
            }
        } catch (PDOException $e) {
            error_log("Erro no BaseModel::create para {$this->table_name}: " . $e->getMessage());
            throw $e;
        }
        return false;
    }

    public function update($id, $data, $empresa_id = null) {
        $data = $this->filterDataBySchema($data);
        if (empty($data)) return true; // Nada para atualizar

        $sets = [];
        foreach ($data as $key => $val) {
            $sets[] = "$key = :$key";
        }
        $set_string = implode(", ", $sets);

        $query = "UPDATE " . $this->table_name . " SET $set_string WHERE id = :id";

        if ($empresa_id !== null) {
            $query .= " AND empresa_id = :empresa_id";
        }

        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        foreach ($data as $key => $val) {
            if (is_array($val) || is_object($val)) {
                $val = json_encode($val);
            }
            $stmt->bindValue(":" . $key, $val);
        }

        try {
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Erro no BaseModel::update para {$this->table_name}: " . $e->getMessage());
            throw $e;
        }
    }

    public function delete($id, $empresa_id = null) {
        $query = "DELETE FROM " . $this->table_name . " WHERE id = :id";

        if ($empresa_id !== null) {
            $query .= " AND empresa_id = :empresa_id";
        }

        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':id', $id);

        if ($empresa_id !== null) {
            $stmt->bindParam(':empresa_id', $empresa_id);
        }

        return $stmt->execute();
    }
}
?>
