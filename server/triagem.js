import { randomUUID } from 'node:crypto';
import { analisarLocal, categorias, prioridades } from './analise.js';

export function abrirTriagem(db, inicializar = true) {
  if (inicializar) db.exec(`
    CREATE TABLE IF NOT EXISTS triagens (
      conversa TEXT PRIMARY KEY REFERENCES conversas(id) ON DELETE CASCADE,
      revisao TEXT NOT NULL UNIQUE, ultima INTEGER NOT NULL, analise TEXT NOT NULL,
      origem TEXT NOT NULL, estado TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS decisoes (
      revisao TEXT PRIMARY KEY, conversa TEXT NOT NULL REFERENCES conversas(id) ON DELETE CASCADE,
      ultima INTEGER NOT NULL, analise TEXT NOT NULL, origem TEXT NOT NULL,
      decisao TEXT NOT NULL, em TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS revisar ON triagens(estado, origem);
    CREATE INDEX IF NOT EXISTS decisoes_conversa ON decisoes(conversa);
  `);

  const mensagens = id => db.prepare('SELECT id,em,autor,texto,sem_resposta FROM mensagens WHERE conversa=? ORDER BY id').all(id);

  // Uma linha por conversa. Uma mensagem nova reabre a triagem e invalida a revisão anterior.
  function atualizar(id) {
    const historico = mensagens(id);
    if (!historico.length) return;
    const ultima = historico.at(-1).id;
    const analise = analisarLocal(historico);
    db.prepare(`INSERT INTO triagens (conversa,revisao,ultima,analise,origem,estado)
      VALUES (?,?,?,?,'local','pendente')
      ON CONFLICT(conversa) DO UPDATE SET revisao=excluded.revisao, ultima=excluded.ultima,
        analise=excluded.analise, origem='local', estado='pendente'
      WHERE triagens.ultima < excluded.ultima`)
      .run(id, randomUUID(), ultima, JSON.stringify(analise));
  }

  // Inclui conversas anteriores à instalação da triagem.
  if (inicializar) for (const { id } of db.prepare(`SELECT id FROM conversas c WHERE NOT EXISTS
    (SELECT 1 FROM triagens WHERE conversa=c.id) AND EXISTS (SELECT 1 FROM mensagens WHERE conversa=c.id AND autor='usuario')`).all()) {
    atualizar(id);
  }

  const consulta = `SELECT c.id, c.sistema, c.atualizada, t.revisao, t.estado, t.origem, t.analise
    FROM triagens t JOIN conversas c ON c.id=t.conversa`;
  function formatar(linha) {
    return { ...linha, analise: JSON.parse(linha.analise) };
  }
  function listar() {
    return db.prepare(consulta + ' ORDER BY c.atualizada DESC').all().map(formatar);
  }

  function fila() {
    return db.prepare(`SELECT c.id,c.sistema,c.atualizada,json_extract(t.analise,'$.prioridade') AS prioridade
      FROM triagens t JOIN conversas c ON c.id=t.conversa
      WHERE t.estado='pendente' AND t.origem='local'
      ORDER BY prioridade='alta' DESC, c.atualizada LIMIT 20`).all();
  }

  function abrir(id) {
    const linha = db.prepare(consulta + ' WHERE c.id=?').get(id);
    if (!linha) return null;
    const decisoes = db.prepare('SELECT em, decisao, ultima, origem, analise FROM decisoes WHERE conversa=? ORDER BY em DESC').all(id);
    return { ...formatar(linha), mensagens: mensagens(id), decisoes: decisoes.map(formatar) };
  }

  // O comando agendado só salva um parecer. Não aceita decisões, ações ou destinatários.
  function parecer(id, revisao, dados) {
    const { categoria, prioridade, resumo, proximo, evidencias } = dados || {};
    const campos = ['categoria', 'prioridade', 'resumo', 'proximo', 'evidencias'];
    const ids = new Set(mensagens(id).filter(m => m.autor === 'usuario').map(m => m.id));
    if (!categorias.includes(categoria) || !prioridades.includes(prioridade) ||
        Object.keys(dados).some(k => !campos.includes(k)) ||
        ![resumo, proximo].every(t => typeof t === 'string' && t.trim() && t.length <= 600 && !/[\x00-\x1f\x7f]/.test(t)) ||
        !Array.isArray(evidencias) || !evidencias.length || evidencias.length > 4 ||
        !evidencias.every(n => ids.has(n))) throw new Error('Parecer inválido. Confira os campos e as evidências.');
    return db.prepare(`UPDATE triagens SET analise=?, revisao=?, origem='codex'
      WHERE conversa=? AND revisao=? AND estado='pendente' AND origem='local'`)
      .run(JSON.stringify(dados), randomUUID(), id, revisao).changes === 1;
  }

  // A decisão é interna. Não há ferramenta de alteração de código ou de envio.
  function decidir(id, revisao, decisao) {
    if (!['confirmado', 'descartado', 'mais_dados'].includes(decisao)) return false;
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = db.prepare(`INSERT INTO decisoes (conversa,revisao,ultima,analise,origem,decisao,em)
        SELECT conversa,revisao,ultima,analise,origem,?,? FROM triagens
        WHERE conversa=? AND revisao=? AND estado='pendente'`)
        .run(decisao, new Date().toISOString(), id, revisao);
      if (r.changes) db.prepare('UPDATE triagens SET estado=? WHERE conversa=?').run(decisao, id);
      db.exec('COMMIT');
      return r.changes === 1;
    } catch (erro) {
      db.exec('ROLLBACK');
      throw erro;
    }
  }

  return { atualizar, listar, abrir, fila, parecer, decidir };
}
