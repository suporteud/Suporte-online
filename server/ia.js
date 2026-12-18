// Respostas com IA, OPCIONAL. Escolha no .env com SUDI_IA:
//   SUDI_IA=off     -> sem IA, só busca por palavras-chave (padrão)
//   SUDI_IA=ollama  -> IA gratuita rodando no seu computador (https://ollama.com)
//   SUDI_IA=claude  -> Claude, da Anthropic (pago por uso). Credencial:
//                      ant auth login  ou  ANTHROPIC_API_KEY=... no .env
// A IA só usa como fonte o FAQ e as telas lidas do sistema (busca local),
// então ela não inventa procedimentos que não estão na base.
import Anthropic from '@anthropic-ai/sdk';
import { sistemas } from './sistemas.js';
import { buscar, contatoAtendimento } from './bot.js';

const MODELO = process.env.SUDI_MODELO || 'claude-opus-5-5';
const OLLAMA_URL = (process.env.OLLAMA_URL || 'http://localhost:11434').replace(/\/$/, '');
const OLLAMA_MODELO = process.env.SUDI_OLLAMA_MODELO || 'qwen2.5:7b';
const OLLAMA_TIMEOUT_MS = Number(process.env.SUDI_OLLAMA_TIMEOUT || 60000);

/** 'ollama', 'claude' ou null (desligada). "on" continua valendo como Claude. */
export function provedorIA() {
  const v = (process.env.SUDI_IA || '').trim().toLowerCase();
  if (v === 'ollama') return 'ollama';
  if (/^(on|1|true|sim|claude)$/.test(v)) return 'claude';
  return null;
}
export const iaAtiva = () => provedorIA() !== null;
export const descricaoIA = () => ({ ollama: `Ollama (${OLLAMA_MODELO})`, claude: `Claude (${MODELO})` })[provedorIA()] || 'desligada';

let client;
const cliente = () => (client ??= new Anthropic());

const SISTEMA = `Você é o Sudi, o robozinho de suporte da empresa. Use somente a base do sistema selecionado.
Fale em português do Brasil, com simpatia, frases curtas e linguagem simples. Use **negrito** só para nomes de telas, menus e botões.
Responda SOMENTE com base no conteúdo de <base_de_conhecimento>. Se a resposta não estiver ali, diga com honestidade que não sabe e ofereça o atendimento humano — nunca invente telas, menus, prazos ou procedimentos.
Se o usuário pedir para falar com uma pessoa, estiver irritado, ou relatar erro grave, problema financeiro ou perda de dados, ofereça o atendimento humano.
Nunca peça senha, cookie ou dados de cartão.`;

const FORMATO = {
  type: 'json_schema',
  schema: {
    type: 'object',
    properties: {
      texto: { type: 'string', description: 'Resposta ao usuário' },
      precisa_atendente: { type: 'boolean', description: 'true se deve oferecer atendimento humano' },
      link: { type: ['string', 'null'], description: 'URL da tela mais relevante, copiada da base, ou null' },
    },
    required: ['texto', 'precisa_atendente', 'link'],
    additionalProperties: false,
  },
};

// Versão mais simples do esquema para modelos locais: link vazio ("") quando não houver.
const FORMATO_OLLAMA = {
  type: 'object',
  properties: {
    texto: { type: 'string' },
    precisa_atendente: { type: 'boolean' },
    link: { type: 'string' },
  },
  required: ['texto', 'precisa_atendente', 'link'],
};

function montarContexto(pergunta, historico, sistema) {
  // usa também a última pergunta do usuário para não perder o assunto em "e como faço isso?"
  const anterior = [...historico].reverse().find(m => m.role === 'user')?.content || '';
  const achados = buscar(`${pergunta} ${anterior}`, 6, sistema);
  if (!achados.length) return null;
  return achados.map(({ doc }, i) => [
    `<item n="${i + 1}" tipo="${doc.tipo}">`,
    `Título: ${doc.titulo}`,
    doc.link ? `Link: ${doc.link}` : '',
    `Conteúdo: ${doc.resposta || ''}`,
    '</item>',
  ].filter(Boolean).join('\n')).join('\n');
}

/** Retorna uma resposta no mesmo formato do bot por palavras-chave, ou null se não der. */
export async function responderComIA(pergunta, historico = [], sistema = 'frotas') {
  const nome = sistemas.find(s => s.id === sistema)?.nome;
  const contexto = montarContexto(pergunta, historico, sistema);
  if (!contexto) return null;
  const mensagens = [
    ...historico,
    { role: 'user', content: `Sistema: ${nome}\n<base_de_conhecimento>\n${contexto}\n</base_de_conhecimento>\n\nPergunta: ${pergunta}` },
  ];
  const texto = provedorIA() === 'ollama' ? await chamarOllama(mensagens) : await chamarClaude(mensagens);
  return texto == null ? null : interpretar(texto);
}

// Ollama: API local, gratuita. O "format" com o esquema obriga o modelo a devolver o JSON esperado.
async function chamarOllama(mensagens) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
    body: JSON.stringify({
      model: OLLAMA_MODELO,
      stream: false,
      format: FORMATO_OLLAMA,
      options: { temperature: 0.2 }, // respostas mais estáveis, menos "criativas"
      messages: [
        { role: 'system', content: `${SISTEMA}\nResponda sempre no formato JSON pedido, com os campos texto, precisa_atendente e link (use "" se não houver link).` },
        ...mensagens,
      ],
    }),
  });
  if (!res.ok) {
    const corpo = await res.text().catch(() => '');
    throw new Error(`Ollama respondeu HTTP ${res.status}: ${corpo.slice(0, 200)}`);
  }
  const dados = await res.json();
  return dados?.message?.content ?? null;
}

async function chamarClaude(mensagens) {
  const resp = await cliente().beta.messages.create({
    model: MODELO,
    max_tokens: 16000,
    // conversa simples: esforço baixo responde rápido e gasta menos
    output_config: { effort: 'low', format: FORMATO },
    // se o modelo recusar por política, a API tenta outro modelo automaticamente
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SISTEMA,
    messages: mensagens,
  });

  if (resp.stop_reason === 'refusal' || resp.stop_reason === 'max_tokens') return null;
  const bloco = resp.content.find(b => b.type === 'text');
  return bloco ? bloco.text : null;
}

function interpretar(textoJson) {
  let dados;
  try { dados = JSON.parse(textoJson); } catch { return null; }
  if (!dados || typeof dados !== 'object') return null;
  if (typeof dados.texto !== 'string' || !dados.texto.trim()) return null;

  const r = { texto: dados.texto, fonte: 'ia' };
  if (typeof dados.link === 'string' && /^https?:\/\//.test(dados.link)) r.link = dados.link;
  if (dados.precisa_atendente) { r.humano = true; r.atendimento = contatoAtendimento(); }
  return r;
}
