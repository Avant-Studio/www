// en pantallas pequeñas se carga la versión ligera de cada vídeo
const fuente = e => (matchMedia('(max-width: 860px)').matches && e.dataset.srcM) || e.dataset.src;
// Avant Studio · interacciones comunes (sin librerías)
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // cabecera: fondo al hacer scroll
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 24);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  // logo superior, logo del pie y «AVANT»: llevan a la portada; si ya estás en ella, suben arriba
  document.querySelectorAll('a[href="/"]').forEach(a => a.addEventListener('click', ev => {
    if (new URL(a.href, location.href).pathname === location.pathname) {
      ev.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    }
  }));

  // menú móvil
  const btn = document.querySelector('.menu-btn');
  if (btn) {
    btn.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open);
    });
    document.querySelectorAll('.mobile-menu a').forEach(a => a.addEventListener('click', () => {
      document.body.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false');
    }));
  }

  // acordeón de servicios (uno abierto cada vez)
  const items = document.querySelectorAll('.svc-item');
  items.forEach(it => {
    const b = it.querySelector('.svc-btn');
    b.addEventListener('click', () => {
      const willOpen = !it.classList.contains('open');
      items.forEach(o => { o.classList.remove('open'); o.querySelector('.svc-btn').setAttribute('aria-expanded', 'false'); });
      if (willOpen) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  // pestañas «cómo funciona»
  document.querySelectorAll('[data-tabs]').forEach(root => {
    const tabs = root.querySelectorAll('[role=tab]');
    const panels = root.querySelectorAll('[role=tabpanel]');
    const pick = i => {
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; });
      panels.forEach((p, j) => { p.hidden = i !== j; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % tabs.length; pick(n); tabs[n].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i - 1 + tabs.length) % tabs.length; pick(n); tabs[n].focus(); }
      });
    });
    pick(0);
  });

  // aparición al hacer scroll
  const rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(e => io.observe(e));
  }

  // demo de Avant Knowledge: escribe la pregunta, responde con gráfico y fuentes
  const GRAF = {
    franjas: v => v.filas.map(([l, t, p, top]) => `<div class="fr${top ? ' top' : ''}"><b>${l}</b><span class="pi">${p.map(([x, w]) => `<i style="left:${x}%;width:${w}%"></i>`).join('')}</span><em>${t}</em></div>`).join('') + `<div class="fr dias"><b></b><span>${v.dias.map(d => `<small>${d}</small>`).join('')}</span><em></em></div>`,
    plazos: v => v.filas.map(([n, c, t, d], i) => `<div class="pz${i < 2 ? ' top' : ''}"><b>Pedido ${n}<small>${c}</small></b><span><i style="width:${d * 18}%"></i></span><em>${t}</em></div>`).join(''),
    origen: v => { let y = 0; const f = v.filas.map(([n, p, top]) => { const y0 = y; y += p; return { n, p, top, y0 }; }), g = 3;
      return `<div class="or-l">${f.map(o => `<span style="flex:${o.p}"${o.top ? ' class="top"' : ''}>${o.n}</span>`).join('')}</div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${f.map(o => { const a = o.y0 + g / 2, b = o.y0 + o.p - g / 2, c = 12 + o.y0 * .76, d = 12 + (o.y0 + o.p) * .76; return `<path${o.top ? ' class="top"' : ''} d="M0 ${a}C50 ${a} 50 ${c} 100 ${c}V${d}C50 ${d} 50 ${b} 0 ${b}Z"/>`; }).join('')}</svg><div class="or-f"><strong>${v.filas[0][1]} %</strong><span>del mismo lote</span></div>`; },
    linea: v => { const X = i => i * 20, Y = n => 100 - (n - 45) * 1.8, L = a => a.map((n, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(n)}`).join(''); return `<div class="li-g"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="${L(v.ahora)}V100H0Z"/><path class="an" d="${L(v.antes)}"/><path class="ah" pathLength="1" d="${L(v.ahora)}"/></svg><strong>${v.dif}</strong></div><div class="li-m">${v.meses.map(m => `<small>${m}</small>`).join('')}</div><div class="li-k"><span>Este año</span><span>Año pasado</span></div>`; }
  };
  document.querySelectorAll('[data-demo]').forEach(root => {
    const data = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
    const q = root.querySelector('.q-text'), card = root.querySelector('.a-card');
    const txt = root.querySelector('.a-text'), ct = root.querySelector('.ct'), viz = root.querySelector('.viz'), srcs = root.querySelector('.srcs');
    const chips = root.querySelectorAll('.chip');
    let cur = 0, timers = [], auto = root.hasAttribute('data-auto'), inView = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    function show(i, user) {
      clear(); cur = i;
      if (user) auto = false;
      chips.forEach((c, j) => c.setAttribute('aria-pressed', i === j));
      const d = data[i];
      card.classList.remove('show'); q.textContent = '';
      viz.className = 'viz v-' + d.viz.tipo; viz.innerHTML = GRAF[d.viz.tipo](d.viz);
      ct.textContent = d.chart; txt.textContent = d.text;
      srcs.innerHTML = d.src.map(s => `<span>${s}</span>`).join('');
      const type = (k) => {
        if (reduce) { q.textContent = d.q; return answer(); }
        if (k <= d.q.length) { q.textContent = d.q.slice(0, k); later(() => type(k + 1), 26); }
        else later(answer, 380);
      };
      const answer = () => {
        card.classList.add('show');
        later(() => viz.classList.add('ya'), 140);
        if (auto) later(() => { if (auto && inView) show((cur + 1) % data.length); }, 7000);
      };
      type(0);
    }
    chips.forEach((c, i) => c.addEventListener('click', () => show(i, true)));
    new IntersectionObserver(es => {
      const was = inView; inView = es[0].isIntersecting;
      if (inView && !was && !root.dataset.started) { root.dataset.started = 1; show(0); }
      else if (inView && !was && auto) show(cur);
    }, { threshold: .35 }).observe(root);
  });
})();

// vídeos: se reproducen solo cuando están a la vista (siempre sin sonido)
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vids = document.querySelectorAll('video[data-autoplay]');
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !reduce && !v.dataset.paused) { v.play().catch(() => {}); }
    else v.pause();
  }), { threshold: 0.25 });
  vids.forEach(v => io.observe(v));
  document.querySelectorAll('[data-toggle]').forEach(b => {
    const v = b.closest('.reel,.fd-bg').querySelector('video');
    const sync = () => { b.textContent = v.paused ? 'Reproducir' : 'Pausa'; b.setAttribute('aria-label', v.paused ? 'Reproducir vídeo' : 'Pausar vídeo'); };
    if (reduce) sync();
    b.addEventListener('click', () => { if (v.paused) { delete v.dataset.paused; v.play(); } else { v.dataset.paused = 1; v.pause(); } });
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
  });
  // sonido: el navegador obliga a empezar en silencio. Al activarlo, el vídeo vuelve al principio y se ve una vez, con su música entera
  document.querySelectorAll('[data-sonido]').forEach(b => {
    const v = b.closest('.reel').querySelector('video'), t = b.querySelector('span');
    const sync = () => { b.setAttribute('aria-pressed', !v.muted); t.textContent = v.muted ? 'Activar sonido' : 'Silenciar'; };
    b.addEventListener('click', () => {
      if (!v.muted) { v.muted = true; v.loop = true; return; }
      v.muted = false; v.volume = 1; v.loop = false; v.currentTime = 0; delete v.dataset.paused;
      v.play().catch(() => { v.muted = true; v.loop = true; v.play().catch(() => {}); });
    });
    v.addEventListener('volumechange', sync); v.addEventListener('ended', () => { v.dataset.paused = 1; });
    sync();
  });
})();

// audiovisual: el reel de fondo se oscurece un poco cuando llegan los proyectos
(function () {
  const fd = document.querySelector('.fd'); if (!fd) return;
  const dim = () => {
    const k = Math.min(1, Math.max(0, -fd.getBoundingClientRect().top / (innerHeight * 0.7)));
    fd.style.setProperty('--dim-reel', (k * 0.5).toFixed(3));
  };
  dim(); addEventListener('scroll', dim, { passive: true }); addEventListener('resize', dim);
})();

// botón de prueba de tema: oscuro, mixto o claro (no va en la web final)
(function () {
  const btns = document.querySelectorAll('[data-tema-btn]'); if (!btns.length) return;
  const root = document.documentElement, meta = document.querySelector('meta[name=theme-color]');
  const pinta = t => {
    root.dataset.tema = t;
    const luz = t === 'claro' || (t === 'mixto' && root.dataset.pag === 'claro');
    if (luz) root.dataset.luz = 'claro'; else delete root.dataset.luz;
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.temaBtn === t));
    if (meta) meta.content = luz ? '#F6F3EC' : '#0A0A0B';
  };
  btns.forEach(b => b.addEventListener('click', () => {
    pinta(b.dataset.temaBtn);
    try { localStorage.setItem('avant-tema-2', b.dataset.temaBtn); } catch (e) {}
    dispatchEvent(new Event('avant:tema'));
  }));
  pinta(root.dataset.tema || 'oscuro');
})();

// Avant Knowledge: diagrama por pasos, conversación y búsqueda (solo se mueven mientras se ven)
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;
  // ciclo(el, fn): fn recibe espera(ms), que se corta si el bloque sale de pantalla
  const ciclo = (el, fn) => {
    let vez = 0;
    new IntersectionObserver(es => {
      const mia = ++vez; if (!es[0].isIntersecting) return;
      const espera = ms => new Promise((ok, no) => setTimeout(() => mia === vez ? ok() : no(), ms));
      (async () => { for (;;) await fn(espera); })().catch(() => {});
    }, { threshold: .3 }).observe(el);
  };

  document.querySelectorAll('[data-diagrama]').forEach(d => {
    const b = [...d.querySelectorAll('.dg-pasos button')], T = [3400, 3600, 5600]; let reloj = 0;
    const pon = i => { d.dataset.e = i + 1; b.forEach((x, k) => { x.style.setProperty('--paso', T[k] + 'ms'); x.setAttribute('aria-pressed', k === i); }); clearTimeout(reloj); if (ve) reloj = setTimeout(() => pon((i + 1) % 3), T[i]); };
    let ve = false;
    b.forEach((x, i) => x.addEventListener('click', () => pon(i)));
    new IntersectionObserver(es => { const x = es[0].isIntersecting; if (x && !ve) { ve = true; pon(0); } else if (!x) { ve = false; clearTimeout(reloj); } }, { threshold: .3 }).observe(d);
  });

  document.querySelectorAll('[data-dialogo]').forEach(d => {
    const m = [...d.querySelectorAll('.dl')];
    ciclo(d, async espera => { m.forEach(x => x.classList.add('no')); await espera(700); for (const x of m) { x.classList.remove('no'); await espera(x.classList.contains('q') ? 1100 : 2100); } await espera(4200); });
  });

  document.querySelectorAll('[data-busca]').forEach(d => {
    const B = JSON.parse(d.querySelector('script').textContent), q = d.querySelector('.bq span'), g = d.querySelector('.docs'), hs = [...g.children], h = d.querySelector('.hal'); let n = 0;
    const col = () => getComputedStyle(g).gridTemplateColumns.split(' ').length;
    ciclo(d, async espera => {
      const s = B[n]; n = (n + 1) % B.length; const c = col();
      h.classList.add('no'); g.classList.remove('ya', 'lee'); hs.forEach((x, i) => { x.className = ''; x.style.setProperty('--c', i % c); }); q.textContent = '';
      await espera(500); for (let k = 1; k <= s.q.length; k++) { q.textContent = s.q.slice(0, k); await espera(38); }
      await espera(250); g.classList.add('lee'); await espera(c * 55 + 420);
      s.h.forEach(i => hs[i].classList.add('si')); g.classList.add('ya'); await espera(450); hs[s.h[1]].classList.add('este');
      h.querySelector('b').textContent = s.n; h.querySelector('small').textContent = s.p; h.querySelector('p').innerHTML = s.t; h.classList.remove('no'); await espera(5200);
    });
  });
})();

// vídeo de producto con capítulos: se descarga entero para poder saltar a cualquier punto
(function () {
  const caja = document.querySelector('[data-capitulos]'); if (!caja) return;
  const v = caja.querySelector('video'), bt = caja.querySelector('.reel-btn'), caps = [...document.querySelectorAll('.prod-c button')], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lista = null, parado = reduce, ve = false;
  const carga = () => lista || (lista = fetch(fuente(v)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => fuente(v)).then(u => new Promise(ok => { v.addEventListener('loadedmetadata', ok, { once: true }); v.src = u; v.load(); })));
  const pinta = () => { const t = v.currentTime; caps.forEach(c => { const a = +c.dataset.a, b = +c.dataset.b, act = t >= a && t < b; c.setAttribute('aria-pressed', act); c.style.setProperty('--k', act ? ((t - a) / (b - a)).toFixed(3) : 0); }); if (!v.paused) requestAnimationFrame(pinta); };
  const rotulo = () => { bt.textContent = v.paused ? 'Reproducir' : 'Pausa'; bt.setAttribute('aria-label', v.paused ? 'Reproducir vídeo' : 'Pausar vídeo'); };
  v.addEventListener('play', () => { rotulo(); requestAnimationFrame(pinta); }); v.addEventListener('pause', rotulo); v.addEventListener('seeked', pinta);
  const anda = () => carga().then(() => { if (!parado && ve) v.play().catch(() => {}); });
  bt.addEventListener('click', () => { if (v.paused) { parado = false; carga().then(() => v.play()); } else { parado = true; v.pause(); } });
  caps.forEach(c => c.addEventListener('click', () => carga().then(() => { parado = false; v.currentTime = +c.dataset.a + .05; v.play().catch(() => {}); })));
  new IntersectionObserver(es => { ve = es[0].isIntersecting; if (ve) anda(); else v.pause(); }, { threshold: .3 }).observe(caja);
  rotulo();
})();

// despiece que se abre arrastrando: fotogramas propios pintados en un canvas
(function () {
  const caja = document.querySelector('[data-despiece]'); if (!caja) return;
  const cv = caja.querySelector('canvas'), cx = cv.getContext('2d'), ra = caja.querySelector('input'), ms = [...caja.querySelectorAll('.desp-m i')], bs = [...document.querySelectorAll('.desp-l button')];
  const n = +caja.dataset.n, im = [], reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; let v = 0, raf = 0, tocado = false, sel = -1;
  const pinta = () => { let k = Math.round(v * (n - 1)), j = 0; while (j < n && !(im[k - j] && im[k - j].ok) && !(im[k + j] && im[k + j].ok)) j++; const i = im[k - j] && im[k - j].ok ? im[k - j] : im[k + j]; if (i) cx.drawImage(i, 0, -31, 1440, 810); };
  const pon = x => { v = Math.min(1, Math.max(0, x)); ra.value = Math.round(v * 1000); ra.style.setProperty('--v', v); caja.classList.toggle('abierta', v > .93); pinta(); };
  const para = () => { cancelAnimationFrame(raf); raf = 0; };
  const ve = (a, ms_) => { para(); if (reduce) return pon(a); const de = v, t0 = performance.now(), d = Math.max(200, ms_ * Math.abs(a - de)); const p = t => { const u = Math.min(1, Math.max(0, (t - t0) / d)), s = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; pon(de + (a - de) * s); raf = u < 1 ? requestAnimationFrame(p) : 0; }; raf = requestAnimationFrame(p); };
  const elige = i => { sel = i; ms.forEach((m, k) => m.classList.toggle('si', k === i)); bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  const carga = (() => { let l; return () => l || (l = Promise.all(Array.from({ length: n }, (_, k) => new Promise(ok => { const i = im[k] = new Image(); i.onload = () => { i.ok = true; if (k === Math.round(v * (n - 1))) pinta(); ok(); }; i.onerror = ok; i.src = `/assets/despiece/d${String(k).padStart(2, '0')}.webp`; })))); })();
  ra.addEventListener('input', () => { tocado = true; para(); carga(); pon(ra.value / 1000); });
  bs.forEach((b, i) => b.addEventListener('click', () => { tocado = true; if (sel === i) return elige(-1); elige(i); carga().then(() => ve(1, 1800)); }));
  let ini = null; // también se arrastra sobre la propia imagen
  cv.addEventListener('pointerdown', e => { ini = { x: e.clientX, v }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!ini || Math.abs(e.clientX - ini.x) < 4) return; tocado = true; para(); pon(ini.v + (e.clientX - ini.x) / (cv.clientWidth * .6)); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { ini = null; }));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { carga(); o.disconnect(); } }, { rootMargin: '900px' }).observe(caja);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); carga().then(() => { if (!tocado) ve(1, 2600); }); } }, { threshold: .6 }).observe(caja);
  pon(0);
})();

// línea de cajas que se mueve a mano: cada caja que cruza el arco queda registrada
(function () {
  const caja = document.querySelector('[data-linea]'); if (!caja) return;
  const v = caja.querySelector('video'), ra = caja.querySelector('input'), ro = [...caja.querySelectorAll('.lin-r b')], li = [...document.querySelectorAll('.lect li')], cu = caja.querySelector('output b'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // posición del rótulo sobre la caja 0421 en el vídeo original (1920 × 1080), cada 10 fotogramas desde el 30
  const X = [679, 763, 847, 930, 1012, 1093, 1172, 1250, 1328, 1403, 1477, 1550, 1620, 1690, 1758, 1824, 1888, 1950], Y = [466, 462, 458, 454, 451, 447, 444, 440, 436, 431, 427, 423, 418, 414, 410, 405, 400, 395];
  const FIN = 205, LEE = 37, PASO = 70; let listo = false, quiere = null, tocado = false, lista = null, leidas = -1;
  const tab = (T, s) => { const q = (s - 30) / 10, i = Math.min(T.length - 2, Math.max(0, Math.floor(q))); return T[i] + (T[i + 1] - T[i]) * (q - i); };
  const pinta = t => {
    const f = Math.min(FIN, t * 24), p = f / FIN; ra.value = Math.round(p * 1000); ra.style.setProperty('--v', p);
    ro.forEach(b => { const k = +b.dataset.k, s = f - PASO * k, ok = s >= LEE && s < 196; b.classList.toggle('si', ok); if (ok) { const x = tab(X, s); b.style.left = (x + k * 10 * (1 - (x - 763) / 1400)) / 19.2 + '%'; b.style.top = (tab(Y, s) - 80) / 9.6 + '%'; } });
    let n = 0; li.forEach((l, k) => { const si = f >= LEE + PASO * k; l.classList.toggle('si', si); n += si; });
    if (n !== leidas) { leidas = n; cu.textContent = n; ra.setAttribute('aria-valuetext', `${n} de 3 cajas registradas`); }
  };
  const carga = () => lista || (lista = fetch(fuente(caja)).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => fuente(caja)).then(u => new Promise(ok => { v.addEventListener('loadeddata', () => { listo = true; ok(); }, { once: true }); v.src = u; v.load(); })));
  const salta = () => { if (!listo || quiere === null || v.seeking) return; const t = quiere; quiere = null; if (Math.abs(v.currentTime - t) > .01) v.currentTime = t; };
  const pon = p => { const t = Math.min(1, Math.max(0, p)) * FIN / 24; v.pause(); quiere = t; pinta(t); carga().then(salta); };
  v.addEventListener('seeked', salta);
  const sigue = () => { if (v.paused) return; pinta(v.currentTime); requestAnimationFrame(sigue); };
  v.addEventListener('play', () => requestAnimationFrame(sigue)); v.addEventListener('ended', () => pinta(FIN / 24));
  ra.addEventListener('input', () => { tocado = true; pon(ra.value / 1000); });
  const zona = caja.querySelector('.lin-v'); let ini = null;
  zona.addEventListener('pointerdown', e => { ini = { x: e.clientX, p: ra.value / 1000 }; zona.setPointerCapture(e.pointerId); });
  zona.addEventListener('pointermove', e => { if (!ini || Math.abs(e.clientX - ini.x) < 4) return; tocado = true; pon(ini.p + (e.clientX - ini.x) / (v.clientWidth * .86)); });
  ['pointerup', 'pointercancel'].forEach(t => zona.addEventListener(t, () => { ini = null; }));
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { carga(); o.disconnect(); } }, { rootMargin: '900px' }).observe(caja);
  new IntersectionObserver(es => { const ve = es[0].isIntersecting; if (!ve) return v.pause(); if (reduce || tocado) return; carga().then(() => { if (!tocado && !v.ended) { v.playbackRate = 1.25; v.play().catch(() => {}); } }); }, { threshold: .5 }).observe(caja);
  pinta(0);
})();

// copiar la dirección de correo, para quien no tiene un programa de correo configurado
document.querySelectorAll('[data-copia]').forEach(b => {
  const antes = b.textContent, dir = 'hola@avantstudio.es'; let t;
  const aMano = () => { const c = document.createElement('textarea'); c.value = dir; c.readOnly = true; c.style.cssText = 'position:fixed;opacity:0'; document.body.append(c); c.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} c.remove(); b.focus(); return ok; };
  b.setAttribute('aria-live', 'polite');
  b.addEventListener('click', async () => {
    let ok = true; try { await navigator.clipboard.writeText(dir); } catch (e) { ok = aMano(); }
    b.textContent = ok ? 'Dirección copiada' : dir; clearTimeout(t); t = setTimeout(() => { b.textContent = antes; }, ok ? 2200 : 8000);
  });
});
