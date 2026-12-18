# 🤖 Sudi — robô de suporte online

Protótipo de um **balãozinho de atendimento por bot** para o sistema de gestão.
Versão de **teste**: roda em `localhost` com Node.js 18+.

![Prévia](docs/preview.png)

## Como rodar

```bash
npm install
```

```bash
npm start
```

Abra http://localhost:3000 e clique no balãozinho no canto inferior direito.

### Como parar

- No terminal onde ele está rodando, aperte **Ctrl + C**. Ou simplesmente **feche a janela** do terminal: o Sudi para junto.
- Se você usa o **Ollama**, ele continua rodando em segundo plano mesmo depois de parar o Sudi. Para fechá-lo, clique com o botão direito no ícone da lhama 🦙 perto do relógio do Windows e escolha **Quit Ollama**.

## Base de conhecimento atual

O `data/conhecimento.json` tem 29 perguntas e respostas sobre o **Frotas Lojas UD (v4.37.1 BETA)**:
acesso e senha, ponto no app, frequência e bônus, manutenção, despesas de viagem e descargas.
Elas foram montadas a partir da documentação do repositório `frotas-lojasud` (`README.md` e `docs/`).
Revise com a equipe e ajuste o que for preciso.

No Frotas, que é PHP com a interface em `index.html`, o balão entraria com a linha do `<script>` antes de `</body>` nesse arquivo.

## De onde o Sudi tira as respostas

| Fonte | Arquivo | Quem preenche |
|---|---|---|
| Perguntas e respostas (FAQ) | `data/conhecimento.json` | A equipe de suporte, à mão |
| Telas do sistema | `data/paginas.json` | O crawler (`npm run crawl`), automaticamente |

A busca é por palavras-chave (sem acento, singular/plural). O FAQ tem prioridade; se nada casar,
ele procura nas telas lidas do sistema e devolve o nome da tela, seus campos e um link para ela.
Depois de editar o JSON: `curl -X POST localhost:3000/api/recarregar` (ou reinicie).

## Respostas com IA (opcional)

Com a IA ligada, o Sudi responde com mais naturalidade e entende a conversa (ex.: "e onde fica isso?").
Ele continua usando **só** o FAQ e as telas lidas como fonte, sem inventar procedimentos. Se a IA falhar
ou estiver desligada, ele volta sozinho para a busca por palavras-chave.

Escolha no `.env` com `SUDI_IA`:

| Valor | O que usa | Custo |
|---|---|---|
| `off` (padrão) | Só busca por palavras-chave | Grátis |
| `ollama` | IA rodando no seu computador | **Grátis**, os dados não saem da empresa |
| `claude` | Claude, da Anthropic | Pago por pergunta |

### Opção grátis: Ollama

1. Instale o Ollama: https://ollama.com/download
2. Baixe um modelo. O padrão do Sudi é o `qwen2.5:7b`, bom em português:

```bash
ollama pull qwen2.5:7b
```

3. No `.env`, coloque `SUDI_IA=ollama`.
4. Rode `npm start`. A linha de início mostra `IA: Ollama (qwen2.5:7b)`.

Requisitos: cerca de 8 GB de RAM livres para o `qwen2.5:7b`. Em máquina mais fraca, use um modelo menor,
como `llama3.2:3b` (`ollama pull llama3.2:3b` e `SUDI_OLLAMA_MODELO=llama3.2:3b`). Ele é mais rápido, mas erra mais.
Sem placa de vídeo, cada resposta pode levar de alguns segundos a mais de um minuto.

### Opção paga: Claude

1. Credencial da Anthropic: rode `ant auth login` (login pelo navegador, numa conta do Claude Console)
   **ou** coloque `ANTHROPIC_API_KEY=...` no `.env`.
2. No `.env`, coloque `SUDI_IA=claude`. Para gastar menos, use também `SUDI_MODELO=claude-haiku-5-5`.

## Falar com atendente

Quando o Sudi não sabe a resposta, ou a pessoa pede um humano, aparecem botões de **WhatsApp** e **E-mail**
com a dúvida já escrita. Configure em `data/conhecimento.json`, no bloco `atendimento`:

```json
"atendimento": { "whatsapp": "5511999999999", "email": "suporte@suaempresa.com.br", "horario": "Seg a sex, 8h às 18h" }
```

![Atendente](docs/preview-atendente.png)

## Perguntas sem resposta

Toda pergunta que o Sudi não soube responder fica em `data/sem-resposta.jsonl` (fora do git).
Para ver a lista: http://localhost:3000/api/sem-resposta. Use-a para criar novos itens no FAQ.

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
server/ia.js           respostas com IA (Claude), opcional
server/env.js          leitura do arquivo .env
server/crawler.js      leitor somente-leitura do sistema
data/conhecimento.json FAQ editável
```

## Próximos passos sugeridos
- Trocar os exemplos do FAQ pelos procedimentos reais.
- Preencher os contatos de atendimento.
- Integrar ao próprio projeto Next.js (componente React + rota de API), usando o login do usuário.
