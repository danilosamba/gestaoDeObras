import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { initDB } from './db.js';

// Import routers
import authRouter from './server/api/auth.js';
import dashboardRouter from './server/api/dashboard.js';
import obrasRouter from './server/api/obras.js';
import usuariosRouter from './server/api/usuarios.js';
import tarefasRouter from './server/api/tarefas.js';
import financeiroRouter from './server/api/financeiro.js';
import empresaRouter from './server/api/empresa.js';
import diariosRouter from './server/api/diarios.js';
import equipamentosRouter from './server/api/equipamentos.js';
import fotosRouter from './server/api/fotos.js';

const app = express();
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Set up uploads directory
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
app.use('/uploads', express.static(uploadDir));

// --- API ROUTES ---
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/obras', obrasRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/tarefas', tarefasRouter);
app.use('/api/financeiro', financeiroRouter);
app.use('/api/empresa', empresaRouter);
app.use('/api/diarios', diariosRouter);
app.use('/api/equipamentos', equipamentosRouter);
app.use('/api/fotos', fotosRouter);

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Server Error:', err);
  res.status(500).json({ error: 'Erro interno no servidor. Tente novamente mais tarde.' });
});

async function startServer() {
  const PORT = 3000;

  // Initialize DB before starting server
  try {
    await initDB();
    console.log('Database initialized successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Database connection established and tables initialized.');
  });
}

startServer();
