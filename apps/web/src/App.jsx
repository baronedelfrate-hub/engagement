import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { AnimatePresence, motion } from 'framer-motion';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { F5Provider } from '@/contexts/F5Context'; 
import { ContabilidadeProvider } from '@/contexts/ContabilidadeContext';
import { SessionValidator } from '@/components/SessionValidator';
import Layout from '@/components/Layout';
import DashboardHome from '@/pages/DashboardHome';
import Login from '@/pages/Login';
import AssinaturaBloqueada from '@/pages/AssinaturaBloqueada';
import Callback from '@/pages/auth/Callback';
import SetPassword from '@/pages/auth/SetPassword';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { SuperAdminRoute } from '@/components/SuperAdminRoute';
import { initializeF5Data } from '@/lib/f5_data_seed';
import { initializeBPOData } from '@/lib/bpo_data_seed';
import { Toaster } from '@/components/ui/toaster';

import '@/lib/testClientesQuery';
import '@/lib/testExtratoImport';

import DashboardAdmin from '@/pages/admin/DashboardAdmin';
import AdminDashboard from '@/pages/admin/AdminDashboard';
import UsuariosPage from '@/pages/admin/usuarios/UsuariosPage';
import WhatsAppConexao from '@/pages/admin/WhatsAppConexao';
import WhatsAppPage from '@/pages/whatsapp/WhatsAppPage';
import DisparoResultados from '@/pages/admin/DisparoResultados';
import DocumentosPessoais from '@/pages/admin/DocumentosPessoais';
import DocumentosEmpresa from '@/pages/cadastros/DocumentosEmpresa';
import PainelCarteira from '@/pages/admin/PainelCarteira';
import ModulosPorCliente from '@/pages/admin/ModulosPorCliente';
import ModuloNaoContratado from '@/pages/ModuloNaoContratado';
import { moduloDaRota } from '@/lib/modulos';
import { useAuthContext } from '@/contexts/AuthContext';
import BillingList from '@/pages/admin/billing/BillingList';
import PlanosList from '@/pages/admin/billing/PlanosList';
import PlanosForm from '@/pages/admin/billing/PlanosForm';
import TimesList from '@/pages/admin/times/TimesList';
import TimesForm from '@/pages/admin/times/TimesForm';
import LogsAuditoria from '@/pages/admin/auditoria/LogsAuditoria';
import SettingsTema from '@/pages/admin/SettingsTema';
import SupabaseSetup from '@/pages/admin/SupabaseSetup';
import DatabaseTest from '@/pages/admin/DatabaseTest';
import SchemaInitializer from '@/pages/admin/SchemaInitializer';
import PropostasMigration from '@/pages/admin/PropostasMigration';
import MunicipiosMigration from '@/pages/admin/MunicipiosMigration';
import FiscalMunicipiosMigration from '@/pages/admin/FiscalMunicipiosMigration';
import FiscalMunicipiosSetup from '@/pages/admin/FiscalMunicipiosSetup';
import LimparDados from '@/pages/admin/LimparDados';

import CobrancaKanbanMov from '@/pages/financeiro/cobranca/CobrancaKanbanMov';
import CobrancaDashboardMov from '@/pages/financeiro/cobranca/CobrancaDashboardMov';
import MovimentacaoFinanceiraPage from '@/pages/financeiro/MovimentacaoFinanceiraPage';
import Cartoes from '@/pages/financeiro/cartoes/Cartoes';
import CartaoDetalhe from '@/pages/financeiro/cartoes/CartaoDetalhe';
import NovaMovimentacaoPage from '@/pages/financeiro/NovaMovimentacaoPage';
import ImportarExtratoPage from '@/pages/financeiro/ImportarExtratoPage';
import ExtratoConciliadoPage from '@/pages/financeiro/ExtratoConciliadoPage';
import ReembolsosPage from '@/pages/financeiro/ReembolsosPage';
import RecibosPage from '@/pages/financeiro/RecibosPage';
import PlanoContasRelatorioPage from '@/pages/financeiro/PlanoContasRelatorioPage';
import ClassificarExtratoPage from '@/pages/financeiro/ClassificarExtratoPage';
import ConciliacaoBancariaPage from '@/pages/financeiro/ConciliacaoBancariaPage';
import FluxoCaixaDashboard from '@/pages/financeiro/fluxocaixa/FluxoCaixaDashboard';
import RelatoriosFluxoCaixa from '@/pages/financeiro/fluxocaixa/relatorios/RelatoriosFluxoCaixa';
import HistoricoConciliacoes from '@/pages/financeiro/HistoricoConciliacoes';
import RelatoriosFinanceiros from '@/pages/financeiro/relatorios/RelatoriosFinanceiros';

import CRMContas from '@/pages/crm/CRMContas';
import CRMFunil from '@/pages/crm/CRMFunil';
import CRMPropostas from '@/pages/crm/CRMPropostas';
import CRMPropostaEditor from '@/pages/crm/CRMPropostaEditor';
import CRMAtividades from '@/pages/crm/CRMAtividades';
import CRMCatalogo from '@/pages/crm/CRMCatalogo';
import CRMConfig from '@/pages/crm/CRMConfig';
import CRMDashboard from '@/pages/crm/CRMDashboard';

import EmpresasList from '@/pages/cadastros/EmpresasList';
import EmpresasForm from '@/pages/cadastros/EmpresasForm';
import ClientesList from '@/pages/cadastros/ClientesList';
import ClientesForm from '@/pages/cadastros/ClientesForm';
import FornecedoresList from '@/pages/cadastros/FornecedoresList';
import FornecedoresForm from '@/pages/cadastros/FornecedoresForm';
import ProdutosList from '@/pages/cadastros/ProdutosList';
import ProdutosForm from '@/pages/cadastros/ProdutosForm';
import ServicosList from '@/pages/cadastros/ServicosList';
import ServicosForm from '@/pages/cadastros/ServicosForm';
import BancosList from '@/pages/cadastros/BancosList';
import BancosForm from '@/pages/cadastros/BancosForm';
import CentroCustosList from '@/pages/cadastros/CentroCustosList';
import CentroCustosForm from '@/pages/cadastros/CentroCustosForm';
import ProjetosCadastroList from '@/pages/cadastros/ProjetosCadastroList';
import ProjetosCadastroForm from '@/pages/cadastros/ProjetosCadastroForm';
import CategoriasList from '@/pages/cadastros/CategoriasList';
import CategoriasForm from '@/pages/cadastros/CategoriasForm';
import SubcategoriasList from '@/pages/cadastros/SubcategoriasList';
import SubcategoriasForm from '@/pages/cadastros/SubcategoriasForm';
import TipoPagamentoList from '@/pages/cadastros/TipoPagamentoList';
import TipoPagamentoForm from '@/pages/cadastros/TipoPagamentoForm';
import CondicaoPagamentoList from '@/pages/cadastros/CondicaoPagamentoList';
import CondicaoPagamentoForm from '@/pages/cadastros/CondicaoPagamentoForm';
import TipoDocumentoList from '@/pages/cadastros/TipoDocumentoList';
import TipoDocumentoForm from '@/pages/cadastros/TipoDocumentoForm';
import UnidadesMedidaPage from '@/pages/cadastros/UnidadesMedidaPage';
import OrigemPage from '@/pages/cadastros/OrigemPage';
import TributosPage from '@/pages/cadastros/TributosPage';
import TipoProdutoList from '@/pages/cadastros/TipoProdutoList';
import TipoProdutoForm from '@/pages/cadastros/TipoProdutoForm';

import OrcamentosList from '@/pages/vendas/OrcamentosList';
import OrcamentosForm from '@/pages/vendas/OrcamentosForm';
import PedidosList from '@/pages/vendas/PedidosList';
import PedidosForm from '@/pages/vendas/PedidosForm';
import RelatoriosVendas from '@/pages/vendas/relatorios/RelatoriosVendas';

import FiscalDashboard from '@/pages/fiscal/FiscalDashboard';
import PedidosVendaFiscalPage from '@/pages/fiscal/pedidos-venda/PedidosVendaFiscalPage';
import NfeProductsPage from '@/pages/fiscal/nfe-produtos/NfeProductsPage';
import NfeEmissionForm from '@/pages/fiscal/nfe-produtos/NfeEmissionForm';
import NfeDetailView from '@/pages/fiscal/nfe-produtos/NfeDetailView';
import NfseServicosPage from '@/pages/fiscal/nfse-servicos/NfseServicosPage';
import NfseServicosFormPage from '@/pages/fiscal/nfse-servicos/NfseServicosFormPage';
import NfseServicosDetailView from '@/pages/fiscal/nfse-servicos/NfseServicosDetailView';
import NotasRecebidasPage from '@/pages/fiscal/notas-recebidas/NotasRecebidasPage';
import ExportarNotasContabilidadePage from '@/pages/fiscal/exportar-contabilidade/ExportarNotasContabilidadePage';
import ManifestacaoNFPage from '@/pages/fiscal/manifestacao-nf/ManifestacaoNFPage';
import ManifestacaoNFDetail from '@/pages/fiscal/manifestacao-nf/ManifestacaoNFDetail';
import EntradaNFList from '@/pages/fiscal/entrada-nf/EntradaNFList';
import EntradaNFForm from '@/pages/fiscal/entrada-nf/EntradaNFForm';
import EntradaNFDetail from '@/pages/fiscal/entrada-nf/EntradaNFDetail';
import ParametrosFiscaisPage from '@/pages/fiscal/parametros-fiscais/ParametrosFiscaisPage';
import ApuracaoImpostosListPage from '@/pages/fiscal/apuracao-impostos/ApuracaoImpostosListPage';
import ApuracaoImpostosFormPage from '@/pages/fiscal/apuracao-impostos/ApuracaoImpostosFormPage';
import ApuracaoImpostosDetailPage from '@/pages/fiscal/apuracao-impostos/ApuracaoImpostosDetailPage';

import ContabilidadeDashboard from '@/pages/contabilidade/ContabilidadeDashboard';
import FechamentoMensalList from '@/pages/contabilidade/fechamento/FechamentoMensalList';
import FechamentoMensalForm from '@/pages/contabilidade/fechamento/FechamentoMensalForm';
import FechamentoMensalDetail from '@/pages/contabilidade/fechamento/FechamentoMensalDetail';
import DocumentosContabilidadePage from '@/pages/contabilidade/documentos/DocumentosContabilidadePage';
import DocumentosContabilidadeForm from '@/pages/contabilidade/documentos/DocumentosContabilidadeForm';
import DocumentosContabilidadeDetail from '@/pages/contabilidade/documentos/DocumentosContabilidadeDetail';
import LancamentosContabeisPage from '@/pages/contabilidade/LancamentosContabeisPage';
import LancamentosContabeisForm from '@/pages/contabilidade/lancamentos/LancamentosContabeisForm';
import LancamentosContabeisDetail from '@/pages/contabilidade/lancamentos/LancamentosContabeisDetail';
import PendenciasContabeisPage from '@/pages/contabilidade/PendenciasContabeisPage';
import ConciliacoesContabeisList from '@/pages/contabilidade/conciliacoes/ConciliacoesContabeisList';
import ConciliacoesContabeisForm from '@/pages/contabilidade/conciliacoes/ConciliacoesContabeisForm';
import DREBalanceteDetailPage from '@/pages/contabilidade/DREBalanceteDetailPage';
import ParametrosContabeisPage from '@/pages/contabilidade/parametros/ParametrosContabeisPage';

import PedidosCompraList from '@/pages/compras/PedidosCompraList';
import PedidosCompraForm from '@/pages/compras/PedidosCompraForm';
import EntradaNotasFiscaisPage from '@/pages/compras/notas-fiscais/EntradaNotasFiscaisPage';
import RelatoriosCompras from '@/pages/compras/relatorios/RelatoriosCompras';
import EntradaEstoqueList from '@/pages/estoque/EntradaEstoqueList';
import EntradaEstoqueForm from '@/pages/estoque/EntradaEstoqueForm';
import MovimentacaoEstoqueList from '@/pages/estoque/MovimentacaoEstoqueList';
import MovimentacaoEstoqueForm from '@/pages/estoque/MovimentacaoEstoqueForm';
import InventarioList from '@/pages/estoque/InventarioList';
import InventarioForm from '@/pages/estoque/InventarioForm';
import ReservasList from '@/pages/estoque/ReservasList';
import TransferenciasList from '@/pages/estoque/TransferenciasList';
import TransferenciasForm from '@/pages/estoque/TransferenciasForm';

import ProjetosPage from '@/pages/projetos/ProjetosPage';
import ProjetosFormNew from '@/pages/projetos/ProjetosForm';
import ProjetosKanbanList from '@/pages/projetos/ProjetosKanbanList';
import ProjetosReports from '@/pages/projetos/ProjetosReports';

import F5Dashboard from '@/pages/metodologia-f5/F5Dashboard';
import F5Metodologia from '@/pages/metodologia-f5/F5Metodologia';
import F5ProjetosList from '@/pages/metodologia-f5/F5ProjetosList';
import F5ProjetosForm from '@/pages/metodologia-f5/F5ProjetosForm';
import F5EtapasList from '@/pages/metodologia-f5/F5EtapasList';
import F5EtapasForm from '@/pages/metodologia-f5/F5EtapasForm';
import F5ChecklistsList from '@/pages/metodologia-f5/F5ChecklistsList';
import F5ChecklistsForm from '@/pages/metodologia-f5/F5ChecklistsForm';
import F5EntregaveisList from '@/pages/metodologia-f5/F5EntregaveisList';
import F5EntregaveisForm from '@/pages/metodologia-f5/F5EntregaveisForm';
import F5KPIsList from '@/pages/metodologia-f5/F5KPIsList';
import F5KPIsForm from '@/pages/metodologia-f5/F5KPIsForm';
import F5ProjetoDetail from '@/pages/metodologia-f5/F5ProjetoDetail';
import F5EtapaDetail from '@/pages/metodologia-f5/F5EtapaDetail';
import F5Relatorios from '@/pages/metodologia-f5/F5Relatorios';
import F5AuditoriaLog from '@/pages/metodologia-f5/F5AuditoriaLog';
import F1Diagnosis from '@/pages/metodologia-f5/F1Diagnosis';
import F1DiagnosisSelector from '@/pages/metodologia-f5/F1DiagnosisSelector';
import F2Execution from '@/pages/metodologia-f5/F2Execution';
import F3Monitoring from '@/pages/metodologia-f5/F3Monitoring';
import F4Planning from '@/pages/metodologia-f5/F4Planning';
import F5Governance from '@/pages/metodologia-f5/F5Governance';
import RelatorioF1 from '@/pages/metodologia-f5/RelatorioF1';
import HistoricoF1 from '@/pages/metodologia-f5/HistoricoF1';
import BPODashboard from '@/pages/bpo/BPODashboard';
import ClientesEngagement from '@/pages/engagement/ClientesEngagement';
import ClienteEngagement from '@/pages/engagement/ClienteEngagement';
import PortalCliente from '@/pages/engagement/PortalCliente';
import DashboardEngagement from '@/pages/engagement/DashboardEngagement';
import TarefasQuadros from '@/pages/tarefas/TarefasQuadros';
import TarefasQuadro from '@/pages/tarefas/TarefasQuadro';
import TarefasCalendario from '@/pages/tarefas/TarefasCalendario';
import ContratosList from '@/pages/vendas/contratos/ContratosList';
import ContratoForm from '@/pages/vendas/contratos/ContratoForm';
import FaturamentoMes from '@/pages/vendas/contratos/FaturamentoMes';
import BPOClientesForm from '@/pages/bpo/BPOClientesForm';
import ClienteFasesPage from '@/pages/bpo/ClienteFasesPage';
import BPOClienteDetail from '@/pages/bpo/BPOClienteDetail';
import BPOFaseDetail from '@/pages/bpo/BPOFaseDetail';
import BPOClientesCadastroList from '@/pages/bpo/BPOClientesCadastroList';
import BPOClientesCadastroForm from '@/pages/bpo/BPOClientesCadastroForm';
import DRE from '@/pages/controladoria/DRE';
import ResultadoPorObra from '@/pages/controladoria/ResultadoPorObra';
import ResultadoPorCentroCusto from '@/pages/controladoria/ResultadoPorCentroCusto';
import ResultadoPessoal from '@/pages/controladoria/ResultadoPessoal';
import VisaoSocia from '@/pages/controladoria/VisaoSocia';
import PrestacaoContasObra from '@/pages/controladoria/PrestacaoContasObra';
import PontoEquilibrio from '@/pages/controladoria/PontoEquilibrio';
import DashboardGerencial from '@/pages/controladoria/DashboardGerencial';
import RelatorioMensal from '@/pages/controladoria/RelatorioMensal';
import FichasCustoItensList from '@/pages/custos/FichasCustoItensList';
import FichasCustoItensForm from '@/pages/custos/FichasCustoItensForm';
import FichaTecnicaList from '@/pages/custos/FichaTecnicaList';
import FichaTecnicaForm from '@/pages/custos/FichaTecnicaForm';
import RHDashboard from '@/pages/rh/RHDashboard';
import RHFuncionariosList from '@/pages/rh/RHFuncionariosList';
import RHFuncionariosForm from '@/pages/rh/RHFuncionariosForm';
import RHFuncionarioDetail from '@/pages/rh/RHFuncionarioDetail';
import RHConvencaoColetiva from '@/pages/rh/RHConvencaoColetiva';
import RHHoleritesPage from '@/pages/rh/RHHoleritesPage';
import RHBeneficios from '@/pages/rh/RHBeneficios';
import RHBeneficiosForm from '@/pages/rh/RHBeneficiosForm';
import RHMedicinaOcupacional from '@/pages/rh/RHMedicinaOcupacional';
import RHDesempenho from '@/pages/rh/RHDesempenho';
import RHPoliticasManuais from '@/pages/rh/RHPoliticasManuais';
import RHDescricaoCargos from '@/pages/rh/RHDescricaoCargos';
import RHOrganogramas from '@/pages/rh/RHOrganogramas';
import RHControlePontoPage from '@/pages/rh/RHControlePontoPage';

import ClientePageRouter from '@/pages/bpo/cadastro/ClientePageRouter';
import ErrorBoundary from '@/components/ErrorBoundary';

const PageTransition = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, filter: "blur(5px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -20, filter: "blur(5px)" }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="w-full h-full"
    >
      {children}
    </motion.div>
  );
};

// O CRM novo busca os proprios dados em cada tela; o provedor antigo nao e mais necessario.
const CRMContextWrapper = ({ children }) => children;

const ContabilidadeContextWrapper = ({ children }) => {
  return <ContabilidadeProvider>{children}</ContabilidadeProvider>;
};

// Bloqueia a URL direta de um módulo que a empresa não contratou (o menu já o esconde)
const GuardaModulo = ({ children }) => {
  const location = useLocation();
  const { moduloAtivo, loading } = useAuthContext();
  const chave = moduloDaRota(location.pathname);
  if (!loading && chave && !moduloAtivo(chave)) return <ModuloNaoContratado chave={chave} />;
  return children;
};

// Login de cliente da Engagement: só enxerga a própria tela de acompanhamento.
const GuardaCliente = ({ children }) => {
  const { clienteBpoId, loading } = useAuthContext();
  if (!loading && clienteBpoId) return <Navigate to="/meu-projeto" replace />;
  return children;
};

const ProtectedLayout = ({ children }) => {
  const location = useLocation();
  return (
    <ProtectedRoute>
      <GuardaCliente>
      <Layout>
        <ErrorBoundary resetKey={location.pathname}>
          <GuardaModulo>
            {children}
          </GuardaModulo>
        </ErrorBoundary>
      </Layout>
      </GuardaCliente>
    </ProtectedRoute>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();

  useEffect(() => {
    try {
      initializeF5Data();
      initializeBPOData();
    } catch (e) {
      console.error("Initialization failed:", e);
    }
  }, []);

  return (
    <SessionValidator>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {/* Rotas Públicas */}
          <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
          <Route path="/auth/callback" element={<PageTransition><Callback /></PageTransition>} />
          <Route path="/auth/set-password" element={<PageTransition><SetPassword /></PageTransition>} />
          <Route path="/meu-projeto" element={<ProtectedRoute><PageTransition><PortalCliente /></PageTransition></ProtectedRoute>} />
          <Route path="/assinatura-bloqueada" element={<ProtectedRoute><PageTransition><AssinaturaBloqueada /></PageTransition></ProtectedRoute>} />

          {/* Rotas Protegidas */}
          <Route path="/" element={<ProtectedLayout><PageTransition><DashboardHome /></PageTransition></ProtectedLayout>} />
          <Route path="/importar-extrato" element={<Navigate to="/financeiro/importar-extrato" replace />} />

          <Route path="/cliente/:clientId/cadastro/:submenu" element={<ProtectedLayout><PageTransition><ClientePageRouter /></PageTransition></ProtectedLayout>} />

          <Route path="/crm/*" element={
            <ProtectedLayout>
              <CRMContextWrapper>
                <Routes>
                  <Route path="dashboard" element={<PageTransition><CRMDashboard /></PageTransition>} />
                  <Route path="contas" element={<PageTransition><CRMContas /></PageTransition>} />
                  <Route path="propostas" element={<PageTransition><CRMPropostas /></PageTransition>} />
                  <Route path="propostas/:id" element={<PageTransition><CRMPropostaEditor /></PageTransition>} />
                  <Route path="atividades" element={<PageTransition><CRMAtividades /></PageTransition>} />
                  <Route path="catalogo" element={<PageTransition><CRMCatalogo /></PageTransition>} />
                  <Route path="configuracoes" element={<PageTransition><CRMConfig /></PageTransition>} />
                  <Route path="funil" element={<PageTransition><CRMFunil /></PageTransition>} />
                  <Route path="clientes" element={<Navigate to="/crm/contas" replace />} />
                  <Route path="kanban" element={<Navigate to="/crm/funil" replace />} />
                  <Route path="" element={<Navigate to="dashboard" replace />} />
                </Routes>
              </CRMContextWrapper>
            </ProtectedLayout>
          } />

          <Route path="/operacao/projeto/kanban" element={<ProtectedLayout><PageTransition><ProjetosKanbanList /></PageTransition></ProtectedLayout>} />
          <Route path="/operacao/projeto/relatorios" element={<ProtectedLayout><PageTransition><ProjetosReports /></PageTransition></ProtectedLayout>} />
          <Route path="/operacao/projeto/novo" element={<ProtectedLayout><PageTransition><ProjetosFormNew /></PageTransition></ProtectedLayout>} />
          <Route path="/operacao/projeto/:id" element={<ProtectedLayout><PageTransition><ProjetosFormNew /></PageTransition></ProtectedLayout>} />
          <Route path="/operacao/projeto" element={<ProtectedLayout><PageTransition><ProjetosPage /></PageTransition></ProtectedLayout>} />
          
          <Route path="/operacao/bpo-e5/clientes-bpo" element={<ProtectedLayout><Navigate to="/bpo/clientes" replace /></ProtectedLayout>} />
          <Route path="/operacao/bpo-e5/clientes-bpo/novo" element={<ProtectedLayout><PageTransition><BPOClientesForm /></PageTransition></ProtectedLayout>} />
          <Route path="/operacao/bpo-e5/clientes/:cliente_id/fases" element={<ProtectedLayout><PageTransition><ClienteFasesPage /></PageTransition></ProtectedLayout>} />
          <Route path="/bpo/clientes/:cliente_id/fases" element={<ProtectedLayout><PageTransition><ClienteFasesPage /></PageTransition></ProtectedLayout>} />

          <Route path="/cadastros/bancos" element={<ProtectedLayout><PageTransition><BancosList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/bancos/novo" element={<ProtectedLayout><PageTransition><BancosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/bancos/:id" element={<ProtectedLayout><PageTransition><BancosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/categorias" element={<ProtectedLayout><PageTransition><CategoriasList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/categorias/novo" element={<ProtectedLayout><PageTransition><CategoriasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/categorias/:id" element={<ProtectedLayout><PageTransition><CategoriasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/projetos" element={<ProtectedLayout><PageTransition><ProjetosCadastroList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/projetos/novo" element={<ProtectedLayout><PageTransition><ProjetosCadastroForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/projetos/:id" element={<ProtectedLayout><PageTransition><ProjetosCadastroForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/centro-custos" element={<ProtectedLayout><PageTransition><CentroCustosList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/centro-custos/novo" element={<ProtectedLayout><PageTransition><CentroCustosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/centro-custos/:id" element={<ProtectedLayout><PageTransition><CentroCustosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/clientes" element={<ProtectedLayout><PageTransition><ClientesList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/clientes/novo" element={<ProtectedLayout><PageTransition><ClientesForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/clientes/:id" element={<ProtectedLayout><PageTransition><ClientesForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/condicao-pagamento" element={<ProtectedLayout><PageTransition><CondicaoPagamentoList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/condicao-pagamento/novo" element={<ProtectedLayout><PageTransition><CondicaoPagamentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/condicao-pagamento/:id" element={<ProtectedLayout><PageTransition><CondicaoPagamentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/empresas" element={<ProtectedLayout><PageTransition><EmpresasList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/empresas/novo" element={<SuperAdminRoute><ProtectedLayout><PageTransition><EmpresasForm /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/cadastros/empresas/:id" element={<ProtectedLayout><PageTransition><EmpresasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/fornecedores" element={<ProtectedLayout><PageTransition><FornecedoresList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/fornecedores/novo" element={<ProtectedLayout><PageTransition><FornecedoresForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/fornecedores/:id" element={<ProtectedLayout><PageTransition><FornecedoresForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/origem" element={<ProtectedLayout><PageTransition><OrigemPage /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/produtos" element={<ProtectedLayout><PageTransition><ProdutosList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/produtos/novo" element={<ProtectedLayout><PageTransition><ProdutosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/produtos/:id" element={<ProtectedLayout><PageTransition><ProdutosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/servicos" element={<ProtectedLayout><PageTransition><ServicosList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/servicos/novo" element={<ProtectedLayout><PageTransition><ServicosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/servicos/:id" element={<ProtectedLayout><PageTransition><ServicosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/subcategorias" element={<ProtectedLayout><PageTransition><SubcategoriasList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/subcategorias/novo" element={<ProtectedLayout><PageTransition><SubcategoriasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/subcategorias/:id" element={<ProtectedLayout><PageTransition><SubcategoriasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-documento" element={<ProtectedLayout><PageTransition><TipoDocumentoList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-documento/novo" element={<ProtectedLayout><PageTransition><TipoDocumentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-documento/:id" element={<ProtectedLayout><PageTransition><TipoDocumentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-pagamento" element={<ProtectedLayout><PageTransition><TipoPagamentoList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-pagamento/novo" element={<ProtectedLayout><PageTransition><TipoPagamentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-pagamento/:id" element={<ProtectedLayout><PageTransition><TipoPagamentoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-produto" element={<ProtectedLayout><PageTransition><TipoProdutoList /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-produto/novo" element={<ProtectedLayout><PageTransition><TipoProdutoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tipo-produto/:id" element={<ProtectedLayout><PageTransition><TipoProdutoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/tributos" element={<ProtectedLayout><PageTransition><TributosPage /></PageTransition></ProtectedLayout>} />
          <Route path="/cadastros/unidades-medida" element={<ProtectedLayout><PageTransition><UnidadesMedidaPage /></PageTransition></ProtectedLayout>} />

          <Route path="/vendas/orcamentos" element={<ProtectedLayout><PageTransition><OrcamentosList /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/orcamentos/novo" element={<ProtectedLayout><PageTransition><OrcamentosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/orcamentos/:id" element={<ProtectedLayout><PageTransition><OrcamentosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/orcamentos/:id/editar" element={<ProtectedLayout><PageTransition><OrcamentosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/tarefas" element={<ProtectedLayout><PageTransition><TarefasQuadros /></PageTransition></ProtectedLayout>} />
          <Route path="/tarefas/calendario" element={<ProtectedLayout><PageTransition><TarefasCalendario /></PageTransition></ProtectedLayout>} />
          <Route path="/tarefas/:id"element={<ProtectedLayout><PageTransition><TarefasQuadro /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/contratos" element={<ProtectedLayout><PageTransition><ContratosList /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/contratos/novo" element={<ProtectedLayout><PageTransition><ContratoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/contratos/:id" element={<ProtectedLayout><PageTransition><ContratoForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/faturamento" element={<ProtectedLayout><PageTransition><FaturamentoMes /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/pedidos" element={<ProtectedLayout><PageTransition><PedidosList /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/pedidos/novo" element={<ProtectedLayout><PageTransition><PedidosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/pedidos/:id" element={<ProtectedLayout><PageTransition><PedidosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/pedidos/:id/editar" element={<ProtectedLayout><PageTransition><PedidosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/vendas/relatorios" element={<ProtectedLayout><PageTransition><RelatoriosVendas /></PageTransition></ProtectedLayout>} />

          <Route path="/financeiro/contas-pagar" element={<Navigate to="/movimentacao-financeira?tipo=pagar" replace />} />
          <Route path="/financeiro/contas-pagar/novo" element={<Navigate to="/movimentacao-financeira/nova" replace />} />
          <Route path="/financeiro/contas-pagar/:id" element={<Navigate to="/movimentacao-financeira?tipo=pagar" replace />} />
          <Route path="/financeiro/contas-receber" element={<Navigate to="/movimentacao-financeira?tipo=receber" replace />} />
          <Route path="/financeiro/contas-receber/novo" element={<Navigate to="/movimentacao-financeira/nova" replace />} />
          <Route path="/financeiro/contas-receber/:id" element={<Navigate to="/movimentacao-financeira?tipo=receber" replace />} />
          <Route path="/financeiro/cobranca" element={<ProtectedLayout><PageTransition><CobrancaKanbanMov /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/cobranca/dashboard" element={<ProtectedLayout><PageTransition><CobrancaDashboardMov /></PageTransition></ProtectedLayout>} />
          <Route path="/movimentacao-financeira/nova" element={<ProtectedLayout><PageTransition><NovaMovimentacaoPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/cartoes" element={<ProtectedLayout><PageTransition><Cartoes /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/cartoes/:id" element={<ProtectedLayout><PageTransition><CartaoDetalhe /></PageTransition></ProtectedLayout>} />
          <Route path="/movimentacao-financeira" element={<ProtectedLayout><PageTransition><MovimentacaoFinanceiraPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/fluxo-caixa" element={<ProtectedLayout><PageTransition><FluxoCaixaDashboard /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/fluxo-caixa/movimentacoes" element={<Navigate to="/movimentacao-financeira" replace />} />
          <Route path="/financeiro/fluxo-caixa/movimentacoes/novo" element={<Navigate to="/movimentacao-financeira" replace />} />
          <Route path="/financeiro/fluxo-caixa/movimentacoes/:id" element={<Navigate to="/movimentacao-financeira" replace />} />
          <Route path="/financeiro/fluxo-caixa/config-categorias" element={<Navigate to="/financeiro/fluxo-caixa" replace />} />
          <Route path="/financeiro/fluxo-caixa/config-categorias/novo" element={<Navigate to="/financeiro/fluxo-caixa" replace />} />
          <Route path="/financeiro/fluxo-caixa/config-categorias/:id" element={<Navigate to="/financeiro/fluxo-caixa" replace />} />
          <Route path="/financeiro/fluxo-caixa/relatorios" element={<ProtectedLayout><PageTransition><RelatoriosFluxoCaixa /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/baixas" element={<Navigate to="/movimentacao-financeira" replace />} />
          <Route path="/financeiro/conciliacao-bancaria" element={<ProtectedLayout><PageTransition><ConciliacaoBancariaPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/importar-extrato" element={<ProtectedLayout><PageTransition><ImportarExtratoPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/extrato-conciliado" element={<ProtectedLayout><PageTransition><ExtratoConciliadoPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/reembolsos" element={<ProtectedLayout><PageTransition><ReembolsosPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/recibos" element={<ProtectedLayout><PageTransition><RecibosPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/plano-de-contas" element={<ProtectedLayout><PageTransition><PlanoContasRelatorioPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/classificar-extrato" element={<ProtectedLayout><PageTransition><ClassificarExtratoPage /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/historico-conciliacoes" element={<ProtectedLayout><PageTransition><HistoricoConciliacoes /></PageTransition></ProtectedLayout>} />
          <Route path="/financeiro/relatorios" element={<ProtectedLayout><PageTransition><RelatoriosFinanceiros /></PageTransition></ProtectedLayout>} />

          <Route path="/fiscal/dashboard" element={<ProtectedLayout><PageTransition><FiscalDashboard /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/pedidos-venda" element={<ProtectedLayout><PageTransition><PedidosVendaFiscalPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfe-produtos" element={<ProtectedLayout><PageTransition><NfeProductsPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfe-produtos/novo" element={<ProtectedLayout><PageTransition><NfeEmissionForm /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfe-produtos/:id" element={<ProtectedLayout><PageTransition><NfeDetailView /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfe-produtos/:id/editar" element={<ProtectedLayout><PageTransition><NfeEmissionForm /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfse-servicos" element={<ProtectedLayout><PageTransition><NfseServicosPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfse-servicos/novo" element={<ProtectedLayout><PageTransition><NfseServicosFormPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfse-servicos/:id" element={<ProtectedLayout><PageTransition><NfseServicosDetailView /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/nfse-servicos/:id/editar" element={<ProtectedLayout><PageTransition><NfseServicosFormPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/exportar-contabilidade" element={<ProtectedLayout><PageTransition><ExportarNotasContabilidadePage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/notas-recebidas" element={<ProtectedLayout><PageTransition><NotasRecebidasPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/manifestacao-nf" element={<ProtectedLayout><PageTransition><ManifestacaoNFPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/manifestacao-nf/:id" element={<ProtectedLayout><PageTransition><ManifestacaoNFDetail /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/entrada-nf" element={<ProtectedLayout><PageTransition><EntradaNFList /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/entrada-nf/novo" element={<ProtectedLayout><PageTransition><EntradaNFForm /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/entrada-nf/:id" element={<ProtectedLayout><PageTransition><EntradaNFDetail /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/entrada-nf/:id/editar" element={<ProtectedLayout><PageTransition><EntradaNFForm /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/apuracao-impostos" element={<ProtectedLayout><PageTransition><ApuracaoImpostosListPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/apuracao-impostos/novo" element={<ProtectedLayout><PageTransition><ApuracaoImpostosFormPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/apuracao-impostos/:id" element={<ProtectedLayout><PageTransition><ApuracaoImpostosDetailPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/apuracao-impostos/:id/editar" element={<ProtectedLayout><PageTransition><ApuracaoImpostosFormPage /></PageTransition></ProtectedLayout>} />
          <Route path="/fiscal/parametros-fiscais" element={<ProtectedLayout><PageTransition><ParametrosFiscaisPage /></PageTransition></ProtectedLayout>} />

          <Route path="/contabilidade/*" element={
            <ProtectedLayout>
              <ContabilidadeContextWrapper>
                <Routes>
                  <Route path="dashboard" element={<PageTransition><ContabilidadeDashboard /></PageTransition>} />
                  <Route path="fechamento" element={<PageTransition><FechamentoMensalList /></PageTransition>} />
                  <Route path="fechamento/novo" element={<PageTransition><FechamentoMensalForm /></PageTransition>} />
                  <Route path="fechamento/:id" element={<PageTransition><FechamentoMensalDetail /></PageTransition>} />
                  <Route path="fechamento/:id/editar" element={<PageTransition><FechamentoMensalForm /></PageTransition>} />
                  <Route path="documentos" element={<PageTransition><DocumentosContabilidadePage /></PageTransition>} />
                  <Route path="documentos/novo" element={<PageTransition><DocumentosContabilidadeForm /></PageTransition>} />
                  <Route path="documentos/:id" element={<PageTransition><DocumentosContabilidadeDetail /></PageTransition>} />
                  <Route path="documentos/:id/editar" element={<PageTransition><DocumentosContabilidadeForm /></PageTransition>} />
                  <Route path="lancamentos" element={<PageTransition><LancamentosContabeisPage /></PageTransition>} />
                  <Route path="lancamentos/novo" element={<PageTransition><LancamentosContabeisForm /></PageTransition>} />
                  <Route path="lancamentos/:id" element={<PageTransition><LancamentosContabeisDetail /></PageTransition>} />
                  <Route path="lancamentos/:id/editar" element={<PageTransition><LancamentosContabeisForm /></PageTransition>} />
                  <Route path="pendencias/*" element={<PageTransition><PendenciasContabeisPage /></PageTransition>} />
                  <Route path="conciliacoes" element={<PageTransition><ConciliacoesContabeisList /></PageTransition>} />
                  <Route path="conciliacoes/novo" element={<PageTransition><ConciliacoesContabeisForm /></PageTransition>} />
                  <Route path="conciliacoes/:id" element={<PageTransition><ConciliacoesContabeisForm /></PageTransition>} />
                  <Route path="dre-balancete" element={<PageTransition><DREBalanceteDetailPage /></PageTransition>} />
                  <Route path="parametros" element={<PageTransition><ParametrosContabeisPage /></PageTransition>} />
                  <Route path="" element={<Navigate to="dashboard" replace />} />
                </Routes>
              </ContabilidadeContextWrapper>
            </ProtectedLayout>
          } />

          <Route path="/rh" element={<ProtectedLayout><PageTransition><RHDashboard /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/funcionarios" element={<ProtectedLayout><PageTransition><RHFuncionariosList /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/funcionarios/novo" element={<ProtectedLayout><PageTransition><RHFuncionariosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/funcionarios/:id" element={<ProtectedLayout><PageTransition><RHFuncionarioDetail /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/funcionarios/:id/editar" element={<ProtectedLayout><PageTransition><RHFuncionariosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/controle-ponto" element={<ProtectedLayout><PageTransition><RHControlePontoPage /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/folha-pagamento" element={<ProtectedLayout><PageTransition><RHHoleritesPage /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/beneficios" element={<ProtectedLayout><PageTransition><RHBeneficios /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/beneficios/novo" element={<ProtectedLayout><PageTransition><RHBeneficiosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/beneficios/:id" element={<ProtectedLayout><PageTransition><RHBeneficiosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/medicina-ocupacional" element={<ProtectedLayout><PageTransition><RHMedicinaOcupacional /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/desempenho" element={<ProtectedLayout><PageTransition><RHDesempenho /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/politicas-manuais" element={<ProtectedLayout><PageTransition><RHPoliticasManuais /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/descricao-cargos" element={<ProtectedLayout><PageTransition><RHDescricaoCargos /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/organogramas" element={<ProtectedLayout><PageTransition><RHOrganogramas /></PageTransition></ProtectedLayout>} />
          <Route path="/rh/convencao-coletiva" element={<ProtectedLayout><PageTransition><RHConvencaoColetiva /></PageTransition></ProtectedLayout>} />

          <Route path="/controladoria/dre" element={<ProtectedLayout><PageTransition><DRE /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/resultado-por-obra" element={<ProtectedLayout><PageTransition><ResultadoPorObra /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/resultado-por-centro-custo" element={<ProtectedLayout><PageTransition><ResultadoPorCentroCusto /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/resultado-pessoal" element={<ProtectedLayout><PageTransition><ResultadoPessoal /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/prestacao-contas-obra" element={<ProtectedLayout><PageTransition><PrestacaoContasObra /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/visao-socia" element={<ProtectedLayout><PageTransition><VisaoSocia /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/ponto-equilibrio" element={<ProtectedLayout><PageTransition><PontoEquilibrio /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/dashboard" element={<ProtectedLayout><PageTransition><DashboardGerencial /></PageTransition></ProtectedLayout>} />
          <Route path="/controladoria/relatorio-mensal" element={<ProtectedLayout><PageTransition><RelatorioMensal /></PageTransition></ProtectedLayout>} />
          
          <Route path="/custos/ficha-tecnica" element={<ProtectedLayout><PageTransition><FichaTecnicaList /></PageTransition></ProtectedLayout>} />
          <Route path="/custos/ficha-tecnica/novo" element={<ProtectedLayout><PageTransition><FichaTecnicaForm /></PageTransition></ProtectedLayout>} />
          <Route path="/custos/ficha-tecnica/:id" element={<ProtectedLayout><PageTransition><FichaTecnicaForm /></PageTransition></ProtectedLayout>} />
          <Route path="/custos/fichas-custo-itens" element={<ProtectedLayout><PageTransition><FichasCustoItensList /></PageTransition></ProtectedLayout>} />
          <Route path="/custos/fichas-custo-itens/novo" element={<ProtectedLayout><PageTransition><FichasCustoItensForm /></PageTransition></ProtectedLayout>} />
          <Route path="/custos/fichas-custo-itens/:id" element={<ProtectedLayout><PageTransition><FichasCustoItensForm /></PageTransition></ProtectedLayout>} />

          {/* Rotas de Admin (Requer SuperAdminRoute) */}
          <Route path="/admin" element={<SuperAdminRoute><ProtectedLayout><PageTransition><AdminDashboard /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/dashboard" element={<SuperAdminRoute><ProtectedLayout><PageTransition><DashboardAdmin /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          
          <Route path="/admin/carteira" element={<SuperAdminRoute><ProtectedLayout><PageTransition><PainelCarteira /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/disparo-resultados" element={<SuperAdminRoute><ProtectedLayout><PageTransition><DisparoResultados /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/documentos-pessoais" element={<SuperAdminRoute><ProtectedLayout><PageTransition><DocumentosPessoais /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/cadastros/documentos-empresa" element={<ProtectedLayout><PageTransition><DocumentosEmpresa /></PageTransition></ProtectedLayout>} />
          <Route path="/admin/modulos" element={<SuperAdminRoute><ProtectedLayout><PageTransition><ModulosPorCliente /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/whatsapp" element={<ProtectedLayout><PageTransition><WhatsAppPage /></PageTransition></ProtectedLayout>} />
          <Route path="/configuracoes/whatsapp" element={<ProtectedLayout><PageTransition><WhatsAppConexao /></PageTransition></ProtectedLayout>} />
          <Route path="/admin/whatsapp" element={<Navigate to="/configuracoes/whatsapp" replace />} />
          <Route path="/admin/usuarios" element={<SuperAdminRoute><ProtectedLayout><PageTransition><UsuariosPage mode="list" /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/usuarios/novo" element={<SuperAdminRoute><ProtectedLayout><PageTransition><UsuariosPage mode="create" /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/usuarios/:userId" element={<SuperAdminRoute><ProtectedLayout><PageTransition><UsuariosPage mode="edit" /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          
          <Route path="/admin/times" element={<SuperAdminRoute><ProtectedLayout><PageTransition><TimesList /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/times/novo" element={<SuperAdminRoute><ProtectedLayout><PageTransition><TimesForm /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/times/:id" element={<SuperAdminRoute><ProtectedLayout><PageTransition><TimesForm /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/logs" element={<SuperAdminRoute><ProtectedLayout><PageTransition><LogsAuditoria /></PageTransition></ProtectedLayout></SuperAdminRoute>} />

          <Route path="/admin/faturamento" element={<SuperAdminRoute><ProtectedLayout><PageTransition><BillingList /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/planos" element={<SuperAdminRoute><ProtectedLayout><PageTransition><PlanosList /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/planos/novo" element={<SuperAdminRoute><ProtectedLayout><PageTransition><PlanosForm /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/planos/:id" element={<SuperAdminRoute><ProtectedLayout><PageTransition><PlanosForm /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/configuracoes/temas" element={<SuperAdminRoute><ProtectedLayout><PageTransition><SettingsTema /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/supabase-setup" element={<SuperAdminRoute><ProtectedLayout><PageTransition><SupabaseSetup /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/database-test" element={<SuperAdminRoute><ProtectedLayout><PageTransition><DatabaseTest /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/schema-initializer" element={<SuperAdminRoute><ProtectedLayout><PageTransition><SchemaInitializer /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/propostas-migration" element={<SuperAdminRoute><ProtectedLayout><PageTransition><PropostasMigration /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/municipios-migration" element={<SuperAdminRoute><ProtectedLayout><PageTransition><MunicipiosMigration /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/fiscal-municipios-migration" element={<SuperAdminRoute><ProtectedLayout><PageTransition><FiscalMunicipiosMigration /></PageTransition></ProtectedLayout></SuperAdminRoute>} />
          <Route path="/admin/fiscal-municipios-setup" element={<SuperAdminRoute><ProtectedLayout><PageTransition><FiscalMunicipiosSetup /></PageTransition></ProtectedLayout></SuperAdminRoute>} />

          {/* Rota Protegida de Limpar Dados */}
          <Route path="/admin/limpar-dados" element={<ProtectedLayout><PageTransition><LimparDados /></PageTransition></ProtectedLayout>} />

          <Route path="/metodologia-f5/clientes" element={<ProtectedLayout><PageTransition><ClientesEngagement servico="consultoria" /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/cliente/:id" element={<ProtectedLayout><PageTransition><ClienteEngagement servico="consultoria" /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/dashboard" element={<ProtectedLayout><PageTransition><DashboardEngagement servico="consultoria" /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/diagnostico-f1" element={<ProtectedLayout><PageTransition><F1Diagnosis /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/historico" element={<ProtectedLayout><PageTransition><HistoricoF1 /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/projetos" element={<ProtectedLayout><PageTransition><F5ProjetosList /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/projetos/novo" element={<ProtectedLayout><PageTransition><F5ProjetosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/projetos/:id" element={<ProtectedLayout><PageTransition><F5ProjetosForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/etapas" element={<ProtectedLayout><PageTransition><F5EtapasList /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/etapas/novo" element={<ProtectedLayout><PageTransition><F5EtapasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/etapas/:id" element={<ProtectedLayout><PageTransition><F5EtapasForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/etapas/:id/detalhe" element={<ProtectedLayout><PageTransition><F5EtapaDetail /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/checklists" element={<ProtectedLayout><PageTransition><F5ChecklistsList /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/checklists/novo" element={<ProtectedLayout><PageTransition><F5ChecklistsForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/checklists/:id" element={<ProtectedLayout><PageTransition><F5ChecklistsForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/kpis" element={<ProtectedLayout><PageTransition><F5KPIsList /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/kpis/novo" element={<ProtectedLayout><PageTransition><F5KPIsForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/kpis/:id" element={<ProtectedLayout><PageTransition><F5KPIsForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/entregaveis" element={<ProtectedLayout><PageTransition><F5EntregaveisList /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/entregaveis/novo" element={<ProtectedLayout><PageTransition><F5EntregaveisForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/entregaveis/:id" element={<ProtectedLayout><PageTransition><F5EntregaveisForm /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/relatorios" element={<ProtectedLayout><PageTransition><F5Relatorios /></PageTransition></ProtectedLayout>} />
          <Route path="/metodologia-f5/auditoria" element={<ProtectedLayout><PageTransition><F5AuditoriaLog /></PageTransition></ProtectedLayout>} />

          <Route path="/bpo/dashboard" element={<ProtectedLayout><PageTransition><DashboardEngagement servico="bpo" /></PageTransition></ProtectedLayout>} />
          <Route path="/bpo/clientes" element={<ProtectedLayout><PageTransition><ClientesEngagement servico="bpo" /></PageTransition></ProtectedLayout>} />
          <Route path="/bpo/cliente/:id" element={<ProtectedLayout><PageTransition><ClienteEngagement servico="bpo" /></PageTransition></ProtectedLayout>} />
          <Route path="/bpo/fase/:faseId" element={<ProtectedLayout><PageTransition><BPOFaseDetail /></PageTransition></ProtectedLayout>} />
          <Route path="/clientes-bpo" element={<ProtectedLayout><Navigate to="/clientes-bpo/cadastro-clientes" replace /></ProtectedLayout>} />
          <Route path="/clientes-bpo/cadastro-clientes" element={<ProtectedLayout><PageTransition><BPOClientesCadastroList /></PageTransition></ProtectedLayout>} />
          <Route path="/clientes-bpo/cadastro-clientes/novo" element={<ProtectedLayout><PageTransition><BPOClientesCadastroForm /></PageTransition></ProtectedLayout>} />
          <Route path="/clientes-bpo/cadastro-clientes/:id" element={<ProtectedLayout><PageTransition><BPOClientesCadastroForm /></PageTransition></ProtectedLayout>} />

          <Route path="/estoque/entrada" element={<ProtectedLayout><PageTransition><EntradaEstoqueList /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/entrada/novo" element={<ProtectedLayout><PageTransition><EntradaEstoqueForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/entrada/:id" element={<ProtectedLayout><PageTransition><EntradaEstoqueForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/movimentacao" element={<ProtectedLayout><PageTransition><MovimentacaoEstoqueList /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/movimentacao/novo" element={<ProtectedLayout><PageTransition><MovimentacaoEstoqueForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/movimentacao/:id" element={<ProtectedLayout><PageTransition><MovimentacaoEstoqueForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/inventario" element={<ProtectedLayout><PageTransition><InventarioList /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/inventario/novo" element={<ProtectedLayout><PageTransition><InventarioForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/inventario/:id" element={<ProtectedLayout><PageTransition><InventarioForm /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/reservas" element={<ProtectedLayout><PageTransition><ReservasList /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/transferencias" element={<ProtectedLayout><PageTransition><TransferenciasList /></PageTransition></ProtectedLayout>} />
          <Route path="/estoque/transferencias/novo" element={<ProtectedLayout><PageTransition><TransferenciasForm /></PageTransition></ProtectedLayout>} />

          <Route path="/compras/pedidos" element={<ProtectedLayout><PageTransition><PedidosCompraList /></PageTransition></ProtectedLayout>} />
          <Route path="/compras/pedidos/novo" element={<ProtectedLayout><PageTransition><PedidosCompraForm /></PageTransition></ProtectedLayout>} />
          <Route path="/compras/pedidos/:id" element={<ProtectedLayout><PageTransition><PedidosCompraForm /></PageTransition></ProtectedLayout>} />
          <Route path="/compras/notas-fiscais" element={<ProtectedLayout><PageTransition><EntradaNotasFiscaisPage /></PageTransition></ProtectedLayout>} />
          <Route path="/compras/relatorios" element={<ProtectedLayout><PageTransition><RelatoriosCompras /></PageTransition></ProtectedLayout>} />

          <Route path="*" element={<ProtectedLayout><PageTransition><Navigate to="/" replace /></PageTransition></ProtectedLayout>} />
        </Routes>
      </AnimatePresence>
    </SessionValidator>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <F5Provider> 
          <Helmet><title>Engagement ERP</title></Helmet>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AnimatedRoutes />
            <Toaster />
          </Router>
        </F5Provider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;