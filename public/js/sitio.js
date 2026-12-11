(function () {
  var boton = document.getElementById('abrir-menu');
  var menu = document.getElementById('menu');
  if (boton && menu) {
    boton.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { menu.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); }
    });
  }
  var anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();

  var copiar = document.getElementById('copiar');
  if (copiar) copiar.addEventListener('click', function () {
    function listo() { copiar.textContent = 'Copiado'; setTimeout(function () { copiar.textContent = 'Copiar correo'; }, 1800); }
    function seleccionar() { var r = document.createRange(); r.selectNodeContents(document.getElementById('correo')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    try { navigator.clipboard.writeText('contacto@ideasparagobernar.com').then(listo, seleccionar); } catch (e) { seleccionar(); }
  });

  // Boletín: envía al formulario de Brevo sin salir de la página. Si aún no está configurado, abre un correo.
  var form = document.getElementById('form-boletin');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var estado = document.getElementById('b-estado');
    var destino = form.getAttribute('data-brevo');
    var datos = new FormData(form);
    if (!destino) {
      location.href = 'mailto:contacto@ideasparagobernar.com?subject=' + encodeURIComponent('Suscripción al boletín') +
        '&body=' + encodeURIComponent('Nombre: ' + datos.get('NOMBRE') + '\nCorreo: ' + datos.get('EMAIL'));
      return;
    }
    estado.textContent = 'Enviando…';
    fetch(destino, { method: 'POST', body: datos, mode: 'no-cors' }).then(function () {
      form.reset();
      estado.textContent = 'Listo. Revisa tu correo para confirmar la suscripción.';
    }, function () {
      estado.textContent = 'No pudimos registrarte. Escríbenos a contacto@ideasparagobernar.com.';
    });
  });
})();
