import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { responderVerificacoes, verificarVinculo } from './vinculo.js';
import { abrirTriagem } from './triagem.js';
import { ROOT } from './env.js';

const hash = token => createHash('sha256').update(token).digest('hex');

// Reduz exposição acidental. Não há garantia de anonimização de texto livre.
export function proteger(texto) {
  return texto
    .replace(/\b(senha|token|cookie|pin|código de verificação)\s*(?:[=:]|é\s+)\s*\S+/giu, '$1 [oculto]')
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[e-mail]')
    .replace(/(?:\d[ .()\/-]*){10,19}/g, '[número]')
    .replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '');
}

export function diretorioHistorico() {
  const dir = process.env.SUDI_DADOS_DIR || join(ROOT, 'data', 'privado');
  if (!isAbsolute(dir) || (resolve(dir) + sep).startsWith(join(ROOT, 'public') + sep)) {
    throw new Error('Use uma pasta privada com caminho absoluto para o histórico.');
  }
  return dir;
}

function conectar(diretorio, existente) {
  const arquivo = join(diretorio, 'conversas.sqlite');
  if (existente && !existsSync(arquivo)) throw new Error('Banco do Sudi indisponível. Confira se a tarefa e o servidor usam o mesmo diretório privado.');
  if (!existente) mkdirSync(diretorio, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(arquivo);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON;');
  return db;
}

// O agendamento não inicializa bancos, não migra o esquema nem expira conversas.
export async function abrirFilaAtiva(esperado) {
  const db = conectar(diretorioHistorico(), true);
  try {
    const identificador = await verificarVinculo(db, esperado);
    return { identificador, triagem: abrirTriagem(db, false), fechar: () => db.close() };
  } catch (erro) {
    db.close();
    throw erro;
  }
}

export function abrirHistorico(diretorio = diretorioHistorico(), { existente = false, servidor = false } = {}) {
  const dias = Number(process.env.SUDI_HISTORICO_DIAS || 30);
  if (!Number.isInteger(dias) || dias < 1 || dias > 3650) throw new Error('Prazo de histórico inválido');
  const db = conectar(diretorio, existente);
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversas (
      id TEXT PRIMARY KEY, sistema TEXT NOT NULL, chave TEXT NOT NULL UNIQUE,
      criada TEXT NOT NULL, atualizada TEXT NOT NULL,
      estado TEXT NOT NULL CHECK(estado IN ('bot','encaminhada','em_atendimento','encerrada'))
    );
    CREATE INDEX IF NOT EXISTS fila ON conversas(sistema, atualizada);
    CREATE TABLE IF NOT EXISTS mensagens (
      id INTEGER PRIMARY KEY, conversa TEXT NOT NULL REFERENCES conversas(id) ON DELETE CASCADE,
      em TEXT NOT NULL, autor TEXT NOT NULL CHECK(autor IN ('usuario','sudi','atendente')),
      atendente_id TEXT, texto TEXT NOT NULL, fonte TEXT, sem_resposta INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS sequencia ON mensagens(conversa, id);
  `);

  function expirar() {
    const corte = new Date(Date.now() - dias * 86400000).toISOString();
    db.prepare('DELETE FROM conversas WHERE atualizada < ?').run(corte);
  }
  expirar();
  const triagem = abrirTriagem(db);
  const parar = servidor ? responderVerificacoes(db) : null;

  function localizar(sistema, token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return null;
    return db.prepare("SELECT id FROM conversas WHERE sistema=? AND chave=? AND estado!='encerrada'")
      .get(sistema, hash(token))?.id ?? null;
  }

  function contexto(id) {
    return db.prepare('SELECT autor, texto FROM mensagens WHERE conversa=? ORDER BY id DESC LIMIT 8')
      .all(id).reverse().map(m => ({
        role: m.autor === 'usuario' ? 'user' : 'assistant', content: m.texto.slice(0, 1500),
      }));
  }

  function registrar(sistema, token, pergunta, resposta, recebida) {
    const agora = new Date().toISOString();
    const estado = resposta.humano ? 'encaminhada' : 'bot';
    db.exec('BEGIN IMMEDIATE');
    try {
      let id = localizar(sistema, token);
      if (!id) {
        id = randomUUID();
        token = randomBytes(32).toString('hex');
        db.prepare('INSERT INTO conversas (id,sistema,chave,criada,atualizada,estado) VALUES (?,?,?,?,?,?)')
          .run(id, sistema, hash(token), recebida, agora, estado);
      } else {
        db.prepare("UPDATE conversas SET atualizada=?, estado=CASE WHEN estado='bot' THEN ? ELSE estado END WHERE id=?")
          .run(agora, estado, id);
      }
      const inserir = db.prepare('INSERT INTO mensagens (conversa,em,autor,texto,fonte,sem_resposta) VALUES (?,?,?,?,?,?)');
      inserir.run(id, recebida, 'usuario', proteger(pergunta), null, resposta.semResposta ? 1 : 0);
      inserir.run(id, agora, 'sudi', proteger(resposta.texto), resposta.fonte || (resposta.humano ? 'atendimento' : 'conversa'), 0);
      triagem.atualizar(id);
      db.exec('COMMIT');
      return token;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  function listar(sistema, pendentes = false) {
    return db.prepare(`SELECT id, sistema, atualizada, estado FROM conversas
      WHERE sistema=? AND (?=0 OR EXISTS (SELECT 1 FROM mensagens WHERE conversa=conversas.id AND sem_resposta=1))
      ORDER BY atualizada DESC LIMIT 100`).all(sistema, Number(pendentes));
  }

  function ler(sistema, id) {
    return db.prepare(`SELECT m.em, m.autor, m.texto, m.fonte, m.sem_resposta FROM mensagens m
      JOIN conversas c ON m.conversa=c.id WHERE c.sistema=? AND c.id=? ORDER BY m.id`).all(sistema, id);
  }

  return { triagem, localizar, contexto, registrar, expirar, listar, ler, fechar() { parar?.(); db.close(); } };
}
