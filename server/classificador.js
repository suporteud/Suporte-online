// Vizinho mais próximo por sistema. Cada exemplo recebe o rótulo do seu item de FAQ.
// Os termos raros pesam mais. Trigramas ajudam com flexões e erros de digitação.
export function treinar(itens, tokens) {
  function atributos(texto) {
    const termos = new Set(tokens(texto));
    const vetor = new Map();
    for (const t of termos) {
      vetor.set(t, 1);
      if (t.length < 4) continue;
      for (let i = 0; i <= t.length - 3; i++) vetor.set('#' + t.slice(i, i + 3), 0.5);
    }
    return vetor;
  }

  const frequencia = new Map();
  const amostras = itens.map(item => {
    const vetores = [item.pergunta, ...(item.exemplos || [])].map(atributos);
    const presentes = new Set(vetores.flatMap(v => [...v.keys()]));
    for (const t of presentes) frequencia.set(t, (frequencia.get(t) || 0) + 1);
    return vetores;
  });

  function normalizar(vetor) {
    let soma = 0;
    for (const [t, peso] of vetor) {
      const idf = 1 + Math.log((1 + itens.length) / (1 + (frequencia.get(t) || 0)));
      vetor.set(t, peso * idf);
      soma += (peso * idf) ** 2;
    }
    const norma = Math.sqrt(soma);
    for (const [t, peso] of vetor) vetor.set(t, peso / norma);
    return vetor;
  }

  for (const vetores of amostras) vetores.forEach(normalizar);
  return function classificar(pergunta) {
    const entrada = normalizar(atributos(pergunta));
    return amostras.map(vetores => {
      let melhor = 0;
      for (const vetor of vetores) {
        let similaridade = 0;
        for (const [t, peso] of vetor) similaridade += peso * (entrada.get(t) || 0);
        melhor = Math.max(melhor, similaridade);
      }
      return melhor;
    });
  };
}
