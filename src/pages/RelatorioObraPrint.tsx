import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Building2, Calendar, MapPin, FileText, CheckCircle2, AlertCircle, Clock, DollarSign } from 'lucide-react';

export default function RelatorioObraPrint() {
  const { id } = useParams();
  const [obra, setObra] = useState<any>(null);
  const [titulos, setTitulos] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [obraRes, titulosRes, empresaRes] = await Promise.all([
          fetch(`/api/obras/${id}`),
          fetch('/api/financeiro'),
          fetch('/api/empresa')
        ]);

        if (obraRes.ok && titulosRes.ok && empresaRes.ok) {
          const obraData = await obraRes.json();
          const titulosData = await titulosRes.json();
          const empresaData = await empresaRes.json();

          setObra(obraData);
          setTitulos(titulosData.filter((t: any) => Number(t.obra_id) === Number(id)));
          setEmpresa(empresaData);
        }
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setLoading(false);
        // Esperar um pouco para as imagens carregarem antes de chamar a impressão
        setTimeout(() => {
          window.print();
        }, 1000);
      }
    };

    fetchData();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  }

  if (!obra) {
    return <div className="p-8 text-center text-red-500">Obra não encontrada.</div>;
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  const despesas = titulos.filter(t => t.tipo === 'pagar');
  const receitas = titulos.filter(t => t.tipo === 'receber');

  const despesasPagas = despesas.filter(t => t.status === 'Pago');
  const despesasPendentes = despesas.filter(t => t.status !== 'Pago');
  
  const receitasPagas = receitas.filter(t => t.status === 'Pago');
  const receitasPendentes = receitas.filter(t => t.status !== 'Pago');

  const totalGasto = despesasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  const totalPrevistoGasto = despesasPendentes.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  
  const totalRecebido = receitasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  const totalPrevistoReceber = receitasPendentes.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);

  const valorContrato = parseFloat(obra.valor) || 0;
  const saldoAtual = totalRecebido - totalGasto;
  const saldoPrevisto = (totalRecebido + totalPrevistoReceber) - (totalGasto + totalPrevistoGasto);

  return (
    <div className="bg-white min-h-screen p-8 print:p-0 text-slate-800 font-sans max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-6 mb-8 flex justify-between items-start">
        <div className="flex items-center gap-4">
          {empresa?.logo ? (
            <img src={empresa.logo} alt="Logo Empresa" className="h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-8 h-8 text-slate-400" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{empresa?.nome_fantasia || 'Empresa'}</h1>
            <p className="text-sm text-slate-500">{empresa?.cnpj}</p>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-slate-800 uppercase tracking-wider">Relatório Financeiro de Obra</h2>
          <p className="text-sm text-slate-500 mt-1">Gerado em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')}</p>
        </div>
      </div>

      {/* Obra Info */}
      <div className="bg-slate-50 rounded-xl p-6 mb-8 border border-slate-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-orange-100 p-2 rounded-lg">
            <Building2 className="w-6 h-6 text-orange-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">{obra.nome}</h3>
            <p className="text-sm text-slate-500">{obra.cliente}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Contrato</p>
            <p className="text-sm font-medium text-slate-700">{obra.n_contrato || '-'}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Início</p>
            <p className="text-sm font-medium text-slate-700">{formatDate(obra.data_inicio)}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Prazo</p>
            <p className="text-sm font-medium text-slate-700">{obra.prazo ? `${obra.prazo} dias` : '-'}</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Valor do Contrato</p>
            <p className="text-sm font-bold text-slate-800">{formatCurrency(valorContrato)}</p>
          </div>
        </div>
      </div>

      {/* Resumo Financeiro */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="border border-slate-200 rounded-xl p-4 bg-white">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Recebido</p>
          <p className="text-lg font-black text-emerald-600">{formatCurrency(totalRecebido)}</p>
        </div>
        <div className="border border-slate-200 rounded-xl p-4 bg-white">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Gasto</p>
          <p className="text-lg font-black text-red-600">{formatCurrency(totalGasto)}</p>
        </div>
        <div className="border border-slate-200 rounded-xl p-4 bg-white">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Saldo Atual</p>
          <p className={`text-lg font-black ${saldoAtual >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {formatCurrency(saldoAtual)}
          </p>
        </div>
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Saldo Previsto Final</p>
          <p className={`text-lg font-black ${saldoPrevisto >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {formatCurrency(saldoPrevisto)}
          </p>
        </div>
      </div>

      {/* Receitas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-emerald-500 pb-2 mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-500" />
          Recebimentos (Contas a Receber)
        </h4>
        
        <div className="mb-6">
          <h5 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Recebidos
          </h5>
          {receitasPagas.length > 0 ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                  <th className="px-4 py-2">Data Pgto</th>
                  <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
                </tr>
              </thead>
              <tbody>
                {receitasPagas.map((t, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.data_pagamento || t.vencimento)}</td>
                    <td className="px-4 py-2 text-right font-bold text-emerald-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">Nenhum recebimento registrado.</p>
          )}
        </div>

        <div>
          <h5 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-500" /> A Receber (Previsto)
          </h5>
          {receitasPendentes.length > 0 ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                  <th className="px-4 py-2">Vencimento</th>
                  <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
                </tr>
              </thead>
              <tbody>
                {receitasPendentes.map((t, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.vencimento)}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">Nenhum recebimento previsto.</p>
          )}
        </div>
      </div>

      {/* Despesas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-red-500 pb-2 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-red-500" />
          Despesas (Contas a Pagar)
        </h4>
        
        <div className="mb-6">
          <h5 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-red-500" /> Pagas
          </h5>
          {despesasPagas.length > 0 ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                  <th className="px-4 py-2">Categoria</th>
                  <th className="px-4 py-2">Data Pgto</th>
                  <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
                </tr>
              </thead>
              <tbody>
                {despesasPagas.map((t, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{t.categoria || '-'}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.data_pagamento || t.vencimento)}</td>
                    <td className="px-4 py-2 text-right font-bold text-red-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">Nenhuma despesa paga registrada.</p>
          )}
        </div>

        <div>
          <h5 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-500" /> A Pagar (Previsto)
          </h5>
          {despesasPendentes.length > 0 ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                  <th className="px-4 py-2">Categoria</th>
                  <th className="px-4 py-2">Vencimento</th>
                  <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
                </tr>
              </thead>
              <tbody>
                {despesasPendentes.map((t, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{t.categoria || '-'}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.vencimento)}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500 italic">Nenhuma despesa prevista.</p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-12 pt-8 border-t border-slate-200 text-center text-xs text-slate-400">
        <p>Este relatório é um documento interno e confidencial.</p>
        <p className="mt-1">Sistema de Gestão de Obras</p>
      </div>
    </div>
  );
}
