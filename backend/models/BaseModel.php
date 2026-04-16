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

    public function getAll($empresa_id = null, $order = "id DESC") {
        $query = "SELECT * FROM " . $this->table_name;

        if ($empresa_id !== null) {
            $query .= " WHERE empresa_id = :empresa_id";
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
        $fields = array_keys($data);
        $placeholders = ":" . implode(", :", $fields);
        $field_list = implode(", ", $fields);

        $query = "INSERT INTO " . $this->table_name . " ($field_list) VALUES ($placeholders)";
        $stmt = $this->db->prepare($query);

        foreach ($data as $key => &$val) {
            if (is_array($val) || is_object($val)) {
                $val = json_encode($val);
            }
            $stmt->bindParam(":" . $key, $val);
        }

        if ($stmt->execute()) {
            return $this->db->lastInsertId();
        }
        return false;
    }

    public function update($id, $data, $empresa_id = null) {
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

        foreach ($data as $key => &$val) {
            if (is_array($val) || is_object($val)) {
                $val = json_encode($val);
            }
            $stmt->bindParam(":" . $key, $val);
        }

        return $stmt->execute();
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
