/* Onda de partículas do topo: uma malha de pontos em perspectiva que ondula devagar e
   cede um pouco embaixo do mouse. Canvas 2D, para quando sai da tela. */
(function () {
  var canvas = document.querySelector('[data-onda]');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, dpr = 1, cols = 0, rows = 0;
  var visivel = true, rodando = false, t = 0, ultimo = 0;
  var mouse = { x: -9999, y: -9999, forca: 0, alvo: 0 };
  var custo = 0, lento = false, pulo = 0;

  function medir() {
    var r = canvas.getBoundingClientRect();
    dpr = 1; // pontos e manchas suaves: resolução da tela basta, e pesa bem menos para a placa de vídeo
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // menos pontos em tela pequena
    cols = W < 700 ? 90 : 170;
    rows = W < 700 ? 34 : 52;
    if (calma) desenhar();
  }

  // altura da superfície em (u, v), u e v de 0 a 1:
  //   sin(u*7 + t*.55 + v*2.2)*.55 + sin(u*3.1 - t*.35 + v*4)*.75 + cos(u*12 + v*6 - t*.8)*.18
  // Cada termo é sin/cos(A + B), com A só da coluna (muda com o tempo) e B só da linha (fixo):
  // pela soma de ângulos, os senos saem de tabelas por coluna e por linha em vez de 3 por ponto.
  var C = null, L = null;
  function tabelas() {
    C = { s1: new Float32Array(cols), c1: new Float32Array(cols), s2: new Float32Array(cols), c2: new Float32Array(cols),
      s3: new Float32Array(cols), c3: new Float32Array(cols), dx: new Float32Array(cols) };
    L = { s1: new Float32Array(rows), c1: new Float32Array(rows), s2: new Float32Array(rows), c2: new Float32Array(rows),
      s3: new Float32Array(rows), c3: new Float32Array(rows) };
    for (var j = 0; j < rows; j++) {
      var v = j / (rows - 1);
      L.s1[j] = Math.sin(v * 2.2); L.c1[j] = Math.cos(v * 2.2);
      L.s2[j] = Math.sin(v * 4.0); L.c2[j] = Math.cos(v * 4.0);
      L.s3[j] = Math.sin(v * 6.0); L.c3[j] = Math.cos(v * 6.0);
    }
    for (var i = 0; i < cols; i++) C.dx[i] = i / (cols - 1) - 0.5;
  }

  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    if (!C || C.dx.length !== cols || L.s1.length !== rows) tabelas();
    for (var i = 0; i < cols; i++) {
      var u = i / (cols - 1);
      var a1 = u * 7.0 + t * 0.55, a2 = u * 3.1 - t * 0.35, a3 = u * 12.0 - t * 0.8;
      C.s1[i] = Math.sin(a1); C.c1[i] = Math.cos(a1);
      C.s2[i] = Math.sin(a2); C.c2[i] = Math.cos(a2);
      C.s3[i] = Math.sin(a3); C.c3[i] = Math.cos(a3);
    }
    var horizonte = H * 0.05;
    var amp = H * 0.2;
    var comMouse = mouse.forca > 0.01;
    for (var j = 0; j < rows; j++) {
      var v = j / (rows - 1);              // 0 = fundo, 1 = frente
      var prof = 0.35 + v * 0.65;          // perspectiva: o fundo encolhe
      var yBase = horizonte + Math.pow(v, 1.35) * (H * 0.82);
      var tam = 0.6 + v * 1.5;
      var alfa = 0.12 + v * 0.55;
      var larg = W * (0.9 + prof * 0.9), escala = amp * prof;
      var ls1 = L.s1[j], lc1 = L.c1[j], ls2 = L.s2[j], lc2 = L.c2[j], ls3 = L.s3[j], lc3 = L.c3[j];
      ctx.fillStyle = 'rgba(18,18,18,' + alfa.toFixed(3) + ')';
      ctx.beginPath(); // a linha inteira de pontos vira um caminho só e um fill só
      for (var k = 0; k < cols; k++) {
        var x = W / 2 + C.dx[k] * larg;
        if (x < -10 || x > W + 10) continue;
        var h = (C.s1[k] * lc1 + C.c1[k] * ls1) * 0.55 +
          (C.s2[k] * lc2 + C.c2[k] * ls2) * 0.75 +
          (C.c3[k] * lc3 - C.s3[k] * ls3) * 0.18;
        var y = yBase - h * escala;
        if (comMouse) {
          var ddx = x - mouse.x, ddy = y - mouse.y;
          y += Math.exp(-(ddx * ddx + ddy * ddy) / 15000) * 32 * mouse.forca;
        }
        ctx.rect(x, y, tam, tam);
      }
      ctx.fill();
    }
  }

  function quadro(agora) {
    if (!visivel) { rodando = false; return; }
    var dt = Math.min((agora - (ultimo || agora)) / 1000, 0.05);
    ultimo = agora;
    t += dt;
    mouse.forca += (mouse.alvo - mouse.forca) * 0.06;
    // máquina lenta: se desenhar está custando caro, redesenha um quadro sim, um não (a onda é lenta,
    // não dá para ver a diferença, e o resto da página para de engasgar). Máquina rápida fica em 60.
    // a onda é lenta: 30 quadros por segundo bastam (15 se a máquina estiver sofrendo)
    pulo = (pulo + 1) % (lento ? 4 : 2);
    if (pulo === 0) {
      var c0 = performance.now();
      desenhar();
      custo = custo * 0.9 + (performance.now() - c0) * 0.1;
      lento = custo > 5;
    }
    requestAnimationFrame(quadro);
  }

  function ligar() {
    if (rodando || calma) return;
    rodando = true; ultimo = 0;
    requestAnimationFrame(quadro);
  }

  var hero = canvas.parentNode;
  hero.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.alvo = 1;
  });
  hero.addEventListener('pointerleave', function () { mouse.alvo = 0; });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      visivel = entradas[0].isIntersecting;
      if (visivel) ligar();
    }).observe(canvas);
  }

  var espera;
  window.addEventListener('resize', function () {
    clearTimeout(espera);
    espera = setTimeout(medir, 150);
  });

  medir();
  if (calma) desenhar(); else ligar();
})();
