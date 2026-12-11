// Formularios de Participa: miembro activo, amigo (apoyo o donación) y aliado.
(function () {
  var dialogo = document.getElementById('postulacion');
  if (!dialogo || !document.querySelector('[data-postular]')) return;
  var form = document.getElementById('form-postulacion');
  var TEXTOS = {
    miembro: ['Miembro activo', 'Postúlate para ser miembro activo', 'Cuéntanos quién eres y en qué te gustaría aportar. El Consejo Estratégico revisa cada postulación y te contactaremos con los siguientes pasos.', 'Recibimos tu postulación. Te escribiremos pronto con los siguientes pasos.'],
    amigo: ['Amigo de la Fundación', 'Apoya a Ideas para Gobernar', 'Estamos habilitando la donación en línea. Déjanos tus datos y te enviamos las instrucciones para hacer tu aporte, o te contactamos si prefieres apoyar con tu tiempo.', 'Gracias por tu apoyo. Te enviaremos las instrucciones para hacer tu aporte.'],
    aliado: ['Aliado', 'Propón una alianza', 'Cuéntanos sobre tu organización y la idea que tienes en mente. Te responderemos para agendar una conversación.', 'Recibimos tu propuesta. Te contactaremos para agendar una conversación.']
  };
  var tipo = null;

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-postular]');
    if (!b) return;
    tipo = b.getAttribute('data-postular');
    var t = TEXTOS[tipo];
    document.getElementById('p-ante').textContent = t[0];
    document.getElementById('p-titulo').textContent = t[1];
    document.getElementById('p-intro').textContent = t[2];
    form.tipo.value = tipo;
    dialogo.querySelectorAll('.solo').forEach(function (s) {
      var visible = s.getAttribute('data-solo') === tipo;
      s.hidden = !visible;
      s.querySelectorAll('input, select, textarea').forEach(function (c) { c.disabled = !visible; });
    });
    form.motivacion.required = tipo === 'miembro';
    form.organizacion.required = tipo === 'aliado';
    form.propuesta.required = tipo === 'aliado';
    form.hidden = false; document.getElementById('p-listo').hidden = true;
    document.getElementById('p-estado').textContent = '';
    dialogo.showModal();
  });
  dialogo.querySelector('[data-cerrar]').addEventListener('click', function () { dialogo.close(); });
  dialogo.addEventListener('click', function (e) { if (e.target === dialogo) dialogo.close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var datos = {};
    new FormData(form).forEach(function (v, k) { datos[k] = String(v).trim(); });
    var estado = document.getElementById('p-estado');
    estado.textContent = 'Enviando…';
    fetch('/api/postulacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r.ok) {
          form.hidden = true; document.getElementById('p-listo').hidden = false;
          document.getElementById('p-aviso').textContent = TEXTOS[tipo][3];
          form.reset();
        } else if (r.sin_envio) {
          // Mientras no esté conectado Brevo, se abre un correo con los datos.
          var cuerpo = Object.keys(datos).filter(function (k) { return datos[k] && k !== 'sitio_web' && k !== 'datos'; })
            .map(function (k) { return k + ': ' + datos[k]; }).join('\n');
          location.href = 'mailto:contacto@ideasparagobernar.com?subject=' + encodeURIComponent(TEXTOS[tipo][1]) + '&body=' + encodeURIComponent(cuerpo);
          estado.textContent = 'Se abrió tu correo con los datos. Solo falta enviarlo.';
        } else {
          estado.textContent = r.error || 'No pudimos enviar tu solicitud. Escríbenos a contacto@ideasparagobernar.com.';
        }
      }, function () { estado.textContent = 'No pudimos enviar tu solicitud. Escríbenos a contacto@ideasparagobernar.com.'; });
  });
})();
