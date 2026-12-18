// Teste rápido do motor de respostas: npm test
import { answer, knowledgeStats } from './bot.js';

const casos = [
  ['oi', null],
  ['esqueci a minha senha', 'senha'],
  ['como faço pra gerar relatórios?', 'Relatórios'],
  ['o sistema ta muito lento', 'F5'],
  ['quero falar com um atendente', 'suporte'],
  ['xyzabc qwerty', null],
];
let falhas = 0;
console.log('Base:', knowledgeStats());
for (const [pergunta, esperado] of casos) {
  const r = answer(pergunta);
  const ok = esperado ? r.texto.includes(esperado) : true;
  if (!ok) falhas++;
  console.log(`${ok ? '✓' : '✗'} "${pergunta}" -> ${r.texto.split('\n')[0].slice(0, 90)}`);
}
process.exit(falhas ? 1 : 0);
