import React, { useState } from 'react';
import { Settings, FileSpreadsheet, Calculator, Calendar, Users, Percent, BarChart3, TrendingUp, Box } from 'lucide-react';
import ParametrosTab from './tabs/ParametrosTab';
import OrcamentoTab from './tabs/OrcamentoTab';
import MemoriaCalculoTab from './tabs/MemoriaCalculoTab';
import CurvaABCTab from './tabs/CurvaABCTab';
import BIM3DTab from './tabs/BIM3DTab';
import EmDesenvolvimentoTab from './tabs/EmDesenvolvimentoTab';
import CronogramaTab from './tabs/CronogramaTab';
import BdiTab from './tabs/BdiTab';

interface OrcamentoTabsProps {
  orcamento: any;
  obra: any;
  onUpdate: () => void;
}

export default function OrcamentoTabs({ orcamento, obra, onUpdate }: OrcamentoTabsProps) {
  const [activeTab, setActiveTab] = useState('parametros');

  const tabs = [
    { id: 'parametros', label: 'Parâmetros', icon: Settings },
    { id: 'orcamento', label: 'Orçamento', icon: FileSpreadsheet },
    { id: 'memoria', label: 'Memória de Cálculo', icon: Calculator },
    { id: 'cronograma', label: 'Cronograma', icon: Calendar },
    { id: 'cpus', label: 'CPUS', icon: Users },
    { id: 'bdi', label: 'BDI', icon: Percent },
    { id: 'curva-abc', label: 'Curva ABC', icon: BarChart3 },
    { id: 'curva-s', label: 'Curva S', icon: TrendingUp },
    { id: 'bim', label: 'BIM 3D', icon: Box },
  ];

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar bg-slate-50">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'border-orange-500 text-orange-600 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        {activeTab === 'parametros' && <ParametrosTab orcamento={orcamento} obra={obra} onUpdate={onUpdate} />}
        {activeTab === 'orcamento' && <OrcamentoTab orcamento={orcamento} obra={obra} onUpdate={onUpdate} />}
        {activeTab === 'memoria' && <MemoriaCalculoTab orcamento={orcamento} onUpdate={onUpdate} />}
        {activeTab === 'cronograma' && <CronogramaTab orcamento={orcamento} obra={obra} />}
        {activeTab === 'cpus' && <EmDesenvolvimentoTab />}
        {activeTab === 'bdi' && <BdiTab orcamento={orcamento} onUpdate={onUpdate} />}
        {activeTab === 'curva-abc' && <CurvaABCTab orcamento={orcamento} />}
        {activeTab === 'curva-s' && <EmDesenvolvimentoTab />}
        {activeTab === 'bim' && <BIM3DTab orcamento={orcamento} />}
      </div>
    </div>
  );
}
