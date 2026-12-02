/* Fundo da hero na placa de vídeo: a onda de pontos (data-onda) e as curvas de nível + meia-tinta
   (data-abstrato). Mesmas fórmulas dos desenhos antigos em canvas 2D (js/onda.js e js/abstrato.js),
   agora em WebGL: o processador só manda o tempo e o mouse. Onde não houver WebGL, os 2D assumem. */
(function () {
  var calma = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function programa(gl, vs, fs) {
    function sh(tipo, src) {
      var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  }

  function cena(seletor, intervalo, suav, montar) {
    var canvas = document.querySelector(seletor);
    if (!canvas) return true;
    // testa num canvas solto: pegar o contexto errado no de verdade impediria o plano B em 2D
    var teste = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!teste || !montar(teste)) return false;
    var perde = teste.getExtension('WEBGL_lose_context'); if (perde) perde.loseContext();
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    var desenha = montar(gl);
    var W = 0, H = 0, t = 0, ultimo = 0, antes = 0, raf = 0, visivel = true;
    var mouse = { x: -9999, y: -9999, f: 0, alvo: 0 };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    function pinta() { gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); desenha(W, H, t, mouse); }
    function medir() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(W)); canvas.height = Math.max(1, Math.round(H));
      pinta();
    }
    function quadro(agora) {
      raf = 0;
      if (!visivel || document.hidden) return;
      raf = requestAnimationFrame(quadro);
      if (agora - antes < intervalo) return;
      antes = agora;
      var dt = Math.min((agora - (ultimo || agora)) / 1000, .05); ultimo = agora;
      t += dt;
      mouse.f += (mouse.alvo - mouse.f) * (1 - Math.pow(1 - suav, dt * 60));
      pinta();
    }
    function ligar() { if (!raf && !calma) { ultimo = 0; raf = requestAnimationFrame(quadro); } }
    var hero = canvas.parentNode, caixa = null;
    hero.addEventListener('pointermove', function (e) {
      if (!caixa) { var r = canvas.getBoundingClientRect(); caixa = { x: r.left, y: r.top + window.scrollY }; }
      mouse.x = e.clientX - caixa.x; mouse.y = e.clientY + window.scrollY - caixa.y; mouse.alvo = 1;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { mouse.alvo = 0; });
    new IntersectionObserver(function (en) { visivel = en[0].isIntersecting; if (visivel) ligar(); }).observe(canvas);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ligar(); });
    var espera;
    window.addEventListener('resize', function () { caixa = null; clearTimeout(espera); espera = setTimeout(medir, 150); });
    medir(); ligar();
    return true;
  }

  // ---------- onda de pontos ----------
  function onda(gl) {
    var p = programa(gl,
      'precision highp float;attribute vec2 a;uniform vec2 R;uniform float t;uniform vec3 m;varying float A;varying float L;' +
      'void main(){float u=a.x,v=a.y,pr=.35+v*.65;' +
      'float h=sin(u*7.+t*.55+v*2.2)*.55+sin(u*3.1-t*.35+v*4.)*.75+cos(u*12.+v*6.-t*.8)*.18;' +
      'float x=R.x*.5+(u-.5)*R.x*(.9+pr*.9);float y=R.y*.05+pow(v,1.35)*R.y*.82-h*R.y*.2*pr;' +
      'vec2 d=vec2(x,y)-m.xy;y+=exp(-dot(d,d)/15000.)*32.*m.z;' +
      'L=.6+v*1.5;A=.12+v*.55;gl_PointSize=ceil(L)+1.;' +
      'gl_Position=vec4((vec2(x,y)+L*.5)/R*2.-1.,0.,1.);gl_Position.y*=-1.;}',
      'precision mediump float;varying float A;varying float L;void main(){float s=ceil(L)+1.;vec2 q=abs(gl_PointCoord-.5)*s;' +
      'vec2 c=clamp(L*.5+.5-q,0.,1.);float a=A*c.x*c.y;gl_FragColor=vec4(vec3(.0706)*a,a);}');
    if (!p) return null;
    var b = gl.createBuffer(), n = 0, chave = -1, loc = {};
    ['R', 't', 'm'].forEach(function (k) { loc[k] = gl.getUniformLocation(p, k); });
    return function (W, H, t, m) {
      var peq = W < 700 ? 1 : 0;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      if (peq !== chave) {
        chave = peq; var cols = peq ? 90 : 170, rows = peq ? 34 : 52, d = new Float32Array(cols * rows * 2); n = cols * rows;
        for (var j = 0, k = 0; j < rows; j++) for (var i = 0; i < cols; i++) { d[k++] = i / (cols - 1); d[k++] = j / (rows - 1); }
        gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      }
      var la = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(loc.R, W, H); gl.uniform1f(loc.t, t); gl.uniform3f(loc.m, m.x, m.y, m.f);
      gl.drawArrays(gl.POINTS, 0, n);
    };
  }

  // ---------- curvas de nível + meia-tinta ----------
  function abstrato(gl) {
    if (!gl.getExtension('OES_standard_derivatives')) return null;
    var p = programa(gl, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',
      '#extension GL_OES_standard_derivatives : enable\nprecision highp float;uniform vec2 R;uniform float t;uniform float P;uniform vec3 m;' +
      'float relevo(vec2 q){vec2 u=q/420.;return sin(u.x*1.7+t*.11)*cos(u.y*1.3-t*.07)+sin((u.x+u.y)*1.1-t*.05)*.8+cos(u.x*3.1-u.y*2.3+t*.09)*.35;}' +
      'float bolha(vec2 q,vec2 c,float r){return 1.-length(q-c)/r;}' +
      'float mancha(vec2 q){float meio=abs(q.x/R.x-.5)*2.;vec2 d=q-m.xy;float mo=exp(-dot(d,d)/15000.)*.5*m.z;' +
      'if(meio<=.45)return mo;float k=min(R.x,R.y);' +
      'float v=max(0.,max(bolha(q,vec2(R.x*(.9+sin(t*.13)*.03),R.y*(.24+cos(t*.11)*.05)),k*.2),bolha(q,vec2(R.x*(.07+cos(t*.09)*.03),R.y*(.8+sin(t*.12)*.04)),k*.16)));' +
      'vec2 b=floor(q/(P*4.));float n=sin(b.x*12.9898+b.y*78.233+floor(t*.6+(b.x+b.y)*.3)*4.1);n=n-floor(n);' +
      'v+=(n-.5)*.45;return v*clamp((meio-.45)/.25,0.,1.)+mo;}' +
      'void main(){vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float v=relevo(q);' +
      'float e=v/.6;float d=abs(fract(e+.5)-.5)/max(fwidth(e),1e-5);float l=abs(v)<2.1?clamp(1.-d,0.,1.)*.16:0.;' +
      'vec2 c=(floor(q/P)+.5)*P;float w=mancha(c);float h=0.;' +
      'if(w>.08){float r=P*.46*min(4.,ceil(w*5.))/4.;h=clamp(r-length(q-c)+.5,0.,1.)*.32;}' +
      'float a=h+l*(1.-h);gl_FragColor=vec4(vec3(.0706)*a,a);}');
    if (!p) return null;
    var b = gl.createBuffer(), la = gl.getAttribLocation(p, 'a'), loc = {};
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    ['R', 't', 'P', 'm'].forEach(function (k) { loc[k] = gl.getUniformLocation(p, k); });
    return function (W, H, t, m) {
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(loc.R, W, H); gl.uniform1f(loc.t, t); gl.uniform1f(loc.P, W < 700 ? 11 : 14); gl.uniform3f(loc.m, m.x, m.y, m.f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  function reserva(src) { var s = document.createElement('script'); s.src = src; document.body.appendChild(s); }
  if (!cena('[data-abstrato]', 38, .08, abstrato)) reserva('js/abstrato.js?v=20261201b');
  if (!cena('[data-onda]', 15, .06, onda)) reserva('js/onda.js?v=20261201b');
})();
