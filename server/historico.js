// Consulta local para a equipe com acesso ao servidor. Não expor esses dados no balão.
import { abrirHistorico } from './conversas.js';
import { sistemas } from './sistemas.js';

const [sistema, opcao] = process.argv.slice(2);
if (!sistemas.some(s => s.id === sistema)) {
  console.log('Uso: npm run historico -- <sistema> [id da conversa ou --pendentes]');
  console.table(sistemas);
} else {
  const banco = abrirHistorico();
  if (!opcao || opcao === '--pendentes') {
    console.table(banco.listar(sistema, opcao === '--pendentes'));
  } else {
    const mensagens = banco.ler(sistema, opcao);
    if (!mensagens.length) console.log('Conversa não encontrada neste sistema.');
    for (const m of mensagens) console.log(m.em, m.autor, m.texto);
  }
  banco.fechar();
}
