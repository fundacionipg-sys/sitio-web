# Sitio web de Ideas para Gobernar

Código de www.ideasparagobernar.com. Es un sitio estático, sin dependencias, que publica Cloudflare cada vez que cambia la rama `main`.

## Cómo se arma

- `node build.mjs` genera la carpeta `dist/`, que es lo que se publica.
- `src/pages/` tiene las páginas, `src/partials/` la cabecera, el pie y el boletín, `public/` los estilos, imágenes, scripts y datos de los tableros.
- `data/informes.json` lista los informes. Solo salen en el sitio los que tienen `"publicado": true`.
- `data/observatorios.json` lista los observatorios.
- `data/config.json` guarda el correo y la dirección del formulario de Brevo (`brevoForm`).

## Configuración en Cloudflare

El sitio se publica como un Worker con archivos estáticos (`wrangler.jsonc`).

- Nombre del proyecto: `ideasparagobernar` (debe coincidir con `name` en `wrangler.jsonc`)
- Build command: `node build.mjs`
- Deploy command: `npx wrangler deploy`
- Rama de producción: `main`

## Cómo publicar un informe

1. Agregar el PDF en `public/informes/` (o un enlace externo).
2. Agregar su ficha en `data/informes.json` con `"publicado": true`.
3. Abrir un pull request. Cloudflare genera una vista previa; al aprobarlo y fusionarlo, sale al sitio.

## Cómo actualizar un tablero

Reemplazar los JSON de `public/datos/<observatorio>/` con la nueva edición y abrir un pull request.
