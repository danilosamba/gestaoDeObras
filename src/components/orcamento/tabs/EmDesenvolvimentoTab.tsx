import React from 'react';
import { Construction } from 'lucide-react';

export default function EmDesenvolvimentoTab() {
  return (
    <div className="p-12 flex flex-col items-center justify-center text-center bg-white rounded-xl shadow-sm border border-slate-200 min-h-[400px]">
      <div className="bg-orange-100 p-6 rounded-full mb-6">
        <Construction className="w-16 h-16 text-orange-600 animate-pulse" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800 mb-4">Funcionalidade em desenvolvimento</h2>
      <p className="text-slate-600 max-w-md text-lg">
        Estamos trabalhando para trazer esta funcionalidade em breve.
      </p>
    </div>
  );
}
