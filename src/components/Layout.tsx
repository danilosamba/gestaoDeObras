import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  ClipboardList, 
  Users, 
  Settings, 
  LogOut, 
  Bell, 
  Menu,
  X,
  Wrench,
  Wallet,
  Camera,
  BookOpen,
  Truck,
  UserCheck,
  Calculator,
  Coins,
  ShoppingCart,
  Package,
  LifeBuoy,
  MessageCircle,
  Headphones,
  Shield,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { cn, cleanData } from '../lib/utils';
import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { isTokenExpired, logout } from '../lib/auth';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<{ id: number; nome: string; perfil: string; setor: string } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [hasNotification, setHasNotification] = useState(false);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [showHelpDropdown, setShowHelpDropdown] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });
  const [hoveredItem, setHoveredItem] = useState<{ label: string, top: number } | null>(null);
  const [empresaNome, setEmpresaNome] = useState('');
  const [modulosPermitidos, setModulosPermitidos] = useState<string[] | null>(null);
  const [acessoSetores, setAcessoSetores] = useState<Record<string, Record<string, string>>>({});
  const [acessoIndividual, setAcessoIndividual] = useState<Record<number, Record<string, string>>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', isSidebarCollapsed.toString());
  }, [isSidebarCollapsed]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userDataStr = localStorage.getItem('user');
        if (!token || !userDataStr) {
          setIsLoading(false);
          return;
        }
        
        const userData = JSON.parse(userDataStr);

        const [resEmpresa, resSetores, resIndividual] = await Promise.all([
          fetch(`/api/empresa?userId=${userData.id}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-setores', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-individual', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (resEmpresa.ok) {
          const data = await resEmpresa.json();
          const cleaned = cleanData(data);
          if (cleaned.status !== 'Ativo' && userData.perfil !== 'Super Admin') {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            navigate('/login?suspended=true');
            return;
          }
          setEmpresaNome(cleaned.nome_fantasia || cleaned.razao_social || '');
          setModulosPermitidos(cleaned.modulos_permitidos || []);
        }
        if (resSetores.ok) {
          const data = await resSetores.json();
          setAcessoSetores(data);
        }
        if (resIndividual.ok) {
          const data = await resIndividual.json();
          setAcessoIndividual(data);
        }
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const getPermission = (moduleName: string) => {
    if (user?.perfil === 'Administrador' || user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Super Admin') {
      return 'Total';
    }

    if (user?.id && acessoIndividual[user.id] && acessoIndividual[user.id][moduleName]) {
      return acessoIndividual[user.id][moduleName] as string;
    }

    if (user?.setor && acessoSetores[moduleName] && acessoSetores[moduleName][user.setor]) {
      return acessoSetores[moduleName][user.setor] as string;
    }

    // Default if no config exists
    const hasSectorConfig = Object.keys(acessoSetores).length > 0;
    const hasIndividualConfig = Object.keys(acessoIndividual).length > 0;
    if (!hasSectorConfig && !hasIndividualConfig) return 'Total';

    return 'Nenhum';
  };

  useEffect(() => {
    const fetchNotifications = async () => {
      if (isLoading || !user) return; // Wait for modulosPermitidos to be loaded

      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const hasDocumentos = modulosPermitidos.includes('Documentos');
        const hasCompras = modulosPermitidos.includes('Compras');
        const hasTarefas = modulosPermitidos.includes('Tarefas');

        // Check if user has permission to see pending solicitations
        const canSeePendingSolicitations = 
          getPermission('Compras - Mapas de Cotação') !== 'Nenhum' || 
          getPermission('Compras - Pedidos de Compra') !== 'Nenhum';

        // Fetch documents to check for expiration
        const resCards = hasDocumentos ? await fetch('/api/documentos-cards', {
          headers: { 'Authorization': `Bearer ${token}` }
        }) : { ok: false, json: async () => [] };
        
        // Fetch solicitations to check for pending ones
        const resSolicitacoes = hasCompras ? await fetch('/api/solicitacoes-materiais', {
          headers: { 'Authorization': `Bearer ${token}` }
        }) : { ok: false, json: async () => [] };

        // Fetch tasks to check for new ones
        const resTarefas = hasTarefas ? await fetch('/api/tarefas', {
          headers: { 'Authorization': `Bearer ${token}` }
        }) : { ok: false, json: async () => [] };
        
        const newNotifications: any[] = [];
        const now = new Date();

        // Fetch obras to get the name
        const resObras = await fetch('/api/obras', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const obras = resObras.ok ? await resObras.json() : [];

        if (resCards.ok) {
          const cards = await resCards.json();
          cards.forEach((card: any) => {
            if (card.possui_validade && card.data_validade) {
              // Parse YYYY-MM-DD safely in local time
              let validadeDate;
              if (card.data_validade.includes('T')) {
                const validade = new Date(card.data_validade);
                validadeDate = new Date(validade.getFullYear(), validade.getMonth(), validade.getDate());
              } else {
                const [year, month, day] = card.data_validade.split('-').map(Number);
                validadeDate = new Date(year, month - 1, day);
              }
              
              const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              const diffDays = (validadeDate.getTime() - nowDate.getTime()) / (1000 * 3600 * 24);
              const obra = obras.find((o: any) => o.id === Number(card.obra_id));
              const obraNome = obra ? obra.nome : 'Obra Desconhecida';

              if (diffDays < 0) {
                newNotifications.push({
                  id: `doc-exp-${card.id}`,
                  tipo: 'Documento Vencido',
                  mensagem: `O documento "${card.titulo}" da obra ${obraNome} venceu em ${validadeDate.toLocaleDateString('pt-BR')}.`,
                  data: validadeDate.toISOString(),
                  link: `/documentos/${card.obra_id}`
                });
              } else if (diffDays <= 7) {
                newNotifications.push({
                  id: `doc-warn-${card.id}`,
                  tipo: 'Documento Próximo do Vencimento',
                  mensagem: `O documento "${card.titulo}" da obra ${obraNome} vencerá em ${validadeDate.toLocaleDateString('pt-BR')}.`,
                  data: validadeDate.toISOString(),
                  link: `/documentos/${card.obra_id}`
                });
              }
            }
          });
        }

        if (resSolicitacoes.ok && canSeePendingSolicitations) {
          const solicitacoes = await resSolicitacoes.json();
          const pendingCount = solicitacoes.filter((s: any) => s.status === 'Pendente').length;
          
          if (pendingCount > 0) {
            newNotifications.push({
              id: 'solicitations-pending',
              tipo: 'Solicitações Pendentes',
              mensagem: `Há ${pendingCount} solicitação(ões) de material aguardando análise.`,
              data: new Date().toISOString(),
              link: '/compras/solicitacoes-pendentes'
            });
          }
        }

        if (resTarefas.ok) {
          const tarefas = await resTarefas.json();
          const unreadTasks = tarefas.filter((t: any) => 
            t.responsavel_id == user.id && 
            !t.lido_pelo_responsavel
          );

          unreadTasks.forEach((tarefa: any) => {
            newNotifications.push({
              id: `task-unread-${tarefa.id}`,
              tipo: 'Nova Tarefa',
              mensagem: `Uma nova tarefa foi atribuída a você: "${tarefa.titulo}"`,
              data: tarefa.created_at || new Date().toISOString(),
              link: '/tarefas'
            });
          });
        }

        // Fetch tickets for regular users
        if (user && user.perfil !== 'Super Admin') {
          const resTickets = await fetch('/api/tickets', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (resTickets.ok) {
            const tickets = await resTickets.json();
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            
            tickets.forEach((ticket: any) => {
              const ticketDate = new Date(ticket.data_atualizacao || ticket.data_criacao);
              
              if (ticketDate >= sevenDaysAgo && !ticket.lido_pelo_usuario) {
                if (ticket.status === 'Aguardando resposta do usuário') {
                  newNotifications.push({
                    id: `ticket-${ticket.id}-${ticket.status}`,
                    tipo: 'Suporte Atendido',
                    mensagem: `O ticket #${ticket.codigo} foi respondido pelo suporte e aguarda sua resposta.`,
                    data: ticket.data_atualizacao || ticket.data_criacao,
                    link: '/suporte'
                  });
                } else if (ticket.status === 'Concluído') {
                  newNotifications.push({
                    id: `ticket-${ticket.id}-${ticket.status}`,
                    tipo: 'Suporte Concluído',
                    mensagem: `O ticket #${ticket.codigo} foi marcado como concluído.`,
                    data: ticket.data_atualizacao || ticket.data_criacao,
                    link: '/suporte'
                  });
                }
              }
            });
          }
        }

        setNotifications(prev => {
          // Keep other types of notifications that are not doc-, solicitation-, ticket- or task-
          const others = prev.filter(n => 
            !n.id.startsWith('doc-') && 
            !n.id.startsWith('solicitations-') && 
            !n.id.startsWith('ticket-') &&
            !n.id.startsWith('task-unread-')
          );
          
          // Merge fresh notifications with others, fresh ones take priority
          const final = [...others, ...newNotifications];
          
          const unique = Array.from(new Map(final.map(item => [item.id, item])).values());
          
          // Update hasNotification if there are any new notifications that weren't there before
          const hasNew = newNotifications.some(n => !prev.find(p => p.id === n.id));
          if (hasNew) {
            setHasNotification(true);
          } else if (newNotifications.length === 0 && prev.some(n => n.id.startsWith('doc-') || n.id.startsWith('solicitations-') || n.id.startsWith('ticket-'))) {
            // If all our generated notifications are gone, we don't necessarily clear the dot 
            // because the user might not have seen them yet, but they will be gone from the list.
          }
          
          return unique.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
        });
      } catch (err) {
        console.error('Failed to fetch notifications', err);
      }
    };

    fetchNotifications();
    // Poll every 5 minutes
    const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
    
    // Listen for manual updates
    window.addEventListener('document-updated', fetchNotifications);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('document-updated', fetchNotifications);
    };
  }, [modulosPermitidos, isLoading, user, acessoSetores, acessoIndividual]);


  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token || !userData) {
      navigate('/login');
    } else if (isTokenExpired(token)) {
      logout();
    } else {
      setUser(JSON.parse(userData));
    }
  }, [navigate]);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/obras', icon: Building2, label: 'Obras' },
    { to: '/diario', icon: BookOpen, label: 'Diário de Obra' },
    { to: '/fotos', icon: Camera, label: 'Relatório Fotográfico' },
    { to: '/medicao', icon: Calculator, label: 'Medição de Obra' },
    { to: '/orcamento', icon: Coins, label: 'Orçamento' },
    { to: '/compras', icon: ShoppingCart, label: 'Compras' },
    { to: '/estoque', icon: Package, label: 'Estoque' },
    { to: '/documentos', icon: ClipboardList, label: 'Documentos' },
    { to: '/tarefas', icon: ClipboardList, label: 'Tarefas' },
    { to: '/equipe', icon: Users, label: 'Equipe' },
    { to: '/gestao-equipe', icon: UserCheck, label: 'Gestão de Equipe' },
    { to: '/equipamentos', icon: Truck, label: 'Equipamentos' },
    { to: '/caixa', icon: Wallet, label: 'Caixa' },
    { to: '/financeiro', icon: Wallet, label: 'Financeiro' },
    { to: '/configuracoes', icon: Settings, label: 'Configurações' },
  ];

  const superAdminNavItems = [
    { to: '/super-admin/dashboard', icon: LayoutDashboard, label: 'Visão Geral' },
    { to: '/super-admin/empresas', icon: Building2, label: 'Clientes (Empresas)' },
    { to: '/super-admin/planos', icon: Settings, label: 'Planos' },
    { to: '/super-admin/suporte', icon: LifeBuoy, label: 'Suporte' },
  ];

  const filteredNavItems = user?.perfil === 'Super Admin' ? superAdminNavItems : navItems.filter(item => {
    // First check if the company's plan allows this module
    if (modulosPermitidos && !modulosPermitidos.includes(item.label)) {
      return false;
    }

    // Special handling for Compras granular access
    if (item.label === 'Compras') {
      const subModules = [
        'Compras - Solicitar Material',
        'Compras - Mapas de Cotação',
        'Compras - Pedidos de Compra'
      ];
      return subModules.some(sm => {
        const perm = getPermission(sm);
        return perm === 'Total' || perm === 'Consulta';
      });
    }

    const perm = getPermission(item.label);
    return perm === 'Total' || perm === 'Consulta';
  });

  // Check if current route is allowed
  const currentPath = location.pathname;
  let isAllowed = true;

  if (user && user.perfil !== 'Super Admin') {
    // Block super-admin routes
    if (currentPath.startsWith('/super-admin')) {
      isAllowed = false;
    } else {
      // Find the base module for the current path
      const baseModule = navItems.find(item => currentPath === item.to || currentPath.startsWith(item.to + '/'));
      if (baseModule) {
        // If the base module is found but not in filteredNavItems, block access
        const isModuleAllowed = filteredNavItems.some(item => item.to === baseModule.to);
        if (!isModuleAllowed) {
          isAllowed = false;
        }
      }
    }
  }

  // Redirect to the first allowed module if trying to access a blocked dashboard
  useEffect(() => {
    if (!isLoading && user && user.perfil !== 'Super Admin') {
      if (currentPath === '/dashboard' && !isAllowed && filteredNavItems.length > 0) {
        navigate(filteredNavItems[0].to, { replace: true });
      }
    }
  }, [isLoading, user, currentPath, isAllowed, filteredNavItems, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  if (!user) return null;

  const isDashboardBlocked = currentPath === '/dashboard' && !isAllowed;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc] print:h-auto print:overflow-visible print:bg-white text-slate-800 font-sans">
      <Toaster 
        position="top-right"
        toastOptions={{
          className: 'text-sm font-medium',
          duration: 3000,
          style: {
            background: '#333',
            color: '#fff',
          },
          success: {
            style: {
              background: '#10b981',
            },
          },
          error: {
            style: {
              background: '#ef4444',
            },
          },
        }}
      />

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 bg-[#0f172a] flex flex-col h-full transition-all duration-300 ease-in-out lg:static lg:translate-x-0 no-print",
        isMobileMenuOpen ? "translate-x-0 w-64" : "-translate-x-full w-64",
        isSidebarCollapsed ? "lg:w-20" : "lg:w-64"
      )}>
        <div className={cn("p-6 flex items-center justify-between gap-3", isSidebarCollapsed ? "lg:justify-center lg:px-4" : "")}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="bg-orange-500 p-2 rounded-lg shrink-0">
              <Wrench className="text-white w-6 h-6" />
            </div>
            <div className={cn("transition-opacity duration-300", isSidebarCollapsed ? "lg:hidden" : "block")}>
              <h1 className="text-white font-bold text-lg leading-tight whitespace-nowrap">GESTÃO PRO</h1>
              <p className="text-slate-400 text-xs truncate">{user.perfil}</p>
            </div>
          </div>
          <button 
            className="lg:hidden text-slate-400 hover:text-white shrink-0"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto overflow-x-hidden">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onMouseEnter={(e) => {
                  if (isSidebarCollapsed) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setHoveredItem({ label: item.label, top: rect.top + rect.height / 2 });
                  }
                }}
                onMouseLeave={() => setHoveredItem(null)}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg transition-colors relative",
                  isActive 
                    ? "bg-orange-500 text-white" 
                    : "text-slate-400 hover:bg-white/10 hover:text-white",
                  isSidebarCollapsed ? "lg:justify-center" : ""
                )}
              >
                <Icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "")} />
                <span className={cn(
                  "font-medium whitespace-nowrap transition-all duration-300",
                  isSidebarCollapsed ? "lg:hidden" : "block"
                )}>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 mt-auto flex flex-col gap-4">
          <div className={cn(
            "flex items-center gap-3 rounded-xl border border-slate-800",
            isSidebarCollapsed ? "lg:p-0 lg:border-none lg:justify-center" : "px-3 py-2"
          )}>
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden text-white font-bold text-xs shrink-0">
              {user.nome.substring(0, 2).toUpperCase()}
            </div>
            <div className={cn("flex flex-col overflow-hidden", isSidebarCollapsed ? "lg:hidden" : "block")}>
              <p className="text-white text-xs font-bold truncate">{user.nome}</p>
              <p className="text-slate-400 text-[10px] truncate">{user.perfil}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            onMouseEnter={(e) => {
              if (isSidebarCollapsed) {
                const rect = e.currentTarget.getBoundingClientRect();
                setHoveredItem({ label: 'Sair', top: rect.top + rect.height / 2 });
              }
            }}
            onMouseLeave={() => setHoveredItem(null)}
            className={cn(
              "flex items-center justify-center gap-2 rounded-xl h-10 bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold transition-all relative",
              isSidebarCollapsed ? "lg:px-0" : "px-4"
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={cn(isSidebarCollapsed ? "lg:hidden" : "block")}>Sair</span>
          </button>
        </div>
      </aside>

      {/* Tooltip Portal */}
      {hoveredItem && isSidebarCollapsed && (
        <div 
          className="hidden lg:block fixed left-20 ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded shadow-lg whitespace-nowrap z-[100] pointer-events-none transform -translate-y-1/2"
          style={{ top: `${hoveredItem.top}px` }}
        >
          {hoveredItem.label}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-4 sm:px-8 py-4 flex items-center justify-between z-50 shrink-0 relative no-print">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden text-slate-600 hover:text-slate-900"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <button 
              className="hidden lg:flex text-slate-400 hover:text-slate-600 transition-colors"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              title={isSidebarCollapsed ? "Expandir menu" : "Minimizar menu"}
            >
              {isSidebarCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
          </div>
          <div className="flex items-center gap-4 sm:gap-6 relative">
            <div className="relative">
              <button 
                onClick={() => {
                  setShowHelpDropdown(!showHelpDropdown);
                  setShowNotificationDropdown(false);
                }}
                className="text-slate-400 hover:text-slate-600 transition-colors"
                title="Helpdesk"
              >
                <LifeBuoy className="w-6 h-6" />
              </button>

              {showHelpDropdown && (
                <div className="absolute top-12 right-0 w-64 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50">
                  <div className="p-4 border-b border-slate-100 bg-slate-50">
                    <h4 className="font-bold text-slate-800 text-sm">Canais de Atendimento</h4>
                  </div>
                  <div className="p-3 space-y-2">
                    <button 
                      onClick={() => {
                        setShowHelpDropdown(false);
                        navigate('/aprendizagem');
                      }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100 group"
                    >
                      <div className="bg-emerald-100 p-2 rounded-lg group-hover:bg-emerald-200 transition-colors">
                        <BookOpen className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-800">Aprendizagem</p>
                        <p className="text-[10px] text-slate-500">Tutoriais e guias do sistema</p>
                      </div>
                    </button>

                    <button 
                      onClick={() => {
                        setShowHelpDropdown(false);
                        navigate('/suporte');
                      }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100 group"
                    >
                      <div className="bg-blue-100 p-2 rounded-lg group-hover:bg-blue-200 transition-colors">
                        <Headphones className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-800">Suporte</p>
                        <p className="text-[10px] text-slate-500">Dúvidas técnicas e erros</p>
                      </div>
                    </button>

                    <a 
                      href={`https://wa.me/5581987919091?text=${encodeURIComponent('Falar com Atendimento ao Cliente/Atendimento pós venda.')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 hover:bg-slate-50 rounded-lg transition-colors border border-slate-100 group"
                      onClick={() => setShowHelpDropdown(false)}
                    >
                      <div className="bg-green-100 p-2 rounded-lg group-hover:bg-green-200 transition-colors">
                        <MessageCircle className="w-5 h-5 text-green-600" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-800">Atendimento</p>
                        <p className="text-[10px] text-slate-500">Pós-venda e comercial</p>
                      </div>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => {
                setShowNotificationDropdown(!showNotificationDropdown);
                setShowHelpDropdown(false);
                if (hasNotification) {
                  setHasNotification(false);
                }
              }}
              className="relative text-slate-400 hover:text-slate-600 transition-colors"
            >
              <Bell className="w-6 h-6" />
              {hasNotification && (
                <span className="absolute -top-1 -right-1 bg-red-500 w-2 h-2 rounded-full ring-2 ring-white"></span>
              )}
            </button>
            
            {showNotificationDropdown && (
              <div className="absolute top-12 right-0 sm:right-48 w-72 bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden z-50">
                <div className="p-4 border-b border-slate-100 bg-slate-50">
                  <h4 className="font-bold text-slate-800 text-sm">Notificações</h4>
                </div>
                <div className="p-2 max-h-96 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map(notif => (
                      <div 
                        key={notif.id}
                        onClick={() => {
                          setShowNotificationDropdown(false);
                          if (notif.link) navigate(notif.link);
                        }}
                        className="p-3 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer border-b border-slate-50 last:border-0"
                      >
                        <p className={`text-xs font-bold mb-1 ${notif.tipo.includes('Vencido') ? 'text-red-600' : 'text-orange-600'}`}>
                          {notif.tipo}
                        </p>
                        <p className="text-sm text-slate-700">{notif.mensagem}</p>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-500 text-sm">
                      Nenhuma notificação no momento.
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pl-4 sm:pl-6 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800">{user.nome}</p>
                <p className="text-xs text-slate-500">{user.perfil}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold border-2 border-orange-200 shrink-0">
                {user.nome.substring(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto bg-[#f8fafc] print:overflow-visible print:bg-white">
          {isAllowed ? (
            <Outlet />
          ) : isDashboardBlocked ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-white">
              <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mb-6 animate-bounce">
                <Wrench className="w-12 h-12 text-orange-600" />
              </div>
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Bem-vindo ao Gestão Pro!</h2>
              <p className="text-slate-600 max-w-md mb-8 text-lg">
                Olá, <span className="font-bold text-orange-600">{user.nome}</span>. 
                Seu acesso está configurado. Utilize o menu lateral para navegar pelos módulos disponíveis para você.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg w-full">
                {filteredNavItems.slice(0, 4).map((item) => (
                  <button
                    key={item.to}
                    onClick={() => navigate(item.to)}
                    className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl hover:bg-orange-50 hover:border-orange-200 transition-all group text-left"
                  >
                    <div className="bg-white p-2 rounded-lg shadow-sm group-hover:bg-orange-500 group-hover:text-white transition-colors">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-slate-700 group-hover:text-orange-700">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
                <Shield className="w-12 h-12 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Acesso Negado</h2>
              <p className="text-slate-600 max-w-md mb-8">
                Este módulo não está incluído no seu plano atual ou você não tem permissão para acessá-lo.
                Entre em contato com o administrador do sistema para solicitar acesso.
              </p>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 transition-colors"
              >
                Voltar para o Início
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
