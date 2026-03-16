# Instruções de Deploy - Gestão de Obras PRO (HostGator / cPanel)

Este documento descreve como preparar e subir o sistema para um servidor de hospedagem que utiliza cPanel (como HostGator).

## 1. Preparação Local (Frontend)

Antes de subir, você precisa gerar a versão de produção do frontend:

1.  Abra o terminal na pasta raiz do projeto.
2.  Execute o comando:
    ```bash
    npm run build
    ```
3.  Isso criará uma pasta chamada `dist` na raiz do projeto.

## 2. Estrutura de Arquivos para o Servidor

Você deve subir os seguintes itens para a pasta da sua aplicação no servidor (ex: `/home/usuario/gestao-obras/`):

*   Pasta `dist/` (Gerada no passo anterior)
*   Pasta `server/` (Contém o código do backend e as rotas)
*   Arquivo `package.json`
*   Arquivo `.env` (Crie no servidor com suas chaves)

**Importante:** Não é necessário subir a pasta `node_modules`. O servidor irá instalar as dependências.

## 3. Configuração no cPanel (Node.js Selector)

1.  Acesse o seu cPanel na HostGator.
2.  Procure por **"Setup Node.js App"**.
3.  Clique em **"Create Application"**.
4.  Configure os campos:
    *   **Node.js version:** Selecione a versão mais recente (ex: 18 ou 20).
    *   **Application mode:** Production.
    *   **Application root:** O caminho onde você subiu os arquivos (ex: `gestao-obras`).
    *   **Application URL:** O domínio ou subdomínio que você vai usar.
    *   **Application startup file:** `server/index.ts` (ou se estiver usando compilação para JS, o caminho do arquivo gerado. Como estamos usando `tsx` ou rodando via node direto, a HostGator pode exigir um ponto de entrada `.js`. Veja a nota abaixo).

### Nota sobre o arquivo de inicialização na HostGator:
Muitas hospedagens compartilhadas preferem um arquivo `.js`. Você pode criar um arquivo chamado `app.js` na raiz com o seguinte conteúdo para carregar o servidor:

```javascript
// app.js
import('tsx/esm/api').then(() => {
  import('./server/index.ts');
});
```
*Se o servidor não suportar `tsx` diretamente, você precisará compilar o backend para JS antes de subir.*

## 4. Instalação de Dependências no Servidor

1.  Após criar a aplicação no cPanel, clique no botão **"Run NPM Install"**.
2.  Certifique-se de que o arquivo `.env` existe na pasta raiz com pelo menos:
    ```env
    JWT_SECRET=sua_chave_secreta_aqui
    PORT=3001
    ```

## 5. Por que ocorria o erro de JSON?

O erro `Unexpected token '<', "<!doctype "... is not valid JSON` geralmente acontece quando:
1.  O frontend tenta acessar uma rota de API que não existe.
2.  O servidor (Vite ou Express mal configurado) retorna a página `index.html` (que começa com `<!doctype`) em vez de um erro JSON.
3.  Com a nova configuração no `server/index.ts`, qualquer erro dentro de `/api/` retornará obrigatoriamente um objeto JSON, resolvendo este problema.

## 6. Banco de Dados

O SQLite criará automaticamente o arquivo `database.db` na pasta raiz na primeira vez que o servidor rodar. Certifique-se de que o usuário do servidor tem permissão de escrita na pasta.
