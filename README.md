# Sistema de Gestão de Obras e Projetos

Este é um sistema completo de gestão de obras, financeiro, estoque, documentos, tarefas e diário de obras.

## Pré-requisitos

Certifique-se de ter o [Node.js](https://nodejs.org/) instalado em sua máquina.

## Instalação

Para instalar todas as dependências do projeto, basta executar o comando abaixo na raiz do diretório:

```bash
npm install
```

### Dependências Principais (NPM Packages)

O comando `npm install` instalará automaticamente todos os pacotes listados no `package.json`. Abaixo estão as principais bibliotecas utilizadas no desenvolvimento deste projeto:

**Frontend (React & UI):**
- `react` / `react-dom`: Biblioteca principal para construção da interface.
- `react-router-dom`: Roteamento da aplicação (navegação entre páginas).
- `lucide-react`: Biblioteca de ícones modernos.
- `react-hot-toast`: Notificações em toast (alertas de sucesso/erro).
- `motion`: Animações fluidas de interface.
- `clsx` / `tailwind-merge`: Utilitários para manipulação de classes CSS (Tailwind).
- `recharts`: Biblioteca para criação de gráficos (usado no Dashboard).
- `@dnd-kit/core` / `sortable` / `utilities`: Funcionalidades de drag-and-drop (arrastar e soltar).
- `@tsparticles/react` / `@tsparticles/slim`: Efeitos visuais de partículas.
- `three`: Biblioteca 3D.

- **Compilado**
`npm install react-router-dom lucide-react react-hot-toast motion clsx tailwind-merge recharts @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @tsparticles/react @tsparticles/slim three jspdf jspdf-autotable xlsx express better-sqlite3 bcryptjs jsonwebtoken multer dotenv date-fns @google/genai`

**Geração de Relatórios e Exportação:**
- `jspdf`: Geração de arquivos PDF (ex: relatórios de medição, diários de obra).
- `jspdf-autotable`: Criação de tabelas dentro dos PDFs gerados.
- `xlsx`: Exportação e leitura de arquivos Excel.

**Backend & Autenticação:**
- `express`: Framework para o servidor Node.js.
- `better-sqlite3`: Banco de dados SQLite.
- `bcryptjs`: Criptografia de senhas.
- `jsonwebtoken`: Geração e validação de tokens JWT para autenticação.
- `multer`: Upload de arquivos (imagens, documentos).
- `dotenv`: Gerenciamento de variáveis de ambiente.

**Utilitários:**
- `date-fns`: Manipulação e formatação de datas.
- `@google/genai`: Integração com IA (Google Gemini).

## Executando o Projeto

Para iniciar o servidor de desenvolvimento (Frontend + Backend integrados):

```bash
npm run dev
```

O servidor será iniciado e a aplicação poderá ser acessada no navegador.
