import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'inoves66_gobrasadmin',
  password: process.env.DB_PASSWORD || 'U55wgan@',
  database: process.env.DB_NAME || 'inoves66_gobras',
};

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export async function initDB() {
  let connection;
  try {
    // First, connect without a database to ensure it exists
    connection = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``);
    await connection.query(`USE \`${dbConfig.database}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS empresa (
        id INT AUTO_INCREMENT PRIMARY KEY,
        razao_social VARCHAR(255),
        nome_fantasia VARCHAR(255),
        cnpj VARCHAR(20),
        endereco TEXT,
        telefone VARCHAR(20),
        email VARCHAR(255),
        logo TEXT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        cpf VARCHAR(255) UNIQUE NOT NULL,
        funcao VARCHAR(255),
        setor VARCHAR(255),
        perfil VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'PENDENTE',
        senha VARCHAR(255) NOT NULL,
        acesso_sistema TINYINT(1) DEFAULT 1,
        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS obras (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        n_contrato VARCHAR(255),
        contratante VARCHAR(255),
        endereco TEXT,
        cidade VARCHAR(255),
        estado VARCHAR(100),
        cno VARCHAR(255),
        n_art VARCHAR(255),
        fiscal VARCHAR(255),
        telefone_fiscal VARCHAR(50),
        email_fiscal VARCHAR(255),
        data_inicio DATE,
        data_termino DATE,
        prazo INT,
        valor DOUBLE,
        logo_orgao TEXT,
        status VARCHAR(50) DEFAULT 'Ativa'
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS tarefas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        descricao TEXT,
        obra_id INT,
        responsavel_id INT,
        data_limite DATE,
        prioridade VARCHAR(50),
        status VARCHAR(50) DEFAULT 'Pendente',
        FOREIGN KEY (obra_id) REFERENCES obras(id),
        FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS financeiro (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tipo VARCHAR(50) NOT NULL,
        descricao VARCHAR(255) NOT NULL,
        pessoa VARCHAR(255) NOT NULL,
        vencimento DATE NOT NULL,
        valor_original DOUBLE NOT NULL,
        recorrente TINYINT(1) DEFAULT 0,
        parcelas INT DEFAULT 1,
        grupo VARCHAR(100),
        obra_id INT,
        multa_valor DOUBLE DEFAULT 0,
        multa_tipo VARCHAR(50),
        juros_valor DOUBLE DEFAULT 0,
        juros_periodo VARCHAR(50),
        status VARCHAR(50) DEFAULT 'pendente',
        codigo_barras TEXT,
        anexo TEXT,
        FOREIGN KEY (obra_id) REFERENCES obras(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS auditoria (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT,
        acao VARCHAR(255) NOT NULL,
        detalhes TEXT,
        data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS diarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        obra_id INT NOT NULL,
        data VARCHAR(50) NOT NULL,
        clima_manha VARCHAR(100),
        clima_tarde VARCHAR(100),
        mao_de_obra TEXT,
        descricao_servicos TEXT,
        entrega_materiais TEXT,
        ocorrencias TEXT,
        observacoes_fiscalizacao TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (obra_id) REFERENCES obras(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS relatorios_fotos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        obra_id INT NOT NULL,
        data VARCHAR(50) NOT NULL,
        observacao_geral TEXT,
        fotos TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (obra_id) REFERENCES obras(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // Insert default admin if no users exist
    const [rows]: any = await connection.query('SELECT COUNT(*) as count FROM usuarios');
    if (rows[0].count === 0) {
      const hash = bcrypt.hashSync('admin123', 10);
      await connection.query(`
        INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, ['Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', hash]);
    }
    console.log('Database initialized successfully');
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
       console.warn('[DB] Connection refused during init. Ensure MySQL is running.');
    } else {
       console.error('Failed to initialize database:', error);
       throw error;
    }
  } finally {
    if (connection) await connection.end();
  }
}

export default pool;
