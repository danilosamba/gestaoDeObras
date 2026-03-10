import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import { initDB } from './db.js';

// Import modular API routers
import authRouter from './server/api/auth.api.js';
import usuariosRouter from './server/api/usuarios.api.js';
import obrasRouter from './server/api/obras.api.js';
import tarefasRouter from './server/api/tarefas.api.js';
import dashboardRouter from './server/api/dashboard.api.js';
import diariosRouter from './server/api/diarios.api.js';
import fotosRouter from './server/api/fotos.api.js';
import empresaRouter from './server/api/empresa.api.js';
import financeiroRouter from './server/api/financeiro.api.js';

const app = express();
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Set up uploads directory
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

app.use('/uploads', express.static(uploadDir));

// Register API modules
app.use('/api/auth', authRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/obras', obrasRouter);
app.use('/api/tarefas', tarefasRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/diarios', diariosRouter);
app.use('/api/fotos', fotosRouter);
app.use('/api/empresa', empresaRouter);
app.use('/api/financeiro', financeiroRouter);

async function startServer() {
  const PORT = 3000;

  // Initialize DB
  try {
    await initDB();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Failed to initialize database:', error);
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
  });
}

startServer();
