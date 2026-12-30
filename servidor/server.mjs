// Servidor de la web de Avant Studio. Node 20 o superior.
// Sirve la carpeta ../public. Es opcional: vale cualquier servidor de archivos. No tiene dependencias.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(process.env.PUBLIC_DIR || path.join(AQUI, '..', 'public'));
const PUERTO = Number(process.env.PORT || 3000);
const PRUEBAS = process.env.NOINDEX === '1';        // 1 en el entorno de pruebas: los buscadores no lo indexan

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.mp4': 'video/mp4' };
const TEXTO = new Set(['.html', '.css', '.js', '.json', '.txt', '.xml', '.svg', '.webmanifest']);
const SEGURIDAD = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'sha256-Fp8tYVKyiMDr35Ovx/XS3sDG0DWBDcIfOQGUmo2jSaU=' 'sha256-uny99p3mhDAZLhtUurJ0nGH8uXq24y8TLPSyW3b15mA='; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Strict-Transport-Security': 'max-age=15552000',
  ...(PRUEBAS ? { 'X-Robots-Tag': 'noindex, nofollow' } : {})
};
const comprimidos = new Map();

const responde = (res, estado, cuerpo, cab = {}) => { res.writeHead(estado, { ...SEGURIDAD, ...cab }); res.end(cuerpo); };

function estatico(req, res) {
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return responde(res, 400, 'Petición no válida'); }
  let f = path.join(RAIZ, path.normalize(ruta));
  if (ruta.includes('\0') || (f !== RAIZ && !f.startsWith(RAIZ + path.sep))) return responde(res, 403, 'No permitido');
  let st = fs.statSync(f, { throwIfNoEntry: false });
  if (st?.isDirectory()) {
    if (!ruta.endsWith('/')) return responde(res, 301, '', { Location: ruta.replace(/^\/+/, '/') + '/' });
    f = path.join(f, 'index.html'); st = fs.statSync(f, { throwIfNoEntry: false });
  }
  let estado = 200;
  if (!st?.isFile()) { f = path.join(RAIZ, '404.html'); st = fs.statSync(f); estado = 404; }

  const ext = path.extname(f), etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
  // las fuentes no cambian nunca; imágenes y vídeos, un día; lo demás se comprueba en cada visita
  const cache = ext === '.woff2' ? 'public, max-age=31536000, immutable' : TEXTO.has(ext) ? 'no-cache' : 'public, max-age=86400';
  const cab = { 'Content-Type': TIPOS[ext] || 'application/octet-stream', 'Cache-Control': cache, ETag: etag };
  if (estado === 200 && req.headers['if-none-match'] === etag) return responde(res, 304, undefined, cab);

  if (TEXTO.has(ext)) {
    cab.Vary = 'Accept-Encoding'; const ac = String(req.headers['accept-encoding'] || '');
    const m = /\bbr\b/.test(ac) ? 'br' : /\bgzip\b/.test(ac) ? 'gzip' : '';
    const clave = f + etag + m; let c = comprimidos.get(clave);
    if (!c) { const d = fs.readFileSync(f); c = m === 'br' ? zlib.brotliCompressSync(d, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : m ? zlib.gzipSync(d) : d; comprimidos.set(clave, c); }
    if (m) cab['Content-Encoding'] = m;
    cab['Content-Length'] = c.length;
    return responde(res, estado, req.method === 'HEAD' ? undefined : c, cab);
  }
  // vídeos por trozos: Safari (iPhone) no los reproduce sin esto
  cab['Accept-Ranges'] = 'bytes';
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let ini = 0, fin = st.size - 1;
  if (r && (r[1] || r[2])) {
    ini = r[1] ? Number(r[1]) : Math.max(0, st.size - Number(r[2])); if (r[1] && r[2]) fin = Math.min(fin, Number(r[2]));
    if (ini > fin || ini >= st.size) return responde(res, 416, '', { 'Content-Range': `bytes */${st.size}` });
    estado = 206; cab['Content-Range'] = `bytes ${ini}-${fin}/${st.size}`;
  }
  cab['Content-Length'] = fin - ini + 1; res.writeHead(estado, { ...SEGURIDAD, ...cab });
  if (req.method === 'HEAD') return res.end();
  const s = fs.createReadStream(f, { start: ini, end: fin }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return responde(res, 405, '', { Allow: 'GET, HEAD' });
  estatico(req, res);
}).listen(PUERTO, () => {
  console.log(`Web de Avant Studio en http://localhost:${PUERTO}${PRUEBAS ? ' (pruebas: no se indexa)' : ''}`);
});
