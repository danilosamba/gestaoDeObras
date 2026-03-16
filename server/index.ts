import express from 'express';
import dotenv from 'dotenv';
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

// Use routes
app.use('/api', authRoutes);
app.use('/api', usuariosRoutes);
app.use('/api', obrasRoutes);
app.use('/api', tarefasRoutes);
app.use('/api', equipamentosRoutes);
app.use('/api', diariosRoutes);
app.use('/api', fotosRoutes);
app.use('/api', financeiroRoutes); // It now handles both /financeiro and /contas-bancarias
app.use('/api', planilhasRoutes);
app.use('/api', medicoesRoutes);
app.use('/api', documentosRoutes);
app.use('/api', empresaRoutes);
app.use('/api', dashboardRoutes);

// Catch-all for API 404s
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.originalUrl}` });
});

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
