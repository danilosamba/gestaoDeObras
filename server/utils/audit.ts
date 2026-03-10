import db from '../../db.js';

export function logAction(usuario_id: number, acao: string, detalhes?: string) {
  try {
    db.prepare(`
      INSERT INTO auditoria (usuario_id, acao, detalhes)
      VALUES (?, ?, ?)
    `).run(usuario_id, acao, detalhes || null);
  } catch (error) {
    console.error('Failed to log action:', error);
  }
}
