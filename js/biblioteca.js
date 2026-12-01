/* Biblioteca de projetos: o "Projetos" do menu abre uma tela própria em vez de rolar até a seção.
   Cortina laranja sobe, o fundo escuro entra e os cartões caem tortos numa grade de 3 colunas.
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
      nome: nome.textContent.trim(),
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

  var GIROS = [-3.2, 2.1, -1.4, 2.8, -2.4, 1.2, -1.8, 3, -2.6, 1.6, -3, 2.2];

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
    return '<li class="biblio_item" style="--r:' + GIROS[i % GIROS.length] + 'deg">' +
      '<' + tag + ' class="biblio_cartao"' + attrs + '>' +
      '<span class="biblio_n">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<span class="biblio_img"><img src="' + p.img + '" alt="" loading="lazy" /></span>' +
      '<span class="biblio_txt"><b>' + p.nome + seta + '</b><span>' + p.desc + '</span></span>' +
      '</' + tag + '></li>';
  }).join('');
  tela.innerHTML =
    '<div class="biblio_cortina" aria-hidden="true"></div>' +
    '<div class="biblio_fundo">' +
      '<div class="biblio_topo">' +
        '<h2 class="biblio_titulo">Projetos<sup>' + itens.length + '</sup></h2>' +
        '<button type="button" class="biblio_fechar" aria-label="Fechar projetos">Fechar <span aria-hidden="true">✕</span></button>' +
      '</div>' +
      '<ul class="biblio_grade">' + cartoes + '</ul>' +
    '</div>';
  document.body.appendChild(tela);

  var cortina = tela.querySelector('.biblio_cortina');
  var fundo = tela.querySelector('.biblio_fundo');
  var titulo = tela.querySelector('.biblio_titulo');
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
      .fromTo(lis, { y: 140, rotate: function (i) { return GIROS[i % GIROS.length] * 4; }, autoAlpha: 0 },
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
