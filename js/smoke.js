/* =========================================================
   SMOKE — névoa que sobe da base do hero e engole a página
   quando a pessoa rola: é a passagem para a 2ª seção.
   Canvas 2D em meia resolução (fumaça é borrada, não precisa de mais).
   ========================================================= */
(function () {
  'use strict';

  window.initSmoke = function () {
    const gate = document.getElementById('smokeGate');
    const hero = document.querySelector('.hero');
    if (!gate || !hero) return;
    const canvas = gate.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SCALE = 0.5;
    let W = 0, H = 0, raf = 0, last = 0, visible = true, scrollP = 0;

    /* ---------- texturas de "bafo" irregulares ---------- */
    function makePuff(seed) {
      const s = 256, c = document.createElement('canvas');
      c.width = c.height = s;
      const x = c.getContext('2d');
      let r = seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 16; i++) {
        const px = s * (.25 + rnd() * .5), py = s * (.3 + rnd() * .45), pr = s * (.12 + rnd() * .22);
        const g = x.createRadialGradient(px, py, 0, px, py, pr);
        g.addColorStop(0, 'rgba(255,255,255,.22)');
        g.addColorStop(.55, 'rgba(255,255,255,.08)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, s, s);
      }
      // tinge de verde-acinzentado (a cor da cena)
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = '#5f7a6b';
      x.fillRect(0, 0, s, s);
      return c;
    }
    const puffs = [1, 2, 3, 4, 5].map(makePuff);

    /* ---------- partículas ---------- */
    const parts = [];
    function spawn(p, initial) {
      p.img = puffs[(Math.random() * puffs.length) | 0];
      p.size = (0.35 + Math.random() * 0.55) * Math.max(W, H * 1.4);
      p.x = Math.random() * W;
      p.y = initial ? H * (0.35 + Math.random() * 0.75) : H + p.size * 0.3;
      p.vx = (Math.random() - .5) * 10;
      p.vy = -(6 + Math.random() * 14);
      p.rot = Math.random() * Math.PI * 2;
      p.vr = (Math.random() - .5) * 0.08;
      p.life = 0;
      p.maxLife = 14 + Math.random() * 14;
      p.alpha = 0.35 + Math.random() * 0.45;
      if (initial) p.life = Math.random() * p.maxLife * .6;
      return p;
    }

    function resize() {
      W = Math.max(1, Math.round(gate.clientWidth * SCALE));
      H = Math.max(1, Math.round(gate.clientHeight * SCALE));
      canvas.width = W; canvas.height = H;
      const n = Math.round(Math.min(46, 18 + W / 40));
      parts.length = 0;
      for (let i = 0; i < n; i++) parts.push(spawn({}, true));
    }

    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      // quanto mais a pessoa rola, mais densa e mais alta a fumaça
      const dens = 0.5 + scrollP * 0.6;
      for (const p of parts) {
        p.life += dt;
        p.x += p.vx * dt; p.y += p.vy * dt * (1 + scrollP * 1.5); p.rot += p.vr * dt;
        if (p.life > p.maxLife || p.y < -p.size * 0.5) spawn(p, false);
        const k = p.life / p.maxLife;
        const fade = Math.min(1, k * 4) * Math.min(1, (1 - k) * 3);
        // mais opaca embaixo, rarefeita no alto
        const hgt = Math.min(1, Math.max(0, p.y / H) * 1.25);
        ctx.globalAlpha = Math.min(1, p.alpha * fade * hgt * dens);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      draw(dt);
      raf = visible ? requestAnimationFrame(loop) : 0;
    }

    function onScroll() {
      const r = hero.getBoundingClientRect();
      scrollP = Math.min(1, Math.max(0, -r.top / r.height));
      gate.style.setProperty('--sp', scrollP.toFixed(3));
      hero.style.setProperty('--sp', scrollP.toFixed(3));
    }

    resize();
    onScroll();
    addEventListener('resize', resize);
    addEventListener('scroll', onScroll, { passive: true });

    if (reduce) { draw(0); return; }

    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }).observe(gate);
  };
})();
