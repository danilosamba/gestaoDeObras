import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize tables
export function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS empresa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      razao_social TEXT,
      nome_fantasia TEXT,
      cnpj TEXT,
      endereco TEXT,
      telefone TEXT,
      email TEXT,
      logo TEXT
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      cpf TEXT UNIQUE NOT NULL,
      funcao TEXT,
      perfil TEXT NOT NULL,
      status TEXT DEFAULT 'PENDENTE',
      senha TEXT NOT NULL,
      data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS obras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      n_contrato TEXT,
      contratante TEXT,
      endereco TEXT,
      cidade TEXT,
      estado TEXT,
      cno TEXT,
      n_art TEXT,
      fiscal TEXT,
      telefone_fiscal TEXT,
      email_fiscal TEXT,
      data_inicio DATE,
      data_termino DATE,
      prazo INTEGER,
      valor REAL,
      logo_orgao TEXT,
      status TEXT DEFAULT 'Ativa'
    );

    CREATE TABLE IF NOT EXISTS tarefas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descricao TEXT,
      obra_id INTEGER,
      responsavel_id INTEGER,
      data_limite DATE,
      prioridade TEXT,
      status TEXT DEFAULT 'Pendente',
      FOREIGN KEY (obra_id) REFERENCES obras(id),
      FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS financeiro (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL, -- 'pagar' ou 'receber'
      descricao TEXT NOT NULL,
      pessoa TEXT NOT NULL, -- fornecedor ou pagador
      vencimento DATE NOT NULL,
      valor_original REAL NOT NULL,
      recorrente BOOLEAN DEFAULT 0,
      parcelas INTEGER DEFAULT 1,
      grupo TEXT,
      obra_id INTEGER,
      multa_valor REAL DEFAULT 0,
      multa_tipo TEXT, -- 'fixo' ou '%'
      juros_valor REAL DEFAULT 0,
      juros_periodo TEXT, -- 'dia', 'mes', 'ano'
      status TEXT DEFAULT 'pendente',
      codigo_barras TEXT,
      anexo TEXT,
      FOREIGN KEY (obra_id) REFERENCES obras(id)
    );

    CREATE TABLE IF NOT EXISTS auditoria (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER,
      acao TEXT NOT NULL,
      detalhes TEXT,
      data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS diarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER,
      data DATE NOT NULL,
      responsavel_id INTEGER,
      clima TEXT,
      mao_de_obra TEXT,
      equipamentos TEXT,
      atividades TEXT,
      observacoes TEXT,
      status TEXT DEFAULT 'Pendente',
      FOREIGN KEY (obra_id) REFERENCES obras(id),
      FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS equipamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      tipo TEXT,
      patrimonio TEXT UNIQUE,
      status TEXT DEFAULT 'Disponível',
      obra_id INTEGER,
      responsavel_id INTEGER,
      FOREIGN KEY (obra_id) REFERENCES obras(id),
      FOREIGN KEY (responsavel_id) REFERENCES usuarios(id)
    );

    CREATE TABLE IF NOT EXISTS fotos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER,
      diario_id INTEGER,
      url TEXT NOT NULL,
      descricao TEXT,
      data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (obra_id) REFERENCES obras(id),
      FOREIGN KEY (diario_id) REFERENCES diarios(id)
    );
  `);

  // Insert default admin if no users exist
  const admin = db.prepare('SELECT * FROM usuarios WHERE email = ?').get('admin@gestaopro.com');
  if (!admin) {
    const hash = bcrypt.hashSync('142536', 10);
    db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', hash);
    console.log('Default admin user created: admin@gestaopro.com / 142536');
  } else {
    console.log('Default admin user already exists.');
  }
}

export default db;
