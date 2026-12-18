// Servidor local do Sudi (sem dependências externas).
//   GET  /               -> página de demonstração com o balãozinho
//   GET  /sudi.js        -> script do widget (é isso que vai no sistema real)
//   POST /api/chat       -> { mensagem } => resposta do robô
//   GET  /api/status     -> quantos itens de conhecimento estão carregados
//   POST /api/recarregar -> relê data/*.json sem reiniciar
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize as normPath } from 'node:path';
import { answer, loadKnowledge, knowledgeStats } from './bot.js';

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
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

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (req.method === 'OPTIONS') return json(res, 204, {});

    if (url.pathname === '/api/chat' && req.method === 'POST') {
      const { mensagem } = await lerCorpo(req);
      const r = answer(String(mensagem || '').slice(0, 500));
      console.log(`[chat] "${mensagem}" -> ${r.fonte || (r.humano ? 'sem resposta' : 'conversa')}`);
      return json(res, 200, r);
    }
    if (url.pathname === '/api/status') return json(res, 200, { ok: true, bot: 'Sudi', ...knowledgeStats() });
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
  console.log(`🤖 Sudi rodando em http://localhost:${PORT}  (FAQ: ${s.faq} itens, páginas lidas: ${s.paginas})`);
});
