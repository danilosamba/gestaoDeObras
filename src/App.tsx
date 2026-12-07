import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Obras from './pages/Obras';
import NovaObra from './pages/NovaObra';
import Usuarios from './pages/Usuarios';
import Tarefas from './pages/Tarefas';
import Financeiro from './pages/Financeiro';
import Caixa from './pages/Caixa';
import Aprendizagem from './pages/Aprendizagem';
import Configuracoes from './pages/Configuracoes';
import DiarioObra from './pages/DiarioObra';
import DiarioObraDetalhes from './pages/DiarioObraDetalhes';
import RelatorioFotos from './pages/RelatorioFotos';
import RelatorioFotosDetalhes from './pages/RelatorioFotosDetalhes';
import Equipamentos from './pages/Equipamentos';
import GestaoEquipe from './pages/GestaoEquipe';
import RelatorioObraPrint from './pages/RelatorioObraPrint';
import DiarioObraPrint from './pages/DiarioObraPrint';
import DiarioObraLotePrint from './pages/DiarioObraLotePrint';
import RelatorioFotosPrint from './pages/RelatorioFotosPrint';
import FinanceiroPrint from './pages/FinanceiroPrint';
import MedicaoObra from './pages/MedicaoObra';
import MedicaoObraDetalhes from './pages/MedicaoObraDetalhes';
import MedicaoObraPrint from './pages/MedicaoObraPrint';
import Orcamento from './pages/Orcamento';
import OrcamentoDetalhes from './pages/OrcamentoDetalhes';
import ExpedicaoPrint from './pages/ExpedicaoPrint';
import EstoqueMovimentacaoPrint from './pages/EstoqueMovimentacaoPrint';
import Documentos from './pages/Documentos';
import DocumentosDetalhes from './pages/DocumentosDetalhes';
import Compras from './pages/Compras';
import SolicitacoesPendentes from './pages/SolicitacoesPendentes';
import MapaCotacao from './pages/MapaCotacao';
import PedidoCompra from './pages/PedidoCompra';
import Fornecedores from './pages/Fornecedores';
import HistoricoItens from './pages/HistoricoItens';
import Estoque from './pages/Estoque';
import EstoqueDetalhes from './pages/EstoqueDetalhes';
import Layout from './components/Layout';
import Suporte from './pages/Suporte';
import SuperAdminDashboard from './pages/super-admin/Dashboard';
import SuperAdminEmpresas from './pages/super-admin/Empresas';
import SuperAdminPlanos from './pages/super-admin/Planos';
import SuperAdminSuporte from './pages/super-admin/Suporte';
import ResetPassword from './pages/ResetPassword';

function IndexRedirect() {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    const user = JSON.parse(userStr);
    if (user.perfil === 'Super Admin') {
      return <Navigate to="/super-admin/dashboard" replace />;
    }
  }
  return <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/relatorio-obra/:id" element={<RelatorioObraPrint />} />
        <Route path="/diario-print/:obraId/:diarioId" element={<DiarioObraPrint />} />
        <Route path="/diario-print-lote/:obraId" element={<DiarioObraLotePrint />} />
        <Route path="/fotos-print/:obraId/:fotoId" element={<RelatorioFotosPrint />} />
        <Route path="/medicao-print/:obraId/:medicaoId" element={<MedicaoObraPrint />} />
        <Route path="/expedicao-print/:expedicaoId" element={<ExpedicaoPrint />} />
        <Route path="/estoque-movimentacao-print/:estoqueId" element={<EstoqueMovimentacaoPrint />} />
        <Route path="/financeiro-print" element={<FinanceiroPrint />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<IndexRedirect />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="obras" element={<Obras />} />
          <Route path="obras/nova" element={<NovaObra />} />
          <Route path="obras/editar/:id" element={<NovaObra />} />
          <Route path="diario" element={<DiarioObra />} />
          <Route path="diario/:obraId" element={<DiarioObraDetalhes />} />
          <Route path="fotos" element={<RelatorioFotos />} />
          <Route path="fotos/:obraId" element={<RelatorioFotosDetalhes />} />
          <Route path="medicao" element={<MedicaoObra />} />
          <Route path="medicao/:obraId" element={<MedicaoObraDetalhes />} />
          <Route path="orcamento" element={<Orcamento />} />
          <Route path="orcamento/:obraId" element={<OrcamentoDetalhes />} />
          <Route path="documentos" element={<Documentos />} />
          <Route path="documentos/:obraId" element={<DocumentosDetalhes />} />
          <Route path="equipe" element={<Usuarios />} />
          <Route path="gestao-equipe" element={<GestaoEquipe />} />
          <Route path="tarefas" element={<Tarefas />} />
          <Route path="equipamentos" element={<Equipamentos />} />
          <Route path="financeiro" element={<Financeiro />} />
          <Route path="caixa" element={<Caixa />} />
          <Route path="compras" element={<Compras />} />
          <Route path="compras/solicitacoes-pendentes" element={<SolicitacoesPendentes />} />
          <Route path="compras/mapa/:id" element={<MapaCotacao />} />
          <Route path="compras/pedido/:id" element={<PedidoCompra />} />
          <Route path="compras/fornecedores" element={<Fornecedores />} />
          <Route path="compras/historico" element={<HistoricoItens />} />
          <Route path="estoque" element={<Estoque />} />
          <Route path="estoque/:obraId" element={<EstoqueDetalhes />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="aprendizagem" element={<Aprendizagem />} />
          <Route path="suporte" element={<Suporte />} />
          
          {/* Super Admin Routes */}
          <Route path="super-admin" element={<Navigate to="/super-admin/dashboard" replace />} />
          <Route path="super-admin/dashboard" element={<SuperAdminDashboard />} />
          <Route path="super-admin/empresas" element={<SuperAdminEmpresas />} />
          <Route path="super-admin/planos" element={<SuperAdminPlanos />} />
          <Route path="super-admin/suporte" element={<SuperAdminSuporte />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
