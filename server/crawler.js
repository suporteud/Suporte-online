// Crawler SOMENTE LEITURA do sistema de gestão.
// - Faz apenas requisições GET (nunca envia formulários, nunca faz POST).
// - Não segue links que pareçam ações (sair, excluir, salvar, etc.).
// - Fica apenas no mesmo domínio e respeita um limite de páginas.
// Uso:  SUDI_COOKIE="PHPSESSID=..." npm run crawl
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
loadDotEnv(join(ROOT, '.env'));

const BASE = new URL(process.env.SUDI_BASE_URL || 'https://gestao.lojasud.com.br/');
const COOKIE = process.env.SUDI_COOKIE || '';
const MAX_PAGES = Number(process.env.SUDI_MAX_PAGES || 80);
const DELAY_MS = 500; // educado com o servidor

// Qualquer link cujo endereço contenha uma destas palavras é ignorado.
const BLOQUEADOS = [
  'logout', 'logoff', 'sair', 'signout', 'exit',
  'excluir', 'exclui', 'delete', 'deletar', 'remover', 'remove', 'apagar', 'destroy',
  'salvar', 'save', 'gravar', 'store', 'update', 'atualizar', 'editar', 'edit',
  'novo', 'create', 'criar', 'cadastrar', 'insert', 'incluir', 'adicionar', 'add',
  'cancelar', 'cancel', 'aprovar', 'approve', 'reprovar', 'ativar', 'desativar', 'toggle',
  'enviar', 'send', 'importar', 'import', 'export', 'exportar', 'download', 'baixar',
  'imprimir', 'print', 'gerar', 'processar', 'executar', 'action=', 'acao=', 'op=',
];
const EXT_IGNORADAS = /\.(pdf|xlsx?|csv|zip|rar|png|jpe?g|gif|svg|webp|ico|css|js|mp4|mp3|docx?)(\?|$)/i;

function permitido(url) {
  if (url.host !== BASE.host) return false;
  if (!/^https?:$/.test(url.protocol)) return false;
  const alvo = decodeURIComponent(url.pathname + url.search).toLowerCase();
  if (EXT_IGNORADAS.test(alvo)) return false;
  return !BLOQUEADOS.some(p => alvo.includes(p));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}
const clean = s => decodeEntities(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

function extrair(html, url) {
  const semScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  const titulo = clean((semScripts.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '')
    || clean((semScripts.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '')
    || url.pathname;

  const cabecalhos = [...semScripts.matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi)]
    .map(m => clean(m[1])).filter(Boolean).slice(0, 30);

  const rotulos = [...semScripts.matchAll(/<(label|th|legend|button)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map(m => clean(m[2])).filter(t => t && t.length < 80).slice(0, 60);

  const links = [];
  for (const m of semScripts.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const u = new URL(decodeEntities(m[1]), url);
      u.hash = '';
      links.push({ url: u, texto: clean(m[2]) });
    } catch { /* href inválido */ }
  }

  // Texto principal: tenta <main>, senão o <body> inteiro
  const corpo = (semScripts.match(/<main[\s\S]*?<\/main>/i) || semScripts.match(/<body[\s\S]*<\/body>/i) || [semScripts])[0];
  const texto = clean(corpo).slice(0, 4000);

  const pareceLogin = /type\s*=\s*["']password["']/i.test(html);

  return { titulo, cabecalhos, rotulos, links, texto, pareceLogin };
}

function resumir(p) {
  const partes = [];
  if (p.cabecalhos.length) partes.push(`Seções: ${[...new Set(p.cabecalhos)].slice(0, 8).join(' · ')}`);
  if (p.rotulos.length) partes.push(`Campos/botões: ${[...new Set(p.rotulos)].slice(0, 12).join(', ')}`);
  if (!partes.length) partes.push(p.texto.slice(0, 300) + (p.texto.length > 300 ? '…' : ''));
  return partes.join('\n');
}

async function main() {
  console.log(`[crawler] Lendo ${BASE.href} (máx. ${MAX_PAGES} páginas, somente GET)`);
  if (!COOKIE) console.warn('[crawler] Aviso: SUDI_COOKIE vazio — provavelmente só a tela de login será lida.');

  const fila = [BASE.href];
  const vistos = new Set();
  const paginas = [];
  const menu = new Map(); // texto do link -> url (vira "mapa do sistema")

  while (fila.length && paginas.length < MAX_PAGES) {
    const href = fila.shift();
    if (vistos.has(href)) continue;
    vistos.add(href);

    let res;
    try {
      res = await fetch(href, {
        method: 'GET',
        redirect: 'follow',
        headers: { 'User-Agent': 'SudiCrawler/0.1 (leitura)', ...(COOKIE ? { Cookie: COOKIE } : {}) },
      });
    } catch (err) {
      console.warn(`  ✗ ${href} — ${err.message}`);
      continue;
    }
    const tipo = res.headers.get('content-type') || '';
    if (!res.ok || !tipo.includes('text/html')) {
      console.warn(`  ✗ ${href} — HTTP ${res.status} ${tipo}`);
      continue;
    }

    const finalUrl = new URL(res.url);
    const p = extrair(await res.text(), finalUrl);
    if (p.pareceLogin && paginas.length === 0) {
      console.warn('[crawler] A primeira página parece ser a tela de LOGIN. Verifique o SUDI_COOKIE.');
    }

    paginas.push({
      url: finalUrl.href,
      caminho: finalUrl.pathname,
      titulo: p.titulo,
      cabecalhos: p.cabecalhos,
      resumo: resumir(p),
      texto: p.texto,
    });
    console.log(`  ✓ [${paginas.length}] ${p.titulo} — ${finalUrl.pathname}`);

    for (const l of p.links) {
      if (!permitido(l.url)) continue;
      if (l.texto && l.texto.length < 60 && !menu.has(l.texto)) menu.set(l.texto, l.url.href);
      if (!vistos.has(l.url.href)) fila.push(l.url.href);
    }
    await sleep(DELAY_MS);
  }

  const saida = {
    gerado_em: new Date().toISOString(),
    origem: BASE.href,
    menu: Object.fromEntries(menu),
    paginas,
  };
  writeFileSync(join(ROOT, 'data', 'paginas.json'), JSON.stringify(saida, null, 2));
  console.log(`[crawler] Pronto: ${paginas.length} páginas salvas em data/paginas.json`);
}

function loadDotEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

main().catch(err => { console.error(err); process.exit(1); });
