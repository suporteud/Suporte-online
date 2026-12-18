// Cadastro local da equipe. O balão público só consulta as bases.
import { createInterface } from 'node:readline';
import { renameSync, writeFileSync } from 'node:fs';
import { normalize, tokens } from './bot.js';
import { arquivoFAQ, comBase, lerFAQ } from './sistemas.js';

const entrada = createInterface({ input: process.stdin, output: process.stdout });
const linhas = entrada[Symbol.asyncIterator]();

async function perguntar(rotulo) {
  process.stdout.write(rotulo + ' ');
  const linha = await linhas.next();
  if (linha.done) throw new Error('Entrada encerrada. Nada foi salvo.');
  return linha.value.trim();
}

async function cadastrar() {
  console.log('Cadastro de perguntas do Sudi');
  comBase.forEach(({ nome }, i) => console.log(`${i + 1}. ${nome}`));
  const numero = Number(await perguntar('Digite o número do sistema:'));
  const sistema = comBase[numero - 1];
  if (!sistema) throw new Error('Escolha um número da lista.');
  console.log('Sistema escolhido:', sistema.nome);
  const pergunta = await perguntar('Pergunta:');
  if (!pergunta || pergunta.length > 500) throw new Error('Digite uma pergunta de até 500 caracteres.');
  const resposta = await perguntar('Resposta em uma linha:');
  if (!resposta) throw new Error('A resposta é obrigatória.');
  const palavras = await perguntar('Palavras-chave separadas por vírgula (opcional):');
  const palavras_chave = palavras.split(',').map(p => p.trim()).filter(Boolean);
  if (!tokens(pergunta).length && !palavras_chave.some(p => tokens(p).length)) {
    throw new Error('Inclua palavras específicas para a busca.');
  }
  console.log(`\n${sistema.nome}\n${pergunta}\n${resposta}\nPalavras-chave: ${palavras_chave.join(', ') || 'nenhuma'}`);
  const confirmar = await perguntar('Salvar? [s/N]');
  if (!/^(s|sim)$/i.test(confirmar)) return console.log('Cadastro cancelado.');

  const faq = lerFAQ(sistema.id);
  if (faq.itens.some(item => normalize(item.pergunta) === normalize(pergunta))) {
    throw new Error('Esta pergunta já existe nesse sistema. Nada foi alterado.');
  }
  faq.itens.push({ pergunta, palavras_chave, resposta });
  const arquivo = arquivoFAQ(sistema.id);
  const temporario = arquivo + '.' + process.pid + '.tmp';
  writeFileSync(temporario, JSON.stringify(faq, null, 2) + '\n', { flag: 'wx' });
  renameSync(temporario, arquivo);
  console.log('Pergunta salva em', arquivo);
  console.log('Reinicie o Sudi com npm start e escolha o sistema novamente no balão.');
}

try {
  await cadastrar();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  entrada.close();
}
