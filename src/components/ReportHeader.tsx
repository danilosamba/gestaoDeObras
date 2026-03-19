import React from 'react';

interface ReportHeaderProps {
  title: string;
  subtitle?: string;
  number?: string;
  date?: string;
  metadata?: {
    label: string;
    value: string;
  }[];
}

export default function ReportHeader({ title, subtitle, number, date, metadata }: ReportHeaderProps) {
  return (
    <div className="hidden print:flex flex-col gap-4 mb-6 border-b-2 border-slate-900 pb-4 w-full">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-900 flex items-center justify-center text-white font-black text-xl italic rounded-sm">
            G
          </div>
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tighter text-slate-900 leading-none">{title}</h1>
            {subtitle && <p className="text-[10px] font-bold text-slate-600 mt-1 uppercase tracking-wider">{subtitle}</p>}
            {number && <p className="text-sm font-bold text-slate-900 mt-1">Documento: {number}</p>}
          </div>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Data de Emissão</p>
            <p className="text-sm font-bold text-slate-900">{date || new Date().toLocaleDateString('pt-BR')}</p>
          </div>
          <p className="text-[8px] text-slate-400 uppercase font-medium">Sistema de Gestão de Obras</p>
        </div>
      </div>

      {metadata && metadata.length > 0 && (
        <div className="grid grid-cols-3 gap-6 pt-4 border-t border-slate-100">
          {metadata.map((item, index) => (
            <div key={index} className="flex flex-col">
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">{item.label}</p>
              <p className="text-[11px] font-bold text-slate-900 leading-snug">{item.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
