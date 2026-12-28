/* =========================================================
   MAIN — loader, conteúdo, contagem, parallax, reveals
   ========================================================= */
(function () {
  'use strict';
  const S = window.SITE;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------- slots de imagem (mostra aviso se o arquivo não existir) ---------- */
  function watchSlot(slot) {
    const img = $('img', slot); if (!img) return;
    const miss = () => slot.classList.add('missing');
    img.addEventListener('error', miss);
    img.addEventListener('load', () => slot.classList.remove('missing'));
    if (img.complete && !img.naturalWidth) miss();
  }

  /* ---------- times ---------- */
  const grid = $('#teamGrid');
  S.times.forEach((t, i) => {
    const el = document.createElement('article');
    el.className = 'team reveal' + (t.img ? '' : ' no-img');
    el.innerHTML = `
      ${t.img ? `<figure class="slot" data-label="assets/times/${t.slug}.webp">
        <img src="assets/times/${t.slug}.webp" alt="${t.nome}" loading="lazy">
      </figure>` : ''}
      <div class="shade"></div>
      <div class="team-body">
        <span class="team-idx">${String(i + 1).padStart(2, '0')} / ${String(S.times.length).padStart(2, '0')}</span>
        <h3>${t.nome}</h3>
        <ul>${t.membros.map(m => `<li>${m}</li>`).join('')}</ul>
      </div>`;
    grid.appendChild(el);
  });
  $$('.slot').forEach(watchSlot);

  /* ---------- maratona ---------- */
  const trilha = $('#trilha');
  S.maratona.forEach(([ano, titulo, era], i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="n">${String(i + 1).padStart(2, '0')}</span>
      <span class="y">${ano}</span>
      <p class="t">${titulo}</p>
      <span class="era ${era === 'Multiverso' ? 'multiverso' : ''}">${era}</span>`;
    trilha.appendChild(li);
  });
  // arrastar com o mouse
  (function () {
    let down = false, sx = 0, sl = 0;
    trilha.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = trilha.scrollLeft; trilha.style.scrollSnapType = 'none'; });
    addEventListener('pointermove', e => { if (down) trilha.scrollLeft = sl - (e.clientX - sx); });
    addEventListener('pointerup', () => { if (down) { down = false; trilha.style.scrollSnapType = ''; } });
  })();

  /* ---------- rodapé / WhatsApp ---------- */
  $('#autorNome').textContent = S.autor;
  $('#waBtn').href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(S.whatsappMsg)}`;

  /* ---------- contagem regressiva ---------- */
  const target = new Date(S.estreia).getTime();
  const cd = { d: $('[data-cd=d]'), h: $('[data-cd=h]'), m: $('[data-cd=m]'), s: $('[data-cd=s]') };
  function tick() {
    let diff = Math.max(0, target - Date.now());
    if (!diff) { $('#cdLabel').textContent = 'Em cartaz nos cinemas'; }
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    cd.d.textContent = String(d).padStart(2, '0');
    cd.h.textContent = String(h).padStart(2, '0');
    cd.m.textContent = String(m).padStart(2, '0');
    cd.s.textContent = String(s).padStart(2, '0');
  }
  tick(); setInterval(tick, 1000);

  /* ---------- reveals + contadores ---------- */
  const fmt = (v, dec) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  function countUp(b) {
    const end = +b.dataset.count, dec = +(b.dataset.dec || 0), pre = b.dataset.pre || '', suf = b.dataset.suf || '';
    if (reduce) { b.textContent = pre + fmt(end, dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    (function f(now) {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      b.textContent = pre + fmt(end * e, dec) + suf;
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      const b = $('[data-count]', en.target); if (b) countUp(b);
      io.unobserve(en.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 80}ms`; io.observe(el); });

  /* ---------- tilt nos cards dos times ---------- */
  if (!reduce) $$('.team').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });

  /* ---------- parallax "magnético" no hero (tudo menos o modelo) ---------- */
  const hero = $('.hero');
  const layers = $$('[data-depth]', hero).map(el => ({ el, d: +el.dataset.depth }));
  let tx = 0, ty = 0, cx = 0, cy = 0, praf = 0, plast = 0;
  function ploop(now) {
    const dt = now - plast; plast = now;
    const k = 1 - Math.exp(-dt / 220);
    cx += (tx - cx) * k; cy += (ty - cy) * k;
    for (const l of layers) l.el.style.translate = `${(-cx * l.d).toFixed(2)}px ${(-cy * l.d * .7).toFixed(2)}px`;
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > .001) praf = requestAnimationFrame(ploop); else praf = 0;
  }
  function pstart() { if (!praf) { plast = performance.now(); praf = requestAnimationFrame(ploop); } }
  if (!reduce) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      pstart();
    });
    hero.addEventListener('pointerleave', () => { tx = ty = 0; pstart(); });
    addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { tx = ty = 0; pstart(); } });
  }

  /* ---------- hero: máscara → rosto ---------- */
  const unmaskReady = window.initUnmask({
    stage: hero,
    box: $('#model'),
    canvas: $('#modelGl'),
    img: $('#modelImg'),
    srcA: S.hero.mascara,
    srcB: S.hero.rosto,
    glow: S.hero.corBorda
  }).then(info => { window.__unmask = info; return info; });

  /* ---------- sequência ---------- */
  window.initSequence(S.sequencia);

  /* ---------- fumaça: transição hero → sequência ---------- */
  window.initSmoke();

  /* ---------- abertura (loader + wipe em fatias + glitch do letreiro) ---------- */
  const ld = $('#ld');
  if (reduce) { ld.remove(); root.classList.add('done'); return; }

  const strips = $('.ld-strips', ld);
  for (let i = 0; i < 10; i++) strips.appendChild(document.createElement('i'));
  $$('.ld-word span', ld).forEach((s, i) => { s.style.animationDelay = `${40 + i * 70}ms`; });
  const word = $('.ld-word span', ld);
  setTimeout(() => word.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,-4px)' }, { transform: 'translate(0,0)' }], { duration: 120, easing: 'steps(2)' }), 300);
  const barI = $('.ld-bar i', ld);
  requestAnimationFrame(() => { barI.style.transform = 'scaleX(.8)'; });

  let finished = false;
  async function finish() {
    if (finished) return; finished = true;
    barI.style.transition = 'transform 90ms linear';
    barI.style.transform = 'scaleX(1)';
    await wait(90);
    ld.classList.add('out');

    // fatias saem para os lados
    $$('i', strips).forEach((s, i) => {
      s.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${i % 2 ? 104 : -104}%)` }],
        { duration: 260, delay: Math.random() * 170, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    });

    // glitch do letreiro
    setTimeout(() => {
      const wm = $('.wm');
      const slices = [];
      for (let j = 0; j < 6; j++) {
        const sl = document.createElement('span');
        sl.className = 'wm-slice'; sl.textContent = 'DESTINO';
        sl.style.clipPath = `inset(${(j / 6 * 100).toFixed(2)}% 0 ${(100 - (j + 1) / 6 * 100).toFixed(2)}% 0)`;
        wm.appendChild(sl); slices.push(sl);
        const off = (40 + Math.random() * 90) * (Math.random() < .5 ? -1 : 1);
        sl.animate([
          { transform: `translateX(${off}px)`, opacity: 0 },
          { transform: `translateX(${-off * .25}px)`, opacity: 1, offset: .6 },
          { transform: 'translateX(0)', opacity: 1 }
        ], { duration: 360, easing: 'steps(5)', fill: 'forwards' });
      }
      setTimeout(() => slices.forEach(s => s.remove()), 460);
    }, 60);

    setTimeout(() => $('#model').classList.add('enter'), 120);

    // HUD entra em ordem
    setTimeout(() => {
      root.classList.add('done');
      $$('.rv').forEach((el, i) => {
        const big = el.matches('.card,.hint');
        const nav = el.matches('.nav');
        el.animate([
          { opacity: 0, transform: nav ? 'none' : `translateY(${big ? 14 : 8}px)` },
          { opacity: el.matches('.fan-tag') ? .55 : 1, transform: 'none' }
        ], { duration: 900, delay: i * 55, easing: 'cubic-bezier(.16,.84,.24,1)', fill: 'backwards' });
      });
    }, 360);

    setTimeout(() => ld.remove(), 700);
  }

  Promise.all([unmaskReady, document.fonts ? document.fonts.ready : null, wait(420)]).then(finish);
  setTimeout(finish, 5000); // à prova de travamento
})();
