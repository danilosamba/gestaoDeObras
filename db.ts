import { createPool } from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'inoves66_gobrasadmin',
  password: process.env.DB_PASSWORD || 'U55wgan@',
  database: process.env.DB_NAME || 'inoves66_gobras',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = createPool(dbConfig);

// Initialize tables
export async function initDB() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS empresa (
        id INT AUTO_INCREMENT PRIMARY KEY,
        razao_social VARCHAR(255),
        nome_fantasia VARCHAR(255),
        cnpj VARCHAR(20),
        endereco VARCHAR(255),
        telefone VARCHAR(20),
        email VARCHAR(255),
        logo TEXT
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        cpf VARCHAR(20) UNIQUE NOT NULL,
        funcao VARCHAR(100),
        perfil VARCHAR(50) NOT NULL,
        status VARCHAR(20) DEFAULT 'PENDENTE',
        senha VARCHAR(255) NOT NULL,
        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS obras (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        n_contrato VARCHAR(100),
        contratante VARCHAR(255),
        endereco VARCHAR(255),
        cidade VARCHAR(100),
        estado VARCHAR(2),
        cno VARCHAR(50),
        n_art VARCHAR(50),
        fiscal VARCHAR(255),
        telefone_fiscal VARCHAR(20),
        email_fiscal VARCHAR(255),
        data_inicio DATE,
        data_termino DATE,
        prazo INT,
        valor DECIMAL(15,2),
        logo_orgao TEXT,
        status VARCHAR(50) DEFAULT 'Ativa'
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS tarefas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        descricao TEXT,
        obra_id INT,
        responsavel_id INT,
        data_limite DATE,
        prioridade VARCHAR(20),
        status VARCHAR(50) DEFAULT 'Pendente',
        FOREIGN KEY (obra_id) REFERENCES obras(id),
        FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS financeiro (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tipo VARCHAR(20) NOT NULL,
        descricao VARCHAR(255) NOT NULL,
        pessoa VARCHAR(255) NOT NULL,
        vencimento DATE NOT NULL,
        valor_original DECIMAL(15,2) NOT NULL,
        recorrente BOOLEAN DEFAULT 0,
        parcelas INT DEFAULT 1,
        grupo VARCHAR(100),
        obra_id INT,
        multa_valor DECIMAL(15,2) DEFAULT 0,
        multa_tipo VARCHAR(20),
        juros_valor DECIMAL(15,2) DEFAULT 0,
        juros_periodo VARCHAR(20),
        status VARCHAR(50) DEFAULT 'pendente',
        codigo_barras VARCHAR(255),
        anexo TEXT,
        FOREIGN KEY (obra_id) REFERENCES obras(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS auditoria (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT,
        acao VARCHAR(255) NOT NULL,
        detalhes TEXT,
        data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS diarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        obra_id INT,
        data DATE NOT NULL,
        responsavel_id INT,
        clima VARCHAR(100),
        mao_de_obra TEXT,
        equipamentos TEXT,
        atividades TEXT,
        observacoes TEXT,
        status VARCHAR(50) DEFAULT 'Pendente',
        FOREIGN KEY (obra_id) REFERENCES obras(id),
        FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS equipamentos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        tipo VARCHAR(100),
        patrimonio VARCHAR(100) UNIQUE,
        status VARCHAR(50) DEFAULT 'Disponível',
        obra_id INT,
        responsavel_id INT,
        FOREIGN KEY (obra_id) REFERENCES obras(id),
        FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS fotos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        obra_id INT,
        diario_id INT,
        url TEXT NOT NULL,
        descricao TEXT,
        data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (obra_id) REFERENCES obras(id),
        FOREIGN KEY (diario_id) REFERENCES diarios(id)
      )
    `);

    // Insert default admin if no users exist
    const [rows]: any = await connection.execute('SELECT * FROM usuarios WHERE email = ?', ['admin@gestaopro.com']);
    if (rows.length === 0) {
      const hash = bcrypt.hashSync('142536', 10);
      await connection.execute(`
        INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, ['Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', hash]);
      console.log('Default admin user created: admin@gestaopro.com / 142536');
    } else {
      console.log('Default admin user already exists.');
    }
  } catch (error) {
    console.error('Database initialization failed:', error);
  } finally {
    connection.release();
  }
}

export default pool;
