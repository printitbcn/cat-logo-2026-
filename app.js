/* ===== Print It — Catálogo Comercial JS (Dark Portfolio Style) ===== */

/* file:// breaks catalogue navigation / media — force http local server */
(function printitGuardFileProtocol() {
  try {
    if (typeof location === 'undefined' || location.protocol !== 'file:') return;
    const msg =
      'Abre el catálogo con el servidor local (http), no como archivo file://.\n\nhttp://127.0.0.1:8080/\nhttp://192.168.1.12:8080/';
    try {
      console.error('[Print It]', msg);
    } catch (_) {}
    const paint = () => {
      try {
        if (document.getElementById('printit-file-protocol-banner')) return;
        const b = document.createElement('div');
        b.id = 'printit-file-protocol-banner';
        b.setAttribute('role', 'alert');
        b.style.cssText =
          'position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:24px;background:#0a0a0a;color:#fff;font:600 15px/1.45 system-ui,sans-serif;text-align:center';
        b.innerHTML =
          '<div><p style="margin:0 0 12px">No se puede navegar en <code>file://</code>.</p><p style="margin:0 0 16px;font-weight:500;opacity:.85">Abre:</p><p style="margin:0"><a href="http://127.0.0.1:8080/" style="color:#fff">http://127.0.0.1:8080/</a></p><p style="margin:10px 0 0"><a href="http://192.168.1.12:8080/" style="color:#fff">http://192.168.1.12:8080/</a></p></div>';
        (document.body || document.documentElement).appendChild(b);
      } catch (_) {}
    };
    if (document.body) paint();
    else document.addEventListener('DOMContentLoaded', paint, { once: true });
  } catch (_) {}
})();

// ===== IMAGE CAROUSEL =====
const HOME_CAROUSEL_IMAGE = 'media/web/brand/printit-brand-welcome.mp4';
/** Velocidad lenta del vídeo intro de home (1 = normal). */
const HOME_SHOWCASE_PLAYBACK_RATE = 0.5;
let carouselImages = [HOME_CAROUSEL_IMAGE];
const CATALOGUE_SHOWCASE_IMAGE =
  'media/aplicaciones/totems/printit-totems-backdrops-con-luz.png';
const AERIS_SHOWCASE_IMAGE = 'media/aplicaciones/aereos/printit-aereos-cubo-exterior.jpg';
const PRODUCT_SHOWCASE_IMAGE = 'media/brand/products/printit-brand-luminaria-p100.png';
const DALI_SHOWCASE_VIDEO = 'media/web/aplicaciones/luminarias/printit-luminarias-dimmer-showcase.mp4';
const CONTACT_SHOWCASE_IMAGE = 'media/brand/products/printit-brand-showroom-indu.jpg';
let currentImageIndex = 0;
const FIXED_SHOWCASE_LABEL = 'MAKE AN IMPRESSION';
/** Cache bust para imágenes/vídeos en móvil (Safari cachea agresivamente sin query). */
const PRINTIT_MEDIA_CACHE = '20261210perf';
const HOME_SHOWCASE_POSTER = 'media/web/brand/printit-brand-welcome-poster.webp';
/** Copias de entrega 1080p. Los másteres originales no se tocan. */
const PRINTIT_DELIVERY_VIDEO = {
};

let catalogueCarouselTimer = null;
const CATALOGUE_CAROUSEL_MS = 7000;
/** Fundido corto: un clic impaciente no puede quedar bloqueado detrás de un dissolve de cine. */
const SHOWCASE_FADE_MS = 700;
let showcaseFadeToken = 0;
let showcaseFadeBusy = false;
let showcaseFadePending = null;

let printitWebpOk = null;
function printitSupportsWebp() {
  if (printitWebpOk != null) return printitWebpOk;
  try {
    printitWebpOk = document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0;
  } catch (_) {
    printitWebpOk = false;
  }
  return printitWebpOk;
}

function printitPreferWebpPath(path) {
  if (!path || !printitSupportsWebp()) return path;
  if (!/\.(png|jpe?g)$/i.test(path)) return path;
  if (
    /indice-(aplicaciones|stand|lightbox|totems|aereos|vesteix|rigidos)\.(png|jpe?g)$/i.test(path) ||
    /printit-brand-logo-oficial\.png$/i.test(path) ||
    /printit-brand-logo-full-black\.png$/i.test(path) ||
    /printit-luminarias-indice\.png$/i.test(path) ||
    /printit-lightbox-miniatura\.png$/i.test(path) ||
    /printit-viste-voile-miniatura\.png$/i.test(path) ||
    /rigidos-miniatura\.jpe?g$/i.test(path) ||
    /totems\/2\.jpe?g$/i.test(path) ||
    /printit-aereos-cubo-exterior\.jpe?g$/i.test(path) ||
    /printit-luminarias-on-off-exterior\.png$/i.test(path) ||
    /printit-luminarias-on-off-interior\.png$/i.test(path) ||
    /luminaria-showroom-1\.jpe?g$/i.test(path) ||
    /(^|\/)miniaturas\/[^/]+$/i.test(path)
  ) {
    return path.replace(/\.(png|jpe?g)$/i, '.webp');
  }
  return path;
}

function showcaseFadeMs() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  } catch (_) {}
  return SHOWCASE_FADE_MS;
}

function withPrintitMediaCache(url) {
  if (url == null) return url;
  const trimmed = String(url).trim();
  if (!trimmed || /^(data:|blob:|#)/i.test(trimmed)) return trimmed;
  const base = trimmed.split('?')[0];
  let path = base;
  try { path = decodeURIComponent(base); } catch (_) {}
  let file = PRINTIT_DELIVERY_VIDEO[path] || base;
  const webp = printitPreferWebpPath(file);
  if (webp !== file) file = webp;
  if (/TUNABLE WHITE TECHNICAL VIDEO( 2)?\.mov$/i.test(path)) {
    return `${file}?v=20261223twTec2`;
  }
  if (
    /printit-luminarias-on-off-tecnico-s12\.mp4$/i.test(file) ||
    /printit-luminarias-on-off-tecnico-s12\.mp4$/i.test(path) ||
    /LUMINARIA ON OFF s12 [Tt]ecnico( def)?\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261218onoffXfade3`;
  }
  if (/printit-luminarias-on-off-suspendida\.mp4$/i.test(file) || /LUMINARIA SUSPENDIDA ON OFF s12\.mov$/i.test(path)) {
    return `${file}?v=20261210suspendida`;
  }
  if (/printit-luminarias-dimmer-placements\.mp4$/i.test(file) || /Dimmer placements DEF \.mov$/i.test(path)) {
    return `${file}?v=20261210dimmerPl`;
  }
  if (
    /printit-luminarias-tunable-white-tecnico\.mp4$/i.test(file) ||
    /Luminaria tunable white S TW18\.mov$/i.test(path) ||
    /luminaria Tecnico Tunable white \.mov$/i.test(path) ||
    /TUNABLE WHITE TECHNICAL VIDEO 2\.mov$/i.test(path)
  ) {
    return `${file}?v=20261223twTec2`;
  }
  if (
    /printit-luminarias-dynamic-rgbw-tecnico\.mp4$/i.test(file) ||
    /Tecnico Dynamic RGB\.mov$/i.test(path) ||
    /TECH DYNAMIC RGB\.mov$/i.test(path) ||
    /T[eé]cnico DYNAMIC RGBw Tira led( 27)?\.mov$/i.test(path)
  ) {
    return `${file}?v=20261223rgbTec27b`;
  }
  if (/printit-luminarias-custom-pixel\.mp4$/i.test(file) || /custOM PIXEL \.mov$/i.test(path)) {
    return `${file}?v=20261210customPx`;
  }
  if (/printit-luminarias-custom-pastilla\.mp4$/i.test(file) || /CUSTOM PASTILLA GRANDE \.mov$/i.test(path)) {
    return `${file}?v=20261210pastilla`;
  }
  if (
    /printit-luminarias-indice(-sm)?\.(jpe?g|webp|png)$/i.test(file) ||
    /printit-luminarias-indice(-sm)?\.(jpe?g|webp|png)$/i.test(path)
  ) {
    return `${file}?v=20261223lumIndice`;
  }
  if (
    /printit-aplicaciones-indice\.(jpe?g|webp|png)$/i.test(file) ||
    /printit-(luminarias|lightbox|totems|aereos|viste|rigidos)-indice\.(jpe?g|webp|png)$/i.test(file) ||
    /indice-(aplicaciones|stand|lightbox|totems|aereos|vesteix|rigidos)\.(jpe?g|png|webp)$/i.test(file) ||
    /indice-(aplicaciones|stand|lightbox|totems|aereos|vesteix|rigidos)\.(jpe?g|png|webp)$/i.test(path)
  ) {
    return `${file}?v=20261214indiceRgbMax`;
  }
  if (
    /printit-luminarias-on-off-tecnico\.mp4$/i.test(file) ||
    /Luminaria Tecnico On off- s12 \.mov$/i.test(path) ||
    /LUMINARIA ON OFF s12 [Tt]ecnico( def)?\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261218onoffTec3`;
  }
  if (
    /printit-luminarias-on-off-placements\.mp4$/i.test(file) ||
    /printit-luminarias-on-off-placements\.mov$/i.test(path) ||
    /On off placements 27\.mov$/i.test(path)
  ) {
    return `${file}?v=20261222onoffPl27`;
  }
  if (/printit-luminarias-dynamic-rgbw-accion\.mp4$/i.test(file) || /action-dynamic-rgbw\.mov$/i.test(path)) {
    return `${file}?v=20261214rgbAccion`;
  }
  if (
    /printit-luminarias-dynamic-rgbw-placements(-alt)?\.mp4$/i.test(file) ||
    /Luminaria placements Dynamic RGBW( 27)?\.mov$/i.test(path)
  ) {
    return `${file}?v=20261223rgbPl27`;
  }
  if (/printit-aereos-cubo-tecnico\.mp4$/i.test(file) || /AEREO Cubo tecnico def\.mov$/i.test(path)) {
    return `${file}?v=20261210cuboTec`;
  }
  if (/printit-aereos-cubos-placements-alt\.mp4$/i.test(file) || /AEREO Cubos placements def\.mov$/i.test(path)) {
    return `${file}?v=20261210cuboPl`;
  }
  if (/printit-brand-welcome\.mp4$/i.test(file) || /WELCOME PRINT IT VIDEO \.mov$/i.test(path)) {
    return `${file}?v=20261211welcomeToPrintIt`;
  }
  if (/printit-viste-aplicacion-v2\.mp4$/i.test(file) || /Viste tu espacio 2\.0\.mov$/i.test(path)) {
    return `${file}?v=20261210viste20`;
  }
  if (
    /printit-lightbox-luxpanel-tecnico\.mp4$/i.test(file) ||
    /Luxpanel\s+t[eé]cnico\s+fixed\s*\.mov$/i.test(path) ||
    /luxpanel tecnico 27\.mov$/i.test(path)
  ) {
    return `${file}?v=20261223luxpanelTec27`;
  }
  if (
    /printit-lightbox-p120-pared-tecnico\.mp4$/i.test(file) ||
    /lightbox a pared 120 tecnico\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261218p120Tec`;
  }
  if (
    /printit-totems-dynamic-white-tecnico\.mp4$/i.test(file) ||
    /dynamic white p120 tech def\.mov$/i.test(path)
  ) {
    return `${file}?v=20261218totemDwTec`;
  }
  if (
    /printit-lightbox-pixel-led-tecnico\.mp4$/i.test(file) ||
    /Pixel led T[eé]cnico sin nike\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261218pixelTec`;
  }
  if (
    /printit-luminarias-luxpanel-placements\.mp4$/i.test(file) ||
    /LUXPANEL\s+DEF\s+PLACEMENTS(\s+updated)?\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261217luxpanelPl2`;
  }
  if (
    /printit-totems-sin-luz-placements\.mp4$/i.test(file) ||
    /TOTEM\s+SIN\s+LUZ\s+PLACEMENTS\s*\.mov$/i.test(path)
  ) {
    return `${file}?v=20261217totemSinLuzPl`;
  }
  if (/printit-brand-welcome-poster\.webp$/i.test(file)) {
    return `${file}?v=20261211welcomeToPrintIt`;
  }
  if (/\.webp$/i.test(file)) {
    return `${file}?v=20261210perf`;
  }
  return `${file}?v=${PRINTIT_MEDIA_CACHE}`;
}

function bustPrintitImgSrc(img) {
  const src = img.getAttribute('src');
  if (!src) return;
  const next = withPrintitMediaCache(src);
  if (src === String(next)) return;
  img.src = next;
}

function bustPrintitVideoSrc(video) {
  const poster = video.getAttribute('poster');
  if (poster) {
    const nextPoster = withPrintitMediaCache(poster);
    if (poster !== String(nextPoster)) {
      video.setAttribute('poster', nextPoster);
    }
  }
  const src = video.getAttribute('src');
  const idle = video.preload === 'none' || isShowcaseDrivenGalleryVideo(video);
  if (src) {
    const next = withPrintitMediaCache(src);
    if (src !== String(next)) {
      if (idle) video.setAttribute('src', next);
      else video.src = next;
    }
  }
  video.querySelectorAll('source[src]').forEach((source) => {
    const sourceSrc = source.getAttribute('src');
    if (!sourceSrc) return;
    const next = withPrintitMediaCache(sourceSrc);
    if (sourceSrc === String(next)) return;
    if (idle) source.setAttribute('src', next);
    else source.src = next;
  });
  if (idle) return;
  try { video.load(); } catch (_) {}
}

function bustPrintitGalleryMediaCache() {
  const scope = document.getElementById('page-product');
  if (!scope) return;

  scope
    .querySelectorAll(
      '.sheet-media-gallery img[src], .ba-compare img[src], .product-embed-section img[src], .product-extra-footer img[src], .product-detail-card .product-gallery img[src]'
    )
    .forEach(bustPrintitImgSrc);

  scope
    .querySelectorAll(
      '.sheet-media-gallery video, .product-embed-section video, .product-extra-footer video, .product-detail-card .product-gallery video, .product-feature-video, .custom-made-feature-video'
    )
    .forEach(bustPrintitVideoSrc);

  scope.querySelectorAll('.sheet-media-gallery object[data]').forEach((objectEl) => {
    const data = objectEl.getAttribute('data');
    if (data) objectEl.data = withPrintitMediaCache(data);
  });

  const showcaseImg = document.getElementById('showcase-img');
  if (showcaseImg) {
    if (showcaseImg.tagName === 'VIDEO') bustPrintitVideoSrc(showcaseImg);
    else bustPrintitImgSrc(showcaseImg);
  }
}

/**
 * Vídeo en vivo de cada ficha para el carrusel del panel izquierdo.
 * Solo clips que están ahora en la galería de la ficha. Sin fotos.
 */
const PRINTIT_CATALOGUE_GALLERY_FIRST_PREVIEW = {
  'product-on-off.html': 'media/aplicaciones/luminarias/printit-luminarias-on-off-accion.mp4',
  'product-tunable-white.html': 'media/aplicaciones/luminarias/printit-luminarias-tunable-white-accion.mp4',
  'product-dali-casambi.html': 'media/web/aplicaciones/luminarias/printit-luminarias-dimmer-showcase.mp4',
  'product-dynamic-rgbw.html': 'media/web/aplicaciones/luminarias/printit-luminarias-dynamic-rgbw-accion.mp4',
  'product-custom.html': 'media/aplicaciones/luminarias/printit-luminarias-custom-led-dynamic.mp4',
  'product-luxpanel.html': 'media/web/aplicaciones/luminarias/printit-luminarias-luxpanel-placements.mp4',
  'product-lightbox-pared.html': 'media/web/aplicaciones/lightbox/printit-lightbox-p50-placements.mp4',
  'product-lightbox-pared-cortinas-led.html': 'media/web/aplicaciones/lightbox/printit-lightbox-p120-placements.mp4',
  'product-pixel-led.html': 'media/web/aplicaciones/lightbox/printit-lightbox-pixel-led-placements.mp4',
  'product-lightbox-doble-cara.html': 'media/web/aplicaciones/lightbox/printit-lightbox-doble-cara-placements.mp4',
  'product-dynamic-white.html': 'media/web/aplicaciones/lightbox/printit-lightbox-dynamic-white-placements.mp4',
  'product-sin-luz.html': 'media/web/aplicaciones/totems/printit-totems-sin-luz-placements.mp4',
  'product-photocalls.html': 'media/web/aplicaciones/totems/printit-totems-sin-luz-placements.mp4',
  'product-totems.html': 'media/web/aplicaciones/totems/printit-totems-sin-luz-placements.mp4',
  'product-cubos.html': 'media/web/aplicaciones/aereos/printit-aereos-cubos-placements.mp4',
  'product-circulares-sin-luz.html': 'media/web/aplicaciones/aereos/printit-aereos-circular-sin-luz-placements.mp4',
  'product-forrado-paredes.html': 'media/web/aplicaciones/vestimos/printit-viste-aplicacion-v2.mp4',
  'product-voile.html': 'media/web/aplicaciones/vestimos/printit-viste-voile-top.mp4',
  'product-rigidos.html': 'media/web/aplicaciones/rigidos/printit-rigidos-nyala-presentacion.mp4'
};

let showcaseLastCleanSrc = '';

const ONOFF_CORRECTED_MOV_POSTER = 'media/aplicaciones/luminarias/printit-luminarias-on-off-exterior.png';
const PROFILE_IMAGE_OVERRIDES = {
  P120: 'media/perfiles/p120.png',
  P30: 'media/perfiles/p30.png',
  P35: 'media/perfiles/p35.png',
  P36: 'media/perfiles/p36.png'
};

function releaseDetachedMedia(el) {
  if (!el) return;
  try { el.pause(); } catch (_) {}
  if (el.tagName === 'VIDEO') {
    removePrintitVideoControls(el);
    el.removeAttribute('src');
    el.querySelectorAll('source').forEach((source) => source.remove());
    try { el.load(); } catch (_) {}
  } else {
    el.removeAttribute('src');
  }
  if (el.parentElement) el.remove();
}

/** Un clic nuevo anula el fundido en curso y corta la descarga del clip que ya no se va a ver. */
function cancelShowcaseFade() {
  showcaseFadeToken += 1;
  showcaseFadeBusy = false;
  showcaseFadePending = null;
  const showcase = document.getElementById('image-showcase');
  if (!showcase) return;
  const keep = document.getElementById('showcase-img');
  if (keep) {
    keep.style.opacity = '1';
    keep.style.transition = '';
    keep.style.zIndex = '';
  }
  showcase.querySelectorAll('video, img').forEach((el) => {
    if (el === keep) return;
    releaseDetachedMedia(el);
  });
}

function clearShowcaseMediaKeepBox() {
  const mediaEl = document.getElementById('showcase-img');
  if (!mediaEl) return;
  if (mediaEl.tagName === 'VIDEO') {
    removePrintitVideoControls(mediaEl);
    try { mediaEl.pause(); } catch (_) {}
    mediaEl.removeAttribute('src');
    mediaEl.querySelectorAll('source').forEach((s) => s.remove());
    try { mediaEl.load(); } catch (_) {}
  } else {
    mediaEl.removeAttribute('src');
  }
  mediaEl.removeAttribute('poster');
  mediaEl.style.opacity = '1';
  mediaEl.style.transform = 'scale(1)';
}

function updateShowcaseImage(src, label) {
  const labelEl = document.getElementById('selected-label');
  if (src == null || String(src).trim() === '') return;
  if (String(src).trim() === '__printit_empty__') {
    clearShowcaseMediaKeepBox();
    if (labelEl) labelEl.textContent = label || FIXED_SHOWCASE_LABEL;
    showcaseLastCleanSrc = '';
    return;
  }

  const cleanSrc = String(src).split('?')[0];
  const isGif = /\.gif$/i.test(cleanSrc);
  const isVideoSrc = /\.(mp4|webm|mov)$/i.test(cleanSrc);
  const isShowcaseContainCenter =
    /vid1\.mp4$/i.test(cleanSrc) ||
    /photocallls con luz\.mov$/i.test(cleanSrc) ||
    /lightbox doble cara p120/i.test(cleanSrc) ||
    /totem chanel placements magico/i.test(cleanSrc) ||
    /360 TOTEM CHANEL/i.test(cleanSrc) ||
    /TECNICO TOTEM LUZ/i.test(cleanSrc) ||
    /DEF PLACEMENTS LIGHTBOX P120/i.test(cleanSrc) ||
    /frisos placements/i.test(cleanSrc) ||
    /CIRCULAR FERIA/i.test(cleanSrc) ||
    /PLACEMENT TOTEM SIN LUZ/i.test(cleanSrc) ||
    /luxpanel-placements-new/i.test(cleanSrc) ||
    /luxpanel-def-placements/i.test(cleanSrc) ||
    /LUXPANEL DEF PLACEMENTS/i.test(cleanSrc) ||
    /luxpanel-placements-soft/i.test(cleanSrc) ||
    /pixel-led-tecnico/i.test(cleanSrc) ||
    /Pixel led T[eé]cnico sin nike/i.test(cleanSrc);
  const isShowcaseContainFit =
    /dinamico prueba 1\.mov$/i.test(cleanSrc) ||
    /dinamico tecnico completo def \.mov$/i.test(cleanSrc) ||
    /DINAMIC TECNICO COMPLETO?\.mov$/i.test(cleanSrc) ||
    /DINAMIC TECNICO COMPLETE\.mov$/i.test(cleanSrc) ||
    /dinamic white placements\. ?\.mp4$/i.test(cleanSrc) ||
    /Dynamic placements \.mov$/i.test(cleanSrc) ||
    /dinamico \.mp4$/i.test(cleanSrc);
  const isOnOffCorrectedClip = /on off 4k action \.mp4$/i.test(cleanSrc);
  const isDalliCasambiEffectShowcase = /DALLI\s*-\s*CASSAMBI\s+EFFECT\.mp4$/i.test(cleanSrc);
  const isRigidosShowroomPortrait =
    /SHOWROOM\s+R[IÍ]GIDOS/i.test(cleanSrc) ||
    /vestimos espacio 2\.mp4$/i.test(cleanSrc);
  const isSvgShowcase = /\.svg$/i.test(cleanSrc);

  let mediaEl = document.getElementById('showcase-img');
  if (!mediaEl) {
    const showcase = document.getElementById('image-showcase');
    if (!showcase) return;
    if (isVideoSrc) {
      const v = document.createElement('video');
      v.id = 'showcase-img';
      v.className = 'gallery-video';
      v.setAttribute('autoplay', '');
      v.muted = true;
      v.setAttribute('playsinline', '');
      v.loop = true;
      showcase.insertBefore(v, showcase.firstChild);
      mediaEl = v;
    } else {
      const im = document.createElement('img');
      im.id = 'showcase-img';
      im.alt = '';
      im.loading = 'eager';
      im.decoding = 'sync';
      try {
        im.fetchPriority = 'high';
      } catch (_) {}
      showcase.insertBefore(im, showcase.firstChild);
      mediaEl = im;
    }
  }

  if (showcaseLastCleanSrc === cleanSrc) {
    if (labelEl) labelEl.textContent = FIXED_SHOWCASE_LABEL;
    return;
  }
  if (showcaseFadeBusy) cancelShowcaseFade();
  showcaseFadeBusy = true;
  document.querySelectorAll('#image-showcase video[data-printit-dissolve-twin]').forEach((twin) => {
    try { twin.pause(); } catch (_) {}
    twin.removeAttribute('src');
    try { twin.load(); } catch (_) {}
    twin.remove();
  });

  const token = ++showcaseFadeToken;
  const outgoing = mediaEl;
  const parent = outgoing.parentElement;
  if (!parent) {
    showcaseFadeBusy = false;
    return;
  }

  let incoming;
  if (isVideoSrc) {
    incoming = document.createElement('video');
    incoming.className = 'gallery-video';
    incoming.setAttribute('autoplay', '');
    incoming.muted = true;
    incoming.setAttribute('playsinline', '');
    incoming.loop = true;
  } else {
    incoming = document.createElement('img');
    incoming.alt = '';
    incoming.loading = 'eager';
    incoming.decoding = 'sync';
    try { incoming.fetchPriority = 'high'; } catch (_) {}
  }

  let nextSrc = withPrintitMediaCache(cleanSrc);
  if (isGif && showcaseLastCleanSrc && showcaseLastCleanSrc !== cleanSrc) {
    nextSrc = `${nextSrc}&_=${Date.now()}`;
  }
  showcaseLastCleanSrc = cleanSrc;

  incoming.classList.toggle('showcase-video--contain-center', isShowcaseContainCenter);
  incoming.classList.toggle('showcase-video--contain-fit', isShowcaseContainFit);
  incoming.classList.toggle(
    'showcase-video--portrait-9-16',
    isDalliCasambiEffectShowcase || isRigidosShowroomPortrait
  );
  incoming.classList.toggle('showcase-img--svg', isSvgShowcase && incoming.tagName !== 'VIDEO');
  const catalogueLive = !!(
    document.getElementById('page-catalogue') &&
    document.getElementById('page-catalogue').classList.contains('active')
  );
  if (catalogueLive && isVideoSrc) {
    incoming.classList.remove(
      'showcase-video--contain-center',
      'showcase-video--contain-fit',
      'showcase-video--portrait-9-16'
    );
  }
  incoming.classList.toggle('showcase-video--catalogue-cover', catalogueLive && isVideoSrc);

  const fadeMs = showcaseFadeMs();
  const fade = fadeMs ? `opacity ${fadeMs}ms cubic-bezier(0.4, 0, 0.2, 1)` : 'none';
  incoming.style.opacity = '0';
  incoming.style.transition = fade;
  incoming.style.zIndex = '2';
  outgoing.style.transition = fade;
  outgoing.style.zIndex = '1';

  if (incoming.tagName === 'VIDEO' && isVideoSrc) {
    const isHomeIntroVideo = /video intro catalogo|WELCOME PRINT IT VIDEO/i.test(cleanSrc);
    incoming.poster = isHomeIntroVideo
      ? withPrintitMediaCache(HOME_SHOWCASE_POSTER)
      : ((!catalogueLive && isOnOffCorrectedClip) ? withPrintitMediaCache(ONOFF_CORRECTED_MOV_POSTER) : '');
    incoming.preload = 'metadata';
    incoming.playsInline = true;
    incoming.setAttribute('playsinline', '');
    incoming.src = nextSrc;
    try {
      incoming.playbackRate = isHomeIntroVideo ? HOME_SHOWCASE_PLAYBACK_RATE : 1;
      incoming.defaultPlaybackRate = isHomeIntroVideo ? HOME_SHOWCASE_PLAYBACK_RATE : 1;
    } catch (_) {}
  } else if (incoming.tagName === 'VIDEO') {
    incoming.poster = nextSrc;
  } else {
    incoming.src = nextSrc;
  }

  parent.appendChild(incoming);

  let revealed = false;
  const reveal = () => {
    if (token !== showcaseFadeToken) {
      try { incoming.pause(); } catch (_) {}
      if (incoming.parentElement) incoming.remove();
      return;
    }
    if (revealed) return;
    revealed = true;
    requestAnimationFrame(() => {
      incoming.style.opacity = '1';
      if (token !== showcaseFadeToken) return;
      if (outgoing !== incoming && outgoing.parentElement) outgoing.style.opacity = '0';
    });
    window.setTimeout(() => {
      if (token !== showcaseFadeToken) {
        try { incoming.pause(); } catch (_) {}
        if (incoming.parentElement) incoming.remove();
        return;
      }
      incoming.id = 'showcase-img';
      incoming.style.zIndex = '';
      incoming.style.transition = '';
      incoming.style.opacity = '1';
      if (outgoing !== incoming && outgoing.parentElement) {
        releaseDetachedMedia(outgoing);
      }
      if (incoming.tagName === 'VIDEO') {
        bindOrganicVideoLoop(incoming);
        printitEnsureVideoUiControls(incoming);
        observePrintitVideoAutoplayWhenVisible(incoming);
        incoming.play().catch(() => {});
      }
      if (labelEl) labelEl.textContent = FIXED_SHOWCASE_LABEL;
      markProductGalleryShowcaseSelection(cleanSrc);
      showcaseFadeBusy = false;
      const pending = showcaseFadePending;
      showcaseFadePending = null;
      if (pending) updateShowcaseImage(pending.src, pending.label);
    }, fadeMs);
  };

  const arm = () => {
    if (incoming.tagName === 'VIDEO' && typeof incoming.requestVideoFrameCallback === 'function') {
      incoming.requestVideoFrameCallback(() => reveal());
      return;
    }
    reveal();
  };

  if (incoming.tagName === 'VIDEO' && isVideoSrc) {
    incoming.addEventListener('loadeddata', arm, { once: true });
    window.setTimeout(arm, 1200);
    incoming.play().catch(() => {});
  } else if (incoming.tagName === 'IMG') {
    incoming.addEventListener(
      'error',
      () => {
        const cur = String(incoming.getAttribute('src') || '').split('?')[0];
        if (!incoming.dataset.stillFb && /\.webp$/i.test(cur)) {
          incoming.dataset.stillFb = '1';
          incoming.src = withPrintitMediaCache(cur.replace(/\.webp$/i, '-sm.jpg'));
          return;
        }
        if (!incoming.dataset.stillFb2) {
          incoming.dataset.stillFb2 = '1';
          const mini =
            FILTER_CATEGORY_THUMBS[
              (document.querySelector('#catalogue-filter-nav .filter-pill.active') || {})
                .dataset?.filter
            ] || 'miniaturas/printit-miniatura-luminarias.webp';
          incoming.src = withPrintitMediaCache(mini);
          return;
        }
        incoming.removeAttribute('src');
        incoming.alt = '';
        arm();
      },
      { once: false }
    );
    if (incoming.complete && incoming.naturalWidth) arm();
    else incoming.addEventListener('load', arm, { once: true });
    window.setTimeout(arm, 1800);
  } else {
    arm();
  }
}

function updateDots() {
  const dots = document.querySelectorAll('.carousel-dot');
  dots.forEach((dot, i) => {
    const on = i === currentImageIndex;
    dot.classList.toggle('active', on);
    dot.setAttribute('aria-current', on ? 'true' : 'false');
    if (!dot.getAttribute('aria-label')) {
      dot.setAttribute('aria-label', `Vista ${i + 1}`);
    }
  });
}

function setCarouselImages(images, startIndex = 0) {
  if (!Array.isArray(images) || images.length === 0) return;
  carouselImages = images;
  currentImageIndex = Math.max(0, Math.min(startIndex, carouselImages.length - 1));
  updateDots();
}

function nextImage() {
  if (!carouselImages.length) return;
  currentImageIndex = (currentImageIndex + 1) % carouselImages.length;
  updateShowcaseImage(carouselImages[currentImageIndex]);
  updateDots();
}

function prevImage() {
  if (!carouselImages.length) return;
  currentImageIndex = (currentImageIndex - 1 + carouselImages.length) % carouselImages.length;
  updateShowcaseImage(carouselImages[currentImageIndex]);
  updateDots();
}

function goToImage(index) {
  if (!carouselImages.length) return;
  currentImageIndex = Math.max(0, Math.min(index, carouselImages.length - 1));
  updateShowcaseImage(carouselImages[currentImageIndex]);
  updateDots();
  const catalogue = document.getElementById('page-catalogue');
  if (catalogue && catalogue.classList.contains('active')) startCatalogueCarouselAutoplay();
}

// ===== PAGE NAVIGATION (SPA-like) =====
/** Evita bucles cuando applyHashRoute() llama a showPage / goToCatalogueAll. */
let printitApplyingHashRoute = false;

/** Use the same keys for local .html pages and Vercel clean URLs. */
function productPageFilename(pathname = window.location.pathname) {
  const leaf = pathname.split('/').filter(Boolean).pop() || '';
  const match = /^(product-[^/.]+)(?:\.html)?$/i.exec(leaf);
  return match ? `${match[1].toLowerCase()}.html` : '';
}

function isDedicatedProductPageUrl() {
  return Boolean(productPageFilename());
}

/** True when an <a href> can navigate without JS (not bare # / javascript:). */
function isNavigableAnchorHref(href) {
  const h = String(href || '').trim();
  if (!h || h === '#') return false;
  if (/^javascript:/i.test(h)) return false;
  return true;
}

function setAppRoute(hash) {
  if (printitApplyingHashRoute) return;
  const fragment = hash ? `#${hash}` : '';
  if (window.location.hash === fragment) return;
  const path = `${window.location.pathname}${window.location.search}`;
  history.pushState(null, '', `${path}${fragment}`);
}

function showPage(pageName, event) {
  if (event) event.preventDefault();

  /* Dedicated product HTML: Inicio / Contacto leave to index. Catalogue stays
     in-page so filter pills keep working; Aplicaciones uses goToCatalogueAll(). */
  if (isDedicatedProductPageUrl()) {
    if (pageName === 'home') {
      navigateToProductUrl(indexHomeUrl());
      return;
    }
    if (pageName === 'contact') {
      navigateToProductUrl(indexContactUrl());
      return;
    }
  }

  const target = document.getElementById(`page-${pageName}`);
  if (!target) return;

  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Show target
  target.classList.add('active');
  document.documentElement.classList.remove(
    'printit-boot-product',
    'printit-boot-catalogue',
    'printit-boot-contact'
  );
  document.documentElement.removeAttribute('data-initial-route');
  parkHiddenCatalogueMedia();

  // Robust page-state hook for CSS (fallback for environments
  // where :has() selectors may not evaluate reliably).
  document.body.classList.toggle('is-contact-page', pageName === 'contact');
  document.body.classList.toggle('is-home-page', pageName === 'home');
  document.body.classList.toggle('is-product-page', pageName === 'product');
  document.body.classList.toggle('is-catalogue-page', pageName === 'catalogue');
  document.body.classList.toggle(
    'has-catalogue-filter-nav',
    pageName === 'catalogue' || pageName === 'product'
  );
  const officeBanner = document.querySelector('.app-office-contact-banner');
  if (officeBanner) {
    officeBanner.classList.toggle('is-visible', pageName === 'contact');
  }

  // Scroll right panel to top
  const panelRight = document.getElementById('panel-right');
  if (panelRight) panelRight.scrollTop = 0;

  // Reset image based on page
  if (pageName === 'home') {
    stopCatalogueCarouselAutoplay();
    setCarouselImages([HOME_CAROUSEL_IMAGE], 0);
    updateShowcaseImage(HOME_CAROUSEL_IMAGE, 'Catálogo Comercial');
    currentImageIndex = 0;
    renderCarouselDots(1);
    updateDots();
  } else if (pageName === 'catalogue') {
    /* El carrusel del catálogo se actualiza en filterCatalogue(), goToCatalogueAll() y openCatalogueCategory(). */
  } else if (pageName === 'product') {
    stopCatalogueCarouselAutoplay();
    syncProductGalleryToShowcase();
    const fixedShowcase = String(window.PRINTIT_FIXED_SHOWCASE || '').trim();
    /* Si hay escaparate fijo (p. ej. Rígidos showroom), no lo pisa la galería. */
    if (!fixedShowcase) {
      const productSources = getProductGallerySources();
      const page = productPageFilename();
      if (productSources.length) {
        let startIndex = 0;
        if (page === 'product-dynamic-white.html' && productSources.length > 1) {
          startIndex = 1;
        }
        currentImageIndex = startIndex;
        updateShowcaseImage(productSources[startIndex], FIXED_SHOWCASE_LABEL);
        renderCarouselDots(productSources.length);
        updateDots();
      } else {
        updateShowcaseImage(
          getProductFallbackShowcase(),
          page === 'product-dynamic-rgbw.html' ? 'Dynamic RGBW' : 'Luminaria ON / OFF'
        );
        renderCarouselDots(1);
      }
    }
    applyProductContextFromPage();
    highlightProductFilterPill();
  } else if (pageName === 'contact') {
    stopCatalogueCarouselAutoplay();
    setCarouselImages([CONTACT_SHOWCASE_IMAGE], 0);
    updateShowcaseImage(CONTACT_SHOWCASE_IMAGE, 'Roberto Ferrero · Print It');
    renderCarouselDots(1);
    updateDots();
    initContactPageLayout();
  }

  if (pageName === 'home' || pageName === 'contact' || pageName === 'product') {
    setAppRoute(pageName === 'home' ? '' : pageName);
  }

  repositionCatalogueFilterNav(pageName);

  // Re-trigger animations
  setTimeout(() => {
    target.querySelectorAll('.animate-in').forEach(el => {
      el.style.animation = 'none';
      el.offsetHeight; // Trigger reflow
      el.style.animation = '';
    });
  }, 10);

  setTimeout(() => printitKickVisibleVideos(), 80);
  paintVideoOpeningFrames();
}

function getProductFallbackShowcase() {
  const fixed = String(window.PRINTIT_FIXED_SHOWCASE || '').trim();
  if (fixed) return fixed;
  const page = productPageFilename();
  if (page === 'product-dynamic-rgbw.html') return '__printit_empty__';
  if (page === 'product-dali-casambi.html') return DALI_SHOWCASE_VIDEO;
  if (page === 'product-pixel-led.html')
    return 'media/aplicaciones/luminarias/printit-luminarias-custom-led-dynamic.mp4';
  if (page === 'product-tunable-white.html')
    return 'media/aplicaciones/luminarias/printit-luminarias-tunable-white-accion.mp4';
  if (page === 'product-rigidos.html')
    return 'media/web/aplicaciones/rigidos/printit-rigidos-presentacion.mp4';
  return PRODUCT_SHOWCASE_IMAGE;
}

function initDaliCasambiUseCaseLightbox() {
  if (productPageFilename() !== 'product-dali-casambi.html') return;
  const lb = document.getElementById('dali-use-lightbox');
  const img = lb && lb.querySelector('.dali-use-lightbox-img');
  const btnClose = lb && lb.querySelector('.dali-use-lightbox-close');
  if (!lb || !img || !btnClose) return;

  function closeLb() {
    lb.hidden = true;
    img.removeAttribute('src');
    img.alt = '';
    document.body.style.overflow = '';
  }

  function openLb(src, alt) {
    img.src = src;
    img.alt = alt || '';
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    queueMicrotask(() => btnClose.focus());
  }

  document.querySelectorAll('a.dali-use-link').forEach(link => {
    link.addEventListener('click', ev => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      const href = link.getAttribute('href');
      if (!href) return;
      ev.preventDefault();
      openLb(href, link.getAttribute('aria-label') || '');
    });
  });

  lb.addEventListener('click', ev => {
    if (ev.target.closest('.dali-use-lightbox-close')) {
      closeLb();
      return;
    }
    if (ev.target === img) return;
    closeLb();
  });

  document.addEventListener('keydown', ev => {
    if (lb.hidden) return;
    if (ev.key === 'Escape') closeLb();
  });
}

function initDaliCasambiSchemaShowcase() {
  if (productPageFilename() !== 'product-dali-casambi.html') return;
  const schemaBlock = document.querySelector('#page-product .product-extra-schema');
  const schemaImg = schemaBlock && schemaBlock.querySelector('img');
  if (!schemaBlock || !schemaImg || schemaBlock.dataset.showcaseBound === '1') return;
  schemaBlock.dataset.showcaseBound = '1';
  schemaBlock.setAttribute('tabindex', '0');
  schemaBlock.setAttribute('role', 'button');
  const previewLabel =
    schemaImg.getAttribute('alt') || 'Esquema DALI y Casambi';
  schemaBlock.setAttribute('aria-label', `${previewLabel} — ampliar en escaparate`);

  const activate = e => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    e.preventDefault();
    const src = (schemaImg.getAttribute('src') || schemaImg.src || '').split('?')[0];
    if (!src) return;
    updateShowcaseImage(src, FIXED_SHOWCASE_LABEL);
  };

  schemaBlock.addEventListener('click', activate);
  schemaBlock.addEventListener('keydown', activate);
}

function getProductGalleryItemNodes() {
  const sheetItems = document.querySelectorAll(
    '#page-product .sheet-media-gallery .product-gallery .gallery-item'
  );
  if (sheetItems.length) return sheetItems;
  return document.querySelectorAll('#page-product .product-detail-card .product-gallery .gallery-item');
}

/** All product galleries (header + sheet) — clicks from either must drive the showcase. */
function getAllProductGalleryItemNodes() {
  return document.querySelectorAll(
    '#page-product .product-detail-card .product-gallery .gallery-item, #page-product .sheet-media-gallery .product-gallery .gallery-item'
  );
}

function getGalleryMediaSrcFromItem(item) {
  if (!item) return '';
  const video = item.querySelector('video');
  if (video) {
    const sourceEl = video.querySelector('source[src]');
    const videoSrc = (sourceEl && sourceEl.getAttribute('src')) || video.getAttribute('src') || '';
    if (videoSrc) return videoSrc;
    const poster = video.getAttribute('poster');
    if (poster) return poster;
  }
  const objectEl = item.querySelector('object[data]');
  if (objectEl) {
    const data = (objectEl.getAttribute('data') || '').trim();
    if (data) return data;
  }
  const img = item.querySelector('img');
  if (img) {
    const src = (img.getAttribute('src') || img.src || '').trim();
    if (src) return src;
  }
  return '';
}

function getProductGallerySources() {
  const items = getProductGalleryItemNodes();
  const sources = [];
  items.forEach(item => {
    const src = getGalleryMediaSrcFromItem(item);
    if (src) sources.push(src);
  });
  return sources;
}

function syncProductGalleryToShowcase() {
  const galleryItems = getProductGalleryItemNodes();
  const fixedShowcase = String(window.PRINTIT_FIXED_SHOWCASE || '').trim();
  const sources = getProductGallerySources();
  if (!galleryItems.length && !fixedShowcase) return;
  if (!sources.length && !fixedShowcase) return;

  const page = productPageFilename();
  let startIndex = 0;
  if (page === 'product-dynamic-white.html' && sources.length > 1) {
    startIndex = 1;
  }

  /* Escaparate bloqueado (p. ej. Rígidos showroom): no lo sustituye la galería. */
  const carouselSources = fixedShowcase ? [fixedShowcase] : sources;
  const carouselStart = fixedShowcase ? 0 : startIndex;
  setCarouselImages(carouselSources, carouselStart);

  const productPage = document.getElementById('page-product');
  if (productPage && (productPage.classList.contains('active') || isDedicatedProductPageUrl())) {
    currentImageIndex = carouselStart;
    updateShowcaseImage(carouselSources[carouselStart], FIXED_SHOWCASE_LABEL);
    renderCarouselDots(carouselSources.length);
    updateDots();
  }

  if (fixedShowcase) return;

  const cleanKey = (src) => String(src || '').split('?')[0];

  getAllProductGalleryItemNodes().forEach((item) => {
    if (item.dataset.previewBound === '1') return;
    item.dataset.previewBound = '1';
    item.style.cursor = 'pointer';
    item.setAttribute('tabindex', '0');
    const previewLabel =
      item.querySelector('video, img, object')?.getAttribute('aria-label') || 'Ampliar en escaparate';
    item.setAttribute('aria-label', previewLabel);

    const activatePreview = (e) => {
      if (window.matchMedia('(max-width: 767px)').matches) return;
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      if (e.type === 'keydown') e.preventDefault();
      const targetSrc = getGalleryMediaSrcFromItem(item);
      if (!targetSrc) return;
      item.dataset.previewClickAt = String(Date.now());
      item.querySelectorAll('video').forEach((v) => {
        if (v.hasAttribute('data-dual-clip')) return;
        try { v.pause(); } catch (_) {}
      });
      const idx = sources.findIndex((s) => cleanKey(s) === cleanKey(targetSrc));
      currentImageIndex = idx >= 0 ? idx : 0;
      updateShowcaseImage(targetSrc, 'MAKE AN IMPRESSION');
      updateDots();
      markProductGalleryShowcaseSelection(targetSrc);
    };

    item.addEventListener('click', activatePreview);
    item.addEventListener('keydown', activatePreview);
  });
}

function productHrefFromCatalogueRow(item) {
  const link = item.querySelector('a[href^="product-"][href$=".html"]');
  if (!link) return '';
  return (link.getAttribute('href') || '').trim();
}

function isCatalogueStillSrc(src) {
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(String(src || '').split('?')[0]);
}

function isCatalogueVideoSrc(src) {
  return /\.(mp4|webm|mov)$/i.test(String(src || '').split('?')[0]);
}

/** Left showcase in catalogue: product preview map first, then row data-img. */
function catalogueShowcaseSrcForHref(href, item) {
  const mapped = (PRINTIT_CATALOGUE_GALLERY_FIRST_PREVIEW[href] || '').trim();
  const dataImg = ((item && item.dataset && item.dataset.img) || '').trim();
  if (mapped) return mapped;
  return dataImg;
}

/** Re-entrancy guard so synthetic nav anchors do not loop through click binders. */
let printitNavigating = false;

function navigateToProductUrl(url) {
  let href = String(url || '').trim();
  if (!href || href === '#') return false;
  /* Ignore bare hash-only targets; allow path#hash (e.g. index.html#catalogue). */
  if (
    /^#/.test(href) &&
    !/^#(?:catalogue|contact|product|all|luminarias|lightbox|totems|aereos|revestimientos|rigidos)$/i.test(
      href
    )
  ) {
    return false;
  }
  /*
   * On a product ficha, bare hashes like #catalogue must leave to index.html —
   * otherwise the browser stays on product-….html#catalogue and the brochure
   * feels “stuck” during a presentation.
   */
  if (isDedicatedProductPageUrl()) {
    const hashOnly = href.match(/^#([A-Za-z0-9_-]+)$/);
    if (hashOnly) {
      const h = hashOnly[1].toLowerCase();
      if (h === 'catalogue' || h === 'all') href = indexCatalogueUrl();
      else if (h === 'contact') href = indexContactUrl();
      else if (h === 'home' || h === 'inicio') href = indexHomeUrl();
      else if (
        ['luminarias', 'lightbox', 'totems', 'aereos', 'revestimientos', 'rigidos'].includes(h)
      ) {
        href = indexCategoryUrl(h === 'aereos' ? 'aeris' : h === 'revestimientos' ? 'vesteix' : h === 'rigidos' ? 'rigids' : h === 'luminarias' ? 'lluminaries' : h);
      }
    }
  }
  try {
    const abs = new URL(href, window.location.href);
    /* Drop a trailing empty hash that some browsers keep on .href */
    if (abs.hash === '#' || abs.hash === '') {
      href = abs.pathname + abs.search;
      if (!href || href === '/') href = abs.href.replace(/#$/, '');
      else href = abs.origin + href;
    } else {
      href = abs.href;
    }
  } catch (_) {
    /* keep href as-is */
  }

  /*
   * Navigate in-frame, synchronously. Deferred location.replace after
   * preventDefault was a no-op in Cursor’s preview and left catalogue
   * clicks stuck on index. Native browsers accept assign() here.
   */
  try {
    if (String(window.location.href) === href) return true;
  } catch (_) {}

  if (printitNavigating) {
    try {
      window.location.href = href;
    } catch (_) {}
    return true;
  }
  printitNavigating = true;
  try {
    window.location.assign(href);
  } catch (_) {
    try {
      window.location.href = href;
    } catch (_) {
      try {
        window.open(href, '_self');
      } catch (_) {}
    }
  } finally {
    setTimeout(() => {
      printitNavigating = false;
    }, 200);
  }
  return true;
}

function indexCatalogueUrl() {
  try {
    return new URL('index.html#catalogue', window.location.href).href;
  } catch (_) {
    return 'index.html#catalogue';
  }
}

function indexHomeUrl() {
  try {
    return new URL('index.html', window.location.href).href;
  } catch (_) {
    return 'index.html';
  }
}

function indexContactUrl() {
  try {
    return new URL('index.html#contact', window.location.href).href;
  } catch (_) {
    return 'index.html#contact';
  }
}

function hardenProductAnchors(root) {
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll('a[href^="product-"][href$=".html"]').forEach((a) => {
    if (a.dataset.printitNavHardened === '1') return;
    a.dataset.printitNavHardened = '1';
    a.removeAttribute('target');
  });
}

function setCatalogueHeaderPanelExpanded(category, expanded) {
  const header = document.querySelector(
    `.catalogue-section-header--toggle[data-category="${category}"]`
  );
  if (!header) return;
  header.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  header.classList.toggle('is-expanded', !!expanded);
  document.querySelectorAll(`.catalogue-item[data-header-panel="${category}"]`).forEach((panel) => {
    panel.classList.toggle('hidden', !expanded);
  });
}

function bindCatalogueHeaderToggles() {
  const list = document.getElementById('catalogue-list');
  if (!list || list.dataset.headerToggleBound === '1') return;
  list.dataset.headerToggleBound = '1';

  const toggleHeader = (header) => {
    if (!header || !header.classList.contains('catalogue-section-header--toggle')) return;
    const category = header.dataset.category;
    if (!category) return;
    const open = header.getAttribute('aria-expanded') === 'true';
    setCatalogueHeaderPanelExpanded(category, !open);
    if (!open) {
      const panel = document.querySelector(`.catalogue-item[data-header-panel="${category}"]`);
      if (panel) selectCatalogueItem(panel);
    }
  };

  list.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const header = t.closest('.catalogue-section-header--toggle');
    if (!header || !list.contains(header)) return;
    /* Never navigate from the section title — only expand / collapse. */
    e.preventDefault();
    e.stopPropagation();
    toggleHeader(header);
  });

  list.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const header = t.closest('.catalogue-section-header--toggle');
    if (!header || !list.contains(header)) return;
    e.preventDefault();
    toggleHeader(header);
  });
}

function bindCatalogueProductLinks() {
  const list = document.getElementById('catalogue-list');
  if (!list) return;
  hardenProductAnchors(list);
  bindCatalogueHeaderToggles();
  if (list.dataset.catalogueNavBound === '1') return;
  list.dataset.catalogueNavBound = '1';

  /* Capture phase: before onclick=selectCatalogueItem.
     Always force location.assign — stopPropagation in capture would otherwise
     prevent the event from reaching the <a>, so native href never fires. */
  const activateProductHref = (href, e) => {
    if (!isNavigableAnchorHref(href)) return false;
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    navigateToProductUrl(href);
    return true;
  };

  const onActivate = (e) => {
    if (printitNavigating) return;
    if (e.type === 'click' && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0))
      return;
    if (e.type === 'pointerup') return; /* avoid double-nav with click */
    const t = e.target instanceof Element ? e.target : e.target && e.target.parentElement;
    if (!t || typeof t.closest !== 'function') return;

    const link = t.closest('a[href^="product-"][href$=".html"]');
    if (link && list.contains(link) && !link.hasAttribute('data-printit-nav')) {
      activateProductHref(link.getAttribute('href') || link.href, e);
      return;
    }

    // Product text links navigate, but the rest of a disclosure summary
    // (including its chevron and keyboard activation) expands the specs.
    const summary = t.closest('summary');
    if (summary && list.contains(summary)) return;

    const nameEl = t.closest('.catalogue-item-name');
    if (
      nameEl &&
      list.contains(nameEl) &&
      !nameEl.classList.contains('catalogue-item-name--branch') &&
      !nameEl.classList.contains('catalogue-item-name--accordion')
    ) {
      const nested = nameEl.querySelector('a[href^="product-"][href$=".html"]');
      if (nested) {
        activateProductHref(nested.getAttribute('href') || nested.href, e);
        return;
      }
    }

    const simple = t.closest('.catalogue-item-simple');
    if (simple && list.contains(simple)) {
      const rowLink = simple.querySelector('a[href^="product-"][href$=".html"]');
      if (rowLink && !t.closest('a[href^="product-"][href$=".html"]')) {
        activateProductHref(rowLink.getAttribute('href') || rowLink.href, e);
      }
    }
  };

  list.addEventListener('click', onActivate, true);
}

function collectCatalogueCarouselData() {
  const list = document.getElementById('catalogue-list');
  if (!list) return { sources: [], hrefs: [], rows: [] };
  const sources = [];
  const hrefs = [];
  const rows = [];
  const seenHref = new Set();
  list.querySelectorAll('.catalogue-item').forEach(item => {
    if (item.classList.contains('hidden')) return;
    item.querySelectorAll('a[href^="product-"][href$=".html"]').forEach(link => {
      const href = (link.getAttribute('href') || '').trim();
      if (!href || seenHref.has(href)) return;
      seenHref.add(href);
      const src = catalogueShowcaseSrcForHref(href, item);
      if (!src || src === '__printit_empty__' || !isCatalogueVideoSrc(src)) return;
      sources.push(src);
      hrefs.push(href);
      rows.push(item);
    });
  });
  return { sources, hrefs, rows };
}

function renderCarouselDots(n) {
  const wrap = document.getElementById('carousel-dots');
  if (!wrap) return;
  const count = Math.max(1, n);
  const buttons = [];
  for (let i = 0; i < count; i++) {
    const active = i === currentImageIndex ? ' active' : '';
    buttons.push(
      `<button type="button" class="carousel-dot${active}" onclick="goToImage(${i})" aria-label="Vista ${i + 1}"></button>`
    );
  }
  wrap.innerHTML = `\n                    ${buttons.join('\n                    ')}\n                `;
}

function stopCatalogueCarouselAutoplay() {
  if (catalogueCarouselTimer) {
    clearInterval(catalogueCarouselTimer);
    catalogueCarouselTimer = null;
  }
}

function startCatalogueCarouselAutoplay() {
  stopCatalogueCarouselAutoplay();
  const pc = document.getElementById('page-catalogue');
  if (!pc || !pc.classList.contains('active')) return;
  if (window.matchMedia('(max-width: 900px)').matches) return;
  if (!Array.isArray(carouselImages) || carouselImages.length < 2) return;
  catalogueCarouselTimer = setInterval(() => {
    const stillCatalogue = document.getElementById('page-catalogue');
    if (!stillCatalogue || !stillCatalogue.classList.contains('active')) {
      stopCatalogueCarouselAutoplay();
      return;
    }
    nextImage();
  }, CATALOGUE_CAROUSEL_MS);
}

const CATALOGUE_INDEX_STILLS = {
  all: 'media/aplicaciones/printit-aplicaciones-indice.webp',
  lluminaries: 'media/aplicaciones/luminarias/printit-luminarias-indice.webp',
  lightbox: 'media/aplicaciones/lightbox/printit-lightbox-indice.webp',
  totems: 'media/aplicaciones/totems/printit-totems-indice.webp',
  aeris: 'media/aplicaciones/aereos/printit-aereos-indice.webp',
  vesteix: 'media/aplicaciones/vestimos/printit-viste-indice.webp',
  rigids: 'media/aplicaciones/rigidos/printit-rigidos-indice.webp'
};
const CATALOGUE_INDEX_STILL_DEFAULT = CATALOGUE_INDEX_STILLS.all;

/** Phone: 1200px JPEGs (~100–180KB) instead of 2400×3000 WebP (~2–3MB) that Safari often fails to decode. */
function catalogueIndexStillForViewport(src) {
  if (!src) return src;
  try {
    if (window.matchMedia('(max-width: 767px)').matches) {
      return String(src).replace(/\.webp$/i, '-sm.jpg');
    }
  } catch (_) { /* ignore */ }
  return src;
}

function catalogueIndexStillSrc() {
  const active = document.querySelector('#catalogue-filter-nav .filter-pill.active');
  const cat = (active && active.dataset.filter) || 'all';
  return catalogueIndexStillForViewport(
    CATALOGUE_INDEX_STILLS[cat] || CATALOGUE_INDEX_STILL_DEFAULT
  );
}

function applyCatalogueShowcaseCarousel() {
  stopCatalogueCarouselAutoplay();
  window.PRINTIT_CATALOGUE_CAROUSEL_HREFS = [];
  const still = catalogueIndexStillSrc();
  setCarouselImages([still], 0);
  renderCarouselDots(1);
  updateDots();
  updateShowcaseImage(still);
}

// ===== CATALOGUE LIST INTERACTION =====
function selectCatalogueItem(item) {
  document.querySelectorAll('.catalogue-item').forEach(el => el.classList.remove('active'));
  item.classList.add('active');

  const catalogueStill = document.getElementById('page-catalogue');
  if (catalogueStill && catalogueStill.classList.contains('active')) return;

  const label = item.dataset.label;
  const href = productHrefFromCatalogueRow(item);
  let src = '';
  if (href) {
    src = catalogueShowcaseSrcForHref(href, item);
  } else {
    src = item.dataset.img || '';
  }
  const catalogueOpen = !!(
    document.getElementById('page-catalogue') &&
    document.getElementById('page-catalogue').classList.contains('active')
  );
  if (catalogueOpen && src && !isCatalogueVideoSrc(src)) src = '';

  /* Branch rows: cycle the live videos of their product links. */
  if (item.classList.contains('catalogue-item--branch')) {
    const branchSrcs = [];
    item.querySelectorAll('a[href^="product-"][href$=".html"]').forEach((link) => {
      const h = (link.getAttribute('href') || '').trim();
      const s = catalogueShowcaseSrcForHref(h, item);
      if (s && isCatalogueVideoSrc(s) && !branchSrcs.includes(s)) branchSrcs.push(s);
    });
    if (branchSrcs.length) {
      const pc = document.getElementById('page-catalogue');
      if (pc && pc.classList.contains('active')) {
        setCarouselImages(branchSrcs, 0);
        window.PRINTIT_CATALOGUE_CAROUSEL_HREFS = [...item.querySelectorAll('a[href^="product-"][href$=".html"]')]
          .map((l) => (l.getAttribute('href') || '').trim())
          .filter(Boolean);
        updateShowcaseImage(branchSrcs[0], label);
        renderCarouselDots(branchSrcs.length);
        updateDots();
        startCatalogueCarouselAutoplay();
        return;
      }
    }
  }

  const pc = document.getElementById('page-catalogue');
  const hrefs = window.PRINTIT_CATALOGUE_CAROUSEL_HREFS;
  if (pc && pc.classList.contains('active') && Array.isArray(hrefs) && hrefs.length && href) {
    const idx = hrefs.indexOf(href);
    if (idx >= 0) {
      currentImageIndex = idx;
      updateShowcaseImage(carouselImages[idx] || src, label);
      updateDots();
      return;
    }
  }

  updateShowcaseImage(src, label);
}

// ===== MINI CARD CLICK =====
function showCategoryImage(src, label) {
  updateShowcaseImage(src, label);
}

/** Home mini-cards: ir al catálogo filtrado y sincronizar imagen + pastillas */
function filterCategoryKeyToHashAnchor(category) {
  const map = {
    lluminaries: 'luminarias',
    lightbox: 'lightbox',
    totems: 'totems',
    aeris: 'aereos',
    vesteix: 'revestimientos',
    rigids: 'rigidos'
  };
  return map[category] || 'catalogue';
}

function indexCategoryUrl(category) {
  const hash = !category || category === 'all' ? 'catalogue' : filterCategoryKeyToHashAnchor(category);
  try {
    return new URL(`index.html#${hash}`, window.location.href).href;
  } catch (_) {
    return `index.html#${hash}`;
  }
}

function openCatalogueCategory(category, imgSrc, label, event) {
  if (event) event.preventDefault();
  if (isDedicatedProductPageUrl()) {
    navigateToProductUrl(indexCategoryUrl(category));
    return;
  }
  showPage('catalogue', null);
  const pill = document.querySelector(`.filter-pill[data-filter="${category}"]`);
  if (pill) filterCatalogue(category, pill);
  else {
    applyCatalogueShowcaseCarousel();
    setAppRoute(filterCategoryKeyToHashAnchor(category));
  }
}

// ===== PRODUCT DETAIL =====
function showProductDetail(event) {
  if (event) event.preventDefault();
  window.PRINTIT_PRODUCT_CONTEXT = { ...DEFAULT_PRODUCT_CONTEXT };
  showPage('product');
}

function openEmbeddedProduct(category, subcategory, event) {
  if (event) event.preventDefault();
  window.PRINTIT_PRODUCT_CONTEXT = {
    category: category || DEFAULT_PRODUCT_CONTEXT.category,
    subcategory: subcategory || DEFAULT_PRODUCT_CONTEXT.subcategory
  };
  showPage('product');
}

const PRODUCT_PAGE_CATALOGUE_FILTER = {
  'product-circulares-con-luz.html': 'aeris',
  'product-circulares-sin-luz.html': 'aeris',
  'product-cubos.html': 'aeris',
  'product-custom.html': 'lluminaries',
  'product-dali-casambi.html': 'lluminaries',
  'product-dynamic-rgbw.html': 'lluminaries',
  'product-dynamic-white.html': 'totems',
  'product-forrado-paredes.html': 'vesteix',
  'product-voile.html': 'vesteix',
  'product-frisos.html': 'aeris',
  'product-lightbox-doble-cara.html': 'totems',
  'product-lightbox-pared.html': 'lightbox',
  'product-lightbox-pared-cortinas-led.html': 'lightbox',
  'product-luxpanel.html': 'lightbox',
  'product-on-off.html': 'lluminaries',
  'product-pixel-led.html': 'lightbox',
  'product-rigidos.html': 'rigids',
  'product-sin-luz.html': 'totems',
  'product-photocalls.html': 'totems',
  'product-totems.html': 'totems',
  'product-tunable-white.html': 'lluminaries'
};

function highlightProductFilterPill() {
  const filter = PRODUCT_PAGE_CATALOGUE_FILTER[productPageFilename()];
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  if (!filter) return;
  const pill = document.querySelector(`.filter-pill[data-filter="${filter}"]`);
  if (pill) pill.classList.add('active');
}

function goToCatalogueAll(event) {
  if (event) event.preventDefault();
  if (isDedicatedProductPageUrl()) {
    navigateToProductUrl(indexCatalogueUrl());
    return;
  }
  showPage('catalogue', null);
  filterCatalogue('all', null);
}

// ===== FILTER BY TAG (Home page links) =====
function filterByTag(tag, event) {
  if (event) event.preventDefault();
  goToCatalogueAll(null);
}

// ===== CATALOGUE FILTER =====
function filterCatalogue(category, btn) {
  /* From a product ficha, category pills leave to the main catalogue on index. */
  if (isDedicatedProductPageUrl() && !printitApplyingHashRoute) {
    navigateToProductUrl(indexCategoryUrl(category));
    return;
  }

  let pc = document.getElementById('page-catalogue');
  if (!pc || !pc.classList.contains('active')) {
    showPage('catalogue', null);
    pc = document.getElementById('page-catalogue');
  }

  // Update active pill
  document.querySelectorAll('.filter-pill').forEach(p => {
    p.classList.remove('active');
    p.setAttribute('aria-pressed', 'false');
  });
  if (btn) {
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
  }

  const items = document.querySelectorAll('.catalogue-item, .catalogue-section-header');
  const simpleItems = document.querySelectorAll('.catalogue-item-simple');
  const detailedItems = document.querySelectorAll('.catalogue-item-detailed');

  if (category === 'all') {
    items.forEach(el => el.classList.remove('hidden'));
    detailedItems.forEach(el => el.classList.add('hidden'));
    simpleItems.forEach(el => el.classList.remove('hidden'));

    // Lightbox: misma UI que en el filtro (Luxpanel detallado + branch a pared), no filas simples
    [...detailedItems]
      .filter((el) => el.dataset.category === 'lightbox')
      .forEach((el) => el.classList.remove('hidden'));
    [...simpleItems]
      .filter((el) => el.dataset.category === 'lightbox')
      .forEach((el) => el.classList.add('hidden'));

    // Tótems: misma pieza Con luz / Sin luz que en el filtro
    [...detailedItems]
      .filter(
        (el) =>
          el.dataset.category === 'totems' && el.classList.contains('catalogue-item--branch')
      )
      .forEach((el) => el.classList.remove('hidden'));
    [...simpleItems]
      .filter((el) => el.dataset.category === 'totems')
      .forEach((el) => el.classList.add('hidden'));

    // Aéreos: mostrar branch Circulares (CON/SIN LUZ) también en vista «all»
    [...detailedItems]
      .filter(
        (el) =>
          el.dataset.category === 'aeris' && el.classList.contains('catalogue-item--branch')
      )
      .forEach((el) => el.classList.remove('hidden'));
    [...simpleItems]
      .filter((el) => {
        if (el.dataset.category !== 'aeris') return false;
        const href = (el.querySelector('a[href^="product-"]') || {}).getAttribute?.('href') || '';
        return /product-circulares-(con|sin)-luz\.html/.test(
          href
        );
      })
      .forEach((el) => el.classList.add('hidden'));
  } else {
    items.forEach(el => {
      const elCategory = el.dataset.category;
      if (elCategory === category) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });

    const detailedForCat = [...detailedItems].filter(el => el.dataset.category === category);
    const simpleForCat = [...simpleItems].filter(el => el.dataset.category === category);
    // If detailed rows have product links, use those; otherwise fall back to simple rows
    // (Aéreos on product pages had a single details block without navigable links).
    const detailedHaveLinks = detailedForCat.some(el => el.querySelector('a[href]'));

    if (detailedHaveLinks) {
      simpleForCat.forEach(el => el.classList.add('hidden'));
      detailedForCat.forEach(el => el.classList.remove('hidden'));
    } else {
      detailedForCat.forEach(el => el.classList.add('hidden'));
      simpleForCat.forEach(el => el.classList.remove('hidden'));
    }

  }

  if (pc && pc.classList.contains('active')) {
    applyCatalogueShowcaseCarousel();
  }

  setAppRoute(category === 'all' ? 'catalogue' : filterCategoryKeyToHashAnchor(category));
}

/** Phone-safe WebP thumbs (filtros PNG kept as secondary fallback). */
const FILTER_CATEGORY_THUMBS = {
  lluminaries: 'miniaturas/printit-miniatura-luminarias.webp',
  lightbox: 'miniaturas/printit-miniatura-lightbox.webp',
  totems: 'miniaturas/printit-miniatura-totems.webp',
  aeris: 'miniaturas/printit-miniatura-aereos.webp',
  vesteix: 'miniaturas/printit-miniatura-viste.webp',
  rigids: 'miniaturas/printit-miniatura-rigidos.webp'
};

const FILTER_CATEGORY_THUMB_FALLBACKS = {
  lluminaries: 'miniaturas/filtros/printit-filtro-luminarias.png',
  lightbox: 'miniaturas/filtros/printit-filtro-lightbox.png',
  totems: 'miniaturas/filtros/printit-filtro-totems.png',
  aeris: 'miniaturas/filtros/printit-filtro-aereos.png',
  vesteix: 'miniaturas/filtros/printit-filtro-viste.png',
  rigids: 'miniaturas/filtros/printit-filtro-rigidos.png'
};

function buildFilterCategoryThumbImg(filter) {
  const thumb = FILTER_CATEGORY_THUMBS[filter];
  if (!thumb) return null;
  const primary =
    typeof withPrintitMediaCache === 'function' ? withPrintitMediaCache(thumb) : thumb;
  const fallbackRaw = FILTER_CATEGORY_THUMB_FALLBACKS[filter] || '';
  const fallback = fallbackRaw
    ? typeof withPrintitMediaCache === 'function'
      ? withPrintitMediaCache(fallbackRaw)
      : fallbackRaw
    : '';

  const img = document.createElement('img');
  img.className =
    'filter-pill-thumb-img filter-pill-thumb-img--for-dark filter-pill-thumb-img--fit';
  img.width = 384;
  img.height = 384;
  img.alt = '';
  img.decoding = 'async';
  img.loading = 'eager';
  try {
    img.fetchPriority = 'low';
  } catch (_) { /* ignore */ }
  img.src = primary;
  img.addEventListener('error', function onThumbErr() {
    if (!img.dataset.fb && fallback && img.src.indexOf(fallback.split('?')[0]) === -1) {
      img.dataset.fb = '1';
      img.src = fallback;
      return;
    }
    img.style.display = 'none';
    if (img.parentElement) img.parentElement.classList.add('is-thumb-missing');
    img.removeEventListener('error', onThumbErr);
  });
  return img;
}

function initGlobalCatalogueFilterNav() {
  const panelRight = document.getElementById('panel-right');
  if (!panelRight) return;

  let bar = document.getElementById('catalogue-filter-nav');
  if (!bar) {
    bar = document.querySelector('#page-catalogue .filter-bar');
    if (!bar) return;
    bar.id = 'catalogue-filter-nav';
    bar.classList.add('catalogue-filter-nav');
  }

  bar.setAttribute('role', 'navigation');
  bar.setAttribute('aria-label', 'Categorías de aplicaciones');

  const activePage = document.querySelector('.page.active');
  if (activePage) {
    const pageName = activePage.id.replace('page-', '');
    repositionCatalogueFilterNav(pageName === 'home' ? 'catalogue' : pageName);
  }
}

function isMobileProductFilterDock() {
  return window.matchMedia('(max-width: 767px)').matches;
}

function repositionCatalogueFilterNav(pageName) {
  const bar = document.getElementById('catalogue-filter-nav');
  if (!bar) return;

  /* En inicio no se muestra: las mini-cards ya actúan como índice por categoría. */
  if (pageName === 'home') {
    pageName = 'catalogue';
  }

  if (!['catalogue', 'product'].includes(pageName)) {
    bar.classList.remove('catalogue-filter-nav--mobile-dock');
    return;
  }

  const page = document.getElementById(`page-${pageName}`);
  if (!page) return;

  /* Phone: keep category strip in-page (sticky under header + bottom tab bar).
     Avoid body-level fixed dock that fights the mobile tab bar. */
  if (pageName === 'product' && isMobileProductFilterDock()) {
    bar.classList.add('catalogue-filter-nav--mobile-dock');
    const insertAfterPhone =
      page.querySelector('.product-top-actions') || page.querySelector('.top-nav');
    if (insertAfterPhone) {
      if (bar.parentElement !== page || bar.previousElementSibling !== insertAfterPhone) {
        insertAfterPhone.insertAdjacentElement('afterend', bar);
      }
      return;
    }
  }

  bar.classList.remove('catalogue-filter-nav--mobile-dock');

  const insertAfter =
    pageName === 'product'
      ? page.querySelector('.product-top-actions') || page.querySelector('.top-nav')
      : page.querySelector('.top-nav');

  if (!insertAfter) return;
  if (bar.parentElement !== page) {
    insertAfter.insertAdjacentElement('afterend', bar);
    return;
  }
  if (bar.previousElementSibling === insertAfter) return;
  insertAfter.insertAdjacentElement('afterend', bar);
}

function initFilterPillIcons() {
  document.querySelectorAll('.filter-bar').forEach((bar) => {
    bar.classList.add('filter-bar--thumbs');
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    const filter = (pill.dataset.filter || '').trim();
    const labelEl = pill.querySelector('.filter-pill-label');
    const label = labelEl
      ? labelEl.textContent.trim()
      : (pill.textContent || '').trim();

    const img = buildFilterCategoryThumbImg(filter);
    if (!img) return;

    pill.textContent = '';
    const thumbWrap = document.createElement('span');
    thumbWrap.className = 'filter-pill-thumb';
    thumbWrap.setAttribute('aria-hidden', 'true');
    thumbWrap.appendChild(img);

    const labelSpan = document.createElement('span');
    labelSpan.className = 'filter-pill-label';
    labelSpan.textContent = label;

    pill.appendChild(thumbWrap);
    pill.appendChild(labelSpan);
    pill.dataset.thumbReady = '1';
    pill.dataset.iconReady = '1';
    pill.dataset.catIconReady = '1';
  });
}

// ===== PROFILE VARIANT SELECTION =====
function selectVariant(profile, _el) {
  document.querySelectorAll('.variant-card').forEach(card => {
    card.classList.remove('active');
    const badge = card.querySelector('.variant-badge');
    if (badge) badge.remove();
  });

  const profileCol =
    _el && _el.closest && _el.closest('.product-profile-col--frontal, .product-profile-col--backlight');
  if (profileCol) {
    profileCol.querySelectorAll('.sheet-profile-card').forEach(card => card.classList.remove('active'));
  } else {
    document.querySelectorAll('.sheet-profile-card').forEach(card => card.classList.remove('active'));
  }

  document.querySelectorAll(`[data-profile="${profile}"]`).forEach(card => {
    card.classList.add('active');
    if (card.classList.contains('variant-card')) {
      card.insertAdjacentHTML('beforeend', '<div class="variant-badge">Actual</div>');
    }
  });

  let schematicImg = document.getElementById('schematic-main-image');
  if (profileCol && profileCol.classList.contains('product-profile-col--frontal')) {
    schematicImg = profileCol.querySelector('.product-schematic-frontal img');
  } else if (profileCol && profileCol.classList.contains('product-profile-col--backlight')) {
    schematicImg = document.getElementById('schematic-main-image');
  }
  if (schematicImg) {
    schematicImg.src =
      PROFILE_IMAGE_OVERRIDES[profile] ||
      `media/perfiles/${String(profile).toLowerCase()}.png`;
    schematicImg.alt = `Vista técnica — ${profile}`;
  }
}

// ===== TEMA CLARO / OSCURO =====
const THEME_STORAGE_KEY = 'printit-theme';
const NAV_LOGO_DARK_MODE_SRC = 'media/brand/printit-brand-logo-oficial.png';
const NAV_LOGO_LIGHT_MODE_SRC = 'media/brand/printit-brand-logo-full-black.png';

function applyTheme(theme) {
  const isLight = theme === 'light';
  if (isLight) {
    document.documentElement.setAttribute('data-theme', 'light');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  document.querySelectorAll('.nav-theme-toggle').forEach(btn => {
    // Vaciar markup del control Oscuro/Claro si quedó de una versión anterior
    if (btn.querySelector('.nav-theme-toggle-track')) btn.innerHTML = '';
    btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'
    );
    btn.removeAttribute('title');
    delete btn.dataset.themeActive;
  });

  document.querySelectorAll('.nav-logo').forEach(img => {
    img.src = withPrintitMediaCache(isLight ? NAV_LOGO_LIGHT_MODE_SRC : NAV_LOGO_DARK_MODE_SRC);
  });

  document.querySelectorAll('img[data-logo-light][data-logo-dark]').forEach(img => {
    const lightSrc = (img.getAttribute('data-logo-light') || '').trim();
    const darkSrc = (img.getAttribute('data-logo-dark') || '').trim();
    if (!lightSrc || !darkSrc) return;
    img.src = withPrintitMediaCache(isLight ? lightSrc : darkSrc);
  });
}

function toggleTheme() {
  const next =
    document.documentElement.getAttribute('data-theme') === 'light'
      ? 'dark'
      : 'light';
  applyTheme(next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (_) {}
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch (_) {}
  applyTheme(saved === 'light' ? 'light' : 'dark');
}

function initBeforeAfterComparators() {
  document.querySelectorAll('.ba-compare').forEach(root => {
    if (root.classList.contains('ba-compare--triple')) return;
    if (root.dataset.baBound === '1') return;
    root.dataset.baBound = '1';
    const initial = parseInt(root.dataset.baInitial || '50', 10);
    const range = root.querySelector('.ba-range');
    if (!range) return;
    range.value = String(Math.min(100, Math.max(0, initial)));
    root.style.touchAction = 'none';
    range.style.touchAction = 'none';

    const apply = () => {
      const v = Number(range.value);
      root.style.setProperty('--ba-pos', `${v}%`);
      range.setAttribute('aria-valuenow', String(v));
    };
    apply();
    range.addEventListener('input', apply);
    range.addEventListener('change', apply);

    /* Pointer fallback: some mobile browsers mishandle transparent range inputs */
    const setFromClientX = (clientX) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width) return;
      const pct = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      range.value = String(Math.round(pct));
      apply();
    };
    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a,button')) return;
      e.preventDefault();
      root.setPointerCapture?.(e.pointerId);
      setFromClientX(e.clientX);
      const onMove = (ev) => setFromClientX(ev.clientX);
      const onUp = () => {
        root.releasePointerCapture?.(e.pointerId);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });
}

/** Comparador de 3 capas (delante / interior / abierto) con dos persianas. */
function initTripleBeforeAfterComparators() {
  const GAP = 8;

  document.querySelectorAll('.ba-compare.ba-compare--triple').forEach((root) => {
    if (root.dataset.baTripleBound === '1') return;
    root.dataset.baTripleBound = '1';

    let posA = Math.min(90, Math.max(8, parseInt(root.dataset.baInitialA || '34', 10)));
    let posB = Math.min(92, Math.max(10, parseInt(root.dataset.baInitialB || '68', 10)));
    if (posB < posA + GAP) posB = Math.min(92, posA + GAP);

    const rangeA = root.querySelector('.ba-range--a');
    const rangeB = root.querySelector('.ba-range--b');
    const handleA = root.querySelector('[data-ba-handle="a"]');
    const handleB = root.querySelector('[data-ba-handle="b"]');

    const apply = () => {
      root.style.setProperty('--ba-pos-a', `${posA}%`);
      root.style.setProperty('--ba-pos-b', `${posB}%`);
      if (rangeA) {
        rangeA.value = String(Math.round(posA));
        rangeA.setAttribute('aria-valuenow', String(Math.round(posA)));
      }
      if (rangeB) {
        rangeB.value = String(Math.round(posB));
        rangeB.setAttribute('aria-valuenow', String(Math.round(posB)));
      }
    };

    const setFromClientX = (which, clientX) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      if (which === 'a') {
        posA = Math.min(posB - GAP, Math.max(8, pct));
      } else {
        posB = Math.max(posA + GAP, Math.min(92, pct));
      }
      apply();
    };

    const bindHandle = (el, which) => {
      if (!el) return;
      el.style.touchAction = 'none';
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.setPointerCapture?.(e.pointerId);
        setFromClientX(which, e.clientX);
        const onMove = (ev) => setFromClientX(which, ev.clientX);
        const onUp = () => {
          el.releasePointerCapture?.(e.pointerId);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    };

    bindHandle(handleA, 'a');
    bindHandle(handleB, 'b');

    if (rangeA) {
      rangeA.addEventListener('input', () => {
        posA = Math.min(posB - GAP, Math.max(8, Number(rangeA.value)));
        apply();
      });
    }
    if (rangeB) {
      rangeB.addEventListener('input', () => {
        posB = Math.max(posA + GAP, Math.min(92, Number(rangeB.value)));
        apply();
      });
    }

    apply();
  });
}

/** Fotos apiladas: la de delante deja ver un trozo de las de atrás a la derecha. */
function initLayerStairs() {
  document.querySelectorAll('.photo-stack').forEach(root => {
    if (root.dataset.stackBound === '1') return;
    root.dataset.stackBound = '1';

    const range = root.querySelector('.photo-stack-range');
    if (!range) return;

    const peek = Math.min(28, Math.max(12, parseInt(root.dataset.stackPeek || '18', 10)));
    const initial = parseInt(root.dataset.stackInitial || '55', 10);
    // Front edge between peek and (100 - 2*peek) so mid + back always peek on the right
    const minFront = peek;
    const maxFront = 100 - 2 * peek;

    const apply = () => {
      const t = Math.min(100, Math.max(0, Number(range.value)));
      const front = minFront + (t / 100) * (maxFront - minFront);
      root.style.setProperty('--peek', `${peek}%`);
      root.style.setProperty('--front', `${front}%`);
      range.setAttribute('aria-valuenow', String(Math.round(t)));
    };

    range.value = String(Math.min(100, Math.max(0, initial)));
    apply();
    range.addEventListener('input', apply);
    range.addEventListener('change', apply);
  });
}

/** Native loop only — a twin <video> doubled decode and network. */
function bindOrganicVideoLoop(video) {
  if (!video || video.tagName !== 'VIDEO') return;
  video.loop = true;
  video.setAttribute('loop', '');
}

function bindOrganicVideoLoops(scope) {
  (scope || document).querySelectorAll('video').forEach(bindOrganicVideoLoop);
}

function initSoftLoopVideos(scope = document) {
  scope.querySelectorAll('video[data-soft-loops]').forEach(video => {
    if (video.dataset.softLoopBound === '1') return;
    video.dataset.softLoopBound = '1';
    video.removeAttribute('loop');
    video.dataset.loopCompleted = '0';

    video.addEventListener('ended', () => {
      const maxLoops = Math.max(1, parseInt(video.dataset.softLoops || '2', 10));
      const completed = parseInt(video.dataset.loopCompleted || '0', 10) + 1;
      video.dataset.loopCompleted = String(completed);

      if (completed >= maxLoops) {
        return;
      }

      video.classList.add('is-fading');
      setTimeout(() => {
        video.currentTime = 0;
        video.play().catch(() => { });
        video.classList.remove('is-fading');
      }, 180);
    });
  });
}

const printitVideoControls = new WeakMap();

function removePrintitVideoControls(video) {
  const ui = printitVideoControls.get(video);
  if (!ui) return;
  ui.abort.abort();
  ui.controls.remove();
  printitVideoControls.delete(video);
}

/** Controles propios para evitar que la barra nativa oscurezca el fotograma. */
function printitEnsureVideoUiControls(video) {
  const host = video?.parentElement;
  if (video?.tagName !== 'VIDEO' || !host) return;
  video.controls = false;
  if (host.id === 'image-showcase' && (video.id !== 'showcase-img' ||
      document.body.classList.contains('is-home-page'))) {
    removePrintitVideoControls(video);
    return;
  }
  if (video.closest('button, a') || (!video.getAttribute('src') && !video.querySelector('source[src]'))) return;
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.disablePictureInPicture = true;
  video.disableRemotePlayback = true;
  if (printitVideoControls.has(video)) return;

  const controls = document.createElement('div');
  controls.className = 'printit-video-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', video.getAttribute('aria-label') || 'Controles de video');
  controls.innerHTML = `
    <button class="printit-video-toggle" type="button" aria-label="Reproducir video">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path class="printit-video-play" d="M8 5v14l11-7z"/>
        <path class="printit-video-pause" d="M7 5h4v14H7zM14 5h4v14h-4z"/>
      </svg>
    </button>
    <input class="printit-video-seek" type="range" min="0" max="0" step="0.1" value="0"
      aria-label="Posición de reproducción (segundos)" disabled>
  `;
  const toggle = controls.querySelector('button');
  const seek = controls.querySelector('input');
  const abort = new AbortController();
  const { signal } = abort;
  printitVideoControls.set(video, { controls, abort });
  host.classList.add('printit-video-host');
  if (getComputedStyle(host).position === 'static') host.classList.add('printit-video-host--relative');
  video.after(controls);

  const sync = () => {
    const playing = !video.paused && !video.ended;
    controls.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-label', isShowcaseDrivenGalleryVideo(video)
      ? 'Ver video en el escaparate'
      : (playing ? 'Pausar video' : 'Reproducir video'));
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    seek.disabled = duration <= 0;
    seek.max = String(Math.max(0, duration));
    seek.value = String(video.currentTime);
  };
  const togglePlayback = () => {
    const clip = video.dataset.dualClip;
    if (clip && video.dataset.printitExclusiveOff === '1') {
      document.querySelector(`[data-dual-focus="${clip}"]`)?.click();
    } else if (video.paused || video.ended) {
      video.play().catch(sync);
    } else {
      video.pause();
    }
  };

  controls.addEventListener('keydown', (event) => event.stopPropagation(), { signal });
  controls.addEventListener('click', (event) => event.stopPropagation(), { signal });
  toggle.addEventListener('click', () => {
    if (isShowcaseDrivenGalleryVideo(video)) video.closest('.gallery-item')?.click();
    else togglePlayback();
  }, { signal });
  seek.addEventListener('input', () => {
    if (!seek.disabled) video.currentTime = Number(seek.value);
  }, { signal });
  video.addEventListener('click', () => {
    if (!isShowcaseDrivenGalleryVideo(video)) togglePlayback();
  }, { signal });
  ['play', 'pause', 'ended', 'emptied', 'durationchange', 'timeupdate'].forEach(type => {
    video.addEventListener(type, sync, { signal });
  });
  if (video.closest('#page-product .product-gallery')) {
    window.matchMedia('(max-width: 767px)').addEventListener('change', () => {
      if (isShowcaseDrivenGalleryVideo(video)) {
        holdProductGalleryVideo(video);
        video.pause();
      }
      sync();
    }, { signal });
  }
  sync();
}

let printitVideoIo = null;

function isShowcaseDrivenGalleryVideo(video) {
  if (!video || video.tagName !== 'VIDEO') return false;
  if (video.id === 'showcase-img') return false;
  if (video.hasAttribute('data-dual-clip')) return false;
  /* Ficha a todo el ancho: el clip se ve en la galería, no hay escaparate. */
  if (document.body.classList.contains('page-layout-custom-solo')) return false;
  /* En el móvil no hay escaparate: el visor es la propia caja de la galería. */
  if (window.matchMedia('(max-width: 767px)').matches) return false;
  return !!video.closest('#page-product .product-gallery');
}

function videoFrameLuma(video) {
  if (!video || video.readyState < 2 || !video.videoWidth) return 0;
  const canvas = videoFrameLuma.canvas || (videoFrameLuma.canvas = document.createElement('canvas'));
  canvas.width = 12;
  canvas.height = 12;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  try { ctx.drawImage(video, 0, 0, 12, 12); } catch (_) { return 0; }
  let data;
  try { data = ctx.getImageData(0, 0, 12, 12).data; } catch (_) { return 0; }
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2];
  return sum / ((data.length / 4) * 3);
}

/** La miniatura se queda en el fotograma del clip que se está viendo en el escaparate. */
function paintGalleryThumbFromShowcase(show) {
  if (!show || show.tagName !== 'VIDEO' || show.currentTime < 0.2) return;
  if (videoFrameLuma(show) < 8) return;
  const showSrc = String(show.currentSrc || show.getAttribute('src') || '').split('?')[0];
  if (!showSrc) return;
  document.querySelectorAll('#page-product .product-gallery video').forEach((video) => {
    if (video.dataset.printitFrameShown === '1') return;
    if (document.body.classList.contains('page-layout-custom-solo')) return;
    const src = String(video.currentSrc || video.getAttribute('src') || '').split('?')[0];
    if (src !== showSrc || video.readyState < 1) return;
    const target = show.currentTime;
    if (Math.abs(video.currentTime - target) < 0.25 && videoFrameLuma(video) >= 8) {
      video.dataset.printitFrameShown = '1';
      return;
    }
    try { video.currentTime = target; } catch (_) { return; }
    video.addEventListener('seeked', () => {
      if (videoFrameLuma(video) >= 8) video.dataset.printitFrameShown = '1';
    }, { once: true });
  });
}

let printitFrameSyncBound = false;
function bindPlayingFrameToGalleryThumb() {
  if (printitFrameSyncBound) return;
  printitFrameSyncBound = true;
  let last = 0;
  document.addEventListener('timeupdate', (ev) => {
    const show = ev.target;
    if (!(show instanceof HTMLVideoElement) || show.id !== 'showcase-img') return;
    const now = performance.now();
    if (now - last < 400) return;
    last = now;
    paintGalleryThumbFromShowcase(show);
  }, true);
}

/** Miniaturas de ficha: no se reproducen; el clip elegido se ve solo en el escaparate. */
function holdProductGalleryVideo(video) {
  if (!isShowcaseDrivenGalleryVideo(video) || video.dataset.printitGalleryHold === '1') return;
  video.dataset.printitGalleryHold = '1';
  video.autoplay = false;
  video.removeAttribute('autoplay');
  try { video.pause(); } catch (_) {}
  bindPlayingFrameToGalleryThumb();

  /* Ignora el autoplay inicial; a partir de ahí, Play en la miniatura manda el clip al escaparate. */
  let armRedirect = false;
  setTimeout(() => { armRedirect = true; }, 700);

  video.addEventListener('play', () => {
    if (video.dataset.printitPosterBusy === '1' || !isShowcaseDrivenGalleryVideo(video)) return;
    const src = String(video.currentSrc || video.getAttribute('src') || '').split('?')[0];
    try { video.pause(); } catch (_) {}
    if (!armRedirect || !src) return;
    const item = video.closest('.gallery-item');
    const recentClick = item && Date.now() - Number(item.dataset.previewClickAt || 0) < 500;
    if (recentClick || String(showcaseLastCleanSrc || '') === src) return;
    const sources = getProductGallerySources();
    const idx = sources.findIndex((s) => String(s).split('?')[0] === src);
    if (idx >= 0) currentImageIndex = idx;
    updateShowcaseImage(src, FIXED_SHOWCASE_LABEL);
    updateDots();
  });
}

function markProductGalleryShowcaseSelection(src) {
  const key = String(src || '').split('?')[0];
  document.querySelectorAll('#page-product .product-gallery .gallery-item').forEach((item) => {
    if (item.querySelector('[data-dual-clip]')) return;
    const itemSrc = String(getGalleryMediaSrcFromItem(item) || '').split('?')[0];
    item.classList.toggle('is-showcase-selected', !!key && itemSrc === key);
  });
}

function observePrintitVideoAutoplayWhenVisible(video) {
  if (!video || video.tagName !== 'VIDEO' || video.dataset.printitAutoIo === '1') return;
  if (isShowcaseDrivenGalleryVideo(video)) {
    video.dataset.printitAutoIo = '1';
    holdProductGalleryVideo(video);
    return;
  }
  video.dataset.printitAutoIo = '1';

  if (!('IntersectionObserver' in window)) {
    if (video.dataset.printitSeq !== '1') video.play().catch(() => {});
    return;
  }

  if (!printitVideoIo) {
    printitVideoIo = new IntersectionObserver(
      entries => {
        entries.forEach(ent => {
          const v = ent.target;
          if (!(v instanceof HTMLVideoElement)) return;
          /* Páginas con foco exclusivo (p. ej. Viste): no autoplay el clip idle. */
          if (v.dataset.printitExclusiveOff === '1') {
            if (!v.paused) v.pause();
            return;
          }
          const ratio = ent.intersectionRatio;
          /* Secuencia de galería: solo pausa fuera de vista; el play lo lleva la secuencia. */
          if (v.dataset.printitSeq === '1') {
            if (!ent.isIntersecting || ratio < 0.05) v.pause();
            else if (v.dataset.printitSeqActive === '1' && v.paused) v.play().catch(() => {});
            return;
          }
          if (ent.isIntersecting && ratio >= 0.12) {
            v.play().catch(() => {});
          } else if (!ent.isIntersecting || ratio < 0.05) {
            v.pause();
          }
        });
      },
          { threshold: [0, 0.05, 0.12, 0.25], rootMargin: '80px 0px 80px 0px' }
    );
  }
  printitVideoIo.observe(video);
}

/**
 * One decoder for playback. Hidden pages stay parked.
 * Visible clips use metadata so the first frame can paint (no black boxes).
 */
function applyFastVideoPolicy() {
  document.querySelectorAll('video').forEach((video) => {
    video.muted = true;
    video.defaultMuted = true;
    const page = video.closest('.page');
    const hidden = !!(page && !page.classList.contains('active'));
    const gallery = isShowcaseDrivenGalleryVideo(video);
    const exclusiveOff = video.dataset.printitExclusiveOff === '1';
    const showcase = video.id === 'showcase-img' || !!(video.closest && video.closest('#image-showcase'));
    if (hidden) {
      video.preload = 'none';
      video.autoplay = false;
      video.removeAttribute('autoplay');
      try { video.pause(); } catch (_) {}
      return;
    }
    if (gallery || exclusiveOff) {
      video.autoplay = false;
      video.removeAttribute('autoplay');
      try { if (video.dataset.printitPosterBusy !== '1') video.pause(); } catch (_) {}
      if (video.preload === 'none' || video.preload === 'auto') video.preload = 'metadata';
      return;
    }
    if (showcase) {
      if (video.preload === 'none') video.preload = 'metadata';
      return;
    }
    if (video.preload === 'none' || video.preload === 'auto') video.preload = 'metadata';
  });
}

let printitPosterQueue = [];
let printitPosterActive = 0;
const PRINTIT_POSTER_MAX = 1;

function videoShouldStayPausedAfterPoster(video) {
  if (!video) return false;
  if (video.dataset.printitExclusiveOff === '1') return true;
  return isShowcaseDrivenGalleryVideo(video);
}

function videoHasPaintedFrame(video) {
  return !!(video && video.readyState >= 2 && video.videoWidth > 0);
}

function revealVideoPosterFrame(video) {
  return new Promise((resolve) => {
    if (!video || video.tagName !== 'VIDEO') {
      resolve();
      return;
    }
    if (video.dataset.printitPosterFrame === '1') {
      resolve();
      return;
    }
    if (!videoPageIsShowable(video)) {
      resolve();
      return;
    }
    if (!video.getAttribute('src') && !video.querySelector('source[src]')) {
      resolve();
      return;
    }
    if (!video.paused && video.currentTime > 0.04 && videoHasPaintedFrame(video)) {
      video.dataset.printitPosterFrame = '1';
      resolve();
      return;
    }

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      delete video.dataset.printitPosterBusy;
      const painted = videoHasPaintedFrame(video);
      const tries = Number(video.dataset.printitPosterTries || 0) + 1;
      video.dataset.printitPosterTries = String(tries);
      if (painted || tries >= 4) video.dataset.printitPosterFrame = '1';
      if (videoShouldStayPausedAfterPoster(video)) {
        try { video.pause(); } catch (_) {}
      }
      if (!painted && tries < 4) {
        window.setTimeout(() => enqueueVideoPosterFrame(video), 400);
      }
      resolve();
    };

    video.dataset.printitPosterBusy = '1';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';

    const pickTime = () => {
      const dur = Number(video.duration);
      if (Number.isFinite(dur) && dur > 0) return Math.min(0.2, Math.max(0.05, dur * 0.015));
      return 0.1;
    };

    const freezeOpeningFrame = () => {
      if (videoShouldStayPausedAfterPoster(video)) {
        try { video.pause(); } catch (_) {}
        try { video.currentTime = pickTime(); } catch (_) {}
        window.setTimeout(finish, 90);
        return;
      }
      finish();
    };

    const tryPlayPause = () => {
      const play = video.play();
      if (!play || typeof play.then !== 'function') {
        finish();
        return;
      }
      play.then(freezeOpeningFrame).catch(() => finish());
    };

    const onSeeked = () => {
      if (videoFrameLuma(video) >= 6) {
        finish();
        return;
      }
      tryPlayPause();
    };

    const seek = () => {
      try {
        video.currentTime = pickTime();
      } catch (_) {
        tryPlayPause();
        return;
      }
    };

    video.addEventListener('seeked', onSeeked, { once: true });

    const start = () => {
      if (video.readyState >= 2) seek();
      else video.addEventListener('loadeddata', seek, { once: true });
    };

    if (video.readyState >= 1) start();
    else {
      video.addEventListener('loadedmetadata', start, { once: true });
      try { video.load(); } catch (_) {}
    }

    window.setTimeout(() => { if (!done) tryPlayPause(); }, 2200);
    window.setTimeout(finish, 7000);
  });
}

function pumpVideoPosterQueue() {
  while (printitPosterActive < PRINTIT_POSTER_MAX && printitPosterQueue.length) {
    const video = printitPosterQueue.shift();
    printitPosterActive += 1;
    revealVideoPosterFrame(video).then(() => {
      printitPosterActive -= 1;
      pumpVideoPosterQueue();
    });
  }
}

function videoPageIsShowable(video) {
  const page = video.closest('.page');
  if (!page) return true;
  return page.classList.contains('active');
}

function enqueueVideoPosterFrame(video) {
  if (!video || video.tagName !== 'VIDEO') return;
  if (video.dataset.printitPosterFrame === '1' || video.dataset.printitPosterBusy === '1') return;
  if (!videoPageIsShowable(video)) return;
  if (printitPosterQueue.indexOf(video) !== -1) return;
  printitPosterQueue.push(video);
  pumpVideoPosterQueue();
}

function paintVideoOpeningFrames() {
  applyFastVideoPolicy();
  const vh = window.innerHeight || 800;
  const videos = Array.prototype.slice.call(document.querySelectorAll('video')).filter((video) => {
    if (!videoPageIsShowable(video)) return false;
    if (video.id === 'showcase-img') return true;
    const box = video.getBoundingClientRect();
    return box.bottom > -40 && box.top < vh + 120;
  });
  videos.sort((a, b) => {
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const av = a.id === 'showcase-img' ? 2 : (ar.bottom > 8 && ar.top < vh ? 1 : 0);
    const bv = b.id === 'showcase-img' ? 2 : (br.bottom > 8 && br.top < vh ? 1 : 0);
    return bv - av;
  });
  videos.forEach(enqueueVideoPosterFrame);
}

function initPrintitGalleryVideoSequences(scope = document) {
  const videos = scope.querySelectorAll(
    '#page-product .sheet-media-gallery .product-gallery video, #page-product .product-detail-header .product-gallery video'
  );

  videos.forEach((v) => {
    if (v.hasAttribute('data-dual-clip')) return;
    if (document.body.classList.contains('page-layout-custom-solo')) return;
    v.dataset.printitSeq = '1';
    v.dataset.printitSeqActive = '0';
    v.autoplay = false;
    v.removeAttribute('autoplay');
    holdProductGalleryVideo(v);
    try { v.pause(); } catch (_) {}
  });
}

function refreshPrintitVideoBindings(scope = document) {
  scope.querySelectorAll('video').forEach(v => {
    printitEnsureVideoUiControls(v);
    observePrintitVideoAutoplayWhenVisible(v);
  });
}

/** Tras cambiar de vista (p. ej. display de .page), forzar play en vídeos ya visibles. */
function printitKickVisibleVideos() {
  document.querySelectorAll('video').forEach(v => {
    if (v.dataset.printitExclusiveOff === '1') return;
    if (isShowcaseDrivenGalleryVideo(v) || v.dataset.printitGalleryHold === '1') return;
    if (v.dataset.printitSeq === '1' && v.dataset.printitSeqActive !== '1') return;
    const r = v.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const st = window.getComputedStyle(v);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) return;
    const inView = r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0;
    if (!inView) return;
    if (v.ended) {
      try { v.currentTime = 0; } catch (_) {}
    }
    v.play().catch(() => {});
  });
}

const PRINTIT_LOG_MAX = 200;
let printitLogLines = [];

/** Texto para volcar a LOGS/errors.log (prioriza ERROR y WARN). */
function buildPrintitLogExportText() {
  const urlLine = `# URL: ${location.href}`;
  const tsLine = `# Export: ${new Date().toISOString()}`;
  const header = `${urlLine}\n${tsLine}\n\n`;
  const errOrWarn = printitLogLines.filter(l => /\] (ERROR|WARN) \|/.test(l));
  if (errOrWarn.length) {
    return header + errOrWarn.join('\n') + '\n';
  }
  return (
    header +
    '# (Sin ERROR/WARN en esta sesión — registro completo.)\n\n' +
    printitLogLines.join('\n') +
    '\n'
  );
}

function downloadPrintitLogFile() {
  const text = buildPrintitLogExportText();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `errors-${stamp}.log`;
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  URL.revokeObjectURL(a.href);
  a.remove();
  printitLog('INFO', 'Exportación .log', `Descargado ${filename} — puedes renombrar/sustituir LOGS/errors.log`);
}
const DEFAULT_PRODUCT_CONTEXT = {
  category: 'LUMINARIAS',
  subcategory: 'On / Off'
};

function printitLog(level, message, detail) {
  const ts = new Date().toISOString();
  const extra = detail != null && detail !== '' ? ` | ${String(detail)}` : '';
  const line = `[${ts}] ${level} | ${message}${extra}`;
  printitLogLines.push(line);
  if (printitLogLines.length > PRINTIT_LOG_MAX) printitLogLines.shift();
  const el = document.getElementById('printit-log-output');
  if (el) el.textContent = printitLogLines.join('\n');
}

function initProductSheetDownloadCtaRow(scope = document) {
  const page = scope.getElementById ? scope.getElementById('page-product') : null;
  if (!page) return;

  const specSheet = page.querySelector('.product-spec-sheet');
  if (!specSheet) return;

  const h1 = specSheet.querySelector(':scope > .product-doc-h1');
  if (!h1) return;

  let cta = null;
  page.querySelectorAll('.sheet-media-gallery').forEach((gallery) => {
    if (cta) return;
    const link = gallery.querySelector(':scope > .sheet-media-gallery-header .sheet-download-cta');
    if (link) cta = link;
  });
  if (!cta || cta.dataset.sheetHeadPlaced === '1') return;

  let head = specSheet.querySelector('.product-spec-sheet-head');
  if (!head) {
    head = document.createElement('div');
    head.className = 'product-spec-sheet-head';
    specSheet.insertBefore(head, h1);
    head.appendChild(h1);
  } else if (h1.parentElement !== head) {
    head.insertBefore(h1, head.firstChild);
  }

  head.appendChild(cta);
  cta.dataset.sheetHeadPlaced = '1';
}

function initPrintitDiagnostics() {
  const out = document.getElementById('printit-log-output');
  const toggle = document.getElementById('printit-log-toggle');
  const drawer = document.getElementById('printit-log-drawer');
  const clearBtn = document.getElementById('printit-log-clear');
  const copyBtn = document.getElementById('printit-log-copy');
  if (!out || !toggle || !drawer) return;

  printitLog('INFO', 'Carga de página', `${location.protocol}//${location.host}${location.pathname}`);

  if (location.protocol === 'file:') {
    printitLog(
      'ERROR',
      'Protocolo file://',
      'Abre http://127.0.0.1:8080/ en Safari (no abras el HTML desde Finder)'
    );
  }

  printitLog('INFO', 'navigator.onLine', String(navigator.onLine));

  window.addEventListener('online', () => printitLog('INFO', 'Red: online', 'true'));
  window.addEventListener('offline', () => printitLog('WARN', 'Red: offline', 'El navegador reporta sin conexión'));

  window.addEventListener('error', ev => {
    const src = ev.filename ? `${ev.filename}:${ev.lineno}` : '';
    printitLog('ERROR', ev.message || 'window.error', src);
  });

  window.addEventListener('unhandledrejection', ev => {
    const r = ev.reason;
    printitLog('ERROR', 'Promise no manejada', r && (r.message || String(r)));
  });

  document.addEventListener(
    'error',
    ev => {
      const t = ev.target;
      if (!t || t === document || t === window) return;
      const tag = t.tagName;
      if (tag === 'IMG' || tag === 'VIDEO' || tag === 'SOURCE' || tag === 'SCRIPT' || tag === 'LINK') {
        const src = t.currentSrc || t.src || t.href || '';
        printitLog('ERROR', `Recurso no cargado (${tag})`, src);
      }
    },
    true
  );

  if (location.protocol === 'http:' || location.protocol === 'https:') {
    fetch(location.href, { method: 'HEAD', cache: 'no-store' })
      .then(r => printitLog('INFO', 'HTTP mismo origen', `${r.status} ${r.statusText}`))
      .catch(e => printitLog('ERROR', 'HTTP mismo origen falló', e.message || String(e)));
  }

  toggle.addEventListener('click', () => {
    const open = drawer.hidden;
    drawer.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      printitLogLines = [];
      out.textContent = '';
      printitLog('INFO', 'Registro limpiado', '');
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(out.textContent);
        printitLog('INFO', 'Copiado al portapapeles', '');
      } catch (e) {
        printitLog('WARN', 'Clipboard no disponible', e.message || String(e));
      }
    });
  }

  const actions = clearBtn && copyBtn && clearBtn.parentElement;
  if (actions && !document.getElementById('printit-log-export')) {
    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.id = 'printit-log-export';
    exportBtn.className = 'printit-log-btn';
    exportBtn.textContent = 'Exportar .log';
    exportBtn.title = 'Descarga ERROR/WARN (o sesión completa si no hay). Guarda como LOGS/errors.log en el proyecto.';
    actions.appendChild(exportBtn);
    exportBtn.addEventListener('click', () => {
      try {
        downloadPrintitLogFile();
      } catch (e) {
        printitLog('ERROR', 'Exportar .log falló', e.message || String(e));
      }
    });
  }
}

function applyProductContextFromPage() {
  const ctx = window.PRINTIT_PRODUCT_CONTEXT || DEFAULT_PRODUCT_CONTEXT;
  const titleEl = document.querySelector('#page-product .product-struct-title');
  const leadEl = document.querySelector('#page-product .product-struct-lead');
  const crumbEl = document.querySelector('#page-product .product-breadcrumb-item[aria-current="page"]');
  const labelEl = document.getElementById('selected-label');
  if (titleEl) titleEl.textContent = ctx.category;
  if (leadEl) leadEl.textContent = ctx.subcategory;
  if (crumbEl) {
    const bc =
      typeof ctx.breadcrumb === 'string' && ctx.breadcrumb.trim()
        ? ctx.breadcrumb.trim()
        : `${ctx.category} - ${ctx.subcategory}`;
    crumbEl.textContent = bc;
  }
  if (labelEl) labelEl.textContent = FIXED_SHOWCASE_LABEL;
}

const CONTACT_PERSON_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6"/></svg>`;

const CONTACT_WEB_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 3.2 4 6.6 4 9s-1.4 5.8-4 9"/><path d="M12 3c-2.6 3.2-4 6.6-4 9s1.4 5.8 4 9"/></svg>`;

function initContactCardIcons(contactPage) {
  contactPage.querySelectorAll('.contact-team-grid .profile-card').forEach((card) => {
    if (card.querySelector('.contact-card-icon')) return;
    const icon = document.createElement('span');
    icon.className = 'contact-card-icon';
    icon.innerHTML = CONTACT_PERSON_ICON;
    card.insertBefore(icon, card.firstChild);
  });
}

function moveContactWebLinkToBar(contactPage) {
  if (contactPage.querySelector('.contact-web-bar')) return;

  const grid = contactPage.querySelector('.contact-team-grid');
  if (!grid) return;

  const existingWeb = contactPage.querySelector(
    '.contact-team-grid .social-link[href*="printitbcn.com"]:not([href^="mailto"])'
  );

  const bar = document.createElement('div');
  bar.className = 'contact-web-bar animate-in';

  const iconWrap = document.createElement('span');
  iconWrap.className = 'contact-web-bar-icon';
  iconWrap.setAttribute('aria-hidden', 'true');
  iconWrap.innerHTML = CONTACT_WEB_ICON;
  bar.appendChild(iconWrap);

  if (existingWeb) {
    const webLink = existingWeb.cloneNode(true);
    bar.appendChild(webLink);
    contactPage
      .querySelectorAll('.contact-team-grid .social-link[href*="printitbcn.com"]:not([href^="mailto"])')
      .forEach((link) => link.remove());
  } else {
    const webLink = document.createElement('a');
    webLink.href = 'https://www.printitbcn.com';
    webLink.className = 'social-link';
    webLink.target = '_blank';
    webLink.rel = 'noopener noreferrer';
    webLink.innerHTML = '<span>Web: www.printitbcn.com</span>';
    bar.appendChild(webLink);
  }

  grid.insertAdjacentElement('afterend', bar);
}

function placeOfficeBannerBelowTeam(contactPage) {
  const grid = contactPage.querySelector('.contact-team-grid');
  const banner = document.querySelector('.app-office-contact-banner');
  if (!grid || !banner) return;

  const webBar = contactPage.querySelector('.contact-web-bar');
  if (webBar) webBar.insertAdjacentElement('beforebegin', banner);
  else grid.insertAdjacentElement('afterend', banner);

  if (banner.querySelector('.office-map-link')) return;
  const links = banner.querySelector('.social-links');
  if (!links) return;
  const mapLink = document.createElement('a');
  mapLink.className = 'social-link office-map-link';
  mapLink.href =
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent("Print It, Passatge dels Amics d'Argentona 16, 08310 Argentona");
  mapLink.target = '_blank';
  mapLink.rel = 'noopener noreferrer';
  mapLink.setAttribute('aria-label', "Abrir la oficina de Print It en Google Maps");
  mapLink.innerHTML =
    "<span>Google Maps: Passatge dels Amics d'Argentona 16, 08310 Argentona</span>";
  const webLink = links.querySelector('a.social-link[href*="printitbcn.com"]:not([href^="mailto"])');
  if (webLink) links.insertBefore(mapLink, webLink);
  else links.appendChild(mapLink);
}

function splitContactSocialLinkLabels(scope = document) {
  const selectors = [
    '#page-contact .social-link',
    '#page-contact .contact-web-bar .social-link',
    '.app-office-contact-banner .social-link',
  ];

  selectors.forEach((selector) => {
    scope.querySelectorAll(selector).forEach((link) => {
      const span = link.querySelector('span:first-child');
      if (!span || span.classList.contains('contact-link-label')) return;

      const text = (span.textContent || '').trim();
      const match = text.match(/^([^:]+):\s*(.+)$/);
      if (!match) return;

      const label = document.createElement('span');
      label.className = 'contact-link-label';
      label.textContent = match[1].trim();

      const value = document.createElement('span');
      value.className = 'contact-link-value';
      value.textContent = match[2].trim();

      span.replaceWith(label, value);
    });
  });
}

function initSiteFrameBrand() {
  document.body.classList.add('has-site-frame');
  if (document.querySelector('.site-frame')) return;

  const el = document.createElement('div');
  el.className = 'site-frame';
  el.innerHTML = `
    <div class="site-frame-bottom">
      <span class="site-frame-bottom-line" aria-hidden="true"></span>
      <a class="site-frame-url" href="https://www.printitbcn.com" target="_blank" rel="noopener noreferrer">www.printitbcn.com</a>
    </div>
  `;
  document.body.appendChild(el);
}

function initContactPageLayout() {
  const contactPage = document.getElementById('page-contact');
  if (!contactPage) return;

  contactPage.classList.add('contact-page--architect');

  const nav = contactPage.querySelector('.top-nav');
  const cards = [...contactPage.querySelectorAll('.profile-card.animate-in')];
  const footer = contactPage.querySelector('.footer-bar');

  const brand = nav && nav.querySelector('.nav-brand');
  if (brand && !contactPage.querySelector('.contact-page-logo')) {
    const logoWrap = document.createElement('div');
    logoWrap.className = 'contact-page-logo animate-in';
    logoWrap.appendChild(brand);
    nav.insertAdjacentElement('afterend', logoWrap);
  }

  if (nav && !contactPage.querySelector('.contact-intro')) {
    const intro = document.createElement('header');
    intro.className = 'contact-intro animate-in';
    intro.innerHTML = `
      <p class="contact-intro-eyebrow">Print It · Barcelona</p>
      <h1 class="contact-intro-title">Contacto</h1>
      <p class="contact-intro-lead">Hablemos de tu proyecto.</p>
    `;
    const logoWrap = contactPage.querySelector('.contact-page-logo');
    const anchor = logoWrap || nav;
    anchor.insertAdjacentElement('afterend', intro);
  }

  if (cards.length && !contactPage.querySelector('.contact-team-grid')) {
    const grid = document.createElement('div');
    grid.className = 'contact-team-grid';
    cards.forEach((card) => grid.appendChild(card));
    if (footer) contactPage.insertBefore(grid, footer);
    else contactPage.appendChild(grid);
  }

  moveContactWebLinkToBar(contactPage);
  placeOfficeBannerBelowTeam(contactPage);
  initContactCardIcons(contactPage);
  splitContactSocialLinkLabels(contactPage);
}

function formatPrintItPhoneDisplay(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (digits.length === 11 && digits.startsWith('34')) {
    return `+34 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 11)}`;
  }
  if (digits.length === 9) {
    return `+34 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 9)}`;
  }
  return String(phone || '').trim();
}

function initWhatsAppLinks(scope = document) {
  const mobileLinks = scope.querySelectorAll('.social-link[href^="tel:"]');
  mobileLinks.forEach((link) => {
    const text = (link.textContent || '').toLowerCase();
    if (!text.includes('móvil') && !text.includes('movil')) return;
    if (link.dataset.waBound === '1') return;

    const rawTel = link.getAttribute('href') || '';
    const phone = rawTel.replace('tel:', '').replace(/[^\d+]/g, '');
    if (!phone) return;

    const mobileDisplay = (link.querySelector('.contact-link-value')?.textContent || '').trim()
      || formatPrintItPhoneDisplay(phone);

    const wa = document.createElement('a');
    wa.className = 'social-link social-link-whatsapp';
    // Official WhatsApp deep-link with broad desktop/mobile support.
    wa.href = `https://api.whatsapp.com/send?phone=${phone.replace('+', '')}`;
    wa.target = '_blank';
    wa.rel = 'noopener noreferrer';
    wa.setAttribute('aria-label', `Abrir chat de WhatsApp con ${mobileDisplay}`);
    wa.innerHTML = `
      <span>WhatsApp: ${mobileDisplay}</span>
      <span class="link-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
          <path d="M19.11 17.21c-.28-.14-1.67-.82-1.93-.91-.26-.1-.45-.14-.64.14-.19.28-.73.91-.9 1.1-.16.19-.33.21-.61.07-.28-.14-1.19-.44-2.26-1.42-.84-.75-1.4-1.67-1.57-1.95-.16-.28-.02-.43.12-.57.13-.13.28-.33.42-.49.14-.16.19-.28.28-.47.09-.19.05-.35-.02-.49-.07-.14-.64-1.54-.88-2.11-.23-.55-.47-.48-.64-.49h-.54c-.19 0-.49.07-.75.35-.26.28-.98.95-.98 2.31s1 2.67 1.14 2.86c.14.19 1.95 2.98 4.72 4.18.66.28 1.17.45 1.57.57.66.21 1.26.18 1.73.11.53-.08 1.67-.68 1.9-1.33.23-.66.23-1.22.16-1.33-.07-.12-.26-.19-.54-.33z"></path>
          <path d="M16.01 3.2c-7.08 0-12.8 5.72-12.8 12.79 0 2.25.59 4.45 1.71 6.39L3 29l6.78-1.78a12.8 12.8 0 0 0 6.23 1.6h.01c7.07 0 12.79-5.72 12.79-12.8 0-3.43-1.34-6.66-3.77-9.08A12.73 12.73 0 0 0 16.01 3.2zm0 23.45h-.01a10.6 10.6 0 0 1-5.4-1.48l-.39-.23-4.02 1.05 1.07-3.92-.25-.4a10.62 10.62 0 0 1-1.64-5.66c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.52 1.11 7.53 3.11 2.01 2 3.11 4.68 3.11 7.52 0 5.87-4.77 10.64-10.64 10.64z"></path>
        </svg>
      </span>
    `;

    link.insertAdjacentElement('afterend', wa);
    link.dataset.waBound = '1';
  });
}

function profilePeekControl(thumb) {
  return thumb.closest('button.sheet-profile-card') || thumb;
}

function closeProfilePeekLightbox() {
  const lb = document.getElementById('sheet-profile-peek-lightbox');
  const wasOpen = lb && !lb.hidden;
  if (lb) {
    lb.hidden = true;
    lb.classList.remove(
      'sheet-profile-peek-lightbox--voile-ficha',
      'sheet-profile-peek-lightbox--voile-element'
    );
    lb.querySelectorAll('.sheet-profile-peek-lightbox__svg').forEach((n) => n.remove());
    const img = lb.querySelector('.sheet-profile-peek-lightbox__img');
    if (img) {
      img.hidden = false;
      img.removeAttribute('src');
    }
    const title = lb.querySelector('.sheet-profile-peek-lightbox__title');
    if (title) title.hidden = false;
  }
  document.body.classList.remove('sheet-profile-peek-lightbox-open');
  document.querySelectorAll('.sheet-profile-thumb--peek.is-enlarged').forEach((thumb) => {
    thumb.classList.remove('is-enlarged');
    const control = profilePeekControl(thumb);
    control.setAttribute('aria-expanded', 'false');
    if (wasOpen) control.focus({ preventScroll: true });
  });
}

function ensureProfilePeekLightbox() {
  let lb = document.getElementById('sheet-profile-peek-lightbox');
  if (lb) return lb;

  lb = document.createElement('div');
  lb.id = 'sheet-profile-peek-lightbox';
  lb.className = 'sheet-profile-peek-lightbox';
  lb.hidden = true;
  lb.innerHTML = `
    <div class="sheet-profile-peek-lightbox__backdrop" data-peek-close tabindex="-1" aria-hidden="true"></div>
    <div class="sheet-profile-peek-lightbox__dialog" role="dialog" aria-modal="true" aria-label="Vista técnica ampliada">
      <button type="button" class="sheet-profile-peek-lightbox__close" aria-label="Cerrar vista ampliada">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
      <p class="sheet-profile-peek-lightbox__title"></p>
      <div class="sheet-profile-peek-lightbox__stage">
        <img class="sheet-profile-peek-lightbox__img" alt="">
      </div>
    </div>
  `;
  document.body.appendChild(lb);

  lb.querySelector('[data-peek-close]').addEventListener('click', closeProfilePeekLightbox);
  lb.querySelector('.sheet-profile-peek-lightbox__close').addEventListener('click', closeProfilePeekLightbox);

  return lb;
}

function openProfilePeekLightbox(thumb) {
  const frameImg = thumb.querySelector('.sheet-profile-peek-frame img');
  if (!frameImg) return;

  const lb = ensureProfilePeekLightbox();
  const img = lb.querySelector('.sheet-profile-peek-lightbox__img');
  const title = lb.querySelector('.sheet-profile-peek-lightbox__title');
  const stage = lb.querySelector('.sheet-profile-peek-lightbox__stage');
  const card = thumb.closest('.sheet-profile-card');
  const profileName = card?.querySelector('.sheet-profile-name')?.textContent?.trim() || '';

  // Prefer hi-res / vector source for lightbox (data-peek-src) so enlarged line art stays crisp
  const peekSrc =
    frameImg.getAttribute('data-peek-src') ||
    thumb.getAttribute('data-peek-src') ||
    frameImg.getAttribute('src') ||
    frameImg.src;
  const resolvedSrc = withPrintitMediaCache(peekSrc);
  img.alt = frameImg.alt || (profileName ? `Vista técnica ${profileName}` : 'Vista técnica ampliada');
  const isVoileFicha =
    card?.getAttribute('data-peek-ficha') === 'voile' ||
    /voile-suspension/i.test(peekSrc || '');

  const peekTitle = card?.getAttribute('data-peek-title');
  title.hidden = false;
  if (peekTitle) {
    title.textContent = peekTitle;
  } else if (profileName && card?.hasAttribute('data-profile')) {
    title.textContent = `Sección de perfil · ${profileName}`;
  } else if (profileName) {
    title.textContent = `Vista técnica · ${profileName}`;
  } else {
    title.textContent = 'Vista técnica ampliada';
  }

  lb.classList.toggle('sheet-profile-peek-lightbox--voile-ficha', isVoileFicha);
  lb.classList.remove('sheet-profile-peek-lightbox--voile-element');

  // Clear previous inline SVG (Voile ficha) so Montserrat from the page can apply
  stage.querySelectorAll('.sheet-profile-peek-lightbox__svg').forEach((n) => n.remove());
  img.hidden = false;
  img.removeAttribute('src');
  const isFrisoFicha =
    frameImg.hasAttribute('data-peek-friso') ||
    /FRISOS\s*\/svg\/friso-.*-ficha/i.test(peekSrc || '');

  img.classList.toggle(
    'sheet-profile-peek-lightbox__img--lineart',
    /perfileria|PERFILERIA|voile-suspension|\.svg($|\?)/i.test(peekSrc)
  );
  img.classList.toggle('sheet-profile-peek-lightbox__img--friso-ficha', isFrisoFicha);
  img.classList.toggle(
    'profile-lineart--on-black',
    frameImg.classList.contains('profile-lineart--on-black')
  );

  // Voile / Friso: misma imagen exacta que la miniatura (fondo negro, dibujo técnico)
  img.hidden = false;
  img.style.background = '#000';
  img.src = resolvedSrc;

  document.querySelectorAll('.sheet-profile-thumb--peek.is-enlarged').forEach((t) => {
    if (t !== thumb) {
      t.classList.remove('is-enlarged');
      profilePeekControl(t).setAttribute('aria-expanded', 'false');
    }
  });

  thumb.classList.add('is-enlarged');
  profilePeekControl(thumb).setAttribute('aria-expanded', 'true');
  lb.hidden = false;
  document.body.classList.add('sheet-profile-peek-lightbox-open');
  lb.querySelector('.sheet-profile-peek-lightbox__close').focus();
}

const PROFILE_PEEK_LOUPE_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';

function initProfilePeekThumbs(scope = document) {
  scope.querySelectorAll('.sheet-profile-thumb--peek').forEach((thumb) => {
    if (thumb.dataset.peekBound === '1') return;
    thumb.dataset.peekBound = '1';
    const control = profilePeekControl(thumb);
    if (control === thumb) {
      thumb.setAttribute('role', 'button');
      thumb.setAttribute('tabindex', '0');
      if (!thumb.hasAttribute('aria-label')) thumb.setAttribute('aria-label', 'Ampliar vista técnica');
    } else {
      thumb.removeAttribute('aria-expanded');
    }
    control.setAttribute('aria-expanded', 'false');
    control.setAttribute('aria-haspopup', 'dialog');

    if (!thumb.querySelector('.sheet-profile-peek-loupe')) {
      const loupe = document.createElement('span');
      loupe.className = 'sheet-profile-peek-loupe';
      loupe.innerHTML = PROFILE_PEEK_LOUPE_SVG;
      thumb.appendChild(loupe);
    }

    const toggle = (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (thumb.classList.contains('is-enlarged')) {
        closeProfilePeekLightbox();
      } else {
        openProfilePeekLightbox(thumb);
      }
    };

    control.addEventListener('click', toggle);
    if (control === thumb) {
      thumb.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') toggle(e);
      });
    }
  });

  if (!document.body.dataset.profilePeekDismissBound) {
    document.body.dataset.profilePeekDismissBound = '1';
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closeProfilePeekLightbox();
    });
  }
}

/** On product fichas, category pills become real links to index#category. */
function convertProductPageFilterPillsToLinks() {
  if (!isDedicatedProductPageUrl()) return;
  document.querySelectorAll('button.filter-pill[data-filter]').forEach((pill) => {
    const cat = (pill.dataset.filter || 'all').trim();
    const hash = !cat || cat === 'all' ? 'catalogue' : filterCategoryKeyToHashAnchor(cat);
    const a = document.createElement('a');
    a.className = pill.className;
    a.href = `index.html#${hash}`;
    a.dataset.filter = cat;
    if (pill.dataset.thumbSrc) a.dataset.thumbSrc = pill.dataset.thumbSrc;
    if (pill.dataset.thumbReady) a.dataset.thumbReady = pill.dataset.thumbReady;
    if (pill.dataset.iconReady) a.dataset.iconReady = pill.dataset.iconReady;
    a.setAttribute('role', 'button');
    a.innerHTML = pill.innerHTML;
    if (pill.classList.contains('active')) a.classList.add('active');
    pill.replaceWith(a);
  });
}

function initProductPageLinkNavigation() {
  hardenProductAnchors(document);
  if (document.body.dataset.productNavBound === '1') return;
  document.body.dataset.productNavBound = '1';

  /* Always rewrite SPA chrome to real URLs when on a product ficha. */
  if (isDedicatedProductPageUrl()) {
    document.querySelectorAll('a[onclick*="showPage(\'home\'"]').forEach((a) => {
      a.setAttribute('href', 'index.html');
      a.removeAttribute('onclick');
    });
    document.querySelectorAll('a.nav-brand-link').forEach((a) => {
      a.setAttribute('href', 'index.html');
      a.removeAttribute('onclick');
    });
    document.querySelectorAll('a[onclick*="goToCatalogueAll"]').forEach((a) => {
      a.setAttribute('href', 'index.html#catalogue');
      a.removeAttribute('onclick');
    });
    document.querySelectorAll('a[onclick*="showPage(\'contact\'"]').forEach((a) => {
      a.setAttribute('href', 'index.html#contact');
      a.removeAttribute('onclick');
    });
    document.querySelectorAll('a[href="#catalogue"]').forEach((a) => {
      a.setAttribute('href', 'index.html#catalogue');
    });
    document.querySelectorAll('a[href="#contact"]').forEach((a) => {
      a.setAttribute('href', 'index.html#contact');
    });
    document.querySelectorAll('a[href="#"]').forEach((a) => {
      const label = (a.textContent || '').trim();
      if (label === 'Inicio' || a.classList.contains('nav-brand-link')) {
        a.setAttribute('href', 'index.html');
        a.removeAttribute('onclick');
      } else if (label === 'Contacto') {
        a.setAttribute('href', 'index.html#contact');
        a.removeAttribute('onclick');
      }
    });
    convertProductPageFilterPillsToLinks();

    /* Capture: force leave-to-index for chrome / category pills (preview-safe). */
    document.addEventListener(
      'click',
      (e) => {
        if (printitNavigating) return;
        if (!isDedicatedProductPageUrl()) return;
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const t = e.target instanceof Element ? e.target : e.target && e.target.parentElement;
        if (!t || typeof t.closest !== 'function') return;
        const a = t.closest('a[href]');
        if (!a || a.hasAttribute('data-printit-nav') || a.hasAttribute('download')) return;
        if (a.target && a.target.toLowerCase() !== '_self') return;
        const raw = (a.getAttribute('href') || '').trim();
        if (!raw || raw === '#' || /^javascript:/i.test(raw)) return;
        let abs;
        try {
          abs = new URL(raw, window.location.href);
        } catch (_) {
          return;
        }
        if (abs.origin !== window.location.origin) return;
        const leaf = abs.pathname.split('/').pop() || '';
        const product = productPageFilename(abs.pathname);
        const sameProductPage = product === productPageFilename();
        const hashOnlySpa =
          /^#(?:catalogue|contact|home|inicio|all|luminarias|lightbox|totems|aereos|revestimientos|rigidos)$/i.test(
            raw
          );
        const leavesToIndex =
          leaf === 'index.html' ||
          leaf === 'index' ||
          leaf === '' ||
          (sameProductPage && hashOnlySpa);
        const isProductHop = product && !sameProductPage;
        if (!leavesToIndex && !isProductHop) return;
        e.preventDefault();
        e.stopPropagation();
        navigateToProductUrl(raw);
      },
      true
    );
  }
}

function initPrintitIdlePrefetch() {
  if (initPrintitIdlePrefetch.bound) return;
  initPrintitIdlePrefetch.bound = true;
  const seen = new Set();
  const prefetch = (href) => {
    const url = String(href || '').split('#')[0].trim();
    if (!url || seen.has(url) || seen.size >= 8) return;
    if (!productPageFilename(url.split('?')[0])) return;
    seen.add(url);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url;
    document.head.appendChild(link);
  };
  document.addEventListener('pointerover', (ev) => {
    const a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (a) prefetch(a.getAttribute('href'));
  }, true);
  const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 1400));
  idle(() => {
    document.querySelectorAll('#page-home a[href*="product-"], #page-catalogue a[href*="product-"]').forEach((a, i) => {
      if (i < 4) prefetch(a.getAttribute('href'));
    });
  });
}

function initPrintitA11y() {
  if (!document.querySelector('.skip-link')) {
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#panel-right';
    skip.textContent = 'Saltar al contenido';
    document.body.insertBefore(skip, document.body.firstChild);
  }

  const panel = document.querySelector('.panel-right') || document.querySelector('.projects-hub') || document.querySelector('.app');
  if (panel) {
    if (!panel.id) panel.id = 'panel-right';
    if (!document.querySelector('main, [role="main"]')) {
      panel.setAttribute('role', 'main');
    }
    const skipEl = document.querySelector('.skip-link');
    if (skipEl) skipEl.setAttribute('href', '#' + panel.id);
  }

  const prev = document.getElementById('prev-btn');
  const next = document.getElementById('next-btn');
  if (prev && !prev.getAttribute('aria-label')) prev.setAttribute('aria-label', 'Vista anterior');
  if (next && !next.getAttribute('aria-label')) next.setAttribute('aria-label', 'Vista siguiente');

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    if (!pill.hasAttribute('aria-pressed')) {
      pill.setAttribute('aria-pressed', pill.classList.contains('active') ? 'true' : 'false');
    }
  });

  if (!document.querySelector('h1')) {
    const h = document.createElement('h1');
    h.className = 'visually-hidden';
    const ctx = window.PRINTIT_PRODUCT_CONTEXT;
    const fromCtx = ctx && [ctx.subcategory, ctx.category].filter(Boolean).join(' — ');
    const fromTitle = (document.title || '').replace(/\s*\|\s*Print It\s*$/i, '').trim();
    h.textContent = fromCtx || fromTitle || 'Print It';
    const main = document.getElementById('panel-right') || document.querySelector('[role="main"]') || document.body;
    main.insertBefore(h, main.firstChild);
  }

  document.querySelectorAll('.mini-card.home-pantone').forEach((card) => {
    const label = (card.querySelector('.mini-card-label') || {}).textContent || '';
    const clean = label.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    card.querySelectorAll('img[alt=""]').forEach((img) => {
      img.setAttribute('alt', clean);
    });
  });

  document.querySelectorAll('img:not([loading])').forEach((img) => {
    if (img.classList.contains('nav-logo') || img.classList.contains('home-cover-logo')) return;
    if (img.closest('#image-showcase')) return;
    if (img.classList.contains('profile-avatar')) return;
    if (img.getAttribute('fetchpriority') === 'high') return;
    img.setAttribute('loading', 'lazy');
    if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async');
  });

  const logTitle = document.querySelector('#printit-log-dock .printit-log-title');
  if (logTitle && logTitle.tagName === 'H3') {
    const p = document.createElement('p');
    p.className = logTitle.className;
    p.id = logTitle.id;
    p.textContent = logTitle.textContent;
    logTitle.replaceWith(p);
  }
  const dock = document.getElementById('printit-log-dock');
  const drawer = document.getElementById('printit-log-drawer');
  if (dock && drawer && drawer.hasAttribute('hidden')) {
    dock.setAttribute('aria-hidden', 'false');
  }
}

function parkHiddenCatalogueMedia() {
  document.querySelectorAll('video').forEach((video) => {
    if (video.id === 'showcase-img' || video.closest('#image-showcase')) return;
    if (video.hasAttribute('data-dual-clip') && video.dataset.printitExclusiveOff !== '1') return;
    const page = video.closest('.page');
    const pageHidden = page && !page.classList.contains('active');
    if (!pageHidden) return;
    video.preload = 'none';
    video.autoplay = false;
    video.removeAttribute('autoplay');
    try { video.pause(); } catch (_) {}
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initPrintitA11y();
  initPrintitIdlePrefetch();
  document.querySelectorAll('img[src]').forEach(bustPrintitImgSrc);
  parkHiddenCatalogueMedia();
  applyFastVideoPolicy();
  /* Load brand font without blocking styles.css parse. */
  try {
    if (!document.querySelector('link[data-printit-font]')) {
      const pre = document.createElement('link');
      pre.rel = 'preconnect';
      pre.href = 'https://fonts.googleapis.com';
      document.head.appendChild(pre);
      const pre2 = document.createElement('link');
      pre2.rel = 'preconnect';
      pre2.href = 'https://fonts.gstatic.com';
      pre2.crossOrigin = 'anonymous';
      document.head.appendChild(pre2);
      const font = document.createElement('link');
      font.rel = 'stylesheet';
      font.href =
        'https://fonts.googleapis.com/css2?family=Montserrat:wght@100;300;400;500;600;700&display=swap';
      font.dataset.printitFont = '1';
      document.head.appendChild(font);
    }
  } catch (_) {}

  const showcaseImg = document.getElementById('showcase-img');
  if (showcaseImg) {
    let initial = showcaseImg.getAttribute('src') || '';
    if (!initial && showcaseImg.tagName === 'VIDEO') {
      const firstSource = showcaseImg.querySelector('source[src]');
      initial =
        (firstSource && firstSource.getAttribute('src')) ||
        showcaseImg.currentSrc ||
        '';
    }
    showcaseLastCleanSrc = initial.split('?')[0];
  }
  initTheme();
  initSiteFrameBrand();
  initGlobalCatalogueFilterNav();
  initFilterPillIcons();
  initBeforeAfterComparators();
  initTripleBeforeAfterComparators();
  initLayerStairs();
  initSoftLoopVideos();
  bindOrganicVideoLoops(document);
  if ('MutationObserver' in window) {
    const organicMo = new MutationObserver((records) => {
      records.forEach((rec) => {
        rec.addedNodes.forEach((node) => {
          if (!node || node.nodeType !== 1) return;
          if (node.tagName === 'VIDEO') bindOrganicVideoLoop(node);
          else if (node.querySelectorAll) node.querySelectorAll('video').forEach(bindOrganicVideoLoop);
        });
      });
    });
    organicMo.observe(document.body, { childList: true, subtree: true });
  }
  refreshPrintitVideoBindings();
  initPrintitGalleryVideoSequences();
  requestAnimationFrame(() => printitKickVisibleVideos());
  bustPrintitGalleryMediaCache();
  initBeforeAfterComparators();
  initTripleBeforeAfterComparators();
  initLayerStairs();
  syncProductGalleryToShowcase();
  paintVideoOpeningFrames();
  document.querySelectorAll('.nav-theme-toggle').forEach(btn => {
    btn.type = 'button';
    if (btn.dataset.themeBound === '1') return;
    btn.dataset.themeBound = '1';
    btn.addEventListener('click', () => toggleTheme());
  });

  const catalogueRoot = document.getElementById('catalogue-list');
  if (catalogueRoot) {
    // Mark non-simple catalogue rows as detailed for filter behavior.
    document.querySelectorAll('#catalogue-list .catalogue-item').forEach(item => {
      if (!item.classList.contains('catalogue-item-simple')) {
        item.classList.add('catalogue-item-detailed');
      }
    });

    bindCatalogueProductLinks();
    bindCatalogueHeaderToggles();
  }

  applyHashRoute();
  applyProductContextFromPage();
  initProductPageLinkNavigation();
  initContactPageLayout();
  initWhatsAppLinks();
  splitContactSocialLinkLabels();
  initDaliCasambiUseCaseLightbox();
  initDaliCasambiSchemaShowcase();
  initProfilePeekThumbs();
  initProductSheetDownloadCtaRow();

  initPrintitDiagnostics();

  // Review sticky pins: only when session exists (see review/login.html). Removable later.
  try {
    if (sessionStorage.getItem('printit-review')) {
      import('./review/review-app.js')
        .then((m) => m.initPrintitReview && m.initPrintitReview())
        .catch((err) => console.warn('[printit-review] failed to load', err));
    }
  } catch (_) {}
});

Object.assign(window, {
  selectCatalogueItem,
  bindCatalogueProductLinks,
  bindCatalogueHeaderToggles,
  setCatalogueHeaderPanelExpanded,
  filterCatalogue,
  showPage,
  goToCatalogueAll,
  openCatalogueCategory,
  showProductDetail,
  openEmbeddedProduct,
  prevImage,
  nextImage,
  goToImage,
  toggleTheme,
  navigateToProductUrl
});

function applyHashRoute() {
  printitApplyingHashRoute = true;
  try {
    const hash = (window.location.hash || '').slice(1).toLowerCase();
    if (['catalogue', 'catalogo', 'catalog', 'all'].includes(hash) && document.getElementById('page-catalogue')) {
      goToCatalogueAll(null);
    } else if (isDedicatedProductPageUrl() && document.getElementById('page-product')) {
      /* Dedicated fichas only — never trap the index on a direct #product link. */
      if (!window.PRINTIT_PRODUCT_CONTEXT) {
        window.PRINTIT_PRODUCT_CONTEXT = { ...DEFAULT_PRODUCT_CONTEXT };
      }
      showPage('product', null);
    } else if (hash === 'product' && document.getElementById('page-catalogue')) {
      goToCatalogueAll(null);
    } else if ((hash === 'contact' || hash === 'contacto') && document.getElementById('page-contact')) {
      showPage('contact', null);
    } else if ((!hash || hash === 'home' || hash === 'inicio') && document.getElementById('page-home')) {
      showPage('home', null);
    } else if (document.getElementById('page-catalogue')) {
      const anchorToFilter = {
        luminarias: 'lluminaries',
        lightbox: 'lightbox',
        totems: 'totems',
        aereos: 'aeris',
        revestimientos: 'vesteix',
        rigidos: 'rigids'
      };
      const targetFilter = anchorToFilter[hash];
      if (targetFilter) {
        showPage('catalogue', null);
        const pill = document.querySelector(`.filter-pill[data-filter="${targetFilter}"]`);
        if (pill) filterCatalogue(targetFilter, pill);
        else applyCatalogueShowcaseCarousel();
        const section = document.getElementById(hash);
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  } finally {
    printitApplyingHashRoute = false;
  }
}

window.addEventListener('hashchange', applyHashRoute);

window.addEventListener('resize', () => {
  const activePage = document.querySelector('.page.active');
  if (!activePage) return;
  repositionCatalogueFilterNav(activePage.id.replace('page-', ''));
});

// ===== SUBCAT PILLS =====
document.addEventListener('click', function (e) {
  if (e.target.closest('.subcat-pill')) {
    document.querySelectorAll('.subcat-pill').forEach(p => p.classList.remove('active'));
    e.target.closest('.subcat-pill').classList.add('active');
  }
});

// ===== KEYBOARD NAVIGATION =====
document.addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.target instanceof Element && e.target.closest(
    'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="dialog"]'
  )) return;
  if (!document.getElementById('showcase-img')) return;
  if (e.key === 'ArrowRight') nextImage();
  else prevImage();
});
