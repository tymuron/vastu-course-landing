(function () {
  var calm = window.matchMedia('(prefers-reduced-motion:reduce)');
  var body = document.body;

  /* header steps aside on the way down, returns on the way up */
  var lastY = window.scrollY;
  function headerStep() {
    var y = window.scrollY;
    if (Math.abs(y - lastY) < 6) return;
    var menu = document.getElementById('mnav');
    body.classList.toggle('hdr-away', y > lastY && y > window.innerHeight * 0.7 && !(menu && menu.classList.contains('open')));
    lastY = y;
  }

  /* first screen */
  var slides = [].slice.call(document.querySelectorAll('.v-slide'));
  var caps = [].slice.call(document.querySelectorAll('.v-cap'));
  var dots = [].slice.call(document.querySelectorAll('.v-dot'));
  var cur = 0, timer = null;
  function show(n) {
    cur = (n + slides.length) % slides.length;
    [slides, caps, dots].forEach(function (set) {
      set.forEach(function (el, i) { el.classList.toggle('on', i === cur); });
    });
    caps.forEach(function (a, i) {
      if (i === cur) { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); }
      else { a.setAttribute('tabindex', '-1'); a.setAttribute('aria-hidden', 'true'); }
    });
  }
  function stop() { clearTimeout(timer); timer = null; }
  function next() {
    stop();
    if (calm.matches || document.hidden) return;
    timer = setTimeout(function () { show(cur + 1); next(); }, 6500);
  }
  dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); next(); }); });
  var dotBox = document.querySelector('.v-dots');
  if (dotBox) {
    dotBox.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) stop(); });
    dotBox.addEventListener('focusout', next);
  }
  document.addEventListener('visibilitychange', next);
  if (slides.length > 1) window.addEventListener('load', next);

  /* the walk through the arches */
  var enf = document.querySelector('.enf');
  var stage = enf && enf.querySelector('.enf-stage');
  var layers = enf ? [].slice.call(enf.querySelectorAll('.enf-layer')) : [];
  var imgs = layers.map(function (l) { return l.querySelector('.enf-img'); });
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function drawWalk() {
    var box = enf.getBoundingClientRect(), W = stage.clientWidth, H = stage.clientHeight;
    if (box.bottom < -H || box.top > 2 * H) return;
    var steps = layers.length - 1;
    var t = clamp(-box.top / Math.max(1, box.height - H), 0, 1) * steps;
    var phone = W < 760;
    var w0 = W * (phone ? 0.42 : 0.17), h0 = phone ? H * 0.36 : Math.min(H * 0.46, w0 * 2.1);
    var floor = H * 0.8, eye = H * 0.62, r0 = w0 / 2;
    var full = Math.max(W / w0, eye / Math.max(1, eye - (floor - h0 + r0)), (H - eye) / (floor - eye)) * 1.03;

    layers.forEach(function (layer, i) {
      var inP = i === 0 ? 1 : clamp(t - (i - 1), 0, 1);
      var outP = i === steps ? 0 : clamp(t - i, 0, 1);
      var near = 1;
      if (i > 0) {
        var up = clamp((inP - 0.06) / 0.16, 0, 1);
        var go = ease(clamp((inP - 0.2) / 0.62, 0, 1));
        var s = Math.pow(full, go);
        var w = w0 * s;
        var top = eye - (eye - (floor - h0 * (1 - Math.pow(1 - up, 3)))) * s;
        var bottom = eye + (floor - eye) * s;
        near = clamp(Math.max(w / W, (eye - top) / eye, (bottom - eye) / (H - eye)) * 1.06, 0.56, 1);
        if (go >= 1) layer.style.clipPath = 'none';
        else layer.style.clipPath = 'inset(' + top.toFixed(1) + 'px ' + ((W - w) / 2).toFixed(1) + 'px ' + (H - bottom).toFixed(1) + 'px ' + ((W - w) / 2).toFixed(1) + 'px round ' + (r0 * s).toFixed(1) + 'px ' + (r0 * s).toFixed(1) + 'px 0px 0px)';
        layer.style.visibility = up > 0 ? 'visible' : 'hidden';
      }
      var away = 1 + 0.75 * Math.pow(ease(clamp((outP - 0.2) / 0.62, 0, 1)), 1.4);
      imgs[i].style.transform = 'scale(' + (near * away).toFixed(4) + ')';
      var cap = Math.min(i === 0 ? 1 : clamp((inP - 0.84) / 0.12, 0, 1), 1 - clamp((outP - 0.02) / 0.12, 0, 1));
      layer.style.setProperty('--cap', cap.toFixed(3));
      var live = cap > 0.5, link = layer.querySelector('.v-link');
      layer.style.pointerEvents = live ? 'auto' : 'none';
      if (link) { if (live) link.removeAttribute('tabindex'); else link.setAttribute('tabindex', '-1'); }
    });
  }

  function setWalk() {
    if (!enf) return;
    var on = !calm.matches;
    document.documentElement.classList.toggle('enf-on', on);
    if (on) drawWalk();
    else layers.forEach(function (l, i) {
      l.removeAttribute('style'); imgs[i].removeAttribute('style');
      var link = l.querySelector('.v-link'); if (link) link.removeAttribute('tabindex');
    });
  }

  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      headerStep();
      if (enf && document.documentElement.classList.contains('enf-on')) drawWalk();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (calm.addEventListener) calm.addEventListener('change', function () { setWalk(); next(); });
  setWalk();

  /* reviews */
  var track = document.querySelector('.v-track');
  if (track) {
    var items = track.children, btns = document.querySelectorAll('.v-rnav button'), count = document.querySelector('.v-rnav span');
    var pos = function () { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); };
    var paint = function () {
      var n = pos(), label = (n + 1) + ' / ' + items.length;
      if (count.textContent !== label) count.textContent = label;
      btns[0].disabled = n === 0; btns[1].disabled = n === items.length - 1;
    };
    btns.forEach(function (bt) {
      bt.addEventListener('click', function () {
        track.scrollTo({ left: (pos() + Number(bt.getAttribute('data-dir'))) * track.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' });
      });
    });
    track.addEventListener('scroll', function () { requestAnimationFrame(paint); }, { passive: true });
    window.addEventListener('resize', paint, { passive: true });
    paint();
  }
})();
