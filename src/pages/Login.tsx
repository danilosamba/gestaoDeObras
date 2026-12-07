import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

const MemoizedParticles = React.memo(({ options, init }: { options: any; init: boolean }) => {
  if (!init) return null;
  return (
    <Particles
      id="tsparticles"
      options={options}
      className="absolute inset-0 z-0"
    />
  );
});

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [init, setInit] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('suspended') === 'true') {
      setIsSuspended(true);
    }
  }, [location]);

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => {
      setInit(true);
    });
  }, []);

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedPassword = localStorage.getItem('rememberedPassword');
    if (savedEmail && savedPassword) {
      setEmail(savedEmail);
      setPassword(savedPassword);
      setRememberMe(true);
    }
  }, []);

  const particlesOptions = useMemo(() => ({
    particles: {
      number: {
        value: 259,
        density: {
          enable: true,
          value_area: 800
        }
      },
      color: {
        value: "#b3b3b3"
      },
      shape: {
        type: "circle",
        stroke: {
          width: 0,
          color: "#000000"
        },
        polygon: {
          nb_sides: 5
        }
      },
      opacity: {
        value: 0.5,
        random: false,
        anim: {
          enable: false,
          speed: 1,
          opacity_min: 0.1,
          sync: false
        }
      },
      size: {
        value: 3,
        random: true,
        anim: {
          enable: false,
          speed: 40,
          size_min: 0.1,
          sync: false
        }
      },
      links: {
        enable: true,
        distance: 150,
        color: "#c3c4c8",
        opacity: 0.4,
        width: 1
      },
      move: {
        enable: true,
        speed: 1.5,
        direction: "none",
        random: false,
        straight: false,
        out_mode: "out",
        bounce: false,
        attract: {
          enable: false,
          rotateX: 600,
          rotateY: 1200
        }
      }
    },
    interactivity: {
      detect_on: "canvas",
      events: {
        onhover: {
          enable: true,
          mode: "repulse"
        },
        onclick: {
          enable: true,
          mode: "push"
        },
        resize: true
      },
      modes: {
        grab: {
          distance: 400,
          links: {
            opacity: 1
          }
        },
        bubble: {
          distance: 400,
          size: 40,
          duration: 2,
          opacity: 8,
          speed: 3
        },
        repulse: {
          distance: 200,
          duration: 0.4
        },
        push: {
          quantity: 4
        },
        remove: {
          quantity: 2
        }
      }
    },
    retina_detect: true
  }), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: password.trim() })
      });

      let data;
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        data = await res.json();
      } else {
        throw new Error('Servidor indisponível no momento. Tente novamente mais tarde.');
      }

      if (!res.ok) {
        if (data.suspended) {
          setIsSuspended(true);
          return;
        }
        throw new Error(data.error || 'Erro ao fazer login');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
        localStorage.setItem('rememberedPassword', password);
      } else {
        localStorage.removeItem('rememberedEmail');
        localStorage.removeItem('rememberedPassword');
      }

      if (data.requirePasswordReset) {
        navigate('/reset-password');
      } else if (data.user.perfil === 'Super Admin') {
        navigate('/super-admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative h-screen bg-[#0a1120] flex flex-col items-center justify-center p-6 font-sans overflow-hidden">
      <MemoizedParticles options={particlesOptions} init={init} />
      
      <div className="relative z-10 w-full max-w-[480px] flex flex-col items-center pointer-events-none">
        {/* Logo and Header */}
        <header className="text-center mb-8 pointer-events-auto">
          <div className="flex justify-center mb-4">
            <img src="/logo.png" alt="GestãoPRO Logo" className="h-24 w-auto object-contain" />
          </div>
          
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Gestão<span className="text-[#f26508]">PRO</span>
          </h1>
          <p className="text-gray-400 text-[10px] font-bold tracking-[0.4em] mt-2 uppercase">
            Planejamento de Precisão
          </p>
        </header>

        {/* Login Card */}
        <div className="w-full bg-white rounded-xl shadow-2xl p-10 sm:p-12 pointer-events-auto">
          {isSuspended ? (
            <div className="text-center space-y-6">
              <h2 className="text-2xl font-bold text-red-600 mb-2">Sua assinatura está suspensa</h2>
              <p className="text-gray-500 text-sm mb-8">
                Entrar em contato com suporte
              </p>
              <a 
                href="https://wa.me/5581987919091" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full flex justify-center py-4 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-all uppercase tracking-wider"
              >
                Comercial GestãoPRO
              </a>
              <button 
                onClick={() => setIsSuspended(false)}
                className="text-sm text-gray-500 hover:text-gray-700 underline mt-4"
              >
                Voltar para o login
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Acesse sua conta</h2>
              <p className="text-gray-500 text-sm mb-8">
                Entre com suas credenciais para gerenciar suas obras.
              </p>

              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-lg text-sm font-medium text-center">
                    {error}
                  </div>
                )}

            <div className="space-y-2">
              <label htmlFor="email" className="block text-[10px] font-black text-gray-700 uppercase tracking-wider">
                E-MAIL
              </label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  id="email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-12 pr-4 py-3.5 rounded-lg bg-gray-100 border-transparent focus:bg-white focus:border-gray-200 focus:ring-0 transition-all text-gray-800 placeholder-gray-400 text-sm"
                  placeholder="exemplo@gestaopro.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-[10px] font-black text-gray-700 uppercase tracking-wider">
                  SENHA
                </label>
              </div>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-12 pr-12 py-3.5 rounded-lg bg-gray-100 border-transparent focus:bg-white focus:border-gray-200 focus:ring-0 transition-all text-gray-800 placeholder-gray-400 text-sm"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-2">
              <label htmlFor="remember" className="text-sm text-gray-600 font-medium cursor-pointer">
                Lembrar-me
              </label>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  id="remember"
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#f26508]"></div>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-4 px-4 rounded-lg text-sm font-bold text-white bg-[#f26508] hover:bg-[#d95a07] active:scale-[0.98] transition-all shadow-lg shadow-orange-500/20 disabled:opacity-50"
            >
              {loading ? 'Entrando...' : 'Entrar'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500">
              Não tem uma conta?{' '}
              <a 
                href="https://wa.me/5581987919091?text=Ol%C3%A1%20quero%20agendar%20uma%20demonstra%C3%A7%C3%A3o" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="font-bold text-gray-900 hover:underline"
              >
                Solicite uma demonstração ›
              </a>
            </p>
          </div>
          </>
          )}
        </div>

        {/* Footer Links */}
        <footer className="mt-12 text-center space-y-6 pointer-events-auto">
          <div className="flex items-center justify-center gap-6 text-[10px] font-bold text-gray-500 tracking-widest">
            <a href="#" className="hover:text-white transition-colors">PRIVACIDADE</a>
            <div className="w-1 h-1 bg-gray-700 rounded-full"></div>
            <a href="#" className="hover:text-white transition-colors">TERMOS</a>
            <div className="w-1 h-1 bg-gray-700 rounded-full"></div>
            <a href="#" className="hover:text-white transition-colors">SUPORTE</a>
          </div>
          
          <p className="text-[9px] text-gray-600 font-bold tracking-widest uppercase">
            © 2026 GESTÃOPRO. PRECISION IN CONSTRUCTION.
          </p>
        </footer>
      </div>
    </div>
  );
}
