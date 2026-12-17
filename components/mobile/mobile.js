/**
 * Print It — Mobile UX behaviors (phone only).
 * Activates only when matchMedia('(max-width: 767px)') matches.
 */
(function () {
  'use strict';

  var MQ = '(max-width: 767px)';
  var SCROLL_KEY_PREFIX = 'printit-catalogue-scroll:';
  var FILTER_KEY = 'printit-catalogue-filter';
  var mediaQuery = window.matchMedia(MQ);

  function isPhone() {
    return mediaQuery.matches;
  }

  function setPhoneClass() {
    document.body.classList.toggle('is-phone', isPhone());
  }

  /* ---------- Tab bar ---------- */

  var TAB_ICONS = {
    home:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z"/></svg>',
    catalogue:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
    contact:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11z"/><path d="M7 9h10M7 13h7"/></svg>'
  };

  function ensureTabBar() {
    var bar = document.getElementById('printit-mobile-tabbar');
    if (bar) return bar;

    bar = document.createElement('nav');
    bar.id = 'printit-mobile-tabbar';
    bar.setAttribute('aria-label', 'Navegación principal');
    bar.innerHTML =
      '<a class="printit-tab" data-tab="home" href="index.html#home">' +
      TAB_ICONS.home +
      '<span>Inicio</span></a>' +
      '<a class="printit-tab" data-tab="catalogue" href="index.html#catalogue">' +
      TAB_ICONS.catalogue +
      '<span>Aplicaciones</span></a>' +
      '<a class="printit-tab" data-tab="contact" href="index.html#contact">' +
      TAB_ICONS.contact +
      '<span>Contacto</span></a>';

    bar.addEventListener('click', function (e) {
      var tab = e.target.closest('.printit-tab');
      if (!tab || !isPhone()) return;

      var name = tab.getAttribute('data-tab');
      var onIndex = /(?:^|\/)index\.html$/i.test(location.pathname) ||
        /\/$/.test(location.pathname) ||
        location.pathname === '' ||
        !/product-/i.test(location.pathname);

      if (onIndex && typeof window.showPage === 'function') {
        e.preventDefault();
        window.showPage(name, e);
        syncTabActive(name);
        return;
      }

      /* Product pages: allow normal navigation to index hashes */
      if (!onIndex) {
        /* let browser follow href */
        return;
      }
    });

    document.body.appendChild(bar);
    return bar;
  }

  function detectActivePage() {
    var path = (location.pathname || '').toLowerCase();
    if (/product-[^/]+\.html$/.test(path)) return 'catalogue';
    var hash = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (hash === 'contact' || hash === 'contacto') return 'contact';
    if (hash === 'catalogue' || hash === 'catalogo' || hash === 'catalog') return 'catalogue';
    if (hash === 'product') return 'catalogue';
    var active = document.querySelector('.page.active');
    if (active) {
      var id = active.id.replace('page-', '');
      if (id === 'product') return 'catalogue';
      if (id === 'home' || id === 'catalogue' || id === 'contact') return id;
    }
    return 'home';
  }

  function syncTabActive(forced) {
    var bar = document.getElementById('printit-mobile-tabbar');
    if (!bar) return;
    var active = forced || detectActivePage();
    bar.querySelectorAll('.printit-tab').forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-tab') === active);
    });
  }

  function updateTabBarVisibility() {
    var bar = ensureTabBar();
    bar.hidden = !isPhone();
    bar.style.display = isPhone() ? '' : 'none';
    if (isPhone()) syncTabActive();
  }

  /* ---------- Catalogue scroll restore ---------- */

  function activeFilterKey() {
    var activePill = document.querySelector('#catalogue-filter-nav .filter-pill.active');
    var filter = activePill ? (activePill.getAttribute('data-filter') || 'all') : 'all';
    return SCROLL_KEY_PREFIX + filter;
  }

  function saveCatalogueScroll() {
    if (!isPhone()) return;
    try {
      sessionStorage.setItem(activeFilterKey(), String(window.scrollY || 0));
      var activePill = document.querySelector('#catalogue-filter-nav .filter-pill.active');
      if (activePill) {
        sessionStorage.setItem(FILTER_KEY, activePill.getAttribute('data-filter') || '');
      }
    } catch (e) { /* ignore */ }
  }

  function restoreCatalogueScroll() {
    if (!isPhone()) return;
    var page = document.getElementById('page-catalogue');
    if (!page || !page.classList.contains('active')) return;

    try {
      var savedFilter = sessionStorage.getItem(FILTER_KEY);
      if (savedFilter && typeof window.filterCatalogue === 'function') {
        var pill = document.querySelector(
          '#catalogue-filter-nav .filter-pill[data-filter="' + savedFilter + '"]'
        );
        if (pill && !pill.classList.contains('active')) {
          window.filterCatalogue(savedFilter, pill);
        }
      }
      var y = parseInt(sessionStorage.getItem(activeFilterKey()) || '', 10);
      if (!isNaN(y) && y > 0) {
        requestAnimationFrame(function () {
          window.scrollTo(0, y);
        });
      }
    } catch (e) { /* ignore */ }
  }

  function bindCatalogueScrollHooks() {
    document.addEventListener(
      'click',
      function (e) {
        if (!isPhone()) return;
        var link = e.target.closest('#page-catalogue a[href*="product-"]');
        if (link) saveCatalogueScroll();
      },
      true
    );

    window.addEventListener('pagehide', function () {
      var cat = document.getElementById('page-catalogue');
      if (cat && cat.classList.contains('active')) saveCatalogueScroll();
    });
  }

  /* ---------- Product technical accordion ---------- */

  function isSpecHeading(el) {
    return el && el.tagName === 'H4' && el.classList.contains('product-doc-h2');
  }

  function isSpecStop(el) {
    if (!el) return true;
    if (isSpecHeading(el)) return true;
    if (el.tagName === 'H3' && el.classList.contains('product-doc-h1')) return true;
    if (el.tagName === 'DETAILS' && el.classList.contains('product-spec-acc')) return true;
    return false;
  }

  function wrapHeadingGroup(parent, titleNode) {
    if (!titleNode || titleNode.closest('details.product-spec-acc')) return null;

    var bodyNodes = [];
    var next = titleNode.nextElementSibling;
    while (next && !isSpecStop(next)) {
      /* Do not swallow sibling blocks that contain their own section headings. */
      if (next.querySelector && next.querySelector('h4.product-doc-h2')) break;
      bodyNodes.push(next);
      next = next.nextElementSibling;
    }
    if (!bodyNodes.length) return null;

    var details = document.createElement('details');
    details.className = 'product-spec-acc';
    details.open = !isPhone();

    var summary = document.createElement('summary');
    summary.className = 'product-spec-acc-summary';
    summary.appendChild(titleNode.cloneNode(true));

    var chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevron.setAttribute('class', 'product-spec-acc-chevron');
    chevron.setAttribute('viewBox', '0 0 24 24');
    chevron.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('d', 'M6 9l6 6 6-6');
    chevron.appendChild(path);
    summary.appendChild(chevron);

    details.appendChild(summary);
    /* Keep original heading for desktop (summary hidden ≥768). Phone CSS hides it. */
    details.appendChild(titleNode);
    bodyNodes.forEach(function (bn) {
      details.appendChild(bn);
    });

    parent.insertBefore(details, next);
    return details;
  }

  function wrapSpecHeadingsIn(container) {
    /* Depth-first: wrap nested section columns before parent-level headings. */
    Array.prototype.slice.call(container.children).forEach(function (child) {
      if (
        child.tagName === 'DIV' &&
        !child.classList.contains('sheet-table') &&
        !child.classList.contains('product-spec-acc')
      ) {
        wrapSpecHeadingsIn(child);
      }
    });

    var child = container.firstElementChild;
    while (child) {
      if (isSpecHeading(child)) {
        var wrapped = wrapHeadingGroup(container, child);
        child = wrapped ? wrapped.nextElementSibling : child.nextElementSibling;
        continue;
      }
      child = child.nextElementSibling;
    }
  }

  function wrapProductAccordions() {
    document
      .querySelectorAll('#page-product .technical-sheet, #page-product .product-spec-sheet')
      .forEach(function (sheet) {
        if (sheet.dataset.specAccReady === '1') return;
        wrapSpecHeadingsIn(sheet);
        sheet.dataset.specAccReady = '1';
      });
  }

  function syncAccordionOpenState() {
    document.querySelectorAll('.product-spec-acc').forEach(function (acc) {
      if (!isPhone()) {
        acc.open = true;
      }
    });
  }

  /* ---------- Plan / profile zoom lightbox ---------- */

  var zoomState = {
    scale: 1,
    x: 0,
    y: 0,
    pointers: new Map(),
    lastDist: 0,
    lastMid: null,
    dragging: false
  };

  function ensureZoomModal() {
    var modal = document.getElementById('printit-plan-zoom');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'printit-plan-zoom';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Vista ampliada del plano');
    modal.innerHTML =
      '<div class="printit-plan-zoom-bar">' +
      '<button type="button" class="printit-plan-zoom-close" aria-label="Cerrar">×</button>' +
      '</div>' +
      '<div class="printit-plan-zoom-stage">' +
      '<img class="printit-plan-zoom-img" alt="">' +
      '</div>';

    modal.querySelector('.printit-plan-zoom-close').addEventListener('click', closeZoom);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeZoom();
    });

    var stage = modal.querySelector('.printit-plan-zoom-stage');
    var img = modal.querySelector('.printit-plan-zoom-img');

    stage.addEventListener('pointerdown', onZoomPointerDown);
    stage.addEventListener('pointermove', onZoomPointerMove);
    stage.addEventListener('pointerup', onZoomPointerUp);
    stage.addEventListener('pointercancel', onZoomPointerUp);
    stage.addEventListener(
      'wheel',
      function (e) {
        if (!modal.classList.contains('is-open')) return;
        e.preventDefault();
        var delta = e.deltaY > 0 ? 0.9 : 1.1;
        zoomState.scale = clamp(zoomState.scale * delta, 1, 4);
        if (zoomState.scale === 1) {
          zoomState.x = 0;
          zoomState.y = 0;
        }
        applyZoomTransform(img);
      },
      { passive: false }
    );

    document.body.appendChild(modal);
    return modal;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function applyZoomTransform(img) {
    img.style.transform =
      'translate(' + zoomState.x + 'px,' + zoomState.y + 'px) scale(' + zoomState.scale + ')';
  }

  function resetZoom() {
    zoomState.scale = 1;
    zoomState.x = 0;
    zoomState.y = 0;
    zoomState.pointers.clear();
    zoomState.lastDist = 0;
    zoomState.lastMid = null;
    zoomState.dragging = false;
  }

  function openZoom(src, alt) {
    if (!isPhone() || !src) return;
    var modal = ensureZoomModal();
    var img = modal.querySelector('.printit-plan-zoom-img');
    resetZoom();
    img.src = src;
    img.alt = alt || 'Plano técnico';
    applyZoomTransform(img);
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.printit-plan-zoom-close').focus();
  }

  function closeZoom() {
    var modal = document.getElementById('printit-plan-zoom');
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    resetZoom();
  }

  function pointerDistance(a, b) {
    var dx = a.clientX - b.clientX;
    var dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }

  function pointerMid(a, b) {
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2
    };
  }

  function onZoomPointerDown(e) {
    var modal = document.getElementById('printit-plan-zoom');
    if (!modal || !modal.classList.contains('is-open')) return;
    e.preventDefault();
    zoomState.pointers.set(e.pointerId, e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (zoomState.pointers.size === 2) {
      var pts = Array.from(zoomState.pointers.values());
      zoomState.lastDist = pointerDistance(pts[0], pts[1]);
      zoomState.lastMid = pointerMid(pts[0], pts[1]);
    } else if (zoomState.pointers.size === 1) {
      zoomState.dragging = true;
      zoomState.lastMid = { x: e.clientX, y: e.clientY };
    }
  }

  function onZoomPointerMove(e) {
    var modal = document.getElementById('printit-plan-zoom');
    if (!modal || !modal.classList.contains('is-open')) return;
    if (!zoomState.pointers.has(e.pointerId)) return;
    zoomState.pointers.set(e.pointerId, e);
    var img = modal.querySelector('.printit-plan-zoom-img');

    if (zoomState.pointers.size === 2) {
      var pts = Array.from(zoomState.pointers.values());
      var dist = pointerDistance(pts[0], pts[1]);
      var mid = pointerMid(pts[0], pts[1]);
      if (zoomState.lastDist > 0) {
        zoomState.scale = clamp(zoomState.scale * (dist / zoomState.lastDist), 1, 4);
      }
      if (zoomState.lastMid) {
        zoomState.x += mid.x - zoomState.lastMid.x;
        zoomState.y += mid.y - zoomState.lastMid.y;
      }
      zoomState.lastDist = dist;
      zoomState.lastMid = mid;
      applyZoomTransform(img);
      return;
    }

    if (zoomState.dragging && zoomState.lastMid && zoomState.scale > 1) {
      zoomState.x += e.clientX - zoomState.lastMid.x;
      zoomState.y += e.clientY - zoomState.lastMid.y;
      zoomState.lastMid = { x: e.clientX, y: e.clientY };
      applyZoomTransform(img);
    }
  }

  function onZoomPointerUp(e) {
    zoomState.pointers.delete(e.pointerId);
    if (zoomState.pointers.size < 2) {
      zoomState.lastDist = 0;
    }
    if (zoomState.pointers.size === 0) {
      zoomState.dragging = false;
      zoomState.lastMid = null;
      if (zoomState.scale <= 1.02) {
        zoomState.scale = 1;
        zoomState.x = 0;
        zoomState.y = 0;
        var modal = document.getElementById('printit-plan-zoom');
        if (modal) applyZoomTransform(modal.querySelector('.printit-plan-zoom-img'));
      }
    }
  }

  function bindPlanZoom() {
    document.addEventListener(
      'click',
      function (e) {
        if (!isPhone()) return;
        var card = e.target.closest(
          '.sheet-profile-card, .sheet-profile-thumb, .sheet-profile-thumb--peek, .sheet-profile-peek-frame'
        );
        if (!card) return;

        var host = e.target.closest('.sheet-profile-card') || card;
        var img =
          host.querySelector('img') ||
          (e.target.tagName === 'IMG' ? e.target : null);
        if (!img || !img.src) return;

        /* Prefer full-res if data-full / currentSrc available */
        var src =
          img.getAttribute('data-full') ||
          img.currentSrc ||
          img.src;

        e.preventDefault();
        e.stopPropagation();
        openZoom(src, img.alt || host.getAttribute('data-profile') || 'Plano técnico');
      },
      true
    );

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeZoom();
    });
  }

  /* ---------- Hook showPage for tab sync + scroll restore ---------- */

  function patchShowPage() {
    if (typeof window.showPage !== 'function') return;
    if (window.showPage.__printitMobilePatched) return;
    var original = window.showPage;
    window.showPage = function (pageName, event) {
      var cat = document.getElementById('page-catalogue');
      if (cat && cat.classList.contains('active') && pageName !== 'catalogue') {
        saveCatalogueScroll();
      }
      var result = original.apply(this, arguments);
      syncTabActive(pageName === 'product' ? 'catalogue' : pageName);
      if (pageName === 'catalogue') {
        setTimeout(restoreCatalogueScroll, 50);
      }
      if (pageName === 'product') {
        setTimeout(ensureProductMobileHero, 50);
        setTimeout(ensureProductMobileHero, 500);
      }
      if (pageName === 'catalogue' || pageName === 'product') {
        setTimeout(ensureFilterSwipeHint, 60);
        setTimeout(ensureFilterSwipeHint, 400);
      }
      return result;
    };
    window.showPage.__printitMobilePatched = true;
  }

  /* ---------- Media query changes ---------- */

  function onViewportChange() {
    setPhoneClass();
    updateTabBarVisibility();
    syncAccordionOpenState();
    ensureFilterSwipeHint();
    if (!isPhone()) closeZoom();
  }

  function ensureProductMobileHero() {
    if (!isPhone()) {
      var existing = document.getElementById('printit-mobile-product-hero');
      if (existing) existing.hidden = true;
      return;
    }
    var page = document.getElementById('page-product');
    if (!page || !page.classList.contains('active')) return;

    var hero = document.getElementById('printit-mobile-product-hero');
    if (!hero) {
      hero = document.createElement('div');
      hero.id = 'printit-mobile-product-hero';
      hero.setAttribute('aria-hidden', 'true');
      var anchor =
        page.querySelector('.product-gallery-intro') ||
        page.querySelector('.sheet-media-gallery') ||
        page.querySelector('.top-nav');
      if (anchor) anchor.insertAdjacentElement('beforebegin', hero);
      else page.insertBefore(hero, page.firstChild);
    }
    hero.hidden = false;

    function mediaUrl(el) {
      if (!el) return '';
      if (el.tagName === 'IMG') return el.currentSrc || el.getAttribute('src') || '';
      if (el.tagName === 'VIDEO') {
        var poster = el.getAttribute('poster') || '';
        if (poster) return poster;
        var source = el.querySelector('source');
        return el.currentSrc || (source && source.getAttribute('src')) || el.getAttribute('src') || '';
      }
      return '';
    }

    var showcase = document.getElementById('showcase-img');
    var galVideo = page.querySelector('#dual-video-gallery, .product-gallery video.gallery-video, .product-gallery video');
    var galImg = page.querySelector('.product-gallery img, .ba-compare img, .sheet-profile-peek-frame img');
    var src = mediaUrl(showcase) || mediaUrl(galVideo) || mediaUrl(galImg);
    var isVideo = false;
    if (src && /\.(mp4|webm|mov)(\?|$)/i.test(src)) isVideo = true;
    if (!src) {
      hero.innerHTML = '';
      hero.hidden = true;
      return;
    }

    if (isVideo) {
      hero.innerHTML =
        '<video muted playsinline preload="metadata" src="' +
        src.replace(/"/g, '&quot;') +
        '"></video>';
      var v = hero.querySelector('video');
      if (v) {
        v.addEventListener(
          'loadeddata',
          function () {
            try {
              v.currentTime = Math.min(0.12, (v.duration || 1) * 0.05);
            } catch (e) { /* ignore */ }
          },
          { once: true }
        );
      }
    } else {
      hero.innerHTML =
        '<img alt="" decoding="async" src="' + src.replace(/"/g, '&quot;') + '">';
    }
  }

  /* ---------- Filter strip: equal pills + swipe cue ---------- */

  var SWIPE_HINT_KEY = 'printit-filter-swipe-hint-seen';
  var SWIPE_HINT_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M8 12h10"/><path d="M14 8l4 4-4 4"/>' +
    '<path d="M4 9.5V8a2 2 0 0 1 2-2h1"/><path d="M4 14.5V16a2 2 0 0 0 2 2h1"/>' +
    '</svg>';

  function hideFilterSwipeHint(hint) {
    if (!hint || hint.classList.contains('is-hidden')) return;
    hint.classList.add('is-hidden');
    try {
      sessionStorage.setItem(SWIPE_HINT_KEY, '1');
    } catch (e) { /* ignore */ }
    window.setTimeout(function () {
      if (hint && hint.parentElement) hint.remove();
    }, 400);
  }

  function ensureFilterSwipeHint() {
    var nav = document.getElementById('catalogue-filter-nav');
    if (!nav) return;

    /* Drop empty wraps left behind when app.js repositions the nav */
    document.querySelectorAll('.printit-filter-swipe-wrap').forEach(function (w) {
      if (!w.contains(nav)) w.remove();
    });

    if (!isPhone()) {
      var wrapOff = nav.closest('.printit-filter-swipe-wrap');
      if (wrapOff) {
        wrapOff.replaceWith(nav);
      }
      return;
    }

    var wrap = nav.closest('.printit-filter-swipe-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'printit-filter-swipe-wrap';
      if (nav.parentElement) {
        nav.parentElement.insertBefore(wrap, nav);
        wrap.appendChild(nav);
      }
      nav.dataset.swipeHintBound = '';
    }

    var seen = false;
    try {
      seen = sessionStorage.getItem(SWIPE_HINT_KEY) === '1';
    } catch (e) { /* ignore */ }

    var canScroll = nav.scrollWidth > nav.clientWidth + 8;
    var hint = wrap.querySelector('.printit-filter-swipe-hint');

    if (!canScroll || seen) {
      if (hint) hint.remove();
      return;
    }

    if (!hint) {
      hint = document.createElement('div');
      hint.className = 'printit-filter-swipe-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.innerHTML =
        '<span class="printit-filter-swipe-hint-chip">' +
        SWIPE_HINT_ICON +
        '<span>Desliza</span></span>';
      wrap.appendChild(hint);
    }

    if (nav.dataset.swipeHintBound === '1') return;
    nav.dataset.swipeHintBound = '1';

    var onScroll = function () {
      if (nav.scrollLeft > 12) hideFilterSwipeHint(hint);
    };
    nav.addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener(
      'touchmove',
      function () {
        if (nav.scrollLeft > 4) hideFilterSwipeHint(hint);
      },
      { passive: true }
    );
  }

  function init() {
    setPhoneClass();
    ensureTabBar();
    updateTabBarVisibility();
    wrapProductAccordions();
    syncAccordionOpenState();
    bindCatalogueScrollHooks();
    bindPlanZoom();
    ensureZoomModal();
    patchShowPage();
    syncTabActive();
    ensureFilterSwipeHint();
    setTimeout(ensureFilterSwipeHint, 300);
    setTimeout(ensureFilterSwipeHint, 900);
    ensureProductMobileHero();
    setTimeout(ensureProductMobileHero, 400);
    setTimeout(ensureProductMobileHero, 1200);

    if (document.getElementById('page-catalogue') &&
        document.getElementById('page-catalogue').classList.contains('active')) {
      restoreCatalogueScroll();
    }

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', onViewportChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(onViewportChange);
    }

    window.addEventListener('hashchange', function () {
      syncTabActive();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
