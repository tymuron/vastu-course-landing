(function () {
  var calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* entrances */
  var items = [].slice.call(document.querySelectorAll('[data-a]'));
  function showAll() { items.forEach(function (el) { el.classList.add('on'); }); }
  if (calm || !('IntersectionObserver' in window)) showAll();
  else {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('on'); io.unobserve(en.target); }
      });
    }, { rootMargin: '80px 80px -4% 80px', threshold: 0.01 });
    items.forEach(function (el) { io.observe(el); });
    window.addEventListener('beforeprint', showAll);
  }

  /* the villa film behind the name: the photo stays until the film really plays */
  var film = document.querySelector('[data-film]');
  var saver = navigator.connection && navigator.connection.saveData;
  if (film && !calm && !saver) {
    window.addEventListener('load', function () {
      var fr = document.createElement('iframe');
      fr.src = 'https://player.vimeo.com/video/' + film.getAttribute('data-film') + '?badge=0&autopause=0&autoplay=1&muted=1&loop=1&controls=0&title=0&byline=0&portrait=0&dnt=1';
      fr.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      fr.setAttribute('tabindex', '-1');
      fr.title = 'Villa Rosa с высоты';
      window.addEventListener('message', function (e) {
        if (e.source !== fr.contentWindow || e.origin !== 'https://player.vimeo.com') return;
        var d = e.data;
        if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
        if (d && d.event === 'ready') {
          ['playProgress', 'timeupdate'].forEach(function (n) {
            fr.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: n }), 'https://player.vimeo.com');
          });
        }
        if (d && (d.event === 'playProgress' || d.event === 'timeupdate') && d.data && d.data.seconds > 0.2) film.classList.add('on');
      });
      film.appendChild(fr);
    });
  }

  /* reviews */
  var track = document.querySelector('.n-track');
  var nav = [].slice.call(document.querySelectorAll('.n-rnav button'));
  if (track && nav.length) {
    var mark = function () {
      nav[0].disabled = track.scrollLeft < 4;
      nav[1].disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4;
    };
    nav.forEach(function (bt) {
      bt.addEventListener('click', function () {
        var li = track.querySelector('li');
        track.scrollBy({ left: Number(bt.getAttribute('data-dir')) * (li.offsetWidth + 20), behavior: calm ? 'auto' : 'smooth' });
      });
    });
    track.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  /* small villa picture opens the film band */
  var mini = document.querySelector('.n-mini');
  if (mini) mini.addEventListener('click', function () {
    var box = document.querySelector('#villa-film .video');
    if (box && !box.querySelector('iframe')) setTimeout(function () { box.click(); }, calm ? 0 : 700);
  });
})();
