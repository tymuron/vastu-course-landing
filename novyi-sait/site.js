(function () {
  var hdr = document.getElementById('hdr');
  var hero = document.querySelector('.hero');
  var burger = document.getElementById('burger');
  var mnav = document.getElementById('mnav');
  var isHome = hdr && hdr.getAttribute('data-mode') === 'transparent';

  function updateHeader() {
    if (!hdr) return;
    var menuOpen = mnav && mnav.classList.contains('open');
    if (!isHome || menuOpen) {
      hdr.classList.add('solid');
      return;
    }
    var threshold = hero ? Math.max(80, hero.offsetHeight - 96) : 80;
    hdr.classList.toggle('solid', window.scrollY > threshold);
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader, { passive: true });
  updateHeader();

  // Mobile menu
  function setMobileMenu(open) {
    if (!mnav || !burger) return;
    mnav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('no-scroll', open);
    updateHeader();
  }

  if (burger && mnav) {
    burger.addEventListener('click', function () {
      setMobileMenu(!mnav.classList.contains('open'));
    });
    mnav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        setMobileMenu(false);
      });
    });
  }

  // Desktop dropdown
  var dds = document.querySelectorAll('.dd');
  function closeDropdowns(except) {
    dds.forEach(function (dd) {
      if (dd !== except) {
        dd.classList.remove('open');
        var arr = dd.querySelector('.dd-arrow');
        if (arr) arr.setAttribute('aria-expanded', 'false');
      }
    });
  }

  dds.forEach(function (dd) {
    var arrow = dd.querySelector('.dd-arrow');
    if (arrow) {
      arrow.addEventListener('click', function (e) {
        e.stopPropagation();
        var next = !dd.classList.contains('open');
        closeDropdowns(dd);
        dd.classList.toggle('open', next);
        arrow.setAttribute('aria-expanded', next ? 'true' : 'false');
      });
    }
    dd.querySelectorAll('.dd-menu a').forEach(function (link) {
      link.addEventListener('click', function () {
        closeDropdowns();
      });
    });
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dd')) {
      closeDropdowns();
    }
  });

  // Expandable "Другие услуги" (desktop + mobile)
  document.querySelectorAll('[data-toggle-sub]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var targetId = btn.getAttribute('aria-controls');
      var panel = document.getElementById(targetId);
      if (!panel) return;
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      panel.hidden = expanded;
    });
  });

  // Service preselection buttons
  document.querySelectorAll('[data-service]').forEach(function (el) {
    el.addEventListener('click', function () {
      var svc = el.getAttribute('data-service');
      var select = document.getElementById('f-service');
      if (select && svc) {
        select.value = svc;
      }
      var lbl = el.getAttribute('data-label');
      var labelInput = document.getElementById('f-label');
      if (labelInput && lbl !== null) {
        labelInput.value = lbl;
      }
    });
  });

  // Inline Vimeo video players
  document.querySelectorAll('.video[data-vimeo]').forEach(function (box) {
    function play() {
      if (box.querySelector('iframe')) return;
      var id = box.getAttribute('data-vimeo');
      var title = box.getAttribute('data-title') || 'Видео';
      var iframe = document.createElement('iframe');
      iframe.src = 'https://player.vimeo.com/video/' + encodeURIComponent(id) + '?autoplay=1&title=0&byline=0&portrait=0&dnt=1';
      iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture');
      iframe.setAttribute('allowfullscreen', '');
      iframe.title = title;
      box.innerHTML = '';
      box.appendChild(iframe);
    }
    box.addEventListener('click', play);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        play();
      }
    });
  });

  // Forms (draft: do not submit anywhere)
  document.querySelectorAll('form[data-draft-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      form.classList.add('sent');
    });
  });

  // Lightbox
  var lb = document.getElementById('lightbox');
  var lbImg = lb ? lb.querySelector('.lb-img') : null;
  var lbCap = lb ? lb.querySelector('.lb-cap') : null;
  var lbCount = lb ? lb.querySelector('.lb-count') : null;
  var lbClose = lb ? lb.querySelector('.lb-close') : null;
  var lbPrev = lb ? lb.querySelector('.lb-prev') : null;
  var lbNext = lb ? lb.querySelector('.lb-next') : null;
  var lbItems = [];
  var lbIndex = 0;
  var lbReturnFocus = null;

  function renderLightbox() {
    if (!lb || !lbItems.length) return;
    var item = lbItems[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt || item.cap || '';
    lbCap.textContent = item.cap || '';
    var multi = lbItems.length > 1;
    lbCount.textContent = multi ? (lbIndex + 1) + ' / ' + lbItems.length : '';
    lbPrev.hidden = !multi;
    lbNext.hidden = !multi;
  }

  function openLightbox(items, index, trigger) {
    if (!lb || !items.length) return;
    lbItems = items;
    lbIndex = index || 0;
    lbReturnFocus = trigger || document.activeElement;
    renderLightbox();
    lb.hidden = false;
    document.body.classList.add('no-scroll');
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.removeAttribute('src');
    if (!mnav || !mnav.classList.contains('open')) {
      document.body.classList.remove('no-scroll');
    }
    if (lbReturnFocus && typeof lbReturnFocus.focus === 'function') {
      lbReturnFocus.focus();
    }
    lbReturnFocus = null;
  }

  function stepLightbox(delta) {
    if (lbItems.length < 2) return;
    lbIndex = (lbIndex + delta + lbItems.length) % lbItems.length;
    renderLightbox();
  }

  if (lb) {
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-stage')) {
        closeLightbox();
      }
    });

    // Touch swipe left/right inside lightbox
    var touchStartX = 0;
    var touchStartY = 0;
    var touchTracking = false;
    lb.addEventListener('touchstart', function (e) {
      if (lb.hidden || lbItems.length < 2 || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchTracking = true;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (!touchTracking || lb.hidden || lbItems.length < 2) return;
      touchTracking = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - touchStartX;
      var dy = t.clientY - touchStartY;
      if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // Group standalone lightbox buttons by data-lb-group
  var lbGroups = {};
  document.querySelectorAll('[data-lb-src]').forEach(function (btn) {
    var group = btn.getAttribute('data-lb-group') || '_single_' + Math.random().toString(36).slice(2);
    if (!lbGroups[group]) lbGroups[group] = [];
    var idx = lbGroups[group].length;
    lbGroups[group].push({
      src: btn.getAttribute('data-lb-src'),
      cap: btn.getAttribute('data-lb-cap') || '',
      alt: btn.getAttribute('data-lb-alt') || ''
    });
    btn.addEventListener('click', function () {
      openLightbox(lbGroups[group], idx, btn);
    });
  });

  // Sliders
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var track = slider.querySelector('.slider-track');
    var slides = Array.prototype.slice.call(slider.querySelectorAll('.slide'));
    var prev = slider.querySelector('.slider-prev');
    var next = slider.querySelector('.slider-next');
    var count = slider.querySelector('.slider-count');
    var cap = slider.querySelector('.slider-caption');
    if (!track || !slides.length) return;

    var items = slides.map(function (s) {
      return {
        src: s.getAttribute('data-full') || '',
        cap: s.getAttribute('data-cap') || '',
        alt: s.getAttribute('data-alt') || ''
      };
    });

    var current = 0;

    function updateUI(idx) {
      current = Math.max(0, Math.min(slides.length - 1, idx));
      if (count) count.textContent = (current + 1) + ' / ' + slides.length;
      if (cap) cap.textContent = items[current].cap;
    }

    function goTo(idx) {
      var target = (idx + slides.length) % slides.length;
      track.scrollTo({ left: target * track.clientWidth, behavior: 'smooth' });
      updateUI(target);
    }

    if (prev) prev.addEventListener('click', function () { goTo(current - 1); });
    if (next) next.addEventListener('click', function () { goTo(current + 1); });

    var scrollTimer;
    track.addEventListener('scroll', function () {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        if (track.clientWidth > 0) {
          var idx = Math.round(track.scrollLeft / track.clientWidth);
          updateUI(idx);
        }
      }, 60);
    }, { passive: true });

    slides.forEach(function (s, i) {
      s.addEventListener('click', function () {
        openLightbox(items, i, s);
      });
    });

    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); }
    });

    updateUI(0);
  });

  // Global keyboard handler
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lb && !lb.hidden) {
        closeLightbox();
      } else if (mnav && mnav.classList.contains('open')) {
        setMobileMenu(false);
        if (burger) burger.focus();
      } else {
        closeDropdowns();
      }
    } else if (lb && !lb.hidden) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    }
  });

  // Reveal on scroll
  var reveals = document.querySelectorAll('.rv-in');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('on');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
    // Safety fallback if any element sits inside an edge viewport or print view
    setTimeout(function () {
      reveals.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight + 120) el.classList.add('on');
      });
    }, 600);
  } else {
    reveals.forEach(function (el) { el.classList.add('on'); });
  }
})();
