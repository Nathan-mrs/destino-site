/* =========================================================
   UNMASK — passa o mouse e revela a camada B (rosto)
   WebGL com borda brilhante; cai para Canvas 2D se precisar.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- placeholders (enquanto você não coloca as imagens) ---------- */
  function placeholder(kind, w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    // silhueta genérica de busto (cabeça + ombros)
    x.beginPath();
    x.ellipse(w * .5, h * .36, w * .1, h * .17, 0, 0, Math.PI * 2);
    x.moveTo(w * .22, h);
    x.bezierCurveTo(w * .24, h * .66, w * .36, h * .58, w * .5, h * .56);
    x.bezierCurveTo(w * .64, h * .58, w * .76, h * .66, w * .78, h);
    x.closePath();
    const g = x.createLinearGradient(0, h * .15, 0, h);
    if (kind === 'A') { g.addColorStop(0, '#9aa49f'); g.addColorStop(.5, '#3c4541'); g.addColorStop(1, '#141a17'); }
    else { g.addColorStop(0, '#b8ffd6'); g.addColorStop(.5, '#2fae66'); g.addColorStop(1, '#0d3b22'); }
    x.fillStyle = g; x.fill();
    x.save(); x.clip();
    x.strokeStyle = kind === 'A' ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.12)';
    x.lineWidth = 2;
    for (let i = -h; i < w; i += 14) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); }
    x.restore();
    x.fillStyle = kind === 'A' ? 'rgba(231,236,232,.85)' : 'rgba(4,20,11,.9)';
    x.font = `700 ${Math.round(h * .035)}px "JetBrains Mono", monospace`;
    x.textAlign = 'center';
    x.fillText(kind === 'A' ? 'CAMADA A · MÁSCARA' : 'CAMADA B · ROSTO', w * .5, h * .8);
    x.font = `500 ${Math.round(h * .022)}px "JetBrains Mono", monospace`;
    x.fillText(kind === 'A' ? 'assets/hero/destino-mascara.webp' : 'assets/hero/destino-rosto.webp', w * .5, h * .85);
    return c;
  }

  function loadImg(src) {
    return new Promise(res => {
      const im = new Image();
      if (location.protocol !== 'file:') im.crossOrigin = 'anonymous';
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }

  /* ---------- shaders ---------- */
  const VS = `attribute vec2 p; varying vec2 uv;
    void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

  const FS = `precision highp float;
    varying vec2 uv;
    uniform sampler2D tA, tB, tT;
    uniform float t;
    uniform vec2 px;
    uniform vec3 glowC;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1.,0.)),f.x), mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x), f.y); }
    float tr(vec2 u){ return texture2D(tT,u).a; }
    void main(){
      vec4 A = texture2D(tA, uv);
      vec4 B = texture2D(tB, uv);
      float nz = vn(uv*vec2(14.,9.3)+t*vec2(.35,-.2))*.55 + vn(uv*vec2(34.,22.)-t*.5)*.45;
      float T = tr(uv) + (nz-.5)*.16;
      float m = smoothstep(.40,.47,T);
      vec4 c = mix(A,B,m);
      vec2 d = px*1.6;
      float gx = tr(uv+vec2(d.x,0.)) - tr(uv-vec2(d.x,0.));
      float gy = tr(uv+vec2(0.,d.y)) - tr(uv-vec2(0.,d.y));
      float edge = smoothstep(.012,.07,length(vec2(gx,gy)));
      float glow = edge*(1.-smoothstep(0.,.2,abs(T-.43)));
      float line = edge*smoothstep(.405,.43,T)*(1.-smoothstep(.43,.455,T));
      vec3 rgb = c.rgb;
      rgb = mix(rgb, glowC, glow*.78);
      rgb = mix(rgb, vec3(.88,1.,.92), line*.9);
      rgb += glowC*glow*glow*.25;
      float a = c.a;
      gl_FragColor = vec4(rgb*a, a);
    }`;

  window.initUnmask = async function (opts) {
    const box = opts.box, img = opts.img;
    let canvas = opts.canvas;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let [A, B] = await Promise.all([loadImg(opts.srcA), loadImg(opts.srcB)]);
    const usingPlaceholder = !A;
    let generatedB = false;
    if (!A) { A = placeholder('A', 1536, 1020); B = placeholder('B', 1536, 1020); }
    else if (!B) { B = energyVersion(A); generatedB = true; } // sem o rosto ainda: "visão de energia"

    const W0 = A.naturalWidth || A.width, H0 = A.naturalHeight || A.height;
    const ar = W0 / H0;
    box.style.setProperty('--ar', ar.toFixed(4));
    img.src = usingPlaceholder ? A.toDataURL() : opts.srcA;

    if (reduce) return { mode: 'static', usingPlaceholder };

    /* ---------- trilha (canvas 2D, alfa = força da revelação) ---------- */
    const TW = 360, TH = Math.round(360 / ar);
    const trail = document.createElement('canvas');
    trail.width = TW; trail.height = TH;
    const tx = trail.getContext('2d');

    let last = null, energy = 0, raf = 0, prevT = 0, t0 = performance.now(), pressed = false;

    function stamp(x, y, r) {
      const g = tx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.9)');
      g.addColorStop(.6, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      tx.globalCompositeOperation = 'lighter';
      tx.fillStyle = g;
      tx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    function onMove(e) {
      if (e.pointerType !== 'mouse' && !pressed) return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * TW;
      const y = (e.clientY - r.top) / r.height * TH;
      if (last) {
        const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
        if (d > 70) { stamp(x, y, 34); }
        else {
          const rad = 34 + 12 * Math.min(1, d / 18), step = rad * .25;
          const n = Math.max(1, Math.ceil(d / step));
          for (let i = 1; i <= n; i++) stamp(last.x + dx * i / n, last.y + dy * i / n, rad);
        }
      } else stamp(x, y, 34);
      last = { x, y };
      energy = 1;
      if (!raf) { prevT = performance.now(); raf = requestAnimationFrame(loop); }
    }

    const stage = opts.stage || box;
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerdown', e => { pressed = true; last = null; onMove(e); });
    addEventListener('pointerup', () => { pressed = false; last = null; });
    stage.addEventListener('pointerleave', () => { last = null; });

    /* ---------- tenta WebGL ---------- */
    let render = null, mode = 'gl';
    try { render = setupGL(); } catch (err) { console.warn('[unmask] WebGL indisponível, usando 2D:', err.message); }
    if (!render) { mode = '2d'; render = setup2D(); }
    box.classList.add('gl');

    function loop(now) {
      const dt = Math.min(64, now - prevT); prevT = now;
      // decaimento exponencial (~0,85 s)
      tx.globalCompositeOperation = 'destination-out';
      tx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.05, dt / 1500)})`;
      tx.fillRect(0, 0, TW, TH);
      energy *= Math.pow(0.05, dt / 1600);
      render((now - t0) / 1000);
      if (energy > .004) raf = requestAnimationFrame(loop);
      else { tx.clearRect(0, 0, TW, TH); render((now - t0) / 1000); raf = 0; }
    }

    function sizeCanvas() {
      const r = box.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(Math.min(2048, r.width * dpr));
      canvas.height = Math.round(canvas.width / ar);
    }

    function setupGL() {
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) throw new Error('sem contexto webgl');
      const sh = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      function tex(unit, source) {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); // lança erro se a imagem for "cross-origin"
        return t;
      }
      tex(0, A); tex(1, B); const tT = tex(2, trail);
      gl.uniform1i(gl.getUniformLocation(pr, 'tA'), 0);
      gl.uniform1i(gl.getUniformLocation(pr, 'tB'), 1);
      gl.uniform1i(gl.getUniformLocation(pr, 'tT'), 2);
      gl.uniform2f(gl.getUniformLocation(pr, 'px'), 1 / TW, 1 / TH);
      gl.uniform3fv(gl.getUniformLocation(pr, 'glowC'), opts.glow || [0.35, 1, 0.62]);
      const uT = gl.getUniformLocation(pr, 't');

      function draw(time) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, tT);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trail);
        gl.uniform1f(uT, time);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      sizeCanvas();
      addEventListener('resize', () => { sizeCanvas(); draw((performance.now() - t0) / 1000); });
      draw(0);
      return draw;
    }

    function setup2D() {
      // fallback: sem borda brilhante, mas a revelação funciona (ex.: abrindo via file://)
      // o canvas pode já ter um contexto WebGL quebrado: troca por um novo
      const fresh = document.createElement('canvas');
      fresh.id = canvas.id; fresh.setAttribute('aria-hidden', 'true');
      canvas.replaceWith(fresh); canvas = fresh;
      const ctx = canvas.getContext('2d');
      const tmp = document.createElement('canvas'); const tc = tmp.getContext('2d');
      function draw() {
        const w = canvas.width, h = canvas.height;
        if (tmp.width !== w) { tmp.width = w; tmp.height = h; }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(A, 0, 0, w, h);
        tc.globalCompositeOperation = 'source-over';
        tc.clearRect(0, 0, w, h);
        tc.drawImage(B, 0, 0, w, h);
        tc.globalCompositeOperation = 'destination-in';
        tc.drawImage(trail, 0, 0, w, h);
        ctx.drawImage(tmp, 0, 0);
      }
      sizeCanvas();
      addEventListener('resize', () => { sizeCanvas(); draw(); });
      draw();
      return draw;
    }

    return { mode, usingPlaceholder, generatedB };
  };

  /* camada B provisória: a mesma figura em "raio-x" verde, até você ter a imagem do rosto */
  function energyVersion(src) {
    const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.filter = 'grayscale(1) brightness(2.6) contrast(1.35)';
    x.drawImage(src, 0, 0, w, h);
    x.filter = 'none';
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(40,255,140,.5)'; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < h; y += 5) x.fillRect(0, y, w, 2);
    return c;
  }
})();
