import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { abrirHistorico } from './conversas.js';
import { sistemas } from './sistemas.js';

const dir = mkdtempSync(join(tmpdir(), 'sudi-test-'));
let banco = abrirHistorico(dir);
try {
  const agora = new Date().toISOString();
  const bot = { texto: 'Confira no sistema.', fonte: 'faq' };
  const humano = { texto: 'Chame a equipe.', humano: true, semResposta: true };
  for (const { id } of sistemas) {
    const token = banco.registrar(id, null, 'minha senha: secreta', bot, agora);
    const conversa = banco.localizar(id, token);
    assert.ok(conversa);
    assert.equal(banco.localizar(id, conversa), null);
    assert.equal(banco.localizar(id === 'frotas' ? 'expedicao' : 'frotas', token), null);
    assert.equal(banco.registrar(id, token, 'teste@example.org', humano, agora), token);
    assert.equal(banco.listar(id, true)[0].estado, 'encaminhada');
    assert.deepEqual(banco.ler('inexistente', conversa), []);
    const linhas = banco.ler(id, conversa);
    assert.deepEqual(linhas.map(m => m.autor), ['usuario','sudi','usuario','sudi']);
    assert.equal(linhas[2].sem_resposta, 1);
    assert.doesNotMatch(JSON.stringify(linhas), /secreta|example.org/);
    assert.equal(banco.contexto(conversa).length, 4);
    const outro = banco.registrar(id, null, 'outra pessoa', bot, agora);
    assert.notEqual(outro, token);
    assert.equal(banco.listar(id, true).length, 1);
  }
  banco.fechar();
  banco = abrirHistorico(dir);
  assert.equal(banco.listar('frotas').length, 2);
  const antiga = banco.listar('frotas')[0].id;
  const db = new DatabaseSync(join(dir, 'conversas.sqlite'));
  db.prepare("UPDATE conversas SET atualizada='2000-01-01' WHERE id=?").run(antiga);
  banco.expirar();
  assert.equal(banco.listar('frotas').length, 1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM mensagens WHERE conversa=?').get(antiga).n, 0);
  db.close();
  console.log('Histórico: separação, continuidade, proteção, reinício e expiração verificados.');
} finally {
  banco.fechar();
  rmSync(dir, { recursive: true, force: true });
}
