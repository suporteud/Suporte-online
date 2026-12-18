// Servidor local do Sudi.
//   GET  /               -> página de demonstração com o balãozinho
//   GET  /sudi.js        -> script do widget (é isso que vai no sistema real)
//   POST /api/chat       -> { mensagem } => resposta do robô
//   GET  /api/status     -> quantos itens de conhecimento estão carregados
//   POST /api/recarregar -> relê data/*.json sem reiniciar
//   Histórico privado: npm run historico
import { ROOT } from './env.js';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize as normPath } from 'node:path';
import { answer, encaminhar, loadKnowledge, knowledgeStats } from './bot.js';
import { abrirHistorico, proteger } from './conversas.js';
import { sistemas } from './sistemas.js';
import { iaAtiva, descricaoIA, responderComIA } from './ia.js';

const PUBLIC = join(ROOT, 'public');
const banco = abrirHistorico(undefined, { servidor: true });
setInterval(banco.expirar, 3600000).unref();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.SUDI_HOST || undefined;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml' };

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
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

async function responder(mensagem, historico, sistema) {
  const basico = answer(mensagem, sistema);
  if (basico.humano && basico.fonte) return basico; // Preserva o contato solicitado mesmo com IA ativa.
  const conversaSimples = !basico.fonte && !basico.humano; // saudação, agradecimento, vazio
  if (iaAtiva() && !conversaSimples) {
    try {
      const r = await responderComIA(mensagem, historico, sistema);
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
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'OPTIONS') return json(res, 204, {});

    if (url.pathname === '/api/sistemas' && req.method === 'GET') return json(res, 200, sistemas);

    if (url.pathname === '/api/chat' && req.method === 'POST') {
      const corpo = await lerCorpo(req);
      const { sistema = 'frotas', conversa, inicio, mensagem } = corpo || {};
      const destino = encaminhar(sistema);
      if (destino?.erro) return json(res, 400, destino);
      // Abertura do menu não conta como mensagem da pessoa.
      if (inicio === true) return json(res, 200, destino || answer('oi', sistema));
      if (typeof mensagem !== 'string' || !mensagem.trim() || mensagem.length > 500) {
        return json(res, 400, { erro: 'Digite uma mensagem de até 500 caracteres.' });
      }
      const recebida = new Date().toISOString();
      const id = banco.localizar(sistema, conversa);
      if (conversa != null && !id) return json(res, 409, { erro: 'Conversa indisponível.' });
      const pergunta = proteger(mensagem.trim());
      const r = destino ? { ...destino, semResposta: true } :
        await responder(pergunta, id ? banco.contexto(id) : [], sistema);
      if (r.humano) r.perguntaContato = pergunta;
      r.conversa = banco.registrar(sistema, conversa, pergunta, r, recebida);
      delete r.semResposta;
      return json(res, 200, r);
    }
    if (url.pathname === '/api/status') return json(res, 200, { ok: true, bot: 'Sudi', ia: descricaoIA(), ...knowledgeStats() });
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

server.listen(PORT, HOST, () => {
  const s = knowledgeStats();
  console.log(`🤖 Sudi rodando em http://${HOST || 'localhost'}:${PORT}  (FAQ: ${s.faq} itens, páginas lidas: ${s.paginas}, IA: ${descricaoIA()})`);
});
