import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import obrasRoutes from './routes/obras';
import usuariosRoutes from './routes/usuarios';
import tarefasRoutes from './routes/tarefas';
import equipamentosRoutes from './routes/equipamentos';
import diariosRoutes from './routes/diarios';
import fotosRoutes from './routes/fotos';
import financeiroRoutes from './routes/financeiro';
import contasBancariasRoutes from './routes/contasBancarias';
import planilhasRoutes from './routes/planilhas';
import medicoesRoutes from './routes/medicoes';
import documentosRoutes from './routes/documentos';
import empresaRoutes from './routes/empresa';
import configuracaoRoutes from './routes/configuracao';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/login', authRoutes);
app.use('/api/obras', obrasRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/tarefas', tarefasRoutes);
app.use('/api/equipamentos', equipamentosRoutes);
app.use('/api/diarios', diariosRoutes);
app.use('/api/fotos', fotosRoutes);
app.use('/api/financeiro', financeiroRoutes);
app.use('/api/contas-bancarias', contasBancariasRoutes);
app.use('/api/planilhas', planilhasRoutes);
app.use('/api/medicoes', medicoesRoutes);
app.use('/api/documentos-listas', documentosRoutes);
app.use('/api/documentos-cards', documentosRoutes);
app.use('/api/empresa', empresaRoutes);
app.use('/api/configuracao', configuracaoRoutes);

// Catch-all for /api/* to return 404 in JSON
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.url} not found` });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
