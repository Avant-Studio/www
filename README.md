# Avant Studio · www

Sitio estático de Avant Studio, publicado en <https://avantstudio.es> con GitHub Pages.

## Estructura

- `public/`: raíz del sitio web (se despliega tal cual, sin paso de compilación). `public/CNAME` configura el dominio personalizado `avantstudio.es`.
- `servidor/`: servidor opcional de Node para previsualizar en local y ejemplos de configuración para Nginx/Apache.
- `LEEME.md`: guía original del paquete de producción.
- `.github/workflows/deploy-pages.yml`: despliegue automático en cada push a `main` (también manual desde la pestaña **Actions**).

## Despliegue

En GitHub, el repositorio debe tener **Settings → Pages → Build and deployment → Source** configurado como **GitHub Actions** (el workflow no cambia esta opción por sí solo). El entorno `github-pages` se crea automáticamente al desplegar.

Para servir el dominio desde GitHub Pages, el DNS de `avantstudio.es` debe apuntar a GitHub:

- Registros `A` del dominio raíz (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Registros `AAAA` (opcionales): `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
- Registro `CNAME` para `www`: `avant-studio.github.io`

Una vez propagado el DNS y emitido el certificado, activa **Enforce HTTPS** en **Settings → Pages**.

## Vista local

```bash
cd servidor
node server.mjs
```

La web queda disponible en `http://localhost:3000` (requiere Node 20 o superior).
