// A triagem descreve indícios. Somente o responsável pode confirmar uma falha.
export const categorias = ['suspeita', 'acesso', 'duvida', 'inconclusivo', 'resolvido'];
export const prioridades = ['alta', 'normal', 'baixa'];

function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function analisarLocal(mensagens) {
  const usuario = mensagens.filter(m => m.autor === 'usuario');
  const ultima = usuario.at(-1);
  const sinais = [];
  let acesso, impacto, pendente;
  for (const m of usuario) {
    const texto = normalizar(m.texto);
    if (m.sem_resposta) pendente = m;
    if (/\b(acesso negado|sem permissao|nao autorizado|senha (incorreta|invalida)|bloquead[oa]|nao consigo (entrar|acessar))\b/.test(texto)) acesso = m;
    if (/\b(perd[ie] (os )?dados|sumiram os dados|apagou tudo|todos os caixas|loja parada|ninguem consegue|cobrou (duas vezes|duplicado)|cobranca duplicada|vazamento|pagamento duplicado)\b/.test(texto)) impacto = m;
    if (/\b(erro[s]?|bug|bugou|falha|falhou|travou|trava|travando|travano|congelou|tela (branca|preta)|fechou sozinho|caiu|fora do ar|indisponivel|duplicou|sumiu|nao (abre|abriu|funciona|grava|salva|salvou|carrega|sincroniza|imprime|responde|finaliza)|continua (igual|dando|sem funcionar)|http [45]\d\d)\b/.test(texto)
        && !/\b(sem erros?|nao (deu|tem|apareceu) erro|se der erro|o que (e|significa) (o )?erro)\b/.test(texto)) sinais.push(m);
  }
  const fim = normalizar(ultima.texto);
  function resultado(categoria, prioridade, resumo, proximo, evidencias) {
    return { categoria, prioridade, resumo, proximo, evidencias: [...new Set(evidencias.map(m => m.id))] };
  }
  if (/\b(agora (deu certo|funciona|funcionou)|voltou a funcionar|ja resolvi|problema resolvido|era so (a |o )?(internet|sinal|senha))\b/.test(fim)
      && !/\b(mas|porem|voltou a dar|de novo|nao resolveu)\b/.test(fim)) {
    return resultado('resolvido', 'baixa', 'A pessoa indicou que voltou a funcionar.',
      'Confira a última mensagem antes de encerrar a revisão.', [ultima]);
  }
  if (impacto || sinais.length) {
    return resultado('suspeita', impacto ? 'alta' : 'normal',
      impacto ? 'Há relato de possível perda, cobrança repetida ou interrupção ampla.' :
        sinais.length > 1 ? 'Há relatos de falha em mais de uma mensagem.' : 'Há relato de falha durante o uso.',
      'Confira a tela, os passos, o resultado esperado e o ocorrido. Verifique conexão e permissões antes de tentar reproduzir em teste.',
      [...(impacto ? [impacto] : []), ...sinais.slice(-3)]);
  }
  if (acesso) return resultado('acesso', 'normal', 'Possível dificuldade de acesso ou permissão.',
    'Confira o perfil e a mensagem da tela. Não solicite senhas.', [acesso]);
  if (pendente) return resultado('inconclusivo', 'normal',
    'A conversa contém uma dúvida sem orientação cadastrada.', 'Identifique o que a pessoa tentou fazer e o que ocorreu.', [pendente]);
  return resultado('duvida', 'baixa', 'Nenhum sinal claro de falha nas mensagens da pessoa.',
    'Confira se a orientação resolveu a dúvida.', [ultima]);
}
