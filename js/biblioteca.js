/* Biblioteca de projetos: o "Projetos" do menu abre uma tela própria em vez de rolar até a seção.
   Cortina laranja sobe, o fundo escuro entra e os cartões sobem numa grade de 3 colunas (no jeito dos cases da proof).
   Os projetos saem da própria seção #works (mais Becca e Traçado), então não há lista duplicada. */
(function () {
  if (!window.gsap) return;
  var works = document.getElementById('works');
  if (!works) return;

  // ---------- projetos ----------
  var itens = [];
  works.querySelectorAll('.works-item').forEach(function (w) {
    var img = w.querySelector('img');
    var nome = w.querySelector('.project_name');
    var desc = w.querySelector('.project_desc');
    var link = w.querySelector('a[href]');
    if (!img || !nome) return;
    itens.push({
      nome: nome.textContent.replace(/\s+/g, ' ').trim(),
      desc: desc ? desc.textContent.replace(/\s+/g, ' ').trim() : '',
      img: img.getAttribute('src'),
      href: link ? link.getAttribute('href') : ''
    });
  });
  var extras = [
    { nome: 'Traçado', desc: 'Telemetria das voltas da IA no Assetto Corsa: 10 pistas em 3D com onde frear, soltar e acelerar.',
      img: 'images/projects/tracado.jpg', href: '#tracado' },
    { nome: 'Becca', desc: 'IA de voz no desktop com avatar 3D, memória do que eu conto e automação do PC por comando de voz.',
      img: 'img/tema/ia-becca-3.webp', href: '#ia' }
  ];
  // os pessoais entram logo depois do primeiro projeto, para a biblioteca não abrir só com sites
  itens.splice(1, 0, extras[0], extras[1]);

  // tipo curto (direita do nome) e enquadramento: print de tela entra inteiro como janela sobre a cor
  // da borda dele; foto/arte (Traçado, Becca) preenche o quadro
  var FICHA = {
    'Velox CRM': ['CRM para concessionárias', '#23262d'],
    'Traçado': ['Telemetria de sim racing', 'cheia', '50% 60%'],
    'Becca': ['IA de voz no desktop', 'cheia', '50% 35%'],
    'Beauty Exp': ['Sistema para clínicas', '#e7e6e2'],
    'Sigma CRM': ['CRM de leads', '#e9eaea'],
    'easynow': ['App de desktop', '#161616'],
    'Mini Chat IA': ['Chat com IA local', '#0d151c'],
    'API de Notificações': ['API orientada a eventos', '#161616'],
    'Freplan': ['Site e catálogo', '#1e1a17'],
    'Tecnoglass': ['Site institucional', '#1f2a57'],
    'Dialogi': ['Site de plataforma', '#10273b'],
    'SigmaCX': ['Site institucional', '#c4cfd0']
  };

  // ---------- tela ----------
  var tela = document.createElement('div');
  tela.className = 'biblio';
  tela.hidden = true;
  tela.setAttribute('role', 'dialog');
  tela.setAttribute('aria-modal', 'true');
  tela.setAttribute('aria-label', 'Projetos');
  var cartoes = itens.map(function (p, i) {
    var externo = /^https?:/.test(p.href);
    var tag = p.href ? 'a' : 'div';
    var attrs = p.href ? ' href="' + p.href + '"' + (externo ? ' target="_blank" rel="noopener"' : '') : '';
    var seta = p.href ? '<i aria-hidden="true">' + (externo ? '↗' : '→') + '</i>' : '';
    var f = FICHA[p.nome] || ['', '#161616'];
    var cheia = f[1] === 'cheia';
    var quadro = cheia ? '' : ' style="background:' + f[1] + '"';
    var pos = cheia && f[2] ? ' style="object-position:' + f[2] + '"' : '';
    return '<li class="biblio_item">' +
      '<' + tag + ' class="biblio_cartao"' + attrs + '>' +
      '<span class="biblio_img' + (cheia ? ' biblio_img--cheia' : '') + '"' + quadro + '><img src="' + p.img + '" alt=""' + pos + ' loading="lazy" /></span>' +
      '<span class="biblio_txt"><b>' + p.nome + seta + '</b><em>' + f[0] + '</em></span>' +
      '<span class="biblio_desc">' + p.desc + '</span>' +
      '</' + tag + '></li>';
  }).join('');
  tela.innerHTML =
    '<div class="biblio_cortina" aria-hidden="true"></div>' +
    '<div class="biblio_fundo">' +
      '<div class="biblio_topo">' +
        '<h2 class="biblio_titulo"><span>Projetos</span><small>' + String(itens.length).padStart(2, '0') + ' trabalhos</small></h2>' +
        '<button type="button" class="biblio_fechar" aria-label="Fechar projetos">Fechar <span aria-hidden="true">✕</span></button>' +
      '</div>' +
      '<ul class="biblio_grade">' + cartoes + '</ul>' +
    '</div>';
  document.body.appendChild(tela);

  var cortina = tela.querySelector('.biblio_cortina');
  var fundo = tela.querySelector('.biblio_fundo');
  var titulo = tela.querySelector('.biblio_titulo span');
  var fechar = tela.querySelector('.biblio_fechar');
  var lis = tela.querySelectorAll('.biblio_item');
  var EASE = 'expo.inOut';
  var tl = gsap.timeline();
  var aberto = false;
  var voltarPara = null;

  function rolagem(liga) {
    var l = typeof lenis !== 'undefined' ? lenis : null;
    if (l && l.start) liga ? l.start() : l.stop();
    document.documentElement.style.overflow = liga ? '' : 'hidden';
  }

  function abre() {
    if (aberto) return;
    aberto = true;
    voltarPara = document.activeElement;
    tela.hidden = false;
    fundo.scrollTop = 0;
    rolagem(false);
    tl.clear()
      .fromTo(cortina, { yPercent: 100 }, { yPercent: 0, duration: .55, ease: EASE })
      .fromTo(fundo, { yPercent: 100 }, { yPercent: 0, duration: .7, ease: EASE }, '-=.25')
      .set(cortina, { yPercent: -100 })
      .fromTo(titulo, { yPercent: 110 }, { yPercent: 0, duration: .7, ease: 'expo.out' }, '-=.25')
      .fromTo(fechar, { autoAlpha: 0 }, { autoAlpha: 1, duration: .4 }, '<')
      .fromTo(lis, { y: 120, autoAlpha: 0 },
        { y: 0, rotate: 0, autoAlpha: 1, duration: .9, ease: 'expo.out', stagger: .05, clearProps: 'transform' }, '<+=.05')
      .add(function () { fechar.focus({ preventScroll: true }); });
  }

  function fecha(depois) {
    if (!aberto) return;
    aberto = false;
    tl.clear()
      .to(lis, { y: 60, autoAlpha: 0, duration: .3, ease: 'power2.in', stagger: .015 })
      .to(fundo, { yPercent: -100, duration: .6, ease: EASE }, '-=.1')
      .add(function () {
        tela.hidden = true;
        gsap.set([fundo, lis], { clearProps: 'all' });
        rolagem(true);
        if (depois) depois();
        else if (voltarPara && voltarPara.focus) voltarPara.focus({ preventScroll: true });
      });
  }

  function irPara(hash) {
    var alvo = document.querySelector(hash);
    if (!alvo) return;
    var l = typeof lenis !== 'undefined' ? lenis : null;
    requestAnimationFrame(function () {
      var y = alvo.getBoundingClientRect().top + window.scrollY;
      if (l && l.scrollTo) l.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
    });
  }

  // o Lenis escuta a rodinha na janela inteira; parando aqui, a lista rola sozinha por dentro
  ['wheel', 'touchmove'].forEach(function (ev) {
    fundo.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
  });

  fechar.addEventListener('click', function () { fecha(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) fecha(); });
  // cartão que leva a uma seção da página: fecha a biblioteca e rola até lá
  tela.querySelectorAll('a.biblio_cartao[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var h = a.getAttribute('href');
      fecha(function () { irPara(h); });
    });
  });

  // todo link "Projetos" (menu do topo, menu do celular, rodapé) abre a biblioteca
  document.querySelectorAll('a[href="#works"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var noMenu = a.closest('[data-menu]');
      // no celular o menu lateral fecha primeiro (o menu.js cuida disso); a biblioteca entra logo atrás
      setTimeout(abre, noMenu ? 450 : 0);
    });
  });
})();
