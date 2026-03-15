import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) {
        throw new Error(authError.message);
      }

      if (!authData.user) {
        throw new Error('Erro ao obter dados do usuário');
      }

      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('auth_id', authData.user.id)
        .single();

      if (userError || !userData) {
        throw new Error('Perfil de usuário não encontrado');
      }

      localStorage.setItem('token', authData.session?.access_token || '');
      localStorage.setItem('user', JSON.stringify(userData));

      if (userData.status === 'PENDENTE') {
        // Redirect to change password page (to be implemented)
        navigate('/dashboard'); // Temporarily go to dashboard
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full bg-white/80 backdrop-blur-sm rounded-3xl p-10 sm:p-12 max-w-md border border-white/50 shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
        <header className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center">
              <Building2 className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Gestão de Obras <span className="text-blue-600">PRO</span>
          </h1>
          <p className="text-slate-500 text-sm mt-3 font-medium">Acesse sua conta para continuar</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-500 ml-1 mb-1">
              E-mail ou Usuário
            </label>
            <input
              id="email"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="block w-full px-4 py-4 rounded-2xl border-none bg-slate-100/80 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all duration-300 placeholder-slate-400 text-slate-700"
              placeholder="Digite seu acesso"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-500 ml-1 mb-1">
                Senha
              </label>
              <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">
                Esqueceu a senha?
              </a>
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="block w-full px-4 py-4 rounded-2xl border-none bg-slate-100/80 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all duration-300 placeholder-slate-400 text-slate-700"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-4 px-4 border border-transparent rounded-2xl shadow-lg shadow-blue-500/30 text-base font-bold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 disabled:opacity-50"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
      
      <div className="mt-8 text-center text-sm text-gray-400">
        <p>© 2023 Gestão de Obras PRO. Todos os direitos reservados.</p>
      </div>
    </div>
  );
}
