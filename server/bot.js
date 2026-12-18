// Motor de respostas do Sudi.
// Busca simples por palavras-chave (sem IA) em duas fontes:
//   1. data/faq/<sistema>.json  -> perguntas e respostas escritas pela equipe
//   2. data/paginas.json       -> páginas lidas do sistema pelo crawler
import { treinar } from './classificador.js';
import { comBase, lerFAQ, sistemas } from './sistemas.js';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');

const STOPWORDS = new Set(`a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela
para pra com sem e ou que como onde quando qual quais quem eu voce vc meu minha me se ao aos
nao sim e eh ser estar tem ter fazer faco posso pode consigo quero queria gostaria sobre
isso esse essa este esta aqui ali la mais menos muito bem oi ola bom dia tarde noite favor
obrigado obrigada ajuda ajudar preciso duvida pq oq qdo agr tbm dms ta pro msm mostra`.split(/\s+/));

// Corrige variantes comuns antes de calcular os radicais, inclusive nas palavras-chave.
const VARIANTES = new Map([
  ['net', 'internet'], ['cel', 'celular'], ['motora', 'motorista'],
  ['senah', 'senha'], ['sena', 'senha'], ['exel', 'excel'],
  ['falhou', 'falha'], ['aplicativo', 'app'], ['vejo', 've'], ['envia', 'envio'],
  ['travano', 'travando'], ['travndo', 'travando'], ['trava', 'travando'],
]);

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
  const palavras = normalize(text)
    .replace(/\b(?:n|nao) consigo\b/g, 'nao')
    .split(' ').map(w => VARIANTES.get(w) || w);
  const termos = [];
  for (const [i, palavra] of palavras.entries()) {
    if (palavra.length < 2 || STOPWORDS.has(palavra)) continue;
    const radical = stem(palavra);
    termos.push(radical);
    // "sem internet" é mais específico que "internet" e diferencia a batida offline.
    const anterior = palavras[i - 1];
    if (anterior === 'sem') termos.push('sem:' + radical);
    if (anterior === 'nao' || anterior === 'n') termos.push('nao:' + radical);
  }
  return termos;
}

function loadJson(file, fallback) {
  const path = join(DATA_DIR, file);
  if (!existsSync(path)) return fallback;
  try { return JSON.parse(readFileSync(path, 'utf8')); }
  catch (err) { console.error(`[sudi] Erro lendo ${file}:`, err.message); return fallback; }
}

let bases = new Map();

function indexar(faq, paginas) {
  return [
    ...faq.map(item => ({
      tipo: 'faq',
      titulo: item.pergunta,
      exemplos: Boolean(item.exemplos?.length),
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
}

// Só troca os índices depois de validar todos os arquivos.
export function loadKnowledge() {
  const novas = new Map();
  for (const { id } of comBase) {
    const { itens, sugestoes } = lerFAQ(id);
    const paginas = id === 'frotas' ? loadJson('paginas.json', {}).paginas || [] : [];
    novas.set(id, {
      index: indexar(itens, paginas),
      classificar: treinar(itens, tokens),
      sugestoes: sugestoes?.length ? sugestoes : itens.slice(0, 4).map(item => item.pergunta),
      faq: itens.length,
      paginas: paginas.length,
    });
  }
  bases = novas;
  return knowledgeStats();
}

export function knowledgeStats() {
  const porSistema = {};
  let faq = 0, paginas = 0;
  for (const [id, base] of bases) {
    porSistema[id] = base.faq;
    faq += base.faq;
    paginas += base.paginas;
  }
  return { faq, paginas, porSistema };
}

export function encaminhar(id) {
  if (!sistemas.some(s => s.id === id)) return { erro: 'Escolha um sistema da lista.' };
  if (bases.get(id)?.faq) return null;
  return {
    texto: id === 'outro'
      ? 'Tudo bem! Chame a equipe no WhatsApp e conte o que aparece na sua tela.'
      : 'Ainda não tenho respostas para este sistema. Você pode registrar sua dúvida aqui. Para receber uma resposta, chame a equipe no WhatsApp.',
    humano: true,
    atendimento: contatoAtendimento(),
  };
}

const SAUDACOES = /^(oi|ola|bom dia|boa tarde|boa noite|e ai|hey|hello|opa)\b/;
const AGRADECE = /\b(obrigad|valeu|vlw|brigad)/;
const PEDIDO_ATENDIMENTO = /\b(whatsapp|whats|wpp|zap|atendente|atendimento humano|falar com (?:o |um |uma )?(?:suporte|humano|pessoa|alguem))\b/;

// Uma menção isolada ao dispositivo ou sistema não identifica o problema.
const GENERICOS = new Set(tokens('sistema aplicativo celular caminhão veículo motorista tela'));

// Ordena os itens de conhecimento pela relevância para a pergunta.
export function buscar(pergunta, limite = Infinity, sistema = 'frotas') {
  const base = bases.get(sistema);
  if (!base) return [];
  const similaridades = base.classificar(pergunta);
  const { index } = base;
  const q = [...new Set(tokens(pergunta))];
  return index
    .map((doc, i) => {
      let score = 0, hits = 0;
      for (const t of q) {
        const w = doc.peso.get(t);
        if (w) { score += w; hits++; }
      }
      // favorece documentos que cobrem mais termos da pergunta
      score *= q.length ? hits / q.length : 0;
      if (doc.tipo === 'faq') {
        score *= 1.3;
        const similaridade = similaridades[i];
        if (similaridade >= 0.42 || (hits > 0 && similaridade >= 0.34)) score += 12 * similaridade ** 2;
        if (q.length > 1 && hits <= 1 && doc.exemplos) {
          const generico = q.some(t => GENERICOS.has(t) && doc.peso.has(t));
          if (score < 2.5 || (generico && similaridade < 0.6)) score = 0;
        }
      }
      return { doc, score };
    })
    .filter(r => r.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite);
}

export function contatoAtendimento() {
  const { _comentario, ...contato } = loadJson('atendimento.json', {});
  return Object.keys(contato).length ? contato : null;
}

export function answer(pergunta, sistema = 'frotas') {
  const destino = encaminhar(sistema);
  if (destino) return destino;
  const { index, sugestoes } = bases.get(sistema);
  const norm = normalize(pergunta);
  if (!norm) return { texto: 'Pode digitar sua dúvida que eu te ajudo! 🙂', sugestoes };

  if (SAUDACOES.test(norm) && (tokens(pergunta).length === 0 || /^(oi|ola) tudo bem$/.test(norm))) {
    return { texto: 'Oi! Eu sou o Sudi, o assistente de suporte. Em que posso ajudar?', sugestoes };
  }
  if (AGRADECE.test(norm) && tokens(pergunta).length <= 1) {
    return { texto: 'Por nada! Se precisar de mais alguma coisa, é só chamar. 🤖' };
  }

  // O pedido de contato pode vir acompanhado de uma descrição longa do problema.
  if (PEDIDO_ATENDIMENTO.test(norm)) {
    const contato = index.find(doc => doc.atendente);
    return {
      texto: contato?.resposta || 'Toque no botão abaixo para chamar o suporte.',
      fonte: contato?.tipo || 'atendimento', humano: true, atendimento: contatoAtendimento(),
    };
  }

  const ranked = buscar(pergunta, Infinity, sistema);

  if (!ranked.length) {
    return {
      texto: 'Hmm, ainda não sei responder isso. 😅 Tente com outras palavras ou fale com um atendente humano.',
      humano: true,
      atendimento: contatoAtendimento(),
      sugestoes,
    };
  }

  const [melhor, ...resto] = ranked;
  const d = melhor.doc;
  // "Esqueci" pode recuperar tanto senha quanto ponto. Os títulos precisam ter assunto em comum.
  const assunto = new Set(tokens(d.titulo).filter(t => !GENERICOS.has(t)));
  const relacionados = resto
    .filter(r => tokens(r.doc.titulo).some(t => assunto.has(t)))
    .slice(0, 3).map(r => ({ titulo: r.doc.titulo, link: r.doc.link }));
  const texto = d.tipo === 'faq'
    ? d.resposta
    : `Encontrei isto no sistema, na tela **${d.titulo}**:\n\n${d.resposta || '(sem resumo)'}`;

  const r = { texto, link: d.link, fonte: d.tipo, relacionados, score: Number(melhor.score.toFixed(2)) };
  if (d.atendente) { r.humano = true; r.atendimento = contatoAtendimento(); }
  return r;
}

loadKnowledge();
