import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Building2, Calendar, MapPin, FileText, CheckCircle2, AlertCircle, Clock, DollarSign } from 'lucide-react';
import { cleanData } from '../lib/utils';

export default function RelatorioObraPrint() {
  const { id } = useParams();
  const [obra, setObra] = useState<any>(null);
  const [titulos, setTitulos] = useState<any[]>([]);
  const [empresa, setEmpresa] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const hasPrinted = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const [obraRes, titulosRes, empresaRes] = await Promise.all([
          fetch(`/api/obras/${id}`, { headers }),
          fetch('/api/financeiro', { headers }),
          fetch('/api/empresa', { headers })
        ]);

        if (obraRes.ok && titulosRes.ok && empresaRes.ok) {
          const obraData = await obraRes.json();
          const titulosData = await titulosRes.json();
          const empresaData = await empresaRes.json();

          setObra(cleanData(obraData));
          setTitulos(titulosData.filter((t: any) => Number(t.obra_id) === Number(id)));
          setEmpresa(cleanData(empresaData));
        }
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  useEffect(() => {
    if (!loading && obra) {
      // Esperar um pouco para as imagens carregarem antes de chamar a impressão
      const timer = setTimeout(() => {
        if (!hasPrinted.current) {
          hasPrinted.current = true;
          window.print();
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [loading, obra]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando relatório...</div>;
  }

  if (!obra) {
    return <div className="p-8 text-center text-red-500">Obra não encontrada.</div>;
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const dateString = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`;
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR').format(date);
  };

  const despesas = titulos.filter(t => t.tipo === 'pagar');
  const receitas = titulos.filter(t => t.tipo === 'receber');

  const despesasPagas = despesas.filter(t => t.status === 'Pago');
  const provisoesDespesas = despesas.filter(t => t.status !== 'Pago');
  
  const receitasPagas = receitas.filter(t => t.status === 'Pago');
  const provisoesReceitas = receitas.filter(t => t.status !== 'Pago');

  const totalGasto = despesasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  const totalRecebido = receitasPagas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  const totalProvisoes = provisoesDespesas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);
  const totalProvisoesReceitas = provisoesReceitas.reduce((acc, t) => acc + Number(t.valor_atualizado || t.valor_original || 0), 0);

  const valorContrato = parseFloat(obra.valor) || 0;
  const saldoAtual = totalRecebido - totalGasto;

  return (
    <div className="bg-white min-h-screen p-8 print:p-0 text-slate-800 font-sans max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b-2 border-slate-800 pb-6 mb-8 flex justify-between items-start">
        <div className="flex items-center gap-4">
          {empresa?.logo ? (
            <div className="h-20 w-48 flex items-center justify-start overflow-hidden">
              <img src={empresa.logo} alt="Logo Empresa" className="max-h-full max-w-full object-contain" />
            </div>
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
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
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
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Provisões de Receitas</p>
          <p className="text-lg font-black text-teal-600">
            {formatCurrency(totalProvisoesReceitas)}
          </p>
        </div>
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Provisões de Despesas</p>
          <p className="text-lg font-black text-orange-600">
            {formatCurrency(totalProvisoes)}
          </p>
        </div>
      </div>

      {/* Receitas Pagas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-emerald-500 pb-2 mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-500" />
          Receitas da Obra (Pagas)
        </h4>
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
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td colSpan={2} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                <td className="px-4 py-2 text-right font-bold text-emerald-700">
                  {formatCurrency(totalRecebido)}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="text-sm text-slate-500 italic">Nenhuma receita paga registrada.</p>
        )}
      </div>

      {/* Despesas Pagas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-red-500 pb-2 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-red-500" />
          Despesas da Obra (Pagas)
        </h4>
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
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td colSpan={3} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                <td className="px-4 py-2 text-right font-bold text-red-700">
                  {formatCurrency(totalGasto)}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="text-sm text-slate-500 italic">Nenhuma despesa paga registrada.</p>
        )}
      </div>

      {/* Provisões de Receitas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-teal-500 pb-2 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-teal-500" />
          Provisões de Receitas
        </h4>
        {provisoesReceitas.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                <th className="px-4 py-2">Vencimento</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
              </tr>
            </thead>
            <tbody>
              {provisoesReceitas.map((t, i) => {
                const isAtrasado = t.status === 'Atrasado' || (new Date(t.data_vencimento || t.vencimento) < new Date() && t.status !== 'Pago');
                const statusLabel = isAtrasado ? 'Atrasado' : 'Pendente';
                const statusColor = isAtrasado ? 'text-red-600' : 'text-teal-600';

                return (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.data_vencimento || t.vencimento)}</td>
                    <td className={`px-4 py-2 font-bold uppercase text-[10px] ${statusColor}`}>{statusLabel}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td colSpan={3} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                <td className="px-4 py-2 text-right font-bold text-teal-700">
                  {formatCurrency(totalProvisoesReceitas)}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="text-sm text-slate-500 italic">Nenhuma provisão de receita registrada.</p>
        )}
      </div>

      {/* Provisões de Despesas */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-orange-500 pb-2 mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-orange-500" />
          Provisões de Despesas
        </h4>
        {provisoesDespesas.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                <th className="px-4 py-2">Categoria</th>
                <th className="px-4 py-2">Vencimento</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
              </tr>
            </thead>
            <tbody>
              {provisoesDespesas.map((t, i) => {
                const isAtrasado = t.status === 'Atrasado' || (new Date(t.data_vencimento || t.vencimento) < new Date() && t.status !== 'Pago');
                const statusLabel = isAtrasado ? 'Atrasado' : 'Pendente';
                const statusColor = isAtrasado ? 'text-red-600' : 'text-orange-600';

                return (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{t.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{t.categoria || '-'}</td>
                    <td className="px-4 py-2 text-slate-500">{formatDate(t.data_vencimento || t.vencimento)}</td>
                    <td className={`px-4 py-2 font-bold uppercase text-[10px] ${statusColor}`}>{statusLabel}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-600">{formatCurrency(Number(t.valor_atualizado || t.valor_original || 0))}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200">
              <tr>
                <td colSpan={4} className="px-4 py-2 text-right text-xs font-bold text-slate-600 uppercase">Total:</td>
                <td className="px-4 py-2 text-right font-bold text-orange-700">
                  {formatCurrency(totalProvisoes)}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="text-sm text-slate-500 italic">Nenhuma provisão de despesa registrada.</p>
        )}
      </div>

      {/* Maiores Custos */}
      <div className="mb-8">
        <h4 className="text-lg font-bold text-slate-800 border-b-2 border-slate-500 pb-2 mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-slate-500" />
          Maiores Custos da Obra
        </h4>
        {despesas.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-2 rounded-l-lg">Descrição</th>
                <th className="px-4 py-2">Categoria</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2 text-right rounded-r-lg">Valor</th>
              </tr>
            </thead>
            <tbody>
              {[...despesas].sort((a, b) => Number(b.valor_atualizado || b.valor_original || 0) - Number(a.valor_atualizado || a.valor_original || 0)).map((d, i) => {
                const isAtrasado = d.status === 'Atrasado' || (new Date(d.data_vencimento || d.vencimento) < new Date() && d.status !== 'Pago');
                let statusLabel = d.status;
                let statusColor = 'text-slate-600';
                
                if (d.status === 'Pago') {
                  statusColor = 'text-emerald-600';
                } else if (isAtrasado) {
                  statusLabel = 'Atrasado';
                  statusColor = 'text-red-600';
                } else {
                  statusLabel = 'Pendente';
                  statusColor = 'text-orange-600';
                }

                return (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="px-4 py-2 font-medium text-slate-700">{d.descricao}</td>
                    <td className="px-4 py-2 text-slate-500">{d.categoria || '-'}</td>
                    <td className={`px-4 py-2 font-bold uppercase text-[10px] ${statusColor}`}>{statusLabel}</td>
                    <td className="px-4 py-2 text-right font-bold text-slate-800">{formatCurrency(Number(d.valor_atualizado || d.valor_original || 0))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-500 italic">Nenhum custo registrado.</p>
        )}
      </div>

      {/* Footer */}
      <div className="mt-12 pt-8 border-t border-slate-200 text-center text-xs text-slate-400">
        <p>Este relatório é um documento interno e confidencial.</p>
        <p className="mt-1">Sistema de Gestão de Obras</p>
      </div>
    </div>
  );
}
