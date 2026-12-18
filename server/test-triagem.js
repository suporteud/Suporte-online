import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './env.js';
import { abrirHistorico } from './conversas.js';

const dir = mkdtempSync(join(tmpdir(), 'sudi-triagem-'));
const cli = (args, dados, sucesso = true) => {
  const r = spawnSync(process.execPath, ['server/fila.js', ...args], {
    cwd: ROOT, env: { ...process.env, SUDI_DADOS_DIR: dir }, encoding: 'utf8',
    input: dados ? JSON.stringify(dados) : '',
  });
  assert.equal(r.status, sucesso ? 0 : 1, r.stderr);
  if (sucesso) return JSON.parse(r.stdout);
};
let banco;
try {
  cli(['fila'], null, false);
  banco = abrirHistorico(dir);
  const falar = (pergunta, token, sistema = 'frotas') => banco.registrar(sistema, token, pergunta,
    { texto: 'O erro 500 é uma possibilidade.', fonte: 'faq' }, new Date().toISOString());
  const token = falar('Como faço para bater o ponto?');
  const id = banco.localizar('frotas', token);
  const t = banco.triagem;
  assert.equal(t.abrir(id).analise.categoria, 'duvida'); // A resposta do bot não é evidência.
  for (let i = 0; i < 5; i++) falar('Ainda tenho dúvida.', token);
  falar('Na hora de gravar a tela travou. senha: privada', token);
  assert.equal(t.abrir(id).analise.categoria, 'suspeita');
  const anterior = cli(['ler', id]);
  assert.equal(anterior.mensagens.length, 14);
  assert.ok(!JSON.stringify(anterior).includes('privada'));
  assert.ok(!JSON.stringify(anterior).includes(token));
  falar('Ninguém consegue mais usar o sistema', token);
  assert.equal(t.abrir(id).analise.prioridade, 'alta');
  const dados = { categoria: 'suspeita', prioridade: 'alta', resumo: 'Travamento relatado.',
    proximo: 'Verificar a abrangência.', evidencias: [anterior.mensagens.at(-2).id] };
  cli(['parecer', id, anterior.revisao], dados, false);
  const atual = cli(['ler', id]);
  const comando = ['parecer', id, atual.revisao];
  cli(comando, { ...dados, evidencias: [atual.mensagens.at(-1).id] }, false);
  cli(comando, { ...dados, decisao: 'confirmado' }, false);
  cli(['confirmar', id], null, false);
  assert.equal(cli(comando, dados).estado, 'pendente');
  cli(comando, dados, false);
  assert.deepEqual(cli(['fila']), []);
  assert.equal(t.decidir(id, atual.revisao, 'confirmado'), false);
  const novo = t.abrir(id);
  assert.equal(novo.origem, 'codex');
  assert.equal(t.decidir(id, novo.revisao, 'corrigir'), false);
  assert.ok(t.decidir(id, novo.revisao, 'confirmado'));
  assert.equal(t.decidir(id, novo.revisao, 'descartado'), false);
  falar('Agora voltou a funcionar', token);
  assert.equal(t.abrir(id).analise.categoria, 'resolvido');
  assert.equal(t.abrir(id).estado, 'pendente');
  assert.equal(t.abrir(id).decisoes[0].decisao, 'confirmado');
  const acesso = falar('Acesso negado', null, 'expedicao');
  assert.equal(t.abrir(banco.localizar('expedicao', acesso)).analise.categoria, 'acesso');
  assert.equal(cli(['fila']).length, 2);
  banco.fechar();
  banco = null;
  const db = new DatabaseSync(join(dir, 'conversas.sqlite'));
  db.prepare('DELETE FROM triagens WHERE conversa=?').run(id);
  db.close();
  banco = abrirHistorico(dir);
  assert.equal(banco.triagem.abrir(id).mensagens.length, 18);
  assert.equal(banco.triagem.abrir(id).decisoes.length, 1);
  console.log('Triagem: histórico completo, migração, fila, parecer, revisão humana e reabertura verificados.');
} finally {
  banco?.fechar();
  rmSync(dir, { recursive: true, force: true });
}
