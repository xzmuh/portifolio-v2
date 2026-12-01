/* Maison Clinics (projeto em destaque): mesma construção da Beauty, com imagens no lugar do vídeo.
   Cada parte fica 5 s na tela; a régua do capítulo enche, a imagem troca em fusão e a barra de baixo
   anda. Clicar num capítulo pula para ele. Só roda com a seção na tela. */
(function () {
  var sec = document.querySelector('[data-maison]');
  if (!sec) return;
  var botoes = sec.querySelectorAll('[data-m]');
  var imgs = sec.querySelectorAll('.maison_tela img');
  var barra = sec.querySelector('.beauty_barra i');
  var calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DUR = 5000, N = botoes.length;
  var atual = 0, inicio = 0, raf = null, naTela = false;

  function mostra(k) {
    botoes[atual].classList.remove('ativo');
    botoes[atual].style.setProperty('--p', 0);
    imgs[atual].classList.remove('ativa');
    atual = k;
    botoes[k].classList.add('ativo');
    imgs[k].classList.add('ativa');
    // a próxima já começa a carregar
    var prox = imgs[(k + 1) % N];
    if (prox.loading === 'lazy') prox.loading = 'eager';
  }

  function quadro(agora) {
    if (!inicio) inicio = agora;
    var p = (agora - inicio) / DUR;
    if (p >= 1) { inicio = agora; p = 0; mostra((atual + 1) % N); }
    botoes[atual].style.setProperty('--p', p);
    barra.style.transform = 'scaleX(' + (atual + p) / N + ')';
    raf = requestAnimationFrame(quadro);
  }

  function toca() { if (!calma && !raf) { inicio = 0; raf = requestAnimationFrame(quadro); } }
  function para() { cancelAnimationFrame(raf); raf = null; }

  Array.prototype.forEach.call(botoes, function (b, k) {
    b.addEventListener('click', function () { mostra(k); inicio = 0; calma = false; para(); toca(); });
  });
  mostra(0);

  new IntersectionObserver(function (e) {
    naTela = e[0].isIntersecting;
    if (naTela) toca(); else para();
  }, { threshold: .35 }).observe(sec.querySelector('.maison_tela'));
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) para(); else if (naTela) toca();
  });
})();
