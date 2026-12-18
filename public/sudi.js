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
  var NOME = 'Sudi';

  var host = document.createElement('div');
  host.id = 'sudi-widget';
  document.body.appendChild(host);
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
    'input{flex:1;border:1px solid #d0d7de;border-radius:20px;padding:9px 14px;font-size:14px;outline:none;color:#111}' +
    'input:focus{border-color:' + COR + '}' +
    'form button{background:' + COR + ';color:#fff;border:none;border-radius:50%;width:38px;height:38px;cursor:pointer;font-size:16px}' +
    '.rodape{font-size:11px;color:#999;text-align:center;padding:0 0 6px;background:#fff}' +
    '</style>' +
    '<div class="convite" hidden>Olá! Sou o ' + NOME + ' 🤖 Precisa de ajuda?</div>' +
    '<div class="janela" role="dialog" aria-label="Chat de suporte ' + NOME + '">' +
    '  <div class="topo"><div class="av">' + robo() + '</div><div><b>' + NOME + '</b><small>Assistente de suporte • online</small></div>' +
    '  <button class="fechar" aria-label="Fechar">×</button></div>' +
    '  <div class="msgs" aria-live="polite"></div>' +
    '  <form><input placeholder="Digite sua dúvida..." maxlength="500" aria-label="Mensagem"/><button aria-label="Enviar">➤</button></form>' +
    '  <div class="rodape">Sudi • versão de teste</div>' +
    '</div>' +
    '<button class="bolha" aria-label="Abrir suporte">' + robo() + '<span class="aviso"></span></button>';

  var $ = function (s) { return root.querySelector(s); };
  var bolha = $('.bolha'), janela = $('.janela'), msgs = $('.msgs'), form = $('form'), input = $('input'), convite = $('.convite');
  var iniciou = false;
  var historico = []; // últimas mensagens, para a IA entender o contexto

  setTimeout(function () { if (!janela.classList.contains('aberta')) convite.hidden = false; }, 2500);
  convite.onclick = abrir;
  bolha.onclick = function () { janela.classList.contains('aberta') ? fechar() : abrir(); };
  $('.fechar').onclick = fechar;

  function abrir() {
    janela.classList.add('aberta');
    convite.hidden = true;
    var av = $('.aviso'); if (av) av.remove();
    if (!iniciou) {
      iniciou = true;
      addBot({ texto: 'Oi! Eu sou o **' + NOME + '**, o robozinho de suporte. 🤖\nComo posso te ajudar hoje?' });
      enviar('oi', true);
    }
    setTimeout(function () { input.focus(); }, 50);
  }
  function fechar() { janela.classList.remove('aberta'); }

  form.onsubmit = function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t) return;
    input.value = '';
    enviar(t);
  };

  function enviar(texto, silencioso) {
    if (!silencioso) {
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
      body: JSON.stringify({ mensagem: texto, pagina: location.pathname, historico: historico.slice(-8) }),
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        dig.remove();
        if (silencioso) { if (r.sugestoes) addChips(r.sugestoes); return; }
        historico.push({ role: 'user', content: texto }, { role: 'assistant', content: r.texto || '' });
        addBot(r, texto);
      })
      .catch(function () {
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
    var resumo = 'Olá! Vim pelo Sudi (suporte do sistema).' + (pergunta ? ' Minha dúvida: ' + pergunta : '');
    var box = document.createElement('div');
    box.className = 'chips';
    var algum = false;
    var num = String(a.whatsapp || '').replace(/\D/g, '');
    if (num) {
      box.appendChild(botaoLink('💬 WhatsApp', 'https://wa.me/' + num + '?text=' + encodeURIComponent(resumo)));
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
