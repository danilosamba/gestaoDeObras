import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';

const dbPath = path.resolve(process.cwd(), 'database.db');
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

export function initDb() {
  const schema = `
    CREATE TABLE IF NOT EXISTS empresa (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      razao_social TEXT,
      nome_fantasia TEXT,
      cnpj TEXT,
      endereco TEXT,
      telefone TEXT,
      email TEXT,
      logo TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      cpf TEXT UNIQUE NOT NULL,
      funcao TEXT,
      setor TEXT,
      perfil TEXT NOT NULL,
      status TEXT DEFAULT 'PENDENTE',
      senha TEXT NOT NULL,
      acesso_sistema BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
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
      valor NUMERIC(15,2),
      logo_orgao TEXT,
      objeto_contrato TEXT,
      status TEXT DEFAULT 'Ativa',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tarefas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      descricao TEXT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
      data_limite DATE,
      prioridade TEXT,
      status TEXT DEFAULT 'Pendente',
      banner TEXT,
      anexos TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS equipamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      tipo TEXT,
      patrimonio TEXT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
      status TEXT DEFAULT 'Disponível',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS diarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      data DATE NOT NULL,
      clima_manha TEXT,
      clima_tarde TEXT,
      condicao_area TEXT,
      efetivo TEXT DEFAULT '[]',
      equipamentos TEXT DEFAULT '[]',
      atividades TEXT,
      ocorrencias TEXT,
      anexos TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS relatorios_fotos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      data DATE NOT NULL,
      n_medicao TEXT,
      observacao_geral TEXT,
      fotos TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contas_bancarias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      banco TEXT,
      agencia TEXT,
      conta TEXT,
      saldo_inicial NUMERIC(15,2) DEFAULT 0,
      saldo_atual NUMERIC(15,2) DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS financeiro (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      pessoa TEXT NOT NULL,
      vencimento DATE NOT NULL,
      valor_original NUMERIC(15,2) NOT NULL,
      valor_atualizado NUMERIC(15,2),
      valor_pago NUMERIC(15,2),
      recorrente BOOLEAN DEFAULT 0,
      parcelas INTEGER DEFAULT 1,
      grupo TEXT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      conta_id INTEGER REFERENCES contas_bancarias(id) ON DELETE SET NULL,
      categoria TEXT,
      multa_valor NUMERIC(15,2) DEFAULT 0,
      multa_tipo TEXT,
      juros_valor NUMERIC(15,2) DEFAULT 0,
      juros_periodo TEXT,
      status TEXT DEFAULT 'pendente',
      codigo_barras TEXT,
      anexos TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS planilhas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      itens TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS medicoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      numero TEXT NOT NULL,
      data_inicio DATE,
      data_fim DATE,
      status TEXT DEFAULT 'Em Andamento',
      itens TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documentos_listas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      ordem INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS documentos_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lista_id INTEGER REFERENCES documentos_listas(id) ON DELETE CASCADE,
      obra_id INTEGER REFERENCES obras(id) ON DELETE CASCADE,
      titulo TEXT NOT NULL,
      descricao TEXT,
      ordem INTEGER DEFAULT 0,
      anexos TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS configuracao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chave TEXT UNIQUE,
      valor TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;

  db.exec(schema);

  const admin = db.prepare('SELECT * FROM usuarios WHERE email = ?').get('admin@gestaopro.com');
  if (!admin) {
    const hashedPassword = bcrypt.hashSync('142536', 10);
    db.prepare(`
      INSERT INTO usuarios (nome, email, cpf, funcao, perfil, status, senha)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('Super Admin', 'admin@gestaopro.com', '000.000.000-00', 'Administrador', 'Super Admin', 'ATIVO', hashedPassword);
  }
}

export default db;
