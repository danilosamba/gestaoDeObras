import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import OrcamentoTabs from '../components/orcamento/OrcamentoTabs';

export default function OrcamentoDetalhes() {
  const { obraId } = useParams();
  const navigate = useNavigate();
  const [obra, setObra] = useState<any>(null);
  const [orcamento, setOrcamento] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch obra
      const resObra = await fetch(`/api/obras/${obraId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resObra.ok) {
        setObra(await resObra.json());
      }

      // Fetch orcamento for this obra
      const resOrcamentos = await fetch('/api/orcamentos', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (resOrcamentos.ok) {
        const orcamentos = await resOrcamentos.json();
        const currentOrcamento = orcamentos.find((o: any) => o.obra_id === Number(obraId));
        if (currentOrcamento) {
          setOrcamento(currentOrcamento);
        } else {
          toast.error('Orçamento não encontrado para esta obra');
          navigate('/orcamento');
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [obraId]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  if (!obra || !orcamento) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">Orçamento não encontrado</h2>
        <button 
          onClick={() => navigate('/orcamento')}
          className="text-orange-500 hover:text-orange-600 font-medium"
        >
          Voltar para Orçamentos
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 flex flex-col gap-6 h-full">
      <div className="flex items-center gap-4 mb-2">
        <button 
          onClick={() => navigate('/orcamento')}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-slate-600" />
        </button>
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <Building2 className="w-4 h-4" />
            <span>{obra.nome}</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Detalhes do Orçamento</h2>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <OrcamentoTabs 
          orcamento={orcamento} 
          obra={obra}
          onUpdate={fetchData}
        />
      </div>
    </div>
  );
}
