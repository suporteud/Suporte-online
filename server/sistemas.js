import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const sistemas = [
  { id: 'frotas', nome: 'Frotas' },
  { id: 'gestao-ud', nome: 'Gestão UD' },
  { id: 'jretail-rs', nome: 'Sistema JRetail (RS)' },
  { id: 'microwok-cloud', nome: 'MICROWOK CLOUD' },
  { id: 'expedicao', nome: 'APP EXPEDIÇÃO' },
  { id: 'fullfilmit', nome: 'APP FULLFILMIT' },
  { id: 'outro', nome: 'Outro / Não sei o nome' },
];

export const comBase = sistemas.filter(s => s.id !== 'outro');

export function arquivoFAQ(id) {
  if (!comBase.some(s => s.id === id)) throw new Error('Sistema sem base de conhecimento.');
  return fileURLToPath(new URL('../data/faq/' + id + '.json', import.meta.url));
}

export function lerFAQ(id) {
  const arquivo = arquivoFAQ(id);
  const texto = valor => typeof valor === 'string' && valor.trim().length > 0;
  const lista = valor => valor === undefined || (Array.isArray(valor) && valor.every(texto));
  try {
    const faq = JSON.parse(readFileSync(arquivo, 'utf8'));
    if (!Array.isArray(faq.itens) || !lista(faq.sugestoes)) throw new Error('Confira itens e sugestões.');
    faq.itens.forEach((item, i) => {
      if (!texto(item?.pergunta) || !texto(item.resposta) || !lista(item.palavras_chave) || !lista(item.exemplos)) {
        throw new Error('Confira a pergunta, resposta e palavras-chave do item ' + (i + 1));
      }
    });
    return faq;
  } catch (err) {
    throw new Error('Erro em ' + arquivo + ': ' + err.message);
  }
}
