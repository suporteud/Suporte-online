// Motor de respostas do Sudi.
// Busca simples por palavras-chave (sem IA) em duas fontes:
//   1. data/conhecimento.json  -> perguntas e respostas escritas pela equipe
//   2. data/paginas.json       -> páginas lidas do sistema pelo crawler
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');

const STOPWORDS = new Set(`a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela
para pra com sem e ou que como onde quando qual quais quem eu voce vc meu minha me se ao aos
nao sim e eh ser estar tem ter fazer faco posso pode consigo quero queria gostaria sobre
isso esse essa este esta aqui ali la mais menos muito bem oi ola bom dia tarde noite favor
obrigado obrigada ajuda ajudar preciso duvida`.split(/\s+/));

export function normalize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Radical bem simples para casar plural/singular e variações (cadastro/cadastrar).
function stem(word) {
  if (word.length <= 4) return word;
  return word
    .replace(/(coes|soes|oes|aes)$/, 'ao')
    .replace(/(mente|ando|endo|indo|ados|adas|idos|idas|ado|ada|ido|ida|ar|er|ir|os|as|es|s)$/, '')
    .slice(0, 7);
}

export function tokens(text) {
  return normalize(text).split(' ').filter(w => w.length > 1 && !STOPWORDS.has(w)).map(stem);
}

function loadJson(file, fallback) {
  const path = join(DATA_DIR, file);
  if (!existsSync(path)) return fallback;
  try { return JSON.parse(readFileSync(path, 'utf8')); }
  catch (err) { console.error(`[sudi] Erro lendo ${file}:`, err.message); return fallback; }
}

let index = [];
let meta = { faq: 0, paginas: 0 };

export function loadKnowledge() {
  const faq = loadJson('conhecimento.json', { itens: [] }).itens || [];
  const paginas = loadJson('paginas.json', { paginas: [] }).paginas || [];

  index = [
    ...faq.map(item => ({
      tipo: 'faq',
      titulo: item.pergunta,
      resposta: item.resposta,
      link: item.link || null,
      atendente: Boolean(item.atendente),
      // palavras-chave pesam mais que o texto da pergunta
      peso: new Map([
        ...tokens(item.pergunta).map(t => [t, 2]),
        ...(item.palavras_chave || []).flatMap(k => tokens(k)).map(t => [t, 3]),
      ]),
    })),
    ...paginas.map(p => ({
      tipo: 'pagina',
      titulo: p.titulo,
      resposta: p.resumo,
      link: p.url,
      peso: new Map([
        ...tokens(p.texto || '').map(t => [t, 0.5]),
        ...tokens((p.cabecalhos || []).join(' ')).map(t => [t, 1.5]),
        ...tokens(`${p.titulo} ${p.caminho || ''}`).map(t => [t, 2.5]),
      ]),
    })),
  ];
  meta = { faq: faq.length, paginas: paginas.length };
  return meta;
}

export function knowledgeStats() { return meta; }

const SAUDACOES = /^(oi|ola|bom dia|boa tarde|boa noite|e ai|hey|hello|opa)\b/;
const AGRADECE = /\b(obrigad|valeu|vlw|brigad)/;

// Ordena os itens de conhecimento pela relevância para a pergunta.
export function buscar(pergunta, limite = Infinity) {
  const q = [...new Set(tokens(pergunta))];
  return index
    .map(doc => {
      let score = 0, hits = 0;
      for (const t of q) {
        const w = doc.peso.get(t);
        if (w) { score += w; hits++; }
      }
      // favorece documentos que cobrem mais termos da pergunta
      score *= q.length ? hits / q.length : 0;
      if (doc.tipo === 'faq') score *= 1.3;
      return { doc, score };
    })
    .filter(r => r.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite);
}

export function contatoAtendimento() {
  const { _comentario, ...contato } = loadJson('conhecimento.json', {}).atendimento || {};
  return Object.keys(contato).length ? contato : null;
}

export function answer(pergunta) {
  const norm = normalize(pergunta);
  if (!norm) return { texto: 'Pode digitar sua dúvida que eu te ajudo! 🙂', sugestoes: sugestoesPadrao() };

  if (SAUDACOES.test(norm) && tokens(pergunta).length === 0) {
    return { texto: 'Oi! Eu sou o Sudi, o assistente de suporte. Em que posso ajudar?', sugestoes: sugestoesPadrao() };
  }
  if (AGRADECE.test(norm) && tokens(pergunta).length <= 1) {
    return { texto: 'Por nada! Se precisar de mais alguma coisa, é só chamar. 🤖' };
  }

  const ranked = buscar(pergunta);

  if (!ranked.length) {
    return {
      texto: 'Hmm, ainda não sei responder isso. 😅 Tente com outras palavras ou fale com um atendente humano.',
      humano: true,
      atendimento: contatoAtendimento(),
      sugestoes: sugestoesPadrao(),
    };
  }

  const [melhor, ...resto] = ranked;
  const relacionados = resto.slice(0, 3).map(r => ({ titulo: r.doc.titulo, link: r.doc.link }));
  const d = melhor.doc;
  const texto = d.tipo === 'faq'
    ? d.resposta
    : `Encontrei isto no sistema, na tela **${d.titulo}**:\n\n${d.resposta || '(sem resumo)'}`;

  const r = { texto, link: d.link, fonte: d.tipo, relacionados, score: Number(melhor.score.toFixed(2)) };
  if (d.atendente) { r.humano = true; r.atendimento = contatoAtendimento(); }
  return r;
}

function sugestoesPadrao() {
  const faq = loadJson('conhecimento.json', { sugestoes: [] });
  return faq.sugestoes || [];
}

loadKnowledge();
