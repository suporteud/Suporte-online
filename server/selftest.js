import { readFileSync } from 'node:fs';
// Teste rápido do motor de respostas: npm test
import { answer, buscar, encaminhar, knowledgeStats } from './bot.js';
import { sistemas, lerFAQ } from './sistemas.js';
import assert from 'node:assert/strict';

const casos = [
  ['oi', 'Eu sou o Sudi'],
  ['esqueci a minha senha', 'administrador'],
  ['como faço pra bater o ponto no celular?', 'GPS'],
  ['meu ponto ficou offline', 'reinstale'],
  ['por que meu bonus mensal foi suspenso', 'injustificada'],
  ['quem pode autorizar manutenção?', '1.200,00'],
  ['como corrigir a apuração da despesa de viagem', 'Editar apuração'],
  ['como registro avaria na descarga', '1 MB'],
  ['como exportar o excel do bonus', 'KM / ROTAS'],
  ['o sistema ta muito lento', 'F5'],
  ['quero falar com um atendente', 'suporte'],
  ['xyzabc qwerty', 'não sei responder'],
];

assert.ok(!answer('esqueci minha senha').relacionados.some(r => /ponto/i.test(r.titulo)));
assert.ok(answer('trocar senha').relacionados.some(r => /senha/i.test(r.titulo)));

// Perguntas da simulação com motoristas e gerentes. Manter a grafia original.
const celular = [
  ['esqueci minha senah e agr', 'administrador'],
  ['ta pedindo pra trocar a senha qdo entro', 'Confirme uma senha nova'],
  ['sumiu a aba de rotas pra mim', 'permissões do seu grupo'],
  ['como bato o ponto no cel', 'Registro confirmado'],
  ['bati o ponto sem net e n foi', 'Não limpe os dados'],
  ['deu fora de sequencia no ponto oq faco', 'segunda marcação'],
  ['esqueci de bater o ponto ontem', 'ajuste com motivo'],
  ['como libero o ponto pro motora', 'motorista ativo'],
  ['o ponto vai pro solides tbm', 'Sólides está desligado'],
  ['onde baixo o txt do ponto', 'Exportar meu log'],
  ['vou reinstalar o app perco as batidas', 'pontos pendentes'],
  ['onde lanco atestado do motora', 'férias como afastamento'],
  ['meu bonus mensal foi suspenso pq', 'falta injustificada'],
  ['tirei ferias como fica o bonus', 'proporcional'],
  ['oq e esse extra 20 na planilha', 'Extra 20%'],
  ['como confiro o bonus no exel', 'Painel de bônus'],
  ['sou gerente posso aprovar manutencao de 1200', '1.200,00'],
  ['pedido de manutencao sumiu da fila', 'dentro da sua alçada'],
  ['deu erro 400 qdo fui autorizar', 'estado do pedido'],
  ['compara preco de peca de qtos meses', 'seis meses antes'],
  ['lancei o valor errado na despesa de viagem como arrumo', 'Editar apuração'],
  ['sumiu o botao editar apuracao', 'acesso aos valores'],
  ['quem da baixa na devolucao da viagem', 'Financeiro'],
  ['carga chegou quebrada onde mando a foto', '1 MB'],
  ['pq ta amarelo no checklist da descarga', 'Não conforme'],
  ['ja encerrei a descarga da pra editar o checklist', 'só o usuário'],
  ['pq o xml separou produto com msm codigo', 'código e a descrição'],
  ['sistema ta travano dms', 'F5'],
  ['me passa o zap do suporte', 'suporte'],
  ['gps n pega pra bater o ponto', 'precisão do GPS'],
];

let falhas = 0;
console.log('Base:', knowledgeStats());
function verificar(grupo, testes, validar = () => true) {
  let erros = 0;
  for (const [pergunta, esperado] of testes) {
    const r = answer(pergunta);
    const ok = r.texto.includes(esperado) && validar(r);
    if (!ok) {
      erros++;
      console.error(`✗ "${pergunta}" — esperado "${esperado}", recebido "${r.texto}"`);
    }
  }
  console.log(`${grupo}: ${testes.length - erros}/${testes.length}`);
  falhas += erros;
}

verificar('Originais', casos);
verificar('Celular', celular, r => r.fonte === 'faq');
verificar('WhatsApp', [
  ['me passa o zap do suporte', 'suporte'],
  ['quero falar com o suporte sobre meu ponto offline', 'suporte'],
  ['xyzabc qwerty', 'não sei responder'],
], r => r.humano && r.atendimento?.whatsapp === '5537999026137');

assert.equal(new Set(sistemas.map(s => s.id)).size, sistemas.length, 'Identificadores repetidos');
assert.ok(sistemas.some(s => s.id === 'frotas'));
for (const { id } of sistemas) {
  const destino = encaminhar(id);
  const itens = id === 'outro' ? [] : lerFAQ(id).itens;
  if (itens.length) {
    assert.equal(destino, null, id);
    assert.ok(answer('oi', id).sugestoes.length, id);
    assert.equal(answer('falar com atendente', id).atendimento.whatsapp, '5537999026137');
    const permitidas = new Set(itens.map(item => item.resposta));
    for (const { doc } of buscar('senha ponto offline', Infinity, id)) {
      if (doc.tipo === 'faq') assert.ok(permitidas.has(doc.resposta), id);
      else assert.equal(id, 'frotas');
    }
  } else {
    assert.deepEqual(buscar('esqueci minha senha', Infinity, id), []);
    assert.deepEqual(answer('esqueci minha senha', id), destino);
    assert.equal(destino.humano, true, id);
    assert.equal(destino.atendimento.whatsapp, '5537999026137', id);
  }
}
assert.ok(encaminhar('inexistente').erro);
console.log('Menu: todas as opções e a seleção inválida verificadas.');
process.exitCode = falhas ? 1 : 0;

// Frases diferentes das amostras usadas para construir o classificador.
const itensFrotas = lerFAQ('frotas').itens;
const avaliacao = JSON.parse(readFileSync(new URL('./avaliacao.json', import.meta.url)));
for (const [frase, titulo] of avaliacao) {
  const esperado = itensFrotas.find(item => item.pergunta === titulo);
  assert.ok(esperado, titulo);
  assert.ok(!esperado.exemplos?.includes(frase));
  assert.equal(answer(frase).texto, esperado.resposta, frase);
}
console.log('Variações do Frotas:', avaliacao.length);
const foraDaBase = [
  "quando cai meu salario",
  "quanto tenho de saldo no banco",
  "tive um acidente na estrada",
  "qual meu cpf",
  "pneu furou no meio da viagem",
  "como tiro foto da tela",
  "o caminhão quebrou na estrada",
  "como vejo a nota da oficina",
  "qual o endereço do sistema",
  "como eu baixo o aplicativo",
  "estou sem bateria",
  "cadê o boleto",
  "pix duplicado",
  "quem troca o óleo do caminhão",
  "meu app fechou sozinho",
  "como emitir segunda via do boleto"
];
for (const frase of foraDaBase) {
  assert.equal(answer(frase).humano, true, frase);
}
console.log('Encaminhamentos fora da base:', foraDaBase.length);
