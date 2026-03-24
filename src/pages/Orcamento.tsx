import React from 'react';
import { Construction } from 'lucide-react';

export default function Orcamento() {
  return (
    <div className="p-8 h-full flex flex-col items-center justify-center text-center">
      <div className="bg-orange-100 p-6 rounded-full mb-6">
        <Construction className="w-16 h-16 text-orange-600 animate-pulse" />
      </div>
      <h1 className="text-3xl font-bold text-slate-800 mb-4">Módulo de Orçamento</h1>
      <p className="text-slate-600 max-w-md text-lg">
        Estamos trabalhando para trazer as melhores ferramentas de orçamentação para você.
      </p>
      <div className="mt-8 px-6 py-2 bg-slate-100 rounded-full text-slate-500 font-medium flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
        </span>
        Em desenvolvimento
      </div>
    </div>
  );
}
