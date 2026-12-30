// Concepto «Casa del pino»: visita en 360° y maqueta 3D con el sol en hora.
import * as T from 'three';
const $ = id => document.getElementById(id), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = Math.PI / 180, lim = (v, a, b) => Math.min(b, Math.max(a, v)), mezcla = (a, b, t) => a + (b - a) * t;
const hhmm = h => { let m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const suave = t => t * t * (3 - 2 * t);

/* La casa mira al sur (−y). Rumbo 0° = norte (fondo de la casa), en sentido horario. */

// ---------- arrastre común a las dos vistas ----------
function arrastre(cv, mueve, suelta) {
  let id = null, x = 0, y = 0;
  cv.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; y = e.clientY; cv.setPointerCapture(id); cv.classList.add('va'); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; mueve(e.clientX - x, e.clientY - y, e.pointerType); x = e.clientX; y = e.clientY; });
  const fin = e => { if (e.pointerId !== id) return; id = null; cv.classList.remove('va'); suelta && suelta(); };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 26], ArrowDown: [0, -26] }[e.key]; if (k) { e.preventDefault(); mueve(k[0], k[1], 'key'); suelta && suelta(); } });
}
const visible = (el, f) => new IntersectionObserver(es => f(es[0].isIntersecting), { rootMargin: '10%' }).observe(el);
const cerca = (el, f) => { const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: '900px' }); o.observe(el); };

// ---------- portada: la foto sigue un poco al cursor ----------
if (!reduce && matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => {
  if (scrollY < innerHeight) $('foto').style.transform = `translate(${(.5 - e.clientX / innerWidth) * 1.6}%, ${(.5 - e.clientY / innerHeight) * 1.2}%)`;
}, { passive: true });

// sin WebGL: queda la foto del patio y un aviso en la maqueta
const hay3D = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
if (!hay3D) { document.documentElement.classList.add('sin3d'); $('m-carga').textContent = 'Este navegador no puede mostrar la maqueta en 3D.'; }

// ---------- visita en 360° ----------
const PARADAS = {
  patio: { n: 'El patio', h: 11.9, pos: [-7.9, .35], p: 'El pino sube por el hueco y el sol de la mañana llega hasta el banco del fondo.', ini: [40, 4],
    ruta: [[40, 4, 84], [20, 40, 80], [-62, 3, 84], [52, 0, 76]], pins: [['salon', 58, -2, 'Entrar al salón'], ['agua', 165, -13, 'Ir al agua']] },
  salon: { n: 'El salón', h: 15.4, pos: [-1.15, 4.1], p: 'En invierno el sol pasa bajo la losa y cruza el suelo hasta la alfombra.', ini: [-20, -4],
    ruta: [[-20, -4, 84], [62, -4, 78], [160, -1, 84], [256, 2, 78]], pins: [['patio', 256, -4, 'Salir al patio'], ['agua', 214, -9, 'Salir al agua']] },
  agua: { n: 'El agua', h: 17.78, pos: [-7.2, -2.35], p: 'Se va la luz de fuera y la casa se enciende. La piscina lo repite todo.', ini: [40, 6],
    ruta: [[40, 6, 84], [8, 14, 80], [95, -2, 80], [235, 3, 84]], pins: [['patio', 352, -5, 'Entrar al patio'], ['salon', 45, 0, 'Entrar al salón']] }
};
const LAT0 = -55, LAT1 = 80;
if (hay3D) cerca($('visita'), () => {
  const cv = $('v360'), caja = $('visita'), r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = T.SRGBColorSpace;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 20);
  // trozo de esfera con el mismo encuadre que el render: rumbo 0 en el centro de la imagen
  const geo = new T.SphereGeometry(5, 96, 64, 0, 2 * Math.PI, (90 - LAT1) * R, (LAT1 - LAT0) * R); geo.scale(-1, 1, 1); geo.rotateY(-Math.PI / 2);
  const vacia = new T.DataTexture(new Uint8Array([20, 23, 27, 255]), 1, 1); vacia.colorSpace = T.SRGBColorSpace; vacia.needsUpdate = true;
  const mat = new T.ShaderMaterial({ uniforms: { a: { value: vacia }, b: { value: vacia }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){gl_FragColor=mix(texture2D(a,u),texture2D(b,u),k);\n#include <colorspace_fragment>\n}' });
  esc.add(new T.Mesh(geo, mat));
  const tex = {}, carga = $('v-carga'), barra = carga.firstElementChild;
  const lee = (url) => new Promise((ok, mal) => new T.TextureLoader().load(url, t => { t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; r.initTexture(t); ok(t); }, undefined, mal));
  const maxT = r.capabilities.maxTextureSize, gr = maxT >= 4608 ? '' : '-m';
  let act = 'patio', yaw = 40, pit = 4, fov = 84, vy = 0, vp = 0, tocado = false, enPantalla = false, auto = false, t0 = 0, cambio = null, hora = 11.9, dentro = 0;
  async function trae(k) {
    const P = PARADAS[k]; if (P.lista) return tex[k];
    if (!tex[k]) tex[k] = await lee(`/assets/concepto/v-${k}-s.webp`);
    if (!P.pide) P.pide = lee(`/assets/concepto/v-${k}${gr}.webp`).then(t => { const v = tex[k]; tex[k] = t; P.lista = true; if (mat.uniforms.a.value === v) mat.uniforms.a.value = t; if (mat.uniforms.b.value === v) mat.uniforms.b.value = t; v.dispose(); });
    return tex[k];
  }
  // botones de las paradas
  const dia = $('v-dia');
  dia.innerHTML = Object.entries(PARADAS).map(([k, P]) => `<button data-k="${k}" aria-pressed="false">${hhmm(P.h)}<b>${P.n}</b></button>`).join('');
  dia.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { toca(); para(); ir(b.dataset.k); } });
  let pins = [];
  function pinta(k) {
    const P = PARADAS[k];
    dia.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    $('v-n').textContent = P.n; $('v-p').textContent = P.p;
    $('v-pins').innerHTML = P.pins.map(p => `<button class="pin"><i aria-hidden="true"></i>${p[3]}</button>`).join('');
    pins = [...$('v-pins').children].map((el, i) => { const [k2, ra, la] = P.pins[i]; el.addEventListener('click', () => { toca(); para(); ir(k2); }); return { el, d: dir(ra, la) }; });
  }
  const dir = (ra, la) => new T.Vector3(Math.sin(ra * R) * Math.cos(la * R), Math.sin(la * R), -Math.cos(ra * R) * Math.cos(la * R));
  async function ir(k, primera) {
    if (k === act && !primera) return;
    if (cambio) return;
    carga.classList.add('si'); barra.style.width = '35%';
    let t; try { t = await trae(k); } catch (e) { carga.classList.remove('si'); return; }
    barra.style.width = '100%'; setTimeout(() => { carga.classList.remove('si'); barra.style.width = '0'; }, 350);
    const P = PARADAS[k];
    if (primera) { mat.uniforms.a.value = mat.uniforms.b.value = t; act = k; pinta(k); hora = P.h; [yaw, pit] = P.ini; $('v-h').textContent = hhmm(hora); return; }
    $('v-pins').innerHTML = ''; pins = []; mat.uniforms.b.value = t; mat.uniforms.k.value = 0;
    cambio = { k, t: performance.now(), h0: hora, y0: yaw, p0: pit, listo: false }; vy = vp = 0;
  }
  window.irAParada = k => { toca(); para(); $('visita').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); ir(k); };
  // recorrido automático: cada parada tiene su ruta de cámara
  const btA = $('v-auto'), DUR = 13000;
  function para() { if (!auto) return; auto = false; btA.setAttribute('aria-pressed', 'false'); btA.lastElementChild.textContent = 'Llévame tú'; }
  btA.addEventListener('click', () => { if (auto) return para(); auto = true; toca(); t0 = performance.now(); desde = [yaw, pit, fov]; btA.setAttribute('aria-pressed', 'true'); btA.lastElementChild.textContent = 'Parar'; });
  let desde = [40, 4, 84];
  const cerca360 = (a, b) => a + ((b - a + 540) % 360 - 180);
  function toca() { if (!tocado) { tocado = true; $('v-pista').classList.add('no'); } }
  arrastre(cv, (dx, dy, tipo) => { toca(); para(); const s = fov / cv.clientHeight; vy = -dx * s; vp = tipo === 'touch' ? 0 : dy * s; if (tipo === 'touch') pit = lim(pit + dy * s * .6, -26, 52); yaw += vy; pit = lim(pit + vp, -26, 52); });
  const med = () => { const w = caja.clientWidth, h = caja.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; };
  new ResizeObserver(med).observe(caja); med();
  const cono = $('cono'), v = new T.Vector3();
  function cuadro(ahora) {
    if (!enPantalla) return; requestAnimationFrame(cuadro); dibuja(ahora);
  }
  function dibuja(ahora) {
    const asp = cam.aspect; let zoom = 0;
    if (cambio) {
      const k = lim((ahora - cambio.t) / (reduce ? 1 : 1400), 0, 1), P = PARADAS[cambio.k];
      mat.uniforms.k.value = suave(lim(k * 1.6 - .5, 0, 1)); zoom = Math.sin(k * Math.PI) * 15; hora = mezcla(cambio.h0, P.h, suave(k)); $('v-h').textContent = hhmm(hora);
      if (k > .55 && !cambio.listo) { cambio.listo = true; pinta(cambio.k); }
      const yd = cerca360(cambio.y0, P.ini[0]); yaw = mezcla(cambio.y0, yd, suave(k)); pit = mezcla(cambio.p0, P.ini[1], suave(k));
      if (k === 1) { act = cambio.k; mat.uniforms.a.value = mat.uniforms.b.value; mat.uniforms.a.value = tex[act]; mat.uniforms.b.value = tex[act]; mat.uniforms.k.value = 0; cambio = null; t0 = ahora; desde = [yaw, pit, fov]; const s = Object.keys(PARADAS), q = s[(s.indexOf(act) + 1) % s.length]; trae(q).catch(() => { }); }
    } else if (auto) {
      const ruta = PARADAS[act].ruta, n = ruta.length, tt = Math.max(0, (ahora - t0) / DUR);
      if (tt >= 1) { const s = Object.keys(PARADAS), i = s.indexOf(act); if (i === s.length - 1) para(); else ir(s[i + 1]); }
      else { const q = tt * (n - 1), i = Math.floor(q), f = suave(q - i), A = i || tt * (n - 1) > 1 ? ruta[i] : desde, B = ruta[i + 1]; yaw = mezcla(cerca360(B[0], A[0]), B[0], f); pit = mezcla(A[1], B[1], f); fov = mezcla(A[2], B[2], f); }
    } else if (!tocado && !reduce) yaw += .025;
    else if (!cv.classList.contains('va')) { yaw += vy *= .93; pit = lim(pit + (vp *= .9), -26, 52); }
    // el campo visual se mide en horizontal en apaisado y en vertical en el móvil
    const fh = fov - zoom; cam.fov = asp > 1 ? 2 * Math.atan(Math.tan(fh * R / 2) / asp) / R : lim(fh * .98, 40, 74); cam.updateProjectionMatrix();
    cam.lookAt(dir(yaw, pit)); r.render(esc, cam);
    const w = caja.clientWidth, h = caja.clientHeight;
    pins.forEach(({ el, d }) => { v.copy(d).multiplyScalar(4).project(cam); const ve = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < .9; el.style.visibility = ve ? 'visible' : 'hidden'; if (ve) el.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px) translateY(-50%)`; });
    const pp = PARADAS[cambio && cambio.listo ? cambio.k : act].pos; cono.setAttribute('transform', `translate(${pp[0]} ${-pp[1]}) rotate(${yaw})`);
  }
  window.__v360 = { pon: (k, y, p, f) => { yaw = y; pit = p; if (f) fov = f; tocado = true; }, dibuja, ir, estado: () => ({ act, cambio: !!cambio, lista: !!PARADAS[act].lista }) };
  ir('patio', true).then(() => { visible(caja, x => { const antes = enPantalla; enPantalla = x; if (x && !antes) requestAnimationFrame(cuadro); }); trae('salon').catch(() => { }); });
});

// ---------- maqueta ----------
const LATITUD = 39.5 * R, EPOCAS = { dic: { d: -23.44, n: 'el 21 de diciembre', m: 13 }, sep: { d: 0, n: 'el 21 de septiembre', m: 13.95 }, jun: { d: 23.44, n: 'el 21 de junio', m: 14.03 } };
function sol(h, ep) { // elevación y acimut reales para Valencia
  const e = EPOCAS[ep], H = (h - e.m) * 15 * R, d = e.d * R, el = Math.asin(Math.sin(LATITUD) * Math.sin(d) + Math.cos(LATITUD) * Math.cos(d) * Math.cos(H));
  return { el, az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LATITUD) - Math.tan(d) * Math.cos(LATITUD)) + Math.PI };
}
function entra(s) { // metros de suelo del salón que toca el sol por debajo de la losa
  if (s.el <= .02) return -1; const f = -Math.cos(s.az); if (f <= .02) return 0;
  const perfil = Math.tan(s.el) / f, borde = -1.9, cristal = 2.42; return lim((borde + (3.25 - .34) / perfil) - cristal, 0, 6.3);
}
if (hay3D) cerca($('maqueta'), async () => {
  const cv = $('m3d'), caja = cv.parentElement;
  let D; try { D = await (await fetch('/assets/concepto/maqueta.json')).json(); } catch (e) { $('m-carga').textContent = 'No se ha podido cargar la maqueta. Recarga la página.'; return; }
  const bin = (s, C) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(u.buffer); };
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 5, 220), casa = new T.Group(), tapa = new T.Group(); casa.rotation.x = -Math.PI / 2; esc.add(casa); casa.add(tapa);
  const tl = new T.TextureLoader(), luz = async n => { const t = await tl.loadAsync(`/assets/concepto/${n}.webp`); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; };
  const [ce, ab, cu] = await Promise.all(['lm_cerrada', 'lm_abierta', 'lm_cub'].map(luz)), abre = { value: 0 };
  // la luz ambiente viene horneada; el sol y su sombra se calculan en directo
  const material = (l1, l2) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide }); m.onBeforeCompile = s => {
    s.uniforms.l1 = { value: l1 }; s.uniforms.l2 = { value: l2 }; s.uniforms.abre = abre;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;uniform sampler2D l1,l2;uniform float abre;').replace('#include <aomap_fragment>', 'vec3 hor=mix(texture2D(l1,vL).rgb,texture2D(l2,vL).rgb,abre);hor=pow(hor,vec3(2.2))*1.3;reflectedLight.indirectDiffuse*=hor;reflectedLight.indirectSpecular*=0.;');
  }; m.defines = { ...m.defines, USE_UV: '' }; return m; };
  const malla = (g, m) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(Float32Array.from(bin(g.p, Int16Array), x => x * D.esc), 3)); if (g.u) G.setAttribute('uv', new T.BufferAttribute(bin(g.u, Uint16Array), 2, true)); if (g.c) { const c = bin(g.c, Uint8Array), f = new Float32Array(c.length); for (let i = 0; i < c.length; i++) f[i] = Math.pow(c[i] / 255, 2.2); G.setAttribute('color', new T.BufferAttribute(f, 3)); } if (g.i) G.setIndex(new T.BufferAttribute(bin(g.i, Uint32Array), 1)); G.computeVertexNormals(); const o = new T.Mesh(G, m); o.castShadow = o.receiveShadow = true; return o; };
  casa.add(malla(D.base, material(ce, ab))); tapa.add(malla(D.cub, material(cu, cu)));
  // árboles
  const cor = new T.MeshStandardMaterial({ color: 0x9a7a60, roughness: 1, flatShading: true }), ho = new T.MeshStandardMaterial({ color: 0x87937a, roughness: 1, side: T.DoubleSide });
  D.arb.pos.forEach((p, i) => { const M = i ? D.arb.b : D.arb.a, g = new T.Group(), a = malla({ p: M.p, i: M.i }, cor), b = malla({ p: M.h }, ho), n = b.geometry.attributes.position, q = new Float32Array(n.count * 3); for (let k = 0; k < n.count; k++) { q[k * 3 + 2] = 1; } b.geometry.setAttribute('normal', new T.BufferAttribute(q, 3)); g.add(a, b); g.position.set(p[0], p[1], p[2]); g.scale.setScalar(p[3]); g.rotation.z = p[4]; casa.add(g); });
  const vi = new T.MeshPhysicalMaterial({ color: 0xbfd2d6, transparent: true, opacity: .2, roughness: .05, depthWrite: false }), cristales = (l, g) => l.forEach(b => { const o = new T.Mesh(new T.BoxGeometry(Math.max(b[1] - b[0], .01), Math.max(b[3] - b[2], .01), b[5] - b[4]), vi); o.position.set((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2); g.add(o); });
  cristales(D.vid, casa); cristales(D.vidCub, tapa);
  const ag = new T.Mesh(new T.PlaneGeometry(15.4, 4.3), new T.MeshStandardMaterial({ color: 0x7fa6ad, transparent: true, opacity: .72, roughness: .12 })); ag.position.set(-4.5, -5.25, -.055); ag.receiveShadow = true; casa.add(ag);
  // luz
  const amb = new T.HemisphereLight(0xffffff, 0xffffff, 2.6), s = new T.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -27, right: 27, top: 24, bottom: -24, near: 10, far: 140 }); s.shadow.bias = -.0004; s.shadow.normalBias = .035; s.shadow.radius = 2.4; esc.add(amb, s, s.target);
  // cámara
  let gi = -31, al = 27, dist = 65, vg = 0, sucio = true, enP = false, objetivo = 0, tocado = false; const cen = new T.Vector3(-.4, .6, -.6);
  const med = () => { const w = caja.clientWidth, h = caja.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); sucio = true; };
  new ResizeObserver(med).observe(caja); med();
  arrastre(cv, (dx, dy, t) => { tocado = true; vg = dx * .28; gi += vg; al = lim(al + dy * (t === 'touch' ? .1 : .22), 6, 82); sucio = true; });
  const zoom = k => { tocado = true; dist = lim(dist * k, 26, 84); sucio = true; }; $('m-mas').onclick = () => zoom(.84); $('m-menos').onclick = () => zoom(1.19);
  // etiquetas
  const PIN = [['patio', 'Patio', [-6.75, 2.55, 3.9]], ['salon', 'Salón', [.7, 6.9, 3.9]], ['agua', 'Agua', [-9, -5.2, .5]]], pins = PIN.map(([k, n, p]) => { const b = document.createElement('button'); b.className = 'pin'; b.innerHTML = `<i aria-hidden="true"></i>${n}`; b.setAttribute('aria-label', `Visitar: ${n}`); b.onclick = () => window.irAParada && window.irAParada(k); $('m-pins').append(b); return { b, p: new T.Vector3(...p), k }; });
  // sol
  let hora = 15.5, ep = 'dic'; const c1 = new T.Color(), frio = new T.Color('#8fb0d8'), blanco = new T.Color('#fff8ee'), oro = new T.Color('#ff9a4d');
  function luzDelDia() {
    const q = sol(hora, ep), dia = lim(q.el / (18 * R), 0, 1), alto = lim(q.el / (45 * R), 0, 1); s.position.set(Math.sin(q.az) * Math.cos(q.el), Math.max(Math.sin(q.el), .015), -Math.cos(q.az) * Math.cos(q.el)).multiplyScalar(70);
    s.intensity = q.el > 0 ? mezcla(2.9, 3.5, alto) * lim(q.el / (3 * R), 0, 1) : 0; s.color.copy(oro).lerp(blanco, Math.sqrt(dia)); amb.color.copy(frio).lerp(c1.set('#f4f3ef'), lim(q.el / (12 * R) + .25, 0, 1)); amb.intensity = mezcla(1.15, 2.05, lim(q.el / (16 * R) + .15, 0, 1));
    $('hora-o').textContent = hhmm(hora); const m = entra(q), f = m.toFixed(1).replace('.', ','), t = `A las ${hhmm(hora)}, ${EPOCAS[ep].n}, `;
    $('dato').textContent = m < 0 ? t + 'el sol está por debajo del horizonte.' : m < .05 ? t + 'la losa deja el salón entero a la sombra.' : t + `el sol entra ${f} metros en el salón.`; r.shadowMap.needsUpdate = true; sucio = true;
  }
  $('hora').addEventListener('input', e => { hora = +e.target.value; luzDelDia(); });
  document.querySelectorAll('.m-mes button').forEach(b => b.addEventListener('click', () => { ep = b.dataset.mes; document.querySelectorAll('.m-mes button').forEach(x => x.setAttribute('aria-pressed', x === b)); const L = { dic: [8, 18], sep: [8, 20], jun: [7, 21.5] }[ep]; $('hora').min = L[0]; $('hora').max = L[1]; hora = lim(hora, ...L); $('hora').value = hora; luzDelDia(); }));
  $('tapa').addEventListener('click', () => { objetivo = objetivo ? 0 : 1; $('tapa').setAttribute('aria-pressed', !!objetivo); $('tapa').textContent = objetivo ? 'Bajar la cubierta' : 'Levantar la cubierta'; if (objetivo && al < 40) { inc = 43; } sucio = true; });
  let inc = null, k = 0; const v = new T.Vector3(), sombras = tapa.children;
  r.shadowMap.autoUpdate = false;
  function dibuja() {
    if (Math.abs(objetivo - k) > .001) { k = reduce ? objetivo : k + (objetivo - k) * .075; if (Math.abs(objetivo - k) < .002) k = objetivo; abre.value = suave(k); tapa.position.z = suave(k) * 13; tapa.visible = k < .995; tapa.children.forEach(o => { if (o.material.vertexColors) { o.material.transparent = k > .3; o.material.opacity = 1 - suave(lim((k - .3) / .65, 0, 1)); o.castShadow = k < .5; } }); r.shadowMap.needsUpdate = true; sucio = true; }
    if (inc !== null) { al += (inc - al) * .06; sucio = true; if (Math.abs(inc - al) < .2) inc = null; }
    if (!cv.classList.contains('va') && Math.abs(vg) > .01) { gi += vg *= .92; sucio = true; }
    if (!tocado && !reduce) { gi += .035; sucio = true; }
    if (!sucio) return; sucio = false;
    const w = caja.clientWidth, h = caja.clientHeight, d = dist * (cam.aspect < 1.25 ? mezcla(1.45, 1, lim((cam.aspect - .7) / .55, 0, 1)) : 1); cam.position.set(Math.sin(gi * R) * Math.cos(al * R), Math.sin(al * R), Math.cos(gi * R) * Math.cos(al * R)).multiplyScalar(d).add(cen); cam.lookAt(cen); r.render(esc, cam);
    pins.forEach(({ b, p, k: id }) => { v.set(p.x, id === 'agua' ? p.z : mezcla(p.z, 1.9, abre.value), -p.y).project(cam); b.style.transform = `translate(${(v.x * .5 + .5) * w}px, ${(-v.y * .5 + .5) * h}px)`; });
  }
  const bucle = () => { if (!enP) return; requestAnimationFrame(bucle); dibuja(); };
  luzDelDia(); $('m-carga').remove(); window.__maq = { pon: o => { if ('gi' in o) gi = o.gi; if ('al' in o) al = o.al; if ('dist' in o) dist = o.dist; tocado = true; sucio = true; }, dibuja, estado: () => ({ k, enP }) };
  visible(caja, x => { const antes = enP; enP = x; if (x && !antes) { sucio = true; requestAnimationFrame(bucle); } });
});
