// Servidor local do Sudi.
//   GET  /               -> página de demonstração com o balãozinho
//   GET  /sudi.js        -> script do widget (é isso que vai no sistema real)
//   POST /api/chat       -> { mensagem } => resposta do robô
//   GET  /api/status     -> quantos itens de conhecimento estão carregados
//   POST /api/recarregar -> relê data/*.json sem reiniciar
//   GET  /api/sem-resposta -> perguntas que o Sudi não soube responder
import { ROOT } from './env.js';
import { createServer } from 'node:http';
import { readFile, appendFile } from 'node:fs/promises';
import { join, normalize as normPath } from 'node:path';
import { answer, loadKnowledge, knowledgeStats } from './bot.js';
import { iaAtiva, responderComIA } from './ia.js';

const PUBLIC = join(ROOT, 'public');
const LOG_SEM_RESPOSTA = join(ROOT, 'data', 'sem-resposta.jsonl');
const PORT = Number(process.env.PORT || 3000);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml' };

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    // Permite que o widget rode dentro do sistema de gestão chamando este servidor
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

async function lerCorpo(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new Error('corpo grande demais');
  }
  return raw ? JSON.parse(raw) : {};
}

// Só aceita mensagens no formato esperado e limita o tamanho do histórico.
function limparHistorico(h) {
  if (!Array.isArray(h)) return [];
  const ok = h
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-8)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
  while (ok.length && ok[0].role !== 'user') ok.shift(); // a conversa precisa começar pelo usuário
  return ok;
}

async function responder(mensagem, historico) {
  const basico = answer(mensagem);
  const conversaSimples = !basico.fonte && !basico.humano; // saudação, agradecimento, vazio
  if (iaAtiva() && !conversaSimples) {
    try {
      const r = await responderComIA(mensagem, historico);
      if (r) {
        if (r.humano && !basico.fonte) r.semResposta = true;
        return r;
      }
    } catch (err) {
      console.error('[ia] falhou, usando busca por palavras-chave:', err.message);
    }
  }
  if (basico.humano && !basico.fonte) basico.semResposta = true;
  return basico;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (req.method === 'OPTIONS') return json(res, 204, {});

    if (url.pathname === '/api/chat' && req.method === 'POST') {
      const corpo = await lerCorpo(req);
      const mensagem = String(corpo.mensagem || '').slice(0, 500);
      const r = await responder(mensagem, limparHistorico(corpo.historico));
      console.log(`[chat] "${mensagem}" -> ${r.fonte || (r.semResposta ? 'sem resposta' : 'conversa')}${r.humano ? ' (atendente)' : ''}`);
      if (r.semResposta) {
        await appendFile(LOG_SEM_RESPOSTA, JSON.stringify({ em: new Date().toISOString(), pergunta: mensagem, pagina: String(corpo.pagina || '').slice(0, 200) }) + '\n');
        delete r.semResposta;
      }
      return json(res, 200, r);
    }
    if (url.pathname === '/api/sem-resposta') {
      const linhas = (await readFile(LOG_SEM_RESPOSTA, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean);
      return json(res, 200, linhas.map(l => JSON.parse(l)).reverse());
    }
    if (url.pathname === '/api/status') return json(res, 200, { ok: true, bot: 'Sudi', ia: iaAtiva(), ...knowledgeStats() });
    if (url.pathname === '/api/recarregar' && req.method === 'POST') return json(res, 200, loadKnowledge());

    if (req.method === 'GET') {
      const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const file = normPath(join(PUBLIC, rel));
      if (!file.startsWith(PUBLIC)) return json(res, 403, { erro: 'proibido' });
      const ext = file.slice(file.lastIndexOf('.'));
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TIPOS[ext] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
      return res.end(body);
    }
    json(res, 404, { erro: 'não encontrado' });
  } catch (err) {
    if (err.code === 'ENOENT') return json(res, 404, { erro: 'não encontrado' });
    console.error(err);
    json(res, 500, { erro: 'erro interno' });
  }
});

server.listen(PORT, () => {
  const s = knowledgeStats();
  console.log(`🤖 Sudi rodando em http://localhost:${PORT}  (FAQ: ${s.faq} itens, páginas lidas: ${s.paginas}, IA: ${iaAtiva() ? 'ligada' : 'desligada'})`);
});
