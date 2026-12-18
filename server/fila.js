// Interface de terminal para a tarefa agendada. Dados entram e saem como JSON.
import { readFileSync } from 'node:fs';
import { ROOT } from './env.js';
import { abrirHistorico, abrirFilaAtiva } from './conversas.js';

const args = process.argv.slice(2);
const agendada = args[0] === 'agendada';
const [comando = 'fila', id, revisao] = agendada ? args.slice(2) : args;
let banco;
try {
  if (agendada && !args[1]) throw new Error('Informe o identificador do banco do Sudi.');
  banco = agendada || comando === 'verificar' || comando === 'instrucoes'
    ? await abrirFilaAtiva(agendada ? args[1] : undefined)
    : abrirHistorico(undefined, { existente: true });
  const fila = banco.triagem;
  if (comando === 'instrucoes') {
    const modelo = readFileSync(new URL('../docs/agendamento-codex.md', import.meta.url), 'utf8');
    console.log('Pasta do projeto: ' + ROOT);
    console.log('Banco fixado pelo responsável: ' + banco.identificador);
    console.log(modelo.replace('Substitua BANCO nos comandos por esse UUID fixo. ', '').replaceAll('BANCO', banco.identificador));
  } else if (comando === 'verificar') {
    console.log(JSON.stringify({ banco: banco.identificador, servidorAtivo: true, leituraEscrita: true }));
  } else if (comando === 'fila') {
    console.log(JSON.stringify(fila.fila()));
  } else if (comando === 'ler' && id) {
    const item = fila.abrir(id);
    if (!item || item.estado !== 'pendente' || item.origem !== 'local') throw new Error('Fora da fila.');
    const { sistema, revisao, mensagens } = item;
    console.log(JSON.stringify({ id, sistema, revisao, mensagens }));
  } else if (comando === 'parecer' && id && revisao) {
    let texto = '';
    process.stdin.setEncoding('utf8');
    for await (const parte of process.stdin) {
      texto += parte;
      if (texto.length > 5000) throw new Error('Parecer muito extenso.');
    }
    if (!fila.parecer(id, revisao, JSON.parse(texto))) throw new Error('Revisão desatualizada ou já analisada.');
    console.log(JSON.stringify({ id, estado: 'pendente', origem: 'codex' }));
  } else {
    throw new Error('Use fila, ler ID ou parecer ID REVISAO com JSON pela entrada padrão.');
  }
} catch (erro) {
  console.error(erro instanceof SyntaxError ? 'JSON inválido.' : erro.message);
  process.exitCode = 1;
} finally {
  banco?.fechar();
}
