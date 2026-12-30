// Avant Studio · cabecera procedural (WebGL). Variante 3 · movimiento 0,6 · oscuro por defecto, claro con data-luz="claro"
(function(){
  const cv = document.querySelector('[data-hero-canvas]'); if (!cv) return;
  const gl = cv.getContext('webgl', {antialias:false, alpha:false}); if (!gl) { cv.style.background = 'var(--bg)'; return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FS = `
precision highp float; varying vec2 v;
uniform vec2 uRes; uniform float uT; uniform vec2 uM; uniform vec2 uVel; uniform float uE;
uniform float uDark, uFlow, uPull; uniform float uSeed, uScale;
vec3 pm(vec3 x){return mod(((x*34.)+1.)*x,289.);}
float sn(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod(i,289.);vec3 p=pm(pm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));vec3 mm=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);mm=mm*mm;mm=mm*mm;vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;mm*=1.79284291400159-.85373472095314*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(mm,g);}
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  float ra = uRes.x/uRes.y;
  vec2 p = v - 0.5; p.x *= ra;
  vec2 mp = uM - 0.5; mp.x *= ra;
  float d = length(p - mp);
  // el campo se deja arrastrar hacia el cursor (como la cabecera A) y conserva su inercia
  float pull = exp(-d*d*6.0) * (0.35 + 0.65*uE) * uPull;
  p += (mp - p) * pull * 0.35;
  p -= uVel * exp(-d*d*8.0) * 0.6 * uPull;
  p *= uScale; p += uSeed;
  float tt = uT * 0.08 * uFlow;
  float n1 = sn(p*0.55 + vec2(tt*0.6, -tt*0.4));
  float n2 = sn(p*0.62 + vec2(-tt*0.5, tt*0.3) + n1*0.35);
  float n3 = sn(p*1.1 + vec2(tt*0.2, -tt*0.6) + n2*0.3);
  vec3 orange = vec3(1.0, 0.29, 0.05), red = vec3(0.92, 0.12, 0.03);
  vec3 col;
  // «pliegue» suave: una curva de nivel del ruido hace de canto de cristal (sombra + brillo)
  float f = n2 + 0.18*n3;
  // zona tranquila abajo a la izquierda, donde va el titular
  float calm = smoothstep(0.15, 0.85, length((v - vec2(0.12, 0.18))*vec2(1.0, 1.25)));
  float edgeD = exp(-pow((f - 0.05)/0.03, 2.0)) * mix(0.15, 1.0, calm);   // núcleo oscuro del canto
  float edgeH = exp(-pow((f - 0.12)/0.045, 2.0)) * mix(0.2, 1.0, calm);   // brillo justo al lado
  float liquid = smoothstep(-0.15, 0.6, n1) * smoothstep(0.02, 0.3, f) * mix(0.45, 1.0, calm);   // el naranja vive a un lado del canto
  if (uDark < 0.5) {
    vec3 bg = vec3(0.925, 0.912, 0.882);
    col = mix(bg, vec3(0.972,0.962,0.938), smoothstep(-0.4, 0.8, n3));
    col = mix(col, vec3(0.66,0.65,0.63), smoothstep(0.2, 0.9, -n2)*0.55);      // grises profundos
    col = mix(col, mix(orange, red, smoothstep(0.5, 1.0, n1)*0.4), liquid*0.95);
    col = mix(col, vec3(1.0), edgeH*0.75);
    col = mix(col, vec3(0.04), edgeD*0.85);
  } else {
    vec3 bg = vec3(0.035, 0.035, 0.04);
    col = mix(bg, vec3(0.10,0.10,0.105), smoothstep(-0.3, 0.9, n3)*0.8);
    col = mix(col, mix(orange*0.9, red*0.8, smoothstep(0.5, 1.0, n1)*0.4), liquid*0.95);
    col = mix(col, vec3(0.92,0.90,0.86), edgeH*0.42);
    col = mix(col, vec3(0.0), edgeD*0.9);
  }
  // luz cálida bajo el cursor
  col += orange * exp(-d*d*26.0) * 0.16 * (0.4 + 0.6*uE) * (uDark > 0.5 ? 1.0 : 0.6);
  float vig = 1.0 - smoothstep(0.25, 1.3, length(v - vec2(0.6, 0.5))*1.35);
  col *= mix(uDark > 0.5 ? 0.6 : 0.95, 1.0, vig);
  col += (hash(gl_FragCoord.xy + fract(uT)*61.) - 0.5) * 0.03;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
  const VS = 'attribute vec2 p; varying vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }';
  function sh(t,s){ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); return o; }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr,0,'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.style.background = 'var(--bg)'; return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const U = n => gl.getUniformLocation(pr, n);
  const SEED = 8.1, SCALE = 1.15, FLOW = 0.6, PULL = 1.0;
  function resize(){ const dpr = Math.min(devicePixelRatio||1, 1.5); const r = cv.getBoundingClientRect(); cv.width = Math.max(1, Math.round(r.width*dpr)); cv.height = Math.max(1, Math.round(r.height*dpr)); gl.viewport(0,0,cv.width,cv.height); }
  resize(); addEventListener('resize', resize);
  const host = cv.parentElement;
  const M = {x:.72, y:.6, tx:.72, ty:.6, e:0, te:0, vx:0, vy:0, lx:.72, ly:.6};
  host.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); M.tx = (e.clientX-r.left)/r.width; M.ty = 1 - (e.clientY-r.top)/r.height; M.te = 1; }, {passive:true});
  host.addEventListener('pointerleave', () => M.te = 0);
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(cv);
  let t = 14, last = performance.now();
  function frame(now){
    const dt = Math.min((now-last)/1000, 0.05); last = now;
    if (!reduce) t += dt;
    M.x += (M.tx - M.x)*0.06; M.y += (M.ty - M.y)*0.06; M.e += (M.te - M.e)*0.04;
    const vx = M.x - M.lx, vy = M.y - M.ly; M.lx = M.x; M.ly = M.y;
    M.vx += (vx*6 - M.vx)*0.15; M.vy += (vy*6 - M.vy)*0.15;
    gl.uniform2f(U('uRes'), cv.width, cv.height); gl.uniform1f(U('uT'), t);
    gl.uniform2f(U('uM'), M.x, M.y); gl.uniform2f(U('uVel'), M.vx*(cv.width/cv.height), M.vy); gl.uniform1f(U('uE'), M.e);
    gl.uniform1f(U('uDark'), document.documentElement.dataset.luz === 'claro' ? 0 : 1); gl.uniform1f(U('uFlow'), reduce ? 0 : FLOW); gl.uniform1f(U('uPull'), PULL);
    gl.uniform1f(U('uSeed'), SEED); gl.uniform1f(U('uScale'), SCALE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    window.__heroReady = true;
    if (visible && !reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  addEventListener('avant:tema', () => requestAnimationFrame(frame));
})();
