(function () {
  var base = '/datos/termometro/';
  var fmt = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
  var fmt1 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var mesLargo = function (m) { var p = m.split('-'); return MESES[+p[1] - 1] + ' de ' + p[0]; };
  var css = function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); };
  var graficas = {};

  Promise.all(['kpis', 'mensual', 'gobiernos'].map(function (n) {
    return fetch(base + n + '.json').then(function (r) { return r.json(); });
  })).then(function (d) { iniciar(d[0], d[1], d[2]); });

  function iniciar(kpis, mensual, gobiernos) {
    var k0 = kpis[0];
    var fechaLarga = function (f) { var p = f.split('-'); return (+p[2]) + ' de ' + MESES[+p[1] - 1] + ' de ' + p[0]; };
    document.getElementById('corte').textContent = 'Datos hasta ' + mesLargo(k0.ultimo_mes) +
      (k0.corte_fuente ? ', último mes consolidado (corte de la fuente: ' + fechaLarga(k0.corte_fuente) + ').' : '.');
    var mesesAdle = mensual.filter(function (r) { return r.delito === k0.delito && r.gobierno === 'ADLE'; }).map(function (r) { return r.mes; });
    var nAdle = document.getElementById('meses-adle');
    if (nAdle && mesesAdle.length) nAdle.textContent = (['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'][mesesAdle.length] || mesesAdle.length) + (mesesAdle.length === 1 ? ' mes' : ' meses') + ' (' +
      (mesesAdle.length === 1 ? mesLargo(mesesAdle[0]) : MESES[+mesesAdle[0].slice(5) - 1] + ' a ' + mesLargo(mesesAdle[mesesAdle.length - 1])) + ')';
    var cont = document.getElementById('kpis');
    kpis.slice(0, 8).forEach(function (k) {
      var sube = k.var_ytd_pct >= 0.05, igual = Math.abs(k.var_ytd_pct) < 0.05;
      var div = document.createElement('div');
      div.className = 'kpi';
      div.innerHTML = '<p class="antetitulo">' + k.etiqueta + '</p>' +
        '<span class="cifra">' + fmt.format(k.ytd) + '</span>' +
        '<span class="cambio' + (sube ? ' sube' : '') + '">' + (igual ? '= 0 %' : (sube ? '▲ +' : '▼ ') + fmt1.format(k.var_ytd_pct) + ' %') + '</span>' +
        '<span class="nota">Enero a ' + MESES[+k.ultimo_mes.split('-')[1] - 1] + ', frente a ' + fmt.format(k.ytd_anio_ant) + ' el año anterior</span>';
      cont.appendChild(div);
    });

    var sel = document.getElementById('delito');
    kpis.forEach(function (k) { var o = document.createElement('option'); o.value = k.delito; o.textContent = k.etiqueta; sel.appendChild(o); });
    var etiqueta = {}; kpis.forEach(function (k) { etiqueta[k.delito] = k.etiqueta; });

    function dibujar() {
      var del = sel.value;
      var tinta = css('--tinta'), suave = css('--tinta-suave'), linea = css('--linea'), acento = css('--acento');
      Chart.defaults.font.family = 'Montserrat, sans-serif';
      Chart.defaults.color = suave;
      var serie = mensual.filter(function (r) { return r.delito === del; });
      var ultimo = serie.length - 1;
      graficas.m && graficas.m.destroy();
      graficas.m = new Chart(document.getElementById('g-mensual'), {
        type: 'line',
        data: { labels: serie.map(function (r) { return r.mes; }), datasets: [{
          data: serie.map(function (r) { return r.valor; }), borderColor: tinta, borderWidth: 1.75, pointRadius: 0,
          pointHoverRadius: 4, tension: 0 }] },
        options: { maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: { callbacks: {
            title: function (i) { return mesLargo(i[0].label); },
            label: function (i) { return etiqueta[del] + ': ' + fmt1.format(i.parsed.y); } } } },
          scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 9, callback: function (v) { var l = this.getLabelForValue(v); return l.slice(5) === '01' ? l.slice(0, 4) : ''; }, autoSkip: false } },
            y: { beginAtZero: true, grid: { color: linea }, border: { display: false }, ticks: { callback: function (v) { return fmt.format(v); } } } } }
      });
      document.getElementById('pie-mensual').textContent = 'Último mes consolidado: ' + mesLargo(serie[ultimo].mes) + '.';

      var gob = gobiernos.filter(function (r) { return r.delito === del; });
      var colores = gob.map(function (r) { return r.gobierno === 'ADLE' ? acento : tinta; });
      [['c', 'g-casos', 'promedio_mensual'], ['t', 'g-tasa', 'tasa_anual_100k']].forEach(function (a) {
        graficas[a[0]] && graficas[a[0]].destroy();
        graficas[a[0]] = new Chart(document.getElementById(a[1]), {
          type: 'bar',
          data: { labels: gob.map(function (r) { return r.gobierno; }), datasets: [{ data: gob.map(function (r) { return r[a[2]]; }), backgroundColor: colores, maxBarThickness: 56 }] },
          options: { maintainAspectRatio: false, animation: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (i) { return fmt1.format(i.parsed.y); } } } },
            scales: { x: { grid: { display: false } }, y: { beginAtZero: true, grid: { color: linea }, border: { display: false }, ticks: { callback: function (v) { return fmt.format(v); } } } } }
        });
      });
    }
    sel.addEventListener('change', dibujar);
    var esperar = function () { if (window.Chart) dibujar(); else setTimeout(esperar, 50); };
    esperar();
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', dibujar);
  }
})();
