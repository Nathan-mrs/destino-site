/* =========================================================
   SEQUÊNCIA — frames que avançam com o scroll (efeito "Apple")
   Se não houver frames, desenha uma animação procedural de reserva.
   ========================================================= */
(function () {
  'use strict';

  window.initSequence = function (cfg) {
    const section = document.getElementById('seq');
    const canvas = document.getElementById('seqCanvas');
    const bar = document.getElementById('seqBar');
    const caps = [...section.querySelectorAll('.seq-cap')];
    const ctx = canvas.getContext('2d');
    const frames = [];
    let mode = 'procedural', progress = 0, ticking = false, W = 0, H = 0, dpr = 1;

    const name = i => cfg.pasta + cfg.prefixo + String(i).padStart(cfg.digitos, '0') + '.' + cfg.ext;

    function resize() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    // testa o 1º frame; se existir, carrega o resto em segundo plano
    const first = new Image();
    first.onload = () => {
      mode = 'frames'; frames[0] = first;
      for (let i = 2; i <= cfg.total; i++) { const im = new Image(); im.src = name(i); frames[i - 1] = im; }
      draw();
    };
    first.onerror = () => { mode = 'procedural'; draw(); };
    first.src = name(1);

    /* ---------- modo frames ---------- */
    function drawFrame(p) {
      let idx = Math.round(p * (cfg.total - 1));
      // se o frame ainda não carregou, usa o mais próximo carregado
      while (idx > 0 && !(frames[idx] && frames[idx].complete && frames[idx].naturalWidth)) idx--;
      const im = frames[idx]; if (!im || !im.naturalWidth) return;
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); // cover
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.fillStyle = '#050706'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    }

    /* ---------- modo procedural (reserva) ---------- */
    const N = 900;
    const pts = [];
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) {
      pts.push({ sx: rnd() * 2 - 1, sy: rnd() * 2 - 1, a: (i / N) * Math.PI * 2, r: .9 + rnd() * .2, d: rnd(), s: .6 + rnd() * 1.6 });
    }
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    function drawProcedural(p) {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) * .32;
      ctx.fillStyle = '#050706'; ctx.fillRect(0, 0, W, H);

      // brilho de fundo cresce com o scroll
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.2);
      g.addColorStop(0, `rgba(31,138,76,${.08 + p * .35})`);
      g.addColorStop(1, 'rgba(5,7,6,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // partículas convergem para o anel
      const rot = p * Math.PI * 1.2;
      ctx.globalCompositeOperation = 'lighter';
      for (const q of pts) {
        const k = ease(Math.min(1, Math.max(0, (p * 1.35) - q.d * .35)));
        const ex = cx + Math.cos(q.a + rot) * R * q.r, ey = cy + Math.sin(q.a + rot) * R * q.r;
        const x = cx + q.sx * W * .7 * (1 - k) + (ex - cx) * k;
        const y = cy + q.sy * H * .7 * (1 - k) + (ey - cy) * k;
        ctx.fillStyle = `rgba(92,255,157,${.25 + .6 * k})`;
        ctx.fillRect(x, y, q.s, q.s);
      }
      ctx.globalCompositeOperation = 'source-over';

      // círculo rúnico desenhado aos poucos
      const draw1 = Math.min(1, Math.max(0, (p - .3) / .45));
      if (draw1 > 0) {
        ctx.strokeStyle = 'rgba(92,255,157,.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, R * .72, -Math.PI / 2, -Math.PI / 2 + draw1 * Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, R * .62, Math.PI / 2, Math.PI / 2 - draw1 * Math.PI * 2, true); ctx.stroke();
        const ticks = 72;
        for (let i = 0; i < ticks * draw1; i++) {
          const a = i / ticks * Math.PI * 2 - rot * .5, l = i % 6 === 0 ? 14 : 6;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * R * .74, cy + Math.sin(a) * R * .74);
          ctx.lineTo(cx + Math.cos(a) * (R * .74 + l), cy + Math.sin(a) * (R * .74 + l));
          ctx.stroke();
        }
      }
      // núcleo
      const core = Math.max(0, (p - .6) / .4);
      if (core > 0) {
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .55);
        cg.addColorStop(0, `rgba(210,255,228,${core * .9})`);
        cg.addColorStop(.35, `rgba(92,255,157,${core * .45})`);
        cg.addColorStop(1, 'rgba(92,255,157,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, R * .55, 0, Math.PI * 2); ctx.fill();
      }
    }

    function draw() {
      if (!W) return;
      if (mode === 'frames') drawFrame(progress); else drawProcedural(progress);
    }

    function update() {
      ticking = false;
      const r = section.getBoundingClientRect();
      const total = r.height - innerHeight;
      progress = Math.min(1, Math.max(0, -r.top / total));
      bar.style.transform = `scaleX(${progress})`;
      for (const c of caps) {
        const a = +c.dataset.from, b = +c.dataset.to, fade = .05;
        let o = 0;
        if (progress >= a && progress <= b) o = Math.min(1, (progress - a) / fade, (b - progress) / fade);
        c.style.opacity = o.toFixed(3);
        c.style.transform = `translate(-50%, calc(-50% + ${(1 - o) * 20}px))`;
      }
      draw();
    }

    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', resize);
    resize(); update();
  };
})();
