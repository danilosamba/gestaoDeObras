import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building2, 
  ClipboardList, 
  Users, 
  Settings, 
  LogOut, 
  Bell, 
  Search, 
  Wrench,
  Wallet,
  Camera,
  BookOpen,
  Truck,
  UserCheck
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<{ nome: string; perfil: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (!token || !userData) {
      navigate('/login');
    } else {
      setUser(JSON.parse(userData));
    }
  }, [navigate]);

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
    { to: '/tarefas', icon: ClipboardList, label: 'Tarefas' },
    { to: '/equipe', icon: Users, label: 'Equipe' },
    { to: '/gestao-equipe', icon: UserCheck, label: 'Gestão de Equipe' },
    { to: '/equipamentos', icon: Truck, label: 'Equipamentos' },
    { to: '/financeiro', icon: Wallet, label: 'Financeiro' },
    { to: '/configuracoes', icon: Settings, label: 'Configurações' },
  ];

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc] text-slate-800 font-sans">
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
      {/* Sidebar */}
      <aside className="w-64 bg-[#0f172a] flex flex-col h-full flex-shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-orange-500 p-2 rounded-lg">
            <Wrench className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight">GESTÃO PRO</h1>
            <p className="text-slate-400 text-xs">{user.perfil}</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg transition-colors",
                  isActive 
                    ? "bg-orange-500 text-white" 
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "")} />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 mt-auto flex flex-col gap-4">
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl border border-slate-800">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center overflow-hidden text-white font-bold text-xs">
              {user.nome.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex flex-col">
              <p className="text-white text-xs font-bold truncate w-32">{user.nome}</p>
              <p className="text-slate-400 text-[10px] truncate w-32">{user.perfil}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 rounded-xl h-10 px-4 bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-8 flex-1">
            <div className="relative w-full max-w-xl hidden md:block">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="w-5 h-5" />
              </span>
              <input 
                type="text" 
                placeholder="Pesquisar..." 
                className="block w-full pl-10 pr-3 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="relative text-slate-400 hover:text-slate-600 transition-colors">
              <Bell className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 bg-red-500 w-2 h-2 rounded-full ring-2 ring-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800">{user.nome}</p>
                <p className="text-xs text-slate-500">{user.perfil}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold border-2 border-orange-200">
                {user.nome.substring(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto bg-[#f8fafc]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
