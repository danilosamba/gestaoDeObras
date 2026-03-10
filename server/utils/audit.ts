import db from '../../db.js';

export async function logAction(usuario_id: number, acao: string, detalhes?: string) {
  try {
    await db.execute(`
      INSERT INTO auditoria (usuario_id, acao, detalhes)
      VALUES (?, ?, ?)
    `, [usuario_id, acao, detalhes || null]);
  } catch (error) {
    console.error('Failed to log action:', error);
  }
}
