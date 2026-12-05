# Deploy do Simplify

Três serviços gratuitos, cada um com uma parte:

| Parte | Serviço | Arquivo de configuração |
|---|---|---|
| Banco PostgreSQL | [Neon](https://neon.tech) | nenhum (só a URL de conexão) |
| API NestJS | [Render](https://render.com) | `render.yaml` |
| Site Angular | [Vercel](https://vercel.com) | `vercel.json` |

O site chama a API diretamente pelo endereço público dela (`apps/web/src/environments/environment.production.ts`); a API só aceita chamadas vindas do endereço do site (`CORS_ORIGIN`). Tudo trafega em HTTPS, que os três serviços oferecem por padrão (RNF-08).

## Antes de começar

O código precisa estar no GitHub (`git push`), porque o Render e a Vercel buscam o código de lá. As contas podem ser criadas com o login do GitHub.

## 1. Banco (Neon)

1. Crie um projeto chamado `simplify`, PostgreSQL 16, região **AWS US East (N. Virginia)** (a mesma do Render).
2. Em **Connection string**, desligue o *pooled connection* e copie a URL. Ela termina com `?sslmode=require`.

As tabelas são criadas pela própria API ao subir (`prisma migrate deploy`).

## 2. API (Render)

1. **New → Blueprint**, escolha o repositório `simplify`. O Render lê o `render.yaml` e mostra o serviço `simplify-api`.
2. Ele pede três valores:
   - `DATABASE_URL`: a URL do Neon;
   - `GEMINI_API_KEY`: a mesma chave do `.env` local;
   - `CORS_ORIGIN`: deixe vazio por enquanto (preenche no passo 4).
3. **Apply**. O primeiro build leva alguns minutos. Quando terminar, abra `https://<endereço>/saude`: deve aparecer `{"status":"ok"}`.
4. Em **Environment**, copie o valor gerado de `ENCRYPTION_KEY` e guarde num lugar seguro fora do Render (gerenciador de senhas). Sem ela, os documentos salvos não abrem com os dados originais.
5. Se o endereço não for o que está em `environment.production.ts` (o nome `simplify-api` já era de outra pessoa; o nosso é `https://simplify-api-d1pv.onrender.com`), troque-o em `apps/web/src/environments/environment.production.ts`, faça commit e push.

## 3. Site (Vercel)

1. **Add New → Project**, importe o repositório `simplify`.
2. Deixe **Root Directory** na raiz do repositório e **Framework Preset** em *Other*: o `vercel.json` já diz como instalar, compilar e onde fica o resultado.
3. Em **Settings → General → Node.js Version**, escolha **24.x** (o Angular 22 exige no mínimo 22.22).
4. **Deploy**. Copie o endereço do site (ex.: `https://simplify-xyz.vercel.app`).

## 4. Ligar um ao outro

No Render, em **Environment**, preencha `CORS_ORIGIN` com o endereço do site (sem barra no fim) e salve; o Render reinicia a API.

## 5. Conferir

- `https://<api>/saude` → `{"status":"ok"}`.
- Abrir o site, criar uma conta, sair e entrar de novo.
- Uma tradução de teste (gasta 1 chamada do Gemini).

## Limitações do plano gratuito

- **Render dorme** depois de 15 minutos sem acesso; a primeira requisição depois disso leva cerca de 50 s para acordar o servidor. Para a apresentação, abra o site alguns minutos antes.
- **Memória de 512 MB** no Render: o OCR de PDFs escaneados e imagens (Tesseract) é pesado e pode falhar em arquivos grandes.
- **Neon** suspende o banco quando parado; o primeiro acesso leva cerca de 1 s a mais.
- **Cota do Gemini**: a mesma da conta local (cerca de 20 chamadas por dia por modelo), dividida entre produção e desenvolvimento.
