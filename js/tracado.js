// Seção do Traçado: ponto de luz dando a volta em Interlagos no mini-mapa, com velocidade e pedal
// calculados pela curvatura da pista (freia antes da curva, acelera na saída). Volta = recorde GT3 1:30.948.
// O vídeo de replays e a volta só rodam com a seção na tela.
(function () {
  var sec = document.querySelector('[data-tracado]');
  if (!sec) return;
  var video = sec.querySelector('video');
  var path = sec.querySelector('.tracado_base');
  var rastro = sec.querySelector('.tracado_rastro');
  var ponto = sec.querySelector('.tracado_ponto');
  var tempo = sec.querySelector('.tracado_tempo');
  var pedal = sec.querySelector('.tracado_pedal');
  var reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // sem o mini-mapa (o vídeo agora é o próprio site): só toca e pausa o vídeo conforme a seção aparece
  if (!path) {
    if (video) new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { video.preload = 'auto'; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else video.pause();
    }, { threshold: 0.15 }).observe(sec);
    return;
  }
  var VOLTA = 90.948, N = 600;

  // amostra a pista, mede a curvatura e monta o perfil de velocidade (limite de curva + freada/aceleração)
  var L = path.getTotalLength(), P = [], k = [], v = [], est = [];
  for (var i = 0; i < N; i++) P.push(path.getPointAtLength(L * i / N));
  for (i = 0; i < N; i++) {
    var a = P[(i - 4 + N) % N], b = P[i], c = P[(i + 4) % N];
    var a1 = Math.atan2(b.y - a.y, b.x - a.x), a2 = Math.atan2(c.y - b.y, c.x - b.x);
    var d = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1)));
    k.push(d / (Math.hypot(c.x - a.x, c.y - a.y) || 1));
  }
  for (i = 0; i < N; i++) v.push(Math.min(1, Math.sqrt(0.0016 / Math.max(k[i], 1e-5))));
  var ds = L / N;
  for (var r = 0; r < 2; r++) {
    for (i = 0; i < N; i++) { var j = (i + 1) % N; v[j] = Math.min(v[j], Math.sqrt(v[i] * v[i] + 0.0075 * ds)); } // acelera
    for (i = N - 1; i >= 0; i--) { j = (i + 1) % N; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 0.016 * ds)); } // freia
  }
  for (i = 0; i < N; i++) {
    var dv = v[(i + 3) % N] - v[i];
    est.push(dv < -0.004 ? 'freio' : (v[i] < 0.72 && dv < 0.004 ? 'curva' : 'acel'));
  }
  // tempo de cada trecho, escalado para a volta dar o recorde
  var t = [0], soma = 0;
  for (i = 0; i < N; i++) { soma += 1 / Math.max(v[i], 0.1); t.push(soma); }
  for (i = 0; i <= N; i++) t[i] = t[i] / soma * VOLTA;
  var NOME = { freio: 'FREIA', curva: 'CURVA', acel: 'ACELERA' };

  function fmt(s) {
    var m = Math.floor(s / 60), x = s - m * 60;
    return m + ':' + (x < 10 ? '0' : '') + x.toFixed(3);
  }
  var t0 = null, idx = 0, raf = 0, ultimo = '';
  function quadro(agora) {
    raf = requestAnimationFrame(quadro);
    if (t0 === null) t0 = agora;
    var s = ((agora - t0) / 1000) % VOLTA;
    while (idx < N - 1 && t[idx + 1] < s) idx++;
    while (idx > 0 && t[idx] > s) idx--;
    var f = (s - t[idx]) / (t[idx + 1] - t[idx] || 1);
    var p = P[idx], q = P[(idx + 1) % N];
    var x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f;
    ponto.setAttribute('cx', x.toFixed(2)); ponto.setAttribute('cy', y.toFixed(2));
    var pos = (idx + f) / N * 1000;
    rastro.style.strokeDashoffset = (70 - pos).toFixed(1); // cauda curta atrás do ponto
    tempo.textContent = fmt(s);
    if (est[idx] !== ultimo) { ultimo = est[idx]; pedal.dataset.pedal = ultimo; pedal.textContent = NOME[ultimo]; }
  }

  function ligar() {
    if (video) { video.preload = 'auto'; var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
    if (!reduzido && !raf) { t0 = null; raf = requestAnimationFrame(quadro); }
  }
  function desligar() {
    if (video) video.pause();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  if (reduzido) { ponto.setAttribute('cx', P[0].x); ponto.setAttribute('cy', P[0].y); }
  new IntersectionObserver(function (en) { en[0].isIntersecting ? ligar() : desligar(); }, { threshold: 0.15 }).observe(sec);
})();
