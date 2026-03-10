import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db from '../../db.js';
import { authenticate } from '../middleware/auth.js';
import { logAction } from '../utils/audit.js';

const router = express.Router();

// Set up uploads directory
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

router.get('/', authenticate, (req: any, res: any) => {
  const { obra_id, diario_id } = req.query;
  let query = 'SELECT * FROM fotos';
  let params: any[] = [];

  if (obra_id && diario_id) {
    query += ' WHERE obra_id = ? AND diario_id = ?';
    params.push(obra_id, diario_id);
  } else if (obra_id) {
    query += ' WHERE obra_id = ?';
    params.push(obra_id);
  } else if (diario_id) {
    query += ' WHERE diario_id = ?';
    params.push(diario_id);
  }

  const fotos = db.prepare(query).all(...params);
  res.json(fotos);
});

router.post('/', authenticate, upload.single('foto'), (req: any, res: any) => {
  const { obra_id, diario_id, descricao } = req.body;
  const url = req.file ? `/uploads/${req.file.filename}` : '';

  if (!url) {
    return res.status(400).json({ error: 'Nenhuma foto enviada' });
  }

  const result = db.prepare(`
    INSERT INTO fotos (obra_id, diario_id, url, descricao)
    VALUES (?, ?, ?, ?)
  `).run(obra_id, diario_id, url, descricao);

  logAction(req.user.id, 'CRIAR_FOTO', `ID Obra: ${obra_id}, URL: ${url}`);
  res.json({ id: result.lastInsertRowid, url });
});

router.delete('/:id', authenticate, (req: any, res: any) => {
  const { id } = req.params;

  // Optional: delete file from disk
  const foto = db.prepare('SELECT url FROM fotos WHERE id = ?').get(id) as { url: string } | undefined;
  if (foto) {
    const filePath = path.join(process.cwd(), foto.url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  db.prepare('DELETE FROM fotos WHERE id = ?').run(id);
  logAction(req.user.id, 'EXCLUIR_FOTO', `ID: ${id}`);
  res.json({ success: true });
});

export default router;
