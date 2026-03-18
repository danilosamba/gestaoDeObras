import React, { useState, useEffect } from 'react';
import { Package, Search, Filter, Building2, User, Calendar, Clock, ShoppingCart, AlertCircle, ListChecks, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import SolicitacaoPendentesTab from '../components/SolicitacaoPendentesTab';

export default function SolicitacoesPendentes() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsed = JSON.parse(userData);
      setUser(parsed);
    } else {
      navigate('/login');
    }
  }, [navigate]);

  if (!user) return null;

  return (
    <div className="p-4 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/compras')}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">Solicitações Pendentes</h1>
            <p className="text-sm sm:text-base text-slate-500">Gerencie e importe solicitações de materiais para cotação.</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <SolicitacaoPendentesTab />
      </div>
    </div>
  );
}
