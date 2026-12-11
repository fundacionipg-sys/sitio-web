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
    document.getElementById('corte').textContent = 'Datos hasta ' + mesLargo(k0.ultimo_mes) + '.';
    var cont = document.getElementById('kpis');
    kpis.slice(0, 8).forEach(function (k) {
      var sube = k.var_ytd_pct > 0;
      var div = document.createElement('div');
      div.className = 'kpi';
      div.innerHTML = '<p class="antetitulo">' + k.etiqueta + '</p>' +
        '<span class="cifra">' + fmt.format(k.ytd) + '</span>' +
        '<span class="cambio' + (sube ? ' sube' : '') + '">' + (sube ? '▲ +' : '▼ ') + fmt1.format(k.var_ytd_pct) + ' %</span>' +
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
          pointHoverRadius: 4, tension: 0,
          segment: { borderDash: function (c) { return c.p1DataIndex === ultimo ? [4, 4] : undefined; } } }] },
        options: { maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: false }, tooltip: { callbacks: {
            title: function (i) { return mesLargo(i[0].label); },
            label: function (i) { return etiqueta[del] + ': ' + fmt1.format(i.parsed.y) + (i.dataIndex === ultimo ? ' (preliminar)' : ''); } } } },
          scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 9, callback: function (v) { var l = this.getLabelForValue(v); return l.slice(5) === '01' ? l.slice(0, 4) : ''; }, autoSkip: false } },
            y: { beginAtZero: true, grid: { color: linea }, border: { display: false }, ticks: { callback: function (v) { return fmt.format(v); } } } } }
      });
      document.getElementById('pie-mensual').textContent = 'El último mes (' + mesLargo(serie[ultimo].mes) + ', línea punteada) es preliminar.';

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
