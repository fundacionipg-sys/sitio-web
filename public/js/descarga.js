// Ventana de descarga: pide nombre y correo, registra la descarga (Worker + Brevo) y muestra el informe.
(function () {
  var dialogo = document.getElementById('descarga');
  if (!dialogo || !document.querySelector('[data-informe]')) return;
  var form = document.getElementById('form-descarga');
  var listo = document.getElementById('d-listo');
  var estado = document.getElementById('d-estado');
  var catalogo = null, actual = null;

  function cargarCatalogo() {
    if (catalogo) return Promise.resolve(catalogo);
    return fetch('/datos/informes.json').then(function (r) { return r.json(); }).then(function (d) {
      catalogo = {}; d.forEach(function (i) { catalogo[i.id] = i; }); return catalogo;
    });
  }
  function recordar() { try { return JSON.parse(localStorage.getItem('ipg-lector') || 'null'); } catch (e) { return null; } }
  function guardar(v) { try { localStorage.setItem('ipg-lector', JSON.stringify(v)); } catch (e) {} }

  function mostrar(informe, aviso) {
    form.hidden = true; listo.hidden = false;
    document.getElementById('d-aviso').textContent = aviso;
    document.getElementById('d-bajar').href = informe.archivo;
    document.getElementById('d-abrir').href = informe.archivo;
    document.getElementById('d-vista').src = informe.archivo + '#view=FitH';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-informe]');
    if (!b) return;
    cargarCatalogo().then(function (c) {
      actual = c[b.getAttribute('data-informe')];
      if (!actual) return;
      document.getElementById('d-titulo').textContent = actual.titulo;
      form.hidden = false; listo.hidden = true; estado.textContent = '';
      document.getElementById('d-vista').removeAttribute('src');
      var previo = recordar();
      if (previo) { form.nombre.value = previo.nombre || ''; form.correo.value = previo.correo || ''; form.publico.value = previo.publico || ''; }
      dialogo.showModal();
    });
  });
  document.getElementById('d-cerrar').addEventListener('click', function () { dialogo.close(); });
  dialogo.addEventListener('click', function (e) { if (e.target === dialogo) dialogo.close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var datos = {
      informe: actual.id, nombre: form.nombre.value.trim(), correo: form.correo.value.trim(),
      publico: form.publico.value, boletin: form.boletin.checked, sitio_web: form.sitio_web.value
    };
    guardar({ nombre: datos.nombre, correo: datos.correo, publico: datos.publico });
    estado.textContent = 'Un momento…';
    fetch('/api/descarga', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (r) {
        mostrar(actual, r.correo ? 'Listo. También te enviamos el enlace a ' + datos.correo + '.' : 'Listo. Aquí tienes el informe.');
      }, function () { mostrar(actual, 'Listo. Aquí tienes el informe.'); });
  });
})();
