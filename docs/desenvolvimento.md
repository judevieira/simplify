# Simplify: guia de desenvolvimento

Como instalar, configurar e rodar o Simplify numa máquina nova. A apresentação do projeto está no [README](../README.md); o roteiro de fases em [fases.md](fases.md); a publicação na internet em [deploy.md](deploy.md).

## Estrutura

```
apps/api         → backend NestJS
apps/web         → frontend Angular 22
packages/shared  → tipos compartilhados entre front e back
docs/            → requisitos, arquitetura, fases e notas do TCC
experimentos/    → avaliação dos prompts
```

## O que instalar

| Programa | Versão | Para quê |
|---|---|---|
| [Node.js](https://nodejs.org) | 26 LTS (mínimo 22.22.3, exigido pelo Angular 22) | rodar o projeto |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | atual | banco PostgreSQL |
| [Git](https://git-scm.com) | atual | código |

No Windows, o Docker Desktop pede o WSL 2 na instalação; aceite e reinicie se ele pedir.

## Configuração (primeira vez em uma máquina)

Rode os comandos na raiz do projeto, na ordem.

### 1. Baixar o código e as dependências
```
git clone https://github.com/judevieira/simplify.git
cd simplify
npm install
```
O npm 11 (que vem com o Node 26) só roda scripts de instalação de pacotes aprovados. A lista aprovada está no `package.json` da raiz (`allowScripts`: esbuild, Prisma e outros com binários nativos). Se o `npm install` avisar de um pacote novo, revise com `npm install-scripts ls` e aprove com `npm install-scripts approve <pacote>`.

### 2. Criar o `apps/api/.env`
O `.env` **não vai para o Git**, porque guarda chaves secretas. Sem ele a API não sobe (para com erro dizendo qual variável falta).

Copie o modelo:
```
cp apps/api/.env.example apps/api/.env
```

E preencha as variáveis vazias:

| Variável | De onde vem |
|---|---|
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) (a mesma chave funciona em qualquer máquina) |
| `JWT_SECRET` | gerar (comando abaixo) |
| `ENCRYPTION_KEY` | gerar (comando abaixo); precisa ter 32 bytes em base64 |
| `IP_HASH_SECRET` | gerar (comando abaixo) |

Comando para gerar um valor aleatório (rode uma vez para cada variável):
```
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

`DATABASE_URL`, `GEMINI_MODEL` e `GEMINI_FALLBACK_MODEL` já vêm preenchidas no modelo.

> **Gerar ou copiar?** O banco de cada máquina começa vazio, então gerar chaves novas é seguro. Só é preciso copiar o `.env` antigo se você levar os dados do banco junto: com outra `ENCRYPTION_KEY`, os documentos salvos não abrem com os dados pessoais originais. Para copiar, use um meio privado (pendrive, gerenciador de senhas), nunca o Git.

### 3. Subir o banco
Abra o Docker Desktop e espere ele ficar pronto. Depois:
```
docker compose up -d
```
Na primeira vez o Docker baixa a imagem `postgres:16-alpine` sozinho (cerca de 100 MB). Os dados ficam num volume do Docker, então continuam lá quando o computador reinicia.

### 4. Criar as tabelas e o cliente do Prisma
```
cd apps/api
npx prisma migrate deploy
npx prisma generate
cd ../..
```

### 5. Compilar o pacote compartilhado
```
npm run build -w @simplify/shared
```
A pasta `dist/` dele não vai para o Git; sem esse passo, a API não encontra os tipos. Repita sempre que alterar `packages/shared`.

### 6. Conferir
```
npm test -w api
```
Devem passar todos os testes da API (296 ao fim da Fase 8). Os testes não usam o banco nem a IA.

```
npm test -w web -- --watch=false
```
Testes do frontend (65 ao fim da Fase 7), sem navegador real (jsdom).

### 7. Rodar
Em dois terminais, na raiz:
```
npm run start:dev -w api
npm start -w web
```
A API sobe em `http://localhost:3000` e o site em **`http://localhost:4200`**. O site chama a API pelo caminho `/api/...`; o servidor do Angular repassa essas chamadas para a porta 3000 (`apps/web/proxy.conf.json`), então não é preciso configurar CORS para desenvolver.

## Dia a dia

1. Abrir o Docker Desktop e rodar `docker compose up -d`.
2. `git pull`.
3. Se o pull trouxe migrations novas (`apps/api/prisma/migrations/`): `npx prisma migrate deploy` e `npx prisma generate` dentro de `apps/api`.
4. Se o pull mexeu em `package.json`: `npm install`.
5. Se o pull mexeu em `packages/shared`: `npm run build -w @simplify/shared`.

## Problemas conhecidos

- **`npm install` dá erro "Cannot read properties of null (reading 'location')"** ao instalar um pacote numa workspace: rode `npm install` puro na raiz primeiro, depois `npm install <pacote> -w api`.
- **Testes de requisição com `curl` no Git Bash** estragam acentos. Use o PowerShell ou mande o corpo a partir de um arquivo.
- **Cota gratuita do Gemini** é de cerca de 20 requisições por dia por modelo.
- **Cota anônima** (2 traduções por dia por IP) vale também em `localhost`. Para testar mais vezes sem conta, crie uma conta ou espere o dia virar (fuso de São Paulo).
- **Versões fixadas:** manter Prisma `^6`, `@nestjs/config` `^4` e `@nestjs/jwt` `11.0.2` (a v12 quebra o Jest).
