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
- Vistas previas (Settings → Builds → Previews Base, Preview command `npx wrangler preview`): Cloudflare usa `npx wrangler preview`, que lee el bloque `previews` de `wrangler.jsonc` (variables sin recursos de producción).

## Cómo publicar un informe

1. Agregar el PDF en `public/informes/` (o un enlace externo).
2. Agregar su ficha en `data/informes.json` con `"publicado": true`.
3. Abrir un pull request. Cloudflare genera una vista previa; al aprobarlo y fusionarlo, sale al sitio.

## Cómo actualizar un tablero

Reemplazar los JSON de `public/datos/<observatorio>/` con la nueva edición y abrir un pull request.

## Descarga de informes con registro

Los informes con `archivo` (un PDF en `public/informes/`) abren una ventana que pide nombre, correo y tipo de público. Al enviarla, el lector ve el informe y puede descargarlo, y el Worker (`worker/index.js`, ruta `/api/descarga`):

1. Crea o actualiza el contacto en Brevo (listas `BREVO_LISTA_DESCARGAS` y, si acepta, `BREVO_LISTA_BOLETIN`; campos `FIRSTNAME`, `PUBLICO`, `ULTIMO_INFORME`).
2. Le envía un correo desde contacto@ideasparagobernar.com con el enlace al informe.

Los formularios de Participa (`/api/postulacion`) también guardan el contacto: "Quiero apoyar" va a la lista `BREVO_LISTA_APOYOS` y las postulaciones de miembro activo o aliado a `BREVO_LISTA_POSTULACIONES`. Los IDs de las listas están en `vars` de `wrangler.jsonc` (las vistas previas los dejan vacíos para no escribir en Brevo).

La clave de Brevo es el secreto `BREVO_API_KEY` en Cloudflare. Sin ella, el lector igual ve y descarga el informe, pero no se envía correo ni se guarda el contacto.

## Movimiento

`public/css/movimiento.css` y `public/js/movimiento.js`: red de ideas en la portada, botones que se llenan y bloques que entran al bajar. Todo se apaga si el visitante pide menos movimiento en su equipo.
