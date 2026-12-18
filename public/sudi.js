/*!
 * Sudi — balãozinho de suporte online.
 * Para colocar em qualquer página (inclusive no sistema de gestão), basta 1 linha:
 *   <script src="http://localhost:3000/sudi.js" data-api="http://localhost:3000" defer></script>
 * Usa Shadow DOM, então o CSS do sistema não interfere no balão e vice-versa.
 */
(function () {
  if (window.__sudiCarregado) return;
  window.__sudiCarregado = true;

  var script = document.currentScript;
  var API = (script && script.getAttribute('data-api')) || (script ? new URL(script.src).origin : '');
  var COR = (script && script.getAttribute('data-cor')) || '#1f6feb';
  var inicial = script && script.getAttribute('data-sistema-inicial');
  var bloqueio = script && script.getAttribute('data-bloqueio');
  var NOME = 'Sudi';

  var host = document.createElement('div');
  host.id = 'sudi-widget';
  var root = host.attachShadow({ mode: 'open' });

  root.innerHTML =
    '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.bolha{position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:50%;border:none;cursor:pointer;' +
    'background:' + COR + ';color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;z-index:2147483646;transition:transform .2s}' +
    '.bolha:hover{transform:scale(1.07)}' +
    '.bolha svg{width:34px;height:34px}' +
    '.aviso{position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#e5484d;border:2px solid #fff}' +
    '.convite{position:fixed;right:90px;bottom:34px;background:#fff;color:#222;padding:10px 14px;border-radius:14px 14px 2px 14px;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.18);font-size:14px;z-index:2147483646;max-width:220px;cursor:pointer}' +
    '.janela{position:fixed;right:20px;bottom:92px;width:360px;max-width:calc(100vw - 40px);height:520px;max-height:calc(100vh - 120px);' +
    'background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;z-index:2147483647}' +
    '.janela.aberta{display:flex}' +
    '.topo{background:' + COR + ';color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}' +
    '.topo .av{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center}' +
    '.topo .av svg{width:24px;height:24px}' +
    '.topo b{display:block;font-size:15px}.topo small{font-size:12px;opacity:.85}' +
    '.topo button{margin-left:auto;background:none;border:none;color:#fff;font-size:22px;cursor:pointer;line-height:1}' +
    '[hidden]{display:none!important}' +
    '.sistemas{display:grid;gap:6px}' +
    '.sistemas button,.trocar{font:inherit;font-size:14px;cursor:pointer;background:white;border:1px solid #d3deeb;color:#1f3858;border-radius:10px;min-height:42px;padding:8px 12px;text-align:left}' +
    '.sistemas button:after{content:"›";float:right;color:' + COR + ';font-weight:bold}' +
    '.sistemas button:hover,.trocar:hover{background:#edf5ff;border-color:' + COR + '}' +
    '.selecao{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 12px;font-size:13px;color:#1f3858}' +
    '.trocar{font-size:13px;min-height:36px;padding:6px 10px;color:' + COR + '}' +
    '.msgs{flex:1;overflow-y:auto;padding:14px;background:#f5f7fb;display:flex;flex-direction:column;gap:8px}' +
    '.m{max-width:85%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-wrap:break-word;color:#1c1c1c}' +
    '.m.bot{background:#fff;align-self:flex-start;border-bottom-left-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.08)}' +
    '.m.eu{background:' + COR + ';color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
    '.m a{color:' + COR + '}' +
    '.rel{font-size:12px;color:#555;margin-top:6px}' +
    '.chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}' +
    '.chip{background:#fff;border:1px solid ' + COR + ';color:' + COR + ';border-radius:14px;padding:5px 10px;font-size:13px;cursor:pointer}' +
    '.chip:hover{background:' + COR + ';color:#fff}' +
    '.dig{align-self:flex-start;font-size:13px;color:#888;font-style:italic}' +
    'form{display:flex;border-top:1px solid #e5e7eb;padding:8px;gap:6px;background:#fff}' +
    'input{flex:1;min-width:0;border:1px solid #d0d7de;border-radius:20px;padding:9px 14px;font-size:14px;outline:none;color:#111}' +
    'input:focus{border-color:' + COR + '}' +
    'form button{background:' + COR + ';color:#fff;border:none;border-radius:50%;width:38px;height:38px;cursor:pointer;font-size:16px}' +
    '.rodape{font-size:11px;color:#999;text-align:center;padding:0 0 6px;background:#fff}' +
    '</style>' +
    '<div class="convite" hidden>Olá! Sou o ' + NOME + ' 🤖 Precisa de ajuda?</div>' +
    '<div class="janela" role="dialog" aria-label="Chat de suporte ' + NOME + '">' +
    '  <div class="topo"><div class="av">' + robo() + '</div><div><b>' + NOME + '</b><small>Assistente de suporte • online</small></div>' +
    '  <button class="fechar" aria-label="Fechar">×</button></div>' +
    '  <div class="selecao" hidden><b></b><button type="button" class="trocar">Trocar sistema</button></div>' +
    '  <div class="msgs" aria-live="polite"></div>' +
    '  <form hidden><input placeholder="Digite sua dúvida..." maxlength="500" aria-label="Mensagem"/><button aria-label="Enviar">➤</button></form>' +
    '  <div class="rodape">Sudi • versão de teste</div>' +
    '</div>' +
    '<button class="bolha" aria-label="Abrir suporte">' + robo() + '<span class="aviso"></span></button>';

  var $ = function (s) { return root.querySelector(s); };
  var bolha = $('.bolha'), janela = $('.janela'), msgs = $('.msgs'), form = $('form'), input = $('input'), convite = $('.convite');
  var iniciou = false;
  var selecao = $('.selecao'), sistema = null;
  var conversa = null; // Chave temporária, restrita a esta conversa e sistema.

  var timerConvite;
  // A classe controla apenas a interface. O servidor do sistema valida o login.
  function sincronizarLogin() {
    if (bloqueio && document.body.classList.contains(bloqueio)) {
      clearTimeout(timerConvite);
      host.remove();
      fechar();
      iniciou = false;
      limparConversa();
    } else if (!host.isConnected) {
      document.body.appendChild(host);
      convite.hidden = true;
      timerConvite = setTimeout(function () { if (!iniciou) convite.hidden = false; }, 2500);
    }
  }
  if (bloqueio) {
    new MutationObserver(sincronizarLogin).observe(document.body, { attributeFilter: ['class'] });
  }
  sincronizarLogin();
  convite.onclick = abrir;
  bolha.onclick = function () { janela.classList.contains('aberta') ? fechar() : abrir(); };
  $('.fechar').onclick = fechar;
  $('.trocar').onclick = function () { escolherSistema(); };

  function abrir() {
    janela.classList.add('aberta');
    convite.hidden = true;
    var av = $('.aviso'); if (av) av.remove();
    if (!iniciou) {
      iniciou = true;
      escolherSistema(inicial);
    }
    if (!form.hidden) input.focus();
  }
  function fechar() { janela.classList.remove('aberta'); }

  function limparConversa() {
    sistema = null;
    conversa = null;
    input.value = '';
    input.disabled = false;
    $('.selecao b').textContent = '';
    form.hidden = selecao.hidden = true;
    $('.rodape').textContent = 'Sudi • versão de teste';
    msgs.replaceChildren();
  }

  function selecionar(opcao) {
    sistema = opcao;
    msgs.replaceChildren();
    $('.selecao b').textContent = sistema.nome;
    selecao.hidden = false;
    enviar('', true);
  }

  async function escolherSistema(preferido) {
    limparConversa();
    var saudacao = 'Oi! Eu sou o **Sudi**. 👋\nQual sistema você está usando?';
    if (!preferido) addBot({ texto: saudacao });
    var lista = document.createElement('div');
    lista.className = 'sistemas';
    msgs.appendChild(lista);
    try {
      var res = await fetch(API + '/api/sistemas');
      if (!res.ok) throw new Error();
      var opcoes = await res.json();
      if (!lista.isConnected) return;
      if (preferido) {
        var opcaoInicial = opcoes.find(function (opcao) { return opcao.id === preferido; });
        if (opcaoInicial) return selecionar(opcaoInicial);
        addBot({ texto: saudacao });
        msgs.appendChild(lista);
      }
      opcoes.forEach(function (opcao) {
        var botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = opcao.nome;
        botao.setAttribute('aria-label', opcao.nome);
        botao.onclick = function () { selecionar(opcao); };
        lista.appendChild(botao);
      });
    } catch (err) {
      if (!lista.isConnected) return;
      var repetir = document.createElement('button');
      repetir.textContent = 'Não consegui carregar. Tentar novamente';
      repetir.onclick = function () { escolherSistema(preferido); };
      lista.appendChild(repetir);
    }
    if (lista.firstChild) lista.firstChild.focus({ preventScroll: true });
  }

  form.onsubmit = function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t || form.hidden || input.disabled) return;
    input.value = '';
    enviar(t);
  };

  function enviar(texto, inicio) {
    var atual = sistema;
    if (!inicio) {
      input.disabled = true;
      // some com as sugestões antigas para não poluir a conversa
      Array.prototype.forEach.call(root.querySelectorAll('.chips.sug'), function (el) { el.remove(); });
      addMsg('eu', esc(texto));
    }
    var dig = document.createElement('div');
    dig.className = 'dig'; dig.textContent = NOME + ' está digitando...';
    msgs.appendChild(dig); rolar();

    fetch(API + '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sistema: atual.id, mensagem: texto, inicio: !!inicio, conversa: conversa }),
    })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(function (r) {
        if (atual !== sistema) return; // A resposta pertence à conversa anterior.
        dig.remove();
        if (inicio) {
          form.hidden = false;
          $('.rodape').textContent = 'Conversa registrada para suporte. Não envie senhas ou documentos.';
          addBot(r.humano ? r : { texto: 'Como posso ajudar? Escolha um assunto ou escreva sua dúvida.', sugestoes: r.sugestoes });
          if (r.humano) $('.trocar').focus();
          return;
        }
        conversa = r.conversa;
        input.disabled = false;
        addBot(r, r.perguntaContato);
      })
      .catch(function (err) {
        if (atual !== sistema) return;
        input.disabled = false;
        if (err.message === '409') {
          conversa = null;
          dig.remove();
          addBot({ texto: 'A conversa expirou. Envie sua dúvida novamente para começar outra.' });
          return;
        }
        dig.remove();
        addBot({ texto: 'Ops, não consegui me conectar ao servidor de suporte. Tente novamente em instantes.' });
      });
  }

  function addBot(r, pergunta) {
    var html = fmt(r.texto || '');
    if (r.link) html += '\n<a href="' + escAttr(r.link) + '" target="_blank" rel="noopener">Abrir tela ↗</a>';
    if (r.relacionados && r.relacionados.length) {
      html += '<div class="rel">Veja também: ' + r.relacionados.map(function (x) {
        return x.link ? '<a href="' + escAttr(x.link) + '" target="_blank" rel="noopener">' + esc(x.titulo) + '</a>' : esc(x.titulo);
      }).join(' · ') + '</div>';
    }
    addMsg('bot', html);
    if (r.humano && r.atendimento) addAtendimento(r.atendimento, pergunta);
    if (r.sugestoes && r.sugestoes.length) addChips(r.sugestoes);
  }

  // Botões "falar com atendente": WhatsApp e/ou e-mail, já com a dúvida escrita.
  function addAtendimento(a, pergunta) {
    var resumo = 'Olá! Vim pelo Sudi. Sistema: ' + sistema.nome + '.' + (pergunta ? ' Minha dúvida: ' + pergunta : '');
    var box = document.createElement('div');
    box.className = 'chips';
    var algum = false;
    var num = String(a.whatsapp || '').replace(/\D/g, '');
    if (num) {
      var telefone = num.replace(/^55(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
      box.appendChild(botaoLink('💬 Chamar no WhatsApp ' + telefone, 'https://wa.me/' + num + '?text=' + encodeURIComponent(resumo)));
      algum = true;
    }
    if (a.email && /^[^@\s]+@[^@\s]+$/.test(a.email)) {
      box.appendChild(botaoLink('✉️ E-mail', 'mailto:' + a.email + '?subject=' + encodeURIComponent('Suporte - sistema de gestão') + '&body=' + encodeURIComponent(resumo)));
      algum = true;
    }
    if (!algum) {
      addMsg('bot', esc('O contato do atendimento ainda não foi configurado (versão de teste).'));
      return;
    }
    msgs.appendChild(box);
    if (a.horario) addMsg('bot', '<small>Horário de atendimento: ' + esc(a.horario) + '</small>');
    rolar();
  }
  function botaoLink(texto, href) {
    var l = document.createElement('a');
    l.className = 'chip'; l.textContent = texto; l.href = href;
    l.target = '_blank'; l.rel = 'noopener';
    l.style.textDecoration = 'none';
    return l;
  }

  function addChips(lista) {
    var box = document.createElement('div');
    box.className = 'chips sug';
    lista.forEach(function (s) {
      var b = document.createElement('button');
      b.className = 'chip'; b.type = 'button'; b.textContent = s;
      b.onclick = function () { box.remove(); enviar(s); };
      box.appendChild(b);
    });
    msgs.appendChild(box); rolar();
  }

  function addMsg(quem, html) {
    var d = document.createElement('div');
    d.className = 'm ' + quem;
    d.innerHTML = html;
    msgs.appendChild(d); rolar();
  }
  function rolar() { msgs.scrollTop = msgs.scrollHeight; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function escAttr(s) { var u = String(s); return /^(https?:|\/)/i.test(u) ? esc(u) : '#'; }
  // formatação mínima: **negrito** e quebras de linha (todo o resto é escapado)
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }

  function robo() {
    return '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
      '<line x1="32" y1="6" x2="32" y2="14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="32" cy="6" r="3.5" fill="currentColor"/>' +
      '<rect x="12" y="14" width="40" height="32" rx="10" stroke="currentColor" stroke-width="3.5"/>' +
      '<circle cx="24" cy="29" r="4" fill="currentColor"/><circle cx="40" cy="29" r="4" fill="currentColor"/>' +
      '<path d="M25 38c4 3 10 3 14 0" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="6" y="24" width="6" height="12" rx="3" fill="currentColor"/><rect x="52" y="24" width="6" height="12" rx="3" fill="currentColor"/>' +
      '<path d="M22 46v6M42 46v6" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>';
  }
})();
