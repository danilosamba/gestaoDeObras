import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';

export const CATEGORIAS_FINANCEIRAS = [
  {
    grupo: "Materiais de Construção",
    itens: ["materiais de construção como cimento, areia, brita e tijolo", "aço e ferragens", "madeira", "pré-moldados", "revestimentos como pisos e azulejos", "tintas e acabamentos", "impermeabilização", "vidros", "esquadrias", "louças e metais", "outros"]
  },
  {
    grupo: "Mão de obra",
    itens: ["Folha de Pagamento da Obra", "Pedreiros Diarista", "Serventes Diarista", "carpinteiros Diarista", "Eletricistas Diarista", "Encanadores Diarista", "Pintores Diarista", "Gesseiros Diarista", "Azulejistas Diarista", "Mestre de obras Diarista", "Engenheiro Diarista", "Arquiteto Diarista"]
  },
  {
    grupo: "Encargos Trabalhistas",
    itens: ["INSS", "FGTS", "13º Terceiro", "Vale Transporte", "Rescisão", "RAT", "Sistema S", "Férias +1/3 Constitucional", "Multa 40% FGTS", "Adicional de Periculosidade"]
  },
  {
    grupo: "Instalações",
    itens: ["elétrica", "hidráulica", "esgoto", "gás", "drenagem", "ar-condicionado", "sistema de incêndio", "energia solar"]
  },
  {
    grupo: "Equipamentos e máquinas",
    itens: ["aluguel de máquinas", "compra de máquinas", "manutenção", "combustível para maquinas", "transporte de máquinas"]
  },
  {
    grupo: "Logística e transporte",
    itens: ["frete de materiais", "transporte de funcionários", "locação de veículos", "pedágios", "combustível"]
  },
  {
    grupo: "Serviços Terceirizados",
    itens: ["Topografia", "Sondagem de solo", "Terraplanagem", "Fundações especiais (estacas)", "Concretagem", "Limpeza Técnica pós-obra", "Segurança", "Portaria"]
  },
  {
    grupo: "Estrutura da obra",
    itens: ["montagem de canteiro", "barracão ou escritório", "banheiros químicos", "água provisória", "energia provisória", "internet", "equipamentos de escritório", "Mobilização de canteiro"]
  },
  {
    grupo: "Ferramentas",
    itens: ["ferramentas manuais", "Ferramentas elétricas", "manutenção de ferramentas", "reposição de ferramentas"]
  },
  {
    grupo: "Segurança do trabalho",
    itens: ["EPIs", "EPCs", "treinamentos", "exames médicos PCMSO"]
  },
  {
    grupo: "Documentação e legalização",
    itens: ["alvará de construção", "licenças ambientais", "ART ou RRT", "taxas municipais", "cartório", "ITBI", "projetos complementares", "Habite-se (CCO)", "CVCO", "Averbação", "Seguro Garantia", "Garantias Diversa", "Risco de Engenharia"]
  },
  {
    grupo: "Administração da obra",
    itens: ["Folha Administrativa", "contabilidade", "softwares", "material de escritório", "telefonia"]
  },
  {
    grupo: "Custos financeiros",
    itens: ["juros", "tarifas bancárias", "multas e correções"]
  },
  {
    grupo: "Impostos",
    itens: ["ISS", "INSS de obra", "IRPJ", "CSLL", "Simples Nacional CSLL"]
  },
  {
    grupo: "Manutenção e correções",
    itens: ["retrabalho", "assistência técnica"]
  },
  {
    grupo: "Contingências",
    itens: ["imprevistos", "perdas de material", "atrasos climáticos"]
  },
  {
    grupo: "Finalização da obra",
    itens: ["limpeza final", "paisagismo", "decoração básica"]
  },
  {
    grupo: "Venda de Unidades",
    itens: ["Apartamentos", "Casas", "Salas comerciais", "Lotes", "Garagens"]
  },
  {
    grupo: "Parcelas Contratuais",
    itens: ["Parcelas mensais", "Parcelas intermediárias", "Parcelas anuais", "Parcelas pós-obra", "Parcelas financiadas"]
  },
  {
    grupo: "Sinal e Entrada",
    itens: ["Entrada do imóvel", "Sinal de reserva", "Entrada parcelada", "Reforço de entrada"]
  },
  {
    grupo: "Financiamentos",
    itens: ["Repasse bancário", "Financiamento imobiliário", "Crédito associativo", "Liberação bancária"]
  },
  {
    grupo: "Medições de Obras Públicas",
    itens: ["Medição mensal", "Medição parcial", "Medição final", "Medição complementar", "Medição reajustada"]
  },
  {
    grupo: "Contratos Públicos",
    itens: ["Contrato administrativo", "Convênio público", "Licitação", "Ata de registro de preços", "Ordem de serviço pública"]
  },
  {
    grupo: "Aditivos Contratuais",
    itens: ["Aditivo de prazo", "Aditivo financeiro", "Reequilíbrio econômico-financeiro", "Supressão contratual", "Acréscimo contratual"]
  },
  {
    grupo: "Serviços Extras",
    itens: ["Serviço extra autorizado", "Serviço complementar", "Serviço emergencial", "Alteração de escopo", "Serviço não previsto"]
  },
  {
    grupo: "Obras por Empreitada",
    itens: ["Empreitada global", "Empreitada parcial", "Administração de obra", "Subempreitada", "Obra industrial"]
  },
  {
    grupo: "Prestação de Serviços Técnicos",
    itens: ["Projeto arquitetônico", "Projeto estrutural", "Fiscalização de obra", "Gerenciamento de obra", "Consultoria técnica"]
  },
  {
    grupo: "Retenções e Garantias",
    itens: ["Retenção contratual", "Caução", "Garantia de execução", "Liberação de retenção", "Seguro garantia"]
  },
  {
    grupo: "Reajustes e Correções",
    itens: ["Reajuste contratual", "Correção monetária", "Repactuação", "Atualização de valores", "Índice inflacionário"]
  },
  {
    grupo: "Receitas de Locação",
    itens: ["Locação de equipamentos", "Locação de máquinas", "Locação de imóveis", "Locação operacional"]
  },
  {
    grupo: "Reembolsos e Rateios",
    itens: ["Reembolso de despesas", "Rateio administrativo", "Rateio operacional", "Ressarcimento contratual"]
  },
  {
    grupo: "Cobranças em Atraso",
    itens: ["Parcelas vencidas", "Medições em atraso", "Juros de mora", "Multa contratual", "Renegociação"]
  },
  {
    grupo: "Terceirizados",
    itens: ["Serviço Terceirizado", "Mão de Obra Extra", "Serviço Especializado", "Serviço Terceirizado Diverso"]
  },
  {
    grupo: "Receitas Financeiras",
    itens: ["Rendimentos financeiros", "Juros recebidos", "Descontos obtidos", "Receitas bancárias"]
  },
  {
    grupo: "Outras Receitas Operacionais",
    itens: ["Venda de ativos", "Alienação de equipamentos", "Bonificações", "Indenizações", "Receitas eventuais"]
  }
];

interface CategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function CategorySelect({ value, onChange, className = '' }: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCategories = CATEGORIAS_FINANCEIRAS.map(cat => {
    const isGroupMatch = cat.grupo.toLowerCase().includes(searchTerm.toLowerCase());
    const filteredItens = cat.itens.filter(item => 
      item.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (isGroupMatch || filteredItens.length > 0) {
      return {
        ...cat,
        itens: isGroupMatch ? cat.itens : filteredItens
      };
    }
    return null;
  }).filter(Boolean);

  return (
    <div className={`relative ${className}`}>
      <div 
        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 bg-white flex items-center justify-between cursor-pointer"
        onClick={() => setIsOpen(true)}
      >
        <span className={`truncate ${!value ? 'text-slate-400' : 'text-slate-800'}`}>
          {value || 'Selecione uma categoria...'}
        </span>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <h3 className="text-lg font-semibold text-slate-800">Selecionar Categoria</h3>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 border-b border-slate-100 bg-slate-50">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar categoria ou subcategoria..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            
            <div className="overflow-y-auto p-2 flex-1">
              {filteredCategories.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <p className="text-base font-medium">Nenhuma categoria encontrada</p>
                  <p className="text-sm mt-1">Tente buscar por outro termo</p>
                </div>
              ) : (
                filteredCategories.map((cat: any, idx) => (
                  <div key={idx} className="mb-4 last:mb-0">
                    <div className="px-4 py-2 text-sm font-bold text-slate-800 bg-slate-100/50 rounded-lg mb-1">
                      {cat.grupo}
                    </div>
                    <div className="space-y-0.5">
                      {cat.itens.map((item: string, itemIdx: number) => (
                        <div
                          key={itemIdx}
                          className={`px-4 py-2.5 text-sm cursor-pointer rounded-lg hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center justify-between group ${value === item ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-600'}`}
                          onClick={() => {
                            onChange(item);
                            setIsOpen(false);
                            setSearchTerm('');
                          }}
                        >
                          <span>{item}</span>
                          {value === item && (
                            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
