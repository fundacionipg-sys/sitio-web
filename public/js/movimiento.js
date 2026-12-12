// Red de ideas en la portada y entrada de bloques al bajar. Sin dependencias.
(function () {
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quieto || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-mov');

  // Bloques que entran al bajar, escalonados dentro de cada grupo
  var sel = '.seccion .cabeza, .seccion .envoltura > h2, .mosaico > *, .proyecto, .vias article, .persona, .cronologia li, .informe, .observatorio, .frase p, .presentes, .seccion .dos > *, .principios > *, .reglas > *';
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, hermanos = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.transitionDelay = Math.min(hermanos, 6) * 0.08 + 's';
      el.classList.add('vis');
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll(sel).forEach(function (el) {
    if (el.closest('.portada')) return;
    var r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.9) return; // lo que ya se ve al cargar queda quieto
    el.classList.add('rev'); io.observe(el);
  });

  // Red de ideas
  var cv = document.querySelector('.red-ideas');
  if (!cv) return;
  var hero = cv.parentNode, ctx = cv.getContext('2d'), pts = [], raf = 0, mx = -999, my = -999, visible = true, W = 0, H = 0;
  function prep() {
    var d = window.devicePixelRatio || 1; W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    var n = Math.min(90, Math.round(W * H / 14000)), s = 7;
    function rnd() { s = s * 16807 % 2147483647; return s / 2147483647; }
    pts = []; for (var i = 0; i < n; i++) pts.push({ x: rnd() * W, y: rnd() * H, vx: (rnd() - .5) * .3, vy: (rnd() - .5) * .3, o: rnd() < .12 });
  }
  function dib() {
    ctx.clearRect(0, 0, W, H);
    var i, j, a, b, d;
    for (i = 0; i < pts.length; i++) { a = pts[i]; a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > W) a.vx *= -1; if (a.y < 0 || a.y > H) a.vy *= -1; }
    ctx.lineWidth = 1;
    for (i = 0; i < pts.length; i++) for (j = i + 1; j < pts.length; j++) {
      a = pts[i]; b = pts[j]; d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 140) { ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - d / 140) * .18) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    for (i = 0; i < pts.length; i++) {
      a = pts[i]; d = Math.hypot(a.x - mx, a.y - my);
      if (d < 180) { ctx.strokeStyle = 'rgba(201,162,39,' + ((1 - d / 180) * .6) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx, my); ctx.stroke(); }
      ctx.fillStyle = a.o ? '#C9A227' : 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(a.x, a.y, a.o ? 2.6 : 1.6, 0, 7); ctx.fill();
    }
    if (visible) raf = requestAnimationFrame(dib);
  }
  hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  hero.addEventListener('pointerleave', function () { mx = my = -999; });
  var roRed = new ResizeObserver(function () { prep(); });
  roRed.observe(hero);
  var ioRed = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; cancelAnimationFrame(raf); if (visible) dib(); });
  ioRed.observe(hero);
  document.addEventListener('visibilitychange', function () { cancelAnimationFrame(raf); if (!document.hidden && visible) dib(); });
  prep(); dib();
})();
