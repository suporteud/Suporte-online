# 🤖 Sudi — robô de suporte online

Protótipo de um **balãozinho de atendimento por bot** para o sistema de gestão.
Versão de **teste**: roda em `localhost` com Node.js 22.13+ (recomendado 24 LTS, com SQLite nativo).

![Prévia](docs/preview.png)

## Como rodar

```bash
npm install
```

```bash
npm start
```

Abra http://localhost:3000 e clique no balãozinho no canto inferior direito.

### Escolher o sistema

O Sudi pergunta qual sistema a pessoa usa. Cada sistema com perguntas cadastradas abre o próprio FAQ.
Enquanto a base estiver vazia, o Sudi aceita a dúvida para registro e oferece o WhatsApp com o nome do sistema preenchido. A resposta da equipe ainda é por lá.
Quem não souber o nome pode escolher **Outro / Não sei o nome**.
**Trocar sistema** limpa a tela e o rascunho e começa outra conversa. O histórico do servidor é preservado durante o prazo de guarda. Fechar e reabrir o balão mantém a seleção na página.

O menu vem de `GET /api/sistemas`. Para incluir outra opção, adicione um `id` único e um `nome`
em `server/sistemas.js`, crie `data/faq/<id>.json` com `{"sugestoes": [], "itens": []}` e reinicie o servidor.
O widget envia o identificador no campo `sistema` de `POST /api/chat`.
Por compatibilidade, chamadas antigas sem esse campo continuam usando o Frotas.

### Como parar

- No terminal onde ele está rodando, aperte **Ctrl + C**. Ou simplesmente **feche a janela** do terminal: o Sudi para junto.
- Se você usa o **Ollama**, ele continua rodando em segundo plano mesmo depois de parar o Sudi. Para fechá-lo, clique com o botão direito no ícone da lhama 🦙 perto do relógio do Windows e escolha **Quit Ollama**.

## Como cadastrar perguntas e respostas

1. Abra o terminal na pasta do projeto. Se o Sudi já estiver rodando nesse terminal, pare com **Ctrl + C**.
2. Digite `npm run cadastrar` e pressione Enter.
3. Escolha o número do sistema. Digite a pergunta como um funcionário faria e a resposta em uma linha.
4. Se quiser, inclua palavras que as pessoas usam para esse assunto, separadas por vírgula. Exemplo para o Frotas — `ponto pendente, sem sinal, sem internet`. Pressione Enter para pular.
5. Confira o resumo. Digite **s** e pressione Enter para salvar ou apenas Enter para cancelar.
6. Repita para cadastrar mais perguntas. Ao terminar, rode `npm test` e depois `npm start`. Se o servidor ficou aberto em outro terminal, recarregue com `curl -X POST http://localhost:3000/api/recarregar` em vez de iniciar outro.
7. No balão, use **Trocar sistema**, escolha o sistema de novo e teste a pergunta.

O cadastro grava no projeto local. Compartilhe os arquivos pelo fluxo de revisão e publicação da equipe.
O repositório é público. Use orientações aprovadas e evite dados pessoais, senhas e informações internas.
O cadastro bloqueia perguntas repetidas no mesmo sistema. Para corrigir uma resposta existente,
edite apenas o campo `resposta` no arquivo correspondente e repita os passos 6 e 7.

| Opção | Sistema | Arquivo |
|---|---|---|
| 1 | Frotas | `data/faq/frotas.json` |
| 2 | Gestão UD | `data/faq/gestao-ud.json` |
| 3 | Sistema JRetail (RS) | `data/faq/jretail-rs.json` |
| 4 | MICROWOK CLOUD | `data/faq/microwok-cloud.json` |
| 5 | APP EXPEDIÇÃO | `data/faq/expedicao.json` |
| 6 | APP FULLFILMIT | `data/faq/fullfilmit.json` |

Quando `sugestoes` estiver vazio, as quatro primeiras perguntas da base aparecem como atalhos.
A opção **Outro / Não sei o nome** sempre leva ao atendimento humano. O campo `porSistema` em
`GET /api/status` mostra a quantidade de perguntas carregadas em cada base.

## Base de conhecimento atual

O `data/faq/frotas.json` tem 47 perguntas e respostas sobre o **Frotas Lojas UD (até v4.38 BETA)**:
acesso e senha, ponto no app, frequência e bônus, manutenção, despesas de viagem, rastreamento, abastecimento e descargas.
Elas foram montadas a partir da documentação do repositório `frotas-lojasud` (`README.md` e `docs/`).
Revise com a equipe e ajuste o que for preciso.

No Frotas, que é PHP com a interface em `index.html`, o balão entraria com a linha do `<script>` antes de `</body>` nesse arquivo.

## De onde o Sudi tira as respostas

| Fonte | Arquivo | Quem preenche |
|---|---|---|
| Perguntas e respostas (FAQ) | `data/faq/<id>.json` | A equipe com `npm run cadastrar` |
| Telas do Frotas | `data/paginas.json` | O crawler (`npm run crawl`), automaticamente |

A busca combina palavras-chave, cobertura da pergunta e similaridade com exemplos do próprio sistema.
Ao iniciar ou recarregar, o classificador local calcula pesos TF-IDF de termos e fragmentos de três letras.
A frase de exemplo mais próxima de cada pergunta contribui para a classificação. A resposta vem da base.
Para ensinar variações, adicione ao item o campo opcional `"exemplos": ["frase curta", "outra forma de perguntar"]`.
Use frases fictícias e revisadas. Conversas privadas não são usadas como treino automático.
O treino local não altera os modelos do Ollama ou Claude. Confira as [fontes e 120 perguntas para revisão](docs/pesquisa.md).

Depois de editar o JSON, rode `npm test` e reinicie ou use `curl -X POST localhost:3000/api/recarregar`.

## Respostas com IA (opcional)

Com a IA ligada, o Sudi responde com mais naturalidade e entende a conversa (ex.: "e onde fica isso?").
O modelo recebe as referências selecionadas e até oito mensagens da conversa. Revise as respostas, pois modelos podem errar. Habilitar um provedor externo envia esses dados a terceiros. Se a IA falhar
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

Quando o Sudi não sabe a resposta ou a pessoa pede um atendente, o balão mostra o **WhatsApp (37) 99902-6137**.
Ao tocar no botão, a pessoa pode revisar a dúvida antes de enviar. O botão de e-mail só aparece se o endereço estiver preenchido.
Os contatos ficam em `data/atendimento.json`. Exemplo de configuração:

```json
{ "whatsapp": "5511999999999", "email": "suporte@suaempresa.com.br", "horario": "Seg a sex, 8h às 18h" }
```

![Atendente](docs/preview-atendente.png)

## Triagem de erros

Cada conversa recebe uma avaliação preliminar local. Uma atividade agendada pelo responsável no Codex pode ler a conversa e gravar um parecer na mesma fila privada. Rode `npm run chamados` para revisar. Consulte o [passo a passo](docs/triagem.md) e o [texto para o agendamento](docs/agendamento-codex.md).

## Consultar o histórico de atendimento

No terminal do servidor, use o identificador do sistema e, para ler uma conversa, copie o ID da primeira coluna.

```bash
npm run historico
npm run historico -- frotas
npm run historico -- frotas --pendentes
npm run historico -- frotas ID_DA_CONVERSA
```

A listagem mostra até 100 conversas recentes. O filtro `--pendentes` procura conversas com pelo menos uma dúvida sem resposta. Um pedido explícito de contato pode ser encaminhado mesmo sem uma dúvida pendente.
A antiga rota pública `/api/sem-resposta` foi retirada. Arquivos antigos `data/sem-resposta.jsonl` não são importados nem apagados.
Consulte a [estrutura para o futuro app e a política de guarda](docs/historico.md).

Veja também as [perguntas em linguagem simples](docs/perguntas-simples.md).
Rode `npm test` para conferir a busca, o menu, os encaminhamentos e o armazenamento.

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

## Piloto no Frotas web

Veja [o passo a passo para a ALPHA](docs/piloto-frotas.md). O piloto usa um único SQLite privado, com o PHP validando o login. O atributo `data-sistema-inicial="frotas"` abre o atendimento do Frotas e `data-bloqueio="auth-locked"` limpa a tela do chat quando o Frotas volta ao login.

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
data/faq/              FAQ de cada sistema
data/atendimento.json Contatos compartilhados
server/cadastrar.js   Cadastro pelo terminal
```

## Próximos passos sugeridos
- Trocar os exemplos do FAQ pelos procedimentos reais.
- Integrar ao próprio projeto Next.js (componente React + rota de API), usando o login do usuário.
