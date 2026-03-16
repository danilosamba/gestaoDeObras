import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db';

// Routes
import authRoutes from './routes/auth';
import usuariosRoutes from './routes/usuarios';
import obrasRoutes from './routes/obras';
import tarefasRoutes from './routes/tarefas';
import equipamentosRoutes from './routes/equipamentos';
import diariosRoutes from './routes/diarios';
import fotosRoutes from './routes/fotos';
import financeiroRoutes from './routes/financeiro';
import planilhasRoutes from './routes/planilhas';
import medicoesRoutes from './routes/medicoes';
import documentosRoutes from './routes/documentos';
import empresaRoutes from './routes/empresa';
import dashboardRoutes from './routes/dashboard';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
initDb();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '50mb' }));

// Logger middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Use API routes
app.use('/api', authRoutes);
app.use('/api', usuariosRoutes);
app.use('/api', obrasRoutes);
app.use('/api', tarefasRoutes);
app.use('/api', equipamentosRoutes);
app.use('/api', diariosRoutes);
app.use('/api', fotosRoutes);
app.use('/api', financeiroRoutes);
app.use('/api', planilhasRoutes);
app.use('/api', medicoesRoutes);
app.use('/api', documentosRoutes);
app.use('/api', empresaRoutes);
app.use('/api', dashboardRoutes);

// Catch-all for API 404s - Crucial to return JSON, not HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Rota de API não encontrada: ${req.method} ${req.originalUrl}` });
});

// Serve Static Files from Frontend Build (dist folder)
// Assume dist is at the same level as server folder in production
const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

// SPA Fallback: Redirect all other requests to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({
    error: 'Erro Interno do Servidor',
    message: err.message,
    path: req.url
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
