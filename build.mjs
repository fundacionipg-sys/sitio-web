// Generador del sitio de Ideas para Gobernar. Sin dependencias: `node build.mjs` arma la carpeta dist/.
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.dirname(new URL(import.meta.url).pathname);
const DIST = path.join(RAIZ, 'dist');
const leer = (p) => fs.readFileSync(path.join(RAIZ, p), 'utf8');
const json = (p) => JSON.parse(leer(p));

const config = json('data/config.json');
const informes = json('data/informes.json')
  .filter((i) => i.publicado)
  .sort((a, b) => b.fecha.localeCompare(a.fecha));
const observatorios = json('data/observatorios.json');

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fechaLarga = (f) => { const [a, m] = f.split('-'); return `${MESES[+m - 1]} de ${a}`; };
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function tarjetaInforme(i) {
  const enlace = i.archivo
    ? `<button type="button" class="boton contorno" data-informe="${esc(i.id)}">Descargar</button>`
    : i.enlace
      ? `<a class="boton contorno" href="${esc(i.enlace)}" target="_blank" rel="noopener">Descargar</a>`
      : `<a class="boton contorno" href="mailto:${config.correo}?subject=${encodeURIComponent('Solicitud: ' + i.titulo)}">Solicitar</a>`;
  return `<article class="informe">
  <p class="antetitulo">${esc(i.linea)} · ${fechaLarga(i.fecha)}</p>
  <h3>${esc(i.titulo)}</h3>
  <p>${esc(i.resumen)}</p>
  <div class="informe-pie">${enlace}${i.tipo ? `<span class="etiqueta">${esc(i.tipo)}</span>` : ''}</div>
</article>`;
}

function tarjetaObservatorio(o) {
  const activo = o.estado === 'activo';
  return `<${activo ? `a href="${o.ruta}"` : 'article'} class="observatorio${activo ? '' : ' en-preparacion'}">
  <p class="antetitulo">${activo ? 'Actualización ' + esc(o.frecuencia) : 'En preparación'}</p>
  <h3>${esc(o.nombre)}</h3>
  <p>${esc(o.descripcion)}</p>
  ${activo ? '<strong class="flecha">Ver tablero</strong>' : ''}
</${activo ? 'a' : 'article'}>`;
}

const bloques = {
  informes_lista: informes.map(tarjetaInforme).join('\n'),
  informes_recientes: informes.slice(0, 3).map(tarjetaInforme).join('\n'),
  observatorios_tarjetas: observatorios.map(tarjetaObservatorio).join('\n'),
  boletin: leer('src/partials/boletin.html'),
  correo: config.correo,
  brevo_form: config.brevoForm || '',
};

const rellenar = (txt) => txt.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in bloques ? bloques[k] : m));
const cabecera = leer('src/partials/cabecera.html');
const pie = leer('src/partials/pie.html');

function pagina(archivo) {
  let txt = leer(archivo);
  const m = txt.match(/^<!--(\{[\s\S]*?\})-->\n?/);
  const meta = m ? JSON.parse(m[1]) : {};
  if (m) txt = txt.slice(m[0].length);
  const titulo = meta.titulo ? `${meta.titulo} | Ideas para Gobernar` : 'Ideas para Gobernar';
  const desc = meta.descripcion || config.descripcion;
  const url = config.url + (meta.ruta || '/');
  const head = rellenar(cabecera)
    .replace(/%TITULO%/g, esc(titulo)).replace(/%DESC%/g, esc(desc)).replace(/%URL%/g, url)
    .replace('%EXTRA%', meta.extra || '');
  return head + rellenar(txt) + rellenar(pie);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.cpSync(path.join(RAIZ, 'public'), DIST, { recursive: true });
const recorrer = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? recorrer(path.join(dir, e.name)) : [path.join(dir, e.name)]);
for (const abs of recorrer(path.join(RAIZ, 'src/pages'))) {
  const rel = path.relative(path.join(RAIZ, 'src/pages'), abs);
  if (!rel.endsWith('.html') || path.basename(rel).startsWith('_')) continue;
  const destino = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, pagina(path.relative(RAIZ, abs)));
  console.log('  ' + rel);
}
// Lista pública de informes descargables: la usan la ventana de descarga y el Worker que envía el correo.
fs.mkdirSync(path.join(DIST, 'datos'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'datos/informes.json'), JSON.stringify(
  informes.filter((i) => i.archivo).map(({ id, titulo, archivo }) => ({ id, titulo, archivo })), null, 2));
console.log(`Listo: ${informes.length} informes publicados, ${observatorios.length} observatorios.`);
