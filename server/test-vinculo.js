import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './env.js';
import { abrirHistorico } from './conversas.js';
import { verificarVinculo } from './vinculo.js';

const dir = mkdtempSync(join(tmpdir(), 'sudi-vinculo-'));
const executar = promisify(execFile);
async function cli(...args) {
  const { stdout } = await executar(process.execPath, ['server/fila.js', ...args], {
    cwd: ROOT, env: { ...process.env, SUDI_DADOS_DIR: dir },
  });
  return JSON.parse(stdout);
}

let servidor = abrirHistorico(dir, { servidor: true });
try {
  const { banco } = await cli('verificar');
  await assert.rejects(cli('agendada', 'outro-banco', 'fila'), /identificador do banco difere/);
  await assert.rejects(cli('agendada'), /Informe o identificador/);
  assert.deepEqual(await cli('agendada', banco, 'fila'), []);
  servidor.registrar('frotas', null, 'Erro ao salvar', { texto: 'Testando' }, new Date().toISOString());
  const [chamado] = await cli('agendada', banco, 'fila');
  const item = await cli('agendada', banco, 'ler', chamado.id);
  assert.equal(item.mensagens.length, 2);
  assert.equal(item.mensagens[0].texto, 'Erro ao salvar');
  servidor.fechar();

  // Uma cópia preserva o UUID, mas não recebe a resposta do processo ativo.
  const arquivo = join(dir, 'conversas.sqlite');
  const copia = join(dir, 'copia.sqlite');
  copyFileSync(arquivo, copia);
  servidor = abrirHistorico(dir, { servidor: true });
  assert.equal((await cli('verificar')).banco, banco);
  const isolado = new DatabaseSync(copia);
  try {
    await assert.rejects(verificarVinculo(isolado, banco, 800), /não confirmou/);
    assert.equal(isolado.prepare('SELECT count(*) n FROM verificacoes_sudi').get().n, 0);
  } finally {
    isolado.close();
  }
  console.log('Atividade: acesso por outro processo, reinício, ID divergente e cópia isolada verificados.');
} finally {
  servidor.fechar();
  rmSync(dir, { recursive: true, force: true });
}
