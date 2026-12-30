# Web de Avant Studio · Guía para subirla

Web estática en HTML, CSS y JavaScript, sin React ni framework. No hay que compilar nada y **no hay backend que mantener**: lo que hay en `public/` es lo que se sirve.

## Qué hay en la carpeta

| Carpeta | Qué es |
|---|---|
| `public/` | La web completa. Es la raíz del dominio. |
| `servidor/nginx.ejemplo.conf` | Configuración de ejemplo para Nginx. |
| `servidor/apache.ejemplo.htaccess` | Lo mismo para un alojamiento con Apache. |
| `servidor/server.mjs` | Servidor de archivos en Node, sin dependencias. Opcional: para verla en local o si preferís servirla con Node. |

## 1. Verla en local

Con Node 20 o superior:

```bash
cd servidor
node server.mjs         # http://localhost:3000
```

Con `PORT=8080` se cambia el puerto y con `NOINDEX=1` se pide a los buscadores que no la indexen.

## 2. Alojarla

Vale cualquier alojamiento que sirva archivos: Nginx (partir de `nginx.ejemplo.conf`), Apache (`apache.ejemplo.htaccess`) o un servicio de webs estáticas.

La web tiene que ir en la **raíz** de un dominio o subdominio (por ejemplo, `pruebas.avantstudio.es`). En una subcarpeta no funciona, porque las rutas empiezan por `/`.

Hace falta que el servidor:
- Abra el `index.html` de cada carpeta (`/contacto/` → `/contacto/index.html`).
- Admita peticiones por rangos (`Range`) en los `.mp4`. Sin eso, los vídeos no se ven en iPhone.
- Devuelva `404.html`, con código 404, en las páginas que no existen.

Mientras esté en pruebas, protegerla con usuario y contraseña y pedir que no se indexe (`X-Robots-Tag: noindex`; está comentado en los dos ejemplos).

## 3. Contacto

No hay formulario. Los botones abren el programa de correo de quien visita la web, con un mensaje nuevo a `hola@avantstudio.es` y el asunto puesto según la página. Al lado hay un botón para copiar la dirección, para quien no tenga un programa de correo configurado. Los navegadores solo dejan copiar con HTTPS o en `localhost`; si no, se usa un método alternativo.

El buzón `hola@avantstudio.es` tiene que existir y leerse antes de abrir la web.

## 4. Antes de abrirla al público

- [ ] Que `hola@avantstudio.es` reciba correo.
- [ ] Aviso legal: lleva los nombres y el correo. No lleva NIF ni domicilio, por decisión del equipo (28 dic 2026). La ley los pide a las webs que ofrecen servicios (LSSI, art. 10), así que conviene que lo decidáis con un gestor antes de abrir.
- [ ] Privacidad: si el proveedor del correo o del alojamiento guarda datos fuera de la Unión Europea, avisar para añadirlo.
- [ ] Certificado HTTPS y redirección de `http` y `www` a `https://avantstudio.es`.
- [ ] Si el dominio final no es `avantstudio.es`, avisar: está escrito en las etiquetas de cada página, en `sitemap.xml` y en `robots.txt`.
- [ ] Verla en un iPhone y en un Android reales, y pulsar un botón de correo en cada uno.
- [ ] Quitar la contraseña y el `noindex`.
- [ ] Dar de alta el dominio en Google Search Console y enviar `https://avantstudio.es/sitemap.xml`.

## 5. Cambios y nuevas versiones

El diseño y los textos se generan aparte. Cada versión nueva sustituye **toda** la carpeta `public/`, así que conviene no editar ahí a mano: el cambio se perdería. Si hay que tocar algo, mejor avisar para incluirlo en el origen.

La política de seguridad (`Content-Security-Policy`) lleva las huellas de los fragmentos de código de las páginas. En cada versión nueva, copiar también esa línea del ejemplo.

## 6. Datos técnicos

- Sin cookies, sin analítica y sin peticiones a terceros. Las tipografías están en `public/assets/fuentes/`, con licencia libre (OFL).
- Los vídeos tienen una versión ligera para pantallas de hasta 860 px (`assets/video/m/`). La del showreel es vertical.
- La cabecera de la portada usa WebGL y la maqueta de `/conceptos/arquitectura/` usa three.js, incluido en la carpeta.
- Las dos páginas de `/conceptos/` y las legales llevan `noindex`. La de contacto sí se indexa, con los nombres y las fotos.
- Si se añade analítica u otro servicio externo, hay que permitirlo en la `Content-Security-Policy` y, si usa cookies, pedir consentimiento.
