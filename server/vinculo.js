// Confirma acesso ao banco ativo sem abrir rota HTTP nem usar dados de clientes.
import { randomUUID } from 'node:crypto';
import { setTimeout as esperar } from 'node:timers/promises';

export function responderVerificacoes(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS identidade_sudi (
      unico INTEGER PRIMARY KEY CHECK (unico = 1), banco TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS verificacoes_sudi (
      desafio TEXT PRIMARY KEY, criado INTEGER NOT NULL, confirmado INTEGER NOT NULL DEFAULT 0
    );
  `);
  db.prepare('INSERT OR IGNORE INTO identidade_sudi VALUES (1, ?)').run(randomUUID());
  const pendente = db.prepare('SELECT 1 FROM verificacoes_sudi WHERE confirmado=0 OR criado < ? LIMIT 1');
  const confirmar = db.prepare('UPDATE verificacoes_sudi SET confirmado=1 WHERE confirmado=0');
  const limpar = db.prepare('DELETE FROM verificacoes_sudi WHERE criado < ?');
  const timer = setInterval(() => {
    try {
      const corte = Date.now() - 60000;
      if (!pendente.get(corte)) return;
      limpar.run(corte);
      confirmar.run();
    } catch {
      console.error('[triagem] Não foi possível responder à verificação do banco.');
    }
  }, 500);
  timer.unref();
  return () => clearInterval(timer);
}

export async function verificarVinculo(db, esperado, prazo = 5000) {
  const preparado = db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='identidade_sudi'").get();
  const id = preparado && db.prepare('SELECT banco FROM identidade_sudi WHERE unico=1').get()?.banco;
  if (!id) throw new Error('Banco sem identificação. Confira o servidor do Sudi.');
  if (esperado !== undefined && id !== esperado) throw new Error('O identificador do banco difere do configurado na atividade.');
  const desafio = randomUUID();
  db.prepare('INSERT INTO verificacoes_sudi (desafio, criado) VALUES (?, ?)').run(desafio, Date.now());
  try {
    const retorno = db.prepare('SELECT confirmado FROM verificacoes_sudi WHERE desafio=?');
    const limite = Date.now() + prazo;
    do {
      await esperar(100);
      if (retorno.get(desafio)?.confirmado) return id;
    } while (Date.now() < limite);
    throw new Error('O servidor do Sudi não confirmou o acesso. Confira se está ativo e se o arquivo é o mesmo.');
  } finally {
    db.prepare('DELETE FROM verificacoes_sudi WHERE desafio=?').run(desafio);
  }
}
