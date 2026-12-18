// Revisão humana no terminal privado do responsável.
import { createInterface } from 'node:readline/promises';
import { abrirHistorico } from './conversas.js';

const [id] = process.argv.slice(2);
let banco;
try {
  banco = abrirHistorico(undefined, { existente: true });
  const fila = banco.triagem;
  if (!id) {
    const chamados = fila.listar();
    console.table(chamados.map(({ id, sistema, estado, origem, analise }) => ({
      id, sistema, estado, origem, prioridade: analise.prioridade, categoria: analise.categoria,
    })));
    console.log('Para consultar e revisar, rode npm run chamados -- ID');
  } else {
    const item = fila.abrir(id);
    if (!item) throw new Error('Chamado não encontrado.');
    console.log(item.sistema, item.atualizada, item.estado);
    const a = item.analise;
    console.log('Parecer', item.origem, '·', a.categoria, '· prioridade', a.prioridade);
    console.log(a.resumo, '\nPróxima verificação:', a.proximo);
    for (const d of item.decisoes) console.log('Decisão registrada', d.em, d.decisao, 'até a mensagem', d.ultima);
    console.log('\nConversa completa (* indica evidência citada)');
    for (const m of item.mensagens) {
      console.log(a.evidencias.includes(m.id) ? '*' : ' ', m.id, m.em, m.autor, JSON.stringify(m.texto));
    }
    if (item.estado === 'pendente' && process.stdin.isTTY && process.stdout.isTTY) {
      const leitor = createInterface({ input: process.stdin, output: process.stdout });
      try {
        console.log('\nDecisão interna. Nenhum código será alterado ou e-mail enviado.');
        const escolha = await leitor.question('Digite CONFIRMAR, DESCARTAR, MAIS DADOS ou Enter para sair: ');
        const decisao = new Map([['CONFIRMAR','confirmado'],['DESCARTAR','descartado'],['MAIS DADOS','mais_dados']]).get(escolha.trim());
        if (decisao) {
          if (!fila.decidir(id, item.revisao, decisao)) throw new Error('O chamado mudou. Abra e revise novamente.');
          console.log('Decisão registrada:', decisao);
        } else console.log('Nenhuma decisão registrada.');
      } finally {
        leitor.close();
      }
    }
  }
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  banco?.fechar();
}
