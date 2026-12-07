import React, { useState } from 'react';
import { Search, X } from 'lucide-react';

interface SupplierSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (supplier: any) => void;
  suppliers: any[];
}

export default function SupplierSelectionModal({ isOpen, onClose, onSelect, suppliers }: SupplierSelectionModalProps) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filteredSuppliers = (suppliers || []).filter(s => 
    (s.nome || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-lg font-bold text-slate-800">Selecionar Fornecedor</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Buscar fornecedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
            {filteredSuppliers.length > 0 ? (
              filteredSuppliers.map(s => (
                <button
                  key={s.id}
                  onClick={() => onSelect(s)}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all group"
                >
                  <p className="font-bold text-slate-800 group-hover:text-indigo-700">{s.nome}</p>
                  <p className="text-xs text-slate-500">{s.uf} • {s.telefone || s.email}</p>
                </button>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400 text-sm">Nenhum fornecedor encontrado</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
