// Concepto de maquinaria: texto que se enciende, vídeos en bucle y brazo que se mueve dentro de su alcance.
(function () {
  const $ = id => document.getElementById(id), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // el texto se ilumina palabra a palabra al bajar
  const d = $('dice'); d.innerHTML = d.textContent.split(' ').map(w => `<i>${w}</i>`).join(' ');
  const pal = [...d.children], pinta = () => { const r = d.getBoundingClientRect(), k = reduce ? 1 : (innerHeight * .84 - r.top) / (r.height + innerHeight * .22); pal.forEach((p, i) => p.classList.toggle('on', i / pal.length < k)); };
  addEventListener('scroll', pinta, { passive: true }); pinta();
  // vídeos: solo mientras se ven
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !reduce) v.play().catch(() => { }); else v.pause(); }), { rootMargin: '80px' });
  document.querySelectorAll('video[data-v]').forEach(v => io.observe(v));
  // brazo de dos tramos: cinemática inversa sobre 1.300 mm de alcance
  const E = .16, L1 = 104, L2 = 104, X0 = 260, Y0 = 250, b = [$('b1'), $('b2'), $('b3')], pos = $('pos'), alt = 52;
  let x = 900, meta = 900, raf = 0;
  function brazo() {
    const s = x < 0 ? -1 : 1, dx = Math.max(Math.abs(x) * E, 30), my = alt * Math.min(1, Math.sqrt(Math.max(0, 1 - (dx / (L1 + L2)) ** 2)) * 1.6), dd = Math.min(Math.hypot(dx, my), L1 + L2 - .5);
    const a = Math.atan2(my, dx), c = Math.acos((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd)), ex = X0 + s * Math.cos(a + c) * L1, ey = Y0 - Math.sin(a + c) * L1, wx = X0 + s * Math.cos(a) * dd, wy = Y0 - Math.sin(a) * dd;
    b[0].setAttribute('d', `M${X0} ${Y0}L${ex} ${ey}`); b[1].setAttribute('d', `M${ex} ${ey}L${wx} ${wy}`); b[2].setAttribute('d', `M${wx} ${wy}V${Math.min(wy + 22, Y0 - 6)}`); $('pt').setAttribute('cx', wx); $('pt').setAttribute('cy', Math.min(wy + 26, Y0 - 4));
  }
  const anda = () => { x += (meta - x) * (reduce ? 1 : .14); brazo(); raf = Math.abs(meta - x) > .5 ? requestAnimationFrame(anda) : 0; };
  pos.addEventListener('input', () => { meta = +pos.value; $('pos-o').textContent = Math.abs(meta).toLocaleString('es-ES', { useGrouping: true, minimumFractionDigits: 0 }).replace(/^(\d)(\d{3})$/, '$1.$2') + ' mm'; if (!raf) raf = requestAnimationFrame(anda); });
  brazo();
})();
