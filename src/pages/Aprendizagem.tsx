import React, { useState, useEffect } from 'react';
import { Search, BookOpen, LayoutDashboard, Building2, BookText, Camera, Ruler, Calculator, ShoppingCart, Package, FolderOpen, CheckSquare, Users, DollarSign, Settings, Headphones, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cleanData } from '../lib/utils';

const allModules = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    content: `
      O Dashboard é o painel de controle principal do sistema. Ele fornece uma visão geral e rápida de todas as atividades, métricas e indicadores importantes da sua empresa e das obras em andamento.
      
      **Como utilizar o Dashboard:**
      - **Resumo Financeiro:** No topo da tela, você encontra os cards de "A Receber", "A Pagar", "Saldo Atual" e "Previsão". Estes valores são calculados automaticamente com base nos lançamentos do módulo Financeiro.
      - **Status das Obras:** Um gráfico ou lista mostra quantas obras estão ativas, concluídas ou paralisadas. Clique em uma obra para ser redirecionado aos seus detalhes.
      - **Tarefas Pendentes:** Uma lista de tarefas atribuídas a você ou à sua equipe. Você pode marcar como concluída diretamente por aqui.
      - **Gráficos e Relatórios Rápidos:** Analise o desempenho através de gráficos intuitivos que mostram o fluxo de caixa dos últimos meses e a evolução das obras.
      - **Notificações:** Fique atento ao ícone de sino no canto superior direito para ver alertas sobre documentos vencidos ou tarefas atrasadas.
    `
  },
  {
    id: 'obras',
    title: 'Obras',
    icon: Building2,
    content: `
      O módulo de Obras é onde você gerencia todos os projetos da sua construtora.
      
      **Como cadastrar uma nova obra:**
      1. Acesse o menu "Obras" e clique no botão "Nova Obra".
      2. Preencha os dados básicos: Nome da obra, número do contrato, cliente (contratante) e endereço completo.
      3. Defina as datas de início e término previstas.
      4. Informe o valor total do contrato e o fiscal responsável.
      5. Clique em "Salvar". A obra aparecerá na lista principal.
      
      **Como gerenciar uma obra existente:**
      - **Acessar Detalhes:** Clique sobre o card ou linha da obra na lista para abrir o painel detalhado.
      - **Navegação Interna:** Dentro da obra, você verá abas para Diário, Fotos, Medição, Orçamento, Documentos e Estoque. Cada aba gerencia uma parte específica daquele projeto.
      - **Editar ou Excluir:** Use os botões de ação (ícone de lápis para editar, lixeira para excluir) localizados no canto superior direito dos detalhes da obra. Atenção: a exclusão de uma obra pode apagar todos os registros vinculados a ela.
    `
  },
  {
    id: 'diario',
    title: 'Diário de Obra',
    icon: BookText,
    content: `
      O Diário de Obra (RDO) é essencial para o registro diário das atividades no canteiro de obras.
      
      **Como criar um novo Diário:**
      1. Acesse o menu "Diário de Obra" e selecione a obra desejada.
      2. Clique em "Novo Diário" e selecione a data correspondente.
      3. **Condições Climáticas:** Marque como estava o clima (Bom, Chuva, etc.) nos períodos da Manhã e Tarde. Indique se houve paralisação dos serviços devido ao clima.
      4. **Mão de Obra:** Preencha a quantidade de profissionais presentes no dia (ex: 2 Pedreiros, 1 Engenheiro).
      5. **Equipamentos:** Liste os equipamentos utilizados e a quantidade.
      6. **Atividades e Ocorrências:** Descreva detalhadamente os serviços executados, materiais recebidos no canteiro e qualquer ocorrência relevante (acidentes, atrasos, visitas).
      7. Clique em "Salvar".
      
      **Como imprimir ou exportar:**
      - Na lista de diários da obra, localize o diário desejado e clique no ícone de impressora.
      - O sistema irá gerar um PDF padronizado, pronto para colher as assinaturas do Responsável Técnico, Diretoria e Fiscal da Obra.
    `
  },
  {
    id: 'fotos',
    title: 'Relatório Fotográfico',
    icon: Camera,
    content: `
      Mantenha um histórico visual do avanço da obra.
      
      **Como adicionar fotos:**
      1. Acesse o menu "Relatório Fotográfico" e selecione a obra.
      2. Clique em "Novo Relatório" ou "Adicionar Fotos".
      3. Selecione a data do registro fotográfico.
      4. Faça o upload das imagens do seu computador ou celular.
      5. **Legendas:** Para cada foto enviada, digite uma legenda ou observação explicando o que está sendo mostrado (ex: "Concretagem da laje do 2º pavimento").
      6. Salve o relatório.
      
      **Como gerar o PDF:**
      - Selecione um relatório salvo e clique em "Imprimir". O sistema organizará as fotos e legendas em um documento profissional com o cabeçalho da sua empresa e os campos de assinatura.
    `
  },
  {
    id: 'medicao',
    title: 'Medição de Obra',
    icon: Ruler,
    content: `
      Gerencie o faturamento da obra através das medições periódicas.
      
      **Como realizar uma medição:**
      1. Acesse "Medição de Obra" e escolha o projeto.
      2. **Importação da Planilha:** Se for a primeira vez, importe a planilha orçamentária (Excel) para servir de base. O sistema lerá os itens, quantidades totais e valores unitários.
      3. **Nova Medição:** Clique em "Nova Medição", defina o período (data de início e fim) e o número da medição.
      4. **Lançamento de Quantidades:** Na lista de serviços, informe a quantidade executada *neste período* para cada item. O sistema calculará automaticamente o valor total da linha.
      5. **Acompanhamento de Saldo:** Observe os totalizadores no topo da tela. Eles mostram o valor total desta medição e o saldo restante do contrato.
      
      **Integração com o Financeiro:**
      - Ao clicar em "Salvar", o sistema perguntará se você deseja lançar este valor no "Contas a Receber".
      - Se confirmar, um título será criado automaticamente no módulo Financeiro, facilitando o controle de recebimentos.
      
      **Impressão:**
      - Clique no ícone de impressora para gerar o boletim de medição detalhado, contendo o resumo financeiro, percentual executado e assinaturas.
    `
  },
  {
    id: 'orcamento',
    title: 'Orçamento',
    icon: Calculator,
    content: `
      Controle os custos previstos e o cronograma físico-financeiro.
      
      **Como configurar o Orçamento:**
      1. Acesse "Orçamento" e selecione a obra.
      2. **Planilha Orçamentária:** Adicione os itens de custo direto e indireto. Você pode agrupar por etapas (ex: Fundação, Alvenaria, Acabamento).
      3. **BDI (Benefícios e Despesas Indiretas):** Na aba BDI, configure as taxas de impostos, lucro, despesas administrativas, etc. O sistema aplicará este percentual sobre o custo direto para formar o preço de venda.
      
      **Como montar o Cronograma:**
      1. Vá para a aba "Cronograma".
      2. Para cada etapa do orçamento, defina o percentual de execução esperado para cada mês da obra.
      3. O total de cada linha deve fechar em 100%.
      4. O sistema gerará automaticamente a previsão de faturamento mensal.
      
      **Curva S:**
      - A aba Curva S compara o que foi planejado no Cronograma com o que foi efetivamente realizado nas Medições, gerando um gráfico visual para identificar atrasos ou adiantamentos.
    `
  },
  {
    id: 'compras',
    title: 'Compras',
    icon: ShoppingCart,
    content: `
      Centralize as requisições e cotações de materiais.
      
      **Passo 1: Solicitação de Material**
      - A equipe da obra acessa "Compras > Solicitações" e cria um pedido informando os itens necessários, quantidades e a data limite de entrega.
      
      **Passo 2: Mapa de Cotação**
      - O setor de compras recebe a solicitação e cria um "Mapa de Cotação".
      - Adicione os fornecedores que participarão da concorrência.
      - Insira os preços, prazos e condições de pagamento oferecidos por cada fornecedor para cada item.
      - O sistema destacará automaticamente a melhor oferta.
      
      **Passo 3: Pedido de Compra**
      - Após aprovar a cotação, clique em "Gerar Pedido de Compra" para o fornecedor vencedor.
      - O pedido pode ser exportado em PDF e enviado ao fornecedor.
      
      **Integração Financeira e Estoque:**
      - Ao aprovar um pedido, você pode gerar automaticamente as contas a pagar no módulo Financeiro.
      - Quando o material chegar, a nota fiscal pode ser lançada no módulo Estoque para dar entrada nos itens.
    `
  },
  {
    id: 'estoque',
    title: 'Estoque',
    icon: Package,
    content: `
      Controle a entrada e saída de materiais no canteiro de obras.
      
      **Como registrar Entradas:**
      1. Acesse "Estoque" e selecione a obra.
      2. Clique em "Nova Entrada".
      3. Informe o material, quantidade recebida, número da Nota Fiscal e o fornecedor.
      4. Se a entrada for referente a um Pedido de Compra, você pode vinculá-lo para dar baixa no pedido.
      
      **Como registrar Saídas (Expedição):**
      1. Clique em "Nova Saída" ou "Expedição".
      2. Selecione o material que está saindo do almoxarifado.
      3. Informe a quantidade e quem está retirando o material (ex: nome do empreiteiro ou funcionário).
      4. O sistema atualizará o saldo em tempo real e registrará o histórico de quem consumiu o material.
      
      **Relatórios:**
      - Você pode imprimir o histórico de movimentação de um item específico ou o saldo atual de todo o estoque.
    `
  },
  {
    id: 'financeiro',
    title: 'Financeiro',
    icon: DollarSign,
    content: `
      Gestão completa de Contas a Pagar e a Receber.
      
      **Como lançar Contas a Pagar/Receber:**
      1. Acesse o módulo "Financeiro".
      2. Clique em "Novo Lançamento".
      3. Escolha o tipo (Receita ou Despesa).
      4. Preencha a descrição, valor, data de vencimento, categoria (ex: Material, Mão de Obra, Impostos) e vincule a uma obra (opcional).
      5. Salve o registro. Ele aparecerá como "Pendente".
      
      **Como realizar a Baixa (Pagamento/Recebimento):**
      1. Localize o título na lista e clique no botão de "Baixar" (ícone de check).
      2. Confirme a data efetiva do pagamento, o valor real pago (com juros ou descontos, se houver) e a conta bancária utilizada.
      3. O status mudará para "Pago" e o saldo da conta bancária será atualizado.
      
      **Caixa e Bancos:**
      - No menu "Caixa", você gerencia o saldo de todas as suas contas bancárias e caixas internos.
      - É possível realizar transferências entre contas.
      
      **Relatórios:**
      - Utilize os filtros por período, obra ou categoria para gerar relatórios financeiros detalhados e exportá-los em PDF ou Excel.
    `
  },
  {
    id: 'documentos',
    title: 'Documentos',
    icon: FolderOpen,
    content: `
      Gerencie todos os arquivos e plantas da obra em um só lugar.
      
      **Como organizar documentos:**
      1. Acesse "Documentos" e selecione a obra.
      2. **Pastas:** Crie pastas para organizar os arquivos (ex: Projetos Arquitetônicos, Alvarás, Contratos).
      3. **Upload:** Entre na pasta desejada e faça o upload dos arquivos (PDF, imagens, DWG, etc).
      
      **Controle de Validade:**
      - Ao enviar um documento (ex: Licença Ambiental, Seguro), você pode marcar a opção "Possui Validade" e informar a data de vencimento.
      - O sistema enviará notificações automáticas quando a data de vencimento estiver próxima, evitando multas ou paralisações.
    `
  },
  {
    id: 'tarefas',
    title: 'Tarefas',
    icon: CheckSquare,
    content: `
      Gerencie as atividades da equipe com um quadro Kanban.
      
      **Como criar e gerenciar tarefas:**
      1. Acesse "Tarefas". Você verá colunas como "A Fazer", "Em Andamento" e "Concluído".
      2. Clique em "Nova Tarefa".
      3. Defina o título, descrição, prioridade (Baixa, Média, Alta) e a data limite.
      4. **Atribuição:** Selecione qual membro da equipe é responsável por aquela tarefa. Ele receberá uma notificação.
      5. **Movimentação:** Para atualizar o status, basta arrastar o card da tarefa de uma coluna para outra (Drag and Drop).
    `
  },
  {
    id: 'equipe',
    title: 'Equipe',
    icon: Users,
    content: `
      Controle o acesso dos usuários e as permissões do sistema.
      
      **Como convidar novos usuários:**
      1. Acesse "Equipe" (ou Gestão de Equipe).
      2. Clique em "Novo Usuário".
      3. Insira o nome, e-mail e defina o Perfil de Acesso (ex: Administrador, Engenheiro, Auxiliar).
      4. O usuário receberá um e-mail com as instruções de acesso.
      
      **Controle de Permissões (Configurações):**
      - Administradores podem acessar "Configurações > Permissões" para definir exatamente quais módulos cada perfil ou usuário específico pode visualizar e editar.
      - Por exemplo, você pode restringir o módulo Financeiro apenas para a diretoria, enquanto a equipe da obra acessa apenas Diário e Estoque.
    `
  },
  {
    id: 'configuracoes',
    title: 'Configurações',
    icon: Settings,
    content: `
      Configure os parâmetros gerais do sistema.
      
      **Como utilizar:**
      - **Dados da Empresa:** Atualize a logo, razão social, CNPJ e endereço da sua construtora. Estes dados sairão no cabeçalho dos relatórios.
      - **Responsável Técnico:** Defina o nome do engenheiro responsável para que saia automaticamente nas assinaturas.
      - **Permissões de Acesso:** Controle quais módulos cada setor ou usuário específico pode visualizar e editar.
    `
  }
];

export default function Aprendizagem() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeModule, setActiveModule] = useState<any>(null);
  
  const [acessoIndividual, setAcessoIndividual] = useState<Record<number, string[]>>({});
  const [acessoSetores, setAcessoSetores] = useState<Record<string, string[]>>({});
  const [modulosPermitidos, setModulosPermitidos] = useState<string[]>([]);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userDataStr = localStorage.getItem('user');
        if (!token || !userDataStr) {
          navigate('/login');
          return;
        }
        
        const userData = JSON.parse(userDataStr);
        setUser(userData);

        const [resEmpresa, resSetores, resIndividual] = await Promise.all([
          fetch(`/api/empresa?userId=${userData.id}`, { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-setores', { headers: { 'Authorization': `Bearer ${token}` } }),
          fetch('/api/configuracao-acesso-individual', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (resEmpresa.ok) {
          const data = await resEmpresa.json();
          const cleaned = cleanData(data);
          setModulosPermitidos(cleaned.modulos_permitidos || []);
        }
        if (resSetores.ok) {
          const data = await resSetores.json();
          setAcessoSetores(data);
        }
        if (resIndividual.ok) {
          const data = await resIndividual.json();
          setAcessoIndividual(data);
        }
      } catch (err) {
        console.error('Failed to fetch access data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  const allowedModules = user?.perfil === 'Super Admin' ? allModules : allModules.filter(item => {
    // First check if the company's plan allows this module
    if (modulosPermitidos && modulosPermitidos.length > 0 && !modulosPermitidos.includes(item.title)) {
      return false;
    }

    // Admin always has access to allowed modules
    if (user?.perfil === 'Administrador do Sistema' || user?.perfil === 'Administrador') return true;

    // Check individual access override
    if (user?.id && acessoIndividual[user.id]) {
      return acessoIndividual[user.id].includes(item.title);
    }

    // Check sector access
    if (user?.setor && acessoSetores[item.title]) {
      return acessoSetores[item.title].includes(user.setor);
    }

    // Default: If no configuration exists yet, allow access
    const hasSectorConfig = Object.keys(acessoSetores).length > 0;
    const hasIndividualConfig = Object.keys(acessoIndividual).length > 0;
    
    if (!hasSectorConfig && !hasIndividualConfig) return true;

    return false;
  });

  const filteredModules = allowedModules.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    if (!isLoading && allowedModules.length > 0) {
      if (!activeModule || !allowedModules.find(m => m.id === activeModule.id)) {
        setActiveModule(allowedModules[0]);
      }
    }
  }, [isLoading, allowedModules, activeModule]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-8 shrink-0">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <BookOpen className="w-6 h-6 text-blue-600" />
                </div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Centro de Aprendizagem</h1>
              </div>
              <p className="text-slate-500">Aprenda a utilizar todos os recursos do sistema.</p>
            </div>

            <div className="relative w-full md:w-96">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por módulo ou funcionalidade..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl transition-all"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 max-w-6xl mx-auto w-full p-8 flex flex-col md:flex-row gap-8">
        
        {/* Sidebar */}
        <div className="w-full md:w-80 shrink-0 flex flex-col gap-2">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 px-2">Módulos Disponíveis</h3>
          {filteredModules.length > 0 ? (
            filteredModules.map(mod => {
              const Icon = mod.icon;
              const isActive = activeModule?.id === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod)}
                  className={`flex items-center justify-between p-3 rounded-xl transition-all text-left ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' 
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-blue-100' : 'text-slate-400'}`} />
                    <span className="font-semibold">{mod.title}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-blue-200" />}
                </button>
              );
            })
          ) : (
            <div className="p-4 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
              Nenhum resultado encontrado.
            </div>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {activeModule && filteredModules.length > 0 ? (
            <>
              <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center gap-4">
                <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100">
                  <activeModule.icon className="w-8 h-8 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">{activeModule.title}</h2>
                  <p className="text-slate-500">Tutorial e documentação detalhada</p>
                </div>
              </div>
              <div className="p-8 prose prose-slate max-w-none prose-headings:text-slate-800 prose-a:text-blue-600 overflow-y-auto">
                {activeModule.content.split('\\n').map((paragraph: string, index: number) => {
                  const trimmed = paragraph.trim();
                  if (!trimmed) return null;
                  
                  // Handle bold text
                  const formattedText = trimmed.split(/(\*\*.*?\*\*)/g).map((part: string, i: number) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                      return <strong key={i} className="text-slate-800">{part.slice(2, -2)}</strong>;
                    }
                    return part;
                  });

                  if (trimmed.startsWith('- ')) {
                    return (
                      <li key={index} className="ml-4 mb-2 text-slate-600 leading-relaxed">
                        {formattedText.slice(1)} {/* Remove the '- ' */}
                      </li>
                    );
                  }
                  
                  if (/^\\d+\\./.test(trimmed)) {
                    return (
                      <div key={index} className="flex gap-2 mb-3 text-slate-600 leading-relaxed">
                        <span className="font-bold text-blue-600">{trimmed.split('.')[0]}.</span>
                        <span>{formattedText.slice(1)}</span>
                      </div>
                    );
                  }

                  return (
                    <p key={index} className="mb-4 text-slate-600 leading-relaxed">
                      {formattedText}
                    </p>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-slate-400">
              Selecione um módulo para ver o tutorial.
            </div>
          )}
        </div>
      </div>

      {/* Support Banner */}
      <div className="max-w-6xl mx-auto w-full px-8 pb-8 mt-auto">
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
          <div className="flex items-center gap-4">
            <div className="bg-white/10 p-3 rounded-xl">
              <Headphones className="w-8 h-8 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Precisa de ajuda adicional?</h3>
              <p className="text-slate-300 text-sm">Não encontrou o que procurava? Entre em contato com o suporte agora mesmo.</p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/suporte')}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-400 text-white rounded-xl font-bold transition-colors whitespace-nowrap shadow-lg shadow-blue-500/30"
          >
            Falar com Suporte
          </button>
        </div>
      </div>
    </div>
  );
}
