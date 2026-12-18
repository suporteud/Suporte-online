# Sudi — resumo do projeto para assistentes de IA

Leia este arquivo antes de mexer no projeto. Para o passo a passo de uso, veja o `README.md`.

## O que é

O **Sudi** é um robô de suporte, um "balãozinho" de chat, para o sistema **Frotas Lojas UD**.
Ele ainda está em **teste**: roda em `localhost:3000` e não foi instalado no sistema real.
O código do Frotas fica em outro repositório (`suporteud/frotas-lojasud`, PHP + MySQL). Este repositório
tem só o Sudi.

## Como funciona

1. O balão (`public/sudi.js`) envia a pergunta para `POST /api/chat`.
2. O servidor (`server/index.js`) procura a resposta por palavras-chave (`server/bot.js`) em:
   - `data/conhecimento.json`: FAQ escrito à mão, com 29 itens sobre o Frotas v4.37.1 BETA;
   - `data/paginas.json`: telas lidas pelo crawler. Esse arquivo é gerado localmente e não vai para o git.
3. Com a IA ligada (`SUDI_IA` no `.env`), `server/ia.js` manda os itens encontrados para o Ollama (local,
   grátis) ou para o Claude (pago), que escrevem a resposta. Se a IA falhar, o servidor usa a busca simples.
4. Quando não há resposta, o balão mostra os botões de WhatsApp e e-mail (bloco `atendimento` do FAQ)
   e a pergunta fica salva em `data/sem-resposta.jsonl`.

## Mapa dos arquivos

| Caminho | Papel |
|---|---|
| `public/sudi.js` | Widget do balão. JS puro, Shadow DOM, um arquivo só |
| `public/index.html` | Página de teste que simula o sistema |
| `server/index.js` | Servidor HTTP sem framework, com as rotas `/api/*` |
| `server/bot.js` | Normalização de texto, busca e resposta por palavras-chave |
| `server/ia.js` | Integração opcional com Ollama ou Claude |
| `server/crawler.js` | Leitor do sistema **somente por GET**, que pula links de ação |
| `server/env.js` | Leitura do `.env` |
| `server/selftest.js` | Testes (`npm test`) |
| `data/conhecimento.json` | FAQ e contatos de atendimento |

## Comandos

- `npm install`
- `npm start`: sobe o servidor em http://localhost:3000
- `npm test`: testa as respostas do FAQ
- `npm run crawl`: lê as telas do sistema usando o cookie em `SUDI_COOKIE`

## Regras

- **Nunca crie, altere ou apague nada no sistema real.** O crawler só faz GET e precisa continuar assim.
- Nunca faça commit do `.env`, que guarda o cookie de sessão e chaves de API, nem de `data/paginas.json`
  e `data/sem-resposta.jsonl`. O repositório é **público**.
- As respostas do FAQ devem vir da documentação do Frotas (`README.md` e `docs/` do repositório
  `frotas-lojasud`). Não invente telas, menus nem regras.
- Ao mudar o FAQ, rode `npm test` e ajuste `server/selftest.js` se precisar.
- Textos para o usuário ficam em português do Brasil, simples e curtos.
