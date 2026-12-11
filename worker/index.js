// Worker del sitio. Sirve los archivos estáticos de dist/ y atiende /api/descarga:
// registra al lector en Brevo y le envía por correo el enlace al informe.
// Secretos (en Cloudflare, nunca en el repositorio): BREVO_API_KEY.
// Variables (wrangler.jsonc): BREVO_LISTA_DESCARGAS, BREVO_LISTA_BOLETIN, BREVO_LISTA_POSTULACIONES, BREVO_LISTA_APOYOS, REMITENTE_CORREO, REMITENTE_NOMBRE.

const CORREO_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const json = (datos, estado = 200) => new Response(JSON.stringify(datos), {
  status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function brevo(env, ruta, cuerpo) {
  const r = await fetch('https://api.brevo.com/v3' + ruta, {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok && r.status !== 204) throw new Error(`Brevo ${ruta} ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

function correoHtml(nombre, informe, enlace, origen) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F2F2F0;font-family:Montserrat,Arial,sans-serif;color:#0B0B0B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF">
<tr><td style="background:#0B0B0B;padding:24px 32px"><img src="${origen}/img/logo-blanco.png" alt="ideas para gobernar" width="120" style="display:block"></td></tr>
<tr><td style="padding:32px">
<p style="margin:0 0 16px;font-size:16px">Hola, ${esc(nombre)}:</p>
<p style="margin:0 0 16px;font-size:16px;line-height:1.6">Gracias por tu interés en nuestro trabajo. Aquí tienes el informe que descargaste:</p>
<p style="margin:0 0 24px;font-size:20px;font-weight:700;line-height:1.3">${esc(informe.titulo)}</p>
<p style="margin:0 0 32px"><a href="${enlace}" style="background:#0B0B0B;color:#FFFFFF;text-decoration:none;padding:14px 24px;font-weight:700;font-size:13px;letter-spacing:.1em;text-transform:uppercase;display:inline-block">Descargar el informe</a></p>
<p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#55554F">Más informes y observatorios en <a href="${origen}" style="color:#0B0B0B">ideasparagobernar.com</a>.</p>
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #DCDCD7;font-size:12px;line-height:1.5;color:#55554F">Fundación Ideas para Gobernar. Recibes este correo porque solicitaste un informe en nuestro sitio. Si quieres que borremos tus datos, responde a este mensaje.</td></tr>
</table></td></tr></table></body></html>`;
}

async function descarga(request, env, ctx) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'Solicitud inválida' }, 400); }
  if (d.sitio_web) return json({ ok: true, correo: false }); // trampa para robots
  const nombre = String(d.nombre || '').trim().slice(0, 120);
  const correo = String(d.correo || '').trim().toLowerCase().slice(0, 160);
  const publico = String(d.publico || '').trim().slice(0, 80);
  if (!nombre || !CORREO_OK.test(correo)) return json({ ok: false, error: 'Revisa tu nombre y correo' }, 400);

  const origen = new URL(request.url).origin;
  const catalogo = await env.ASSETS.fetch(new Request(origen + '/datos/informes.json')).then((r) => r.json());
  const informe = catalogo.find((i) => i.id === d.informe);
  if (!informe) return json({ ok: false, error: 'Informe no encontrado' }, 404);
  if (!env.BREVO_API_KEY) return json({ ok: true, correo: false });

  const listas = [Number(env.BREVO_LISTA_DESCARGAS)];
  if (d.boletin && env.BREVO_LISTA_BOLETIN) listas.push(Number(env.BREVO_LISTA_BOLETIN));
  const enlace = origen + informe.archivo;
  try {
    await Promise.all([
      brevo(env, '/contacts', {
        email: correo, updateEnabled: true, listIds: listas.filter(Boolean),
        attributes: { FIRSTNAME: nombre, PUBLICO: publico, ULTIMO_INFORME: informe.titulo },
      }),
      brevo(env, '/smtp/email', {
        sender: { email: env.REMITENTE_CORREO, name: env.REMITENTE_NOMBRE },
        to: [{ email: correo, name: nombre }],
        replyTo: { email: env.REMITENTE_CORREO, name: env.REMITENTE_NOMBRE },
        subject: `Tu informe: ${informe.titulo}`,
        htmlContent: correoHtml(nombre, informe, enlace, origen),
        tags: ['descarga-informe', informe.id],
      }),
    ]);
    return json({ ok: true, correo: true });
  } catch (e) {
    console.error(e.message);
    return json({ ok: true, correo: false }); // el lector igual ve el informe
  }
}

const ETIQUETAS = {
  nombre: 'Nombre', correo: 'Correo', telefono: 'Teléfono', ciudad: 'Ciudad y país', ocupacion: 'Ocupación',
  linea: 'Línea de interés', motivacion: 'Motivación', organizacion: 'Organización', cargo: 'Cargo',
  entidad: 'Tipo de organización', propuesta: 'Propuesta', aporte: 'Tipo de apoyo', monto: 'Monto aproximado', mensaje: 'Mensaje',
};
const TIPOS = {
  miembro: ['Postulación a miembro activo', 'Recibimos tu postulación', 'Gracias por postularte como miembro activo de la Fundación. El Consejo Estratégico revisa cada solicitud y te escribiremos pronto con los siguientes pasos.'],
  amigo: ['Nuevo amigo de la Fundación (apoyo o donación)', 'Gracias por querer apoyarnos', 'Gracias por querer apoyar a Ideas para Gobernar. Te escribiremos pronto con las instrucciones para hacer tu aporte.'],
  aliado: ['Propuesta de alianza', 'Recibimos tu propuesta', 'Gracias por proponernos una alianza. Revisaremos tu propuesta y te contactaremos para agendar una conversación.'],
};

function cajaCorreo(titulo, cuerpo, origen) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F2F2F0;font-family:Montserrat,Arial,sans-serif;color:#0B0B0B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF">
<tr><td style="background:#0B0B0B;padding:24px 32px"><img src="${origen}/img/logo-blanco.png" alt="ideas para gobernar" width="120" style="display:block"></td></tr>
<tr><td style="padding:32px"><p style="margin:0 0 16px;font-size:20px;font-weight:700">${esc(titulo)}</p>${cuerpo}</td></tr>
</table></td></tr></table></body></html>`;
}

// "Quiero apoyar" (amigo) va a la lista de Apoyos y donantes; miembro activo y aliado, a Postulaciones.
function listaPostulacion(env, tipo) {
  const id = tipo === 'amigo' ? env.BREVO_LISTA_APOYOS : env.BREVO_LISTA_POSTULACIONES;
  return Number(id) || 0;
}

async function postulacion(request, env) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'Solicitud inválida' }, 400); }
  if (d.sitio_web) return json({ ok: true });
  const tipo = TIPOS[d.tipo] ? d.tipo : null;
  const limpio = {};
  for (const k of Object.keys(ETIQUETAS)) if (d[k]) limpio[k] = String(d[k]).trim().slice(0, 2000);
  limpio.correo = (limpio.correo || '').toLowerCase();
  if (!tipo || !limpio.nombre || !CORREO_OK.test(limpio.correo) || !d.datos) {
    return json({ ok: false, error: 'Revisa los campos obligatorios' }, 400);
  }
  if (!env.BREVO_API_KEY) return json({ ok: false, sin_envio: true });

  const origen = new URL(request.url).origin;
  const [asunto, saludo, texto] = TIPOS[tipo];
  const filas = Object.entries(limpio).map(([k, v]) =>
    `<tr><td style="padding:6px 12px 6px 0;font-weight:700;vertical-align:top;font-size:14px">${ETIQUETAS[k]}</td><td style="padding:6px 0;font-size:14px;white-space:pre-wrap">${esc(v)}</td></tr>`).join('');
  const remitente = { email: env.REMITENTE_CORREO, name: env.REMITENTE_NOMBRE };
  try {
    await Promise.all([
      brevo(env, '/smtp/email', {
        sender: remitente, to: [remitente], replyTo: { email: limpio.correo, name: limpio.nombre },
        subject: `${asunto}: ${limpio.nombre}`,
        htmlContent: cajaCorreo(asunto, `<table role="presentation" cellpadding="0" cellspacing="0">${filas}</table><p style="font-size:13px;color:#55554F;margin-top:24px">Responde a este correo para escribirle directamente.</p>`, origen),
        tags: ['postulacion', tipo],
      }),
      brevo(env, '/smtp/email', {
        sender: remitente, to: [{ email: limpio.correo, name: limpio.nombre }], replyTo: remitente,
        subject: saludo,
        htmlContent: cajaCorreo(saludo, `<p style="font-size:16px;line-height:1.6;margin:0 0 16px">Hola, ${esc(limpio.nombre)}:</p><p style="font-size:16px;line-height:1.6;margin:0">${texto}</p>`, origen),
        tags: ['postulacion-acuse', tipo],
      }),
      listaPostulacion(env, tipo) ? brevo(env, '/contacts', {
        email: limpio.correo, updateEnabled: true, listIds: [listaPostulacion(env, tipo)],
        attributes: { FIRSTNAME: limpio.nombre },
      }) : null,
    ]);
    return json({ ok: true });
  } catch (e) {
    console.error(e.message);
    return json({ ok: false, sin_envio: true });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/descarga') {
      if (request.method !== 'POST') return json({ ok: false }, 405);
      return descarga(request, env, ctx);
    }
    if (url.pathname === '/api/postulacion') {
      if (request.method !== 'POST') return json({ ok: false }, 405);
      return postulacion(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
