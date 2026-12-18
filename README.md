# 🤖 Sudi — robô de suporte online

Protótipo de um **balãozinho de atendimento por bot** para o sistema de gestão.
Versão de **teste**: roda em `localhost`, sem dependências (só Node.js 18+).

![Prévia](docs/preview.png)

## Como rodar

```bash
npm start
```

Abra http://localhost:3000 e clique no balãozinho no canto inferior direito.

## De onde o Sudi tira as respostas

| Fonte | Arquivo | Quem preenche |
|---|---|---|
| Perguntas e respostas (FAQ) | `data/conhecimento.json` | A equipe de suporte, à mão |
| Telas do sistema | `data/paginas.json` | O crawler (`npm run crawl`), automaticamente |

A busca é por palavras-chave (sem acento, singular/plural). O FAQ tem prioridade; se nada casar,
ele procura nas telas lidas do sistema e devolve o nome da tela, seus campos e um link para ela.
Depois de editar o JSON: `curl -X POST localhost:3000/api/recarregar` (ou reinicie).

## Ler o sistema de gestão (crawler somente leitura)

O sistema exige login, então o crawler usa o **cookie de sessão** do seu navegador:

1. No navegador logado, abra o DevTools (F12) → **Application/Aplicativo → Cookies** → copie o cookie de sessão
   (ex.: `PHPSESSID=...` ou `laravel_session=...`).
2. Copie `.env.example` para `.env` e preencha `SUDI_COOKIE`.
3. Rode:

```bash
npm run crawl
```

Garantias de segurança do crawler (`server/crawler.js`):
- Só faz **GET** — nunca envia formulário nem POST.
- **Não segue** links com `sair`, `logout`, `excluir`, `salvar`, `editar`, `novo`, `cancelar`, `aprovar`, `exportar` etc.
- Fica no mesmo domínio, limite de páginas (`SUDI_MAX_PAGES`) e 0,5 s entre requisições.
- O resultado (`data/paginas.json`) fica fora do git, pois pode conter dados internos.

> O cookie dá acesso à sua conta: não compartilhe nem faça commit do `.env`.

## Como colocar o balão no sistema real (quando sair do teste)

Uma linha antes de `</body>` no layout principal do sistema:

```html
<script src="https://SEU-SERVIDOR/sudi.js" data-api="https://SEU-SERVIDOR" data-cor="#1f6feb" defer></script>
```

O widget usa Shadow DOM, então não conflita com o CSS/JS do sistema.

### O que descobrimos sobre o sistema atual (Gestão UD)

Leitura só da tela pública de login, sem logar nem enviar nada:

- **Next.js** (React, App Router, build com Turbopack) hospedado na **Vercel**.
- Login em `/login` com `email` + `senha`, enviado por **Server Action** (POST). O crawler só usa GET, então não aciona nenhuma ação.
- As páginas são renderizadas no servidor, então o HTML já traz títulos, menus e rótulos que o crawler consegue ler.

No Next.js, o balão entra no `app/layout.tsx` (vale para todas as telas):

```tsx
import Script from 'next/script';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Script src="https://SEU-SERVIDOR/sudi.js" data-api="https://SEU-SERVIDOR" strategy="lazyOnload" />
      </body>
    </html>
  );
}
```

Mais adiante, o Sudi pode virar um componente React dentro do próprio projeto, e a API `/api/chat`
pode virar uma Route Handler do Next.js (`app/api/sudi/route.ts`). Assim ele passa a usar o login do
usuário e não precisa mais de cookie copiado.

## Estrutura

```
public/sudi.js         widget do balãozinho (JS puro, um arquivo)
public/index.html      página de teste que simula o sistema
server/index.js        servidor HTTP + API /api/chat
server/bot.js          motor de respostas (busca por palavras-chave)
server/crawler.js      leitor somente-leitura do sistema
data/conhecimento.json FAQ editável
```

## Próximos passos sugeridos
- Trocar os exemplos do FAQ pelos procedimentos reais.
- Respostas com IA (Claude) usando o FAQ + telas lidas como contexto.
- Encaminhar para atendente humano (WhatsApp/chamado) quando o bot não souber.
- Registrar perguntas sem resposta para enriquecer o FAQ.
