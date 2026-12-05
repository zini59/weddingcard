/* ============================================================================
   WEDDING DAY v2 — app.js
   config.js 의 WEDDING_CONFIG 를 읽어 화면을 그리고 인터랙션을 처리합니다.
   · 테마 5종 전환          : <html data-theme="dark|light|wine|gray|mint">
   · 시작 화면 5종          : config.opening.style
   · 사업자 전환 바          : config.demoMode === true 일 때만 표시
   ==========================================================================*/
(function () {
  'use strict';

  var CFG = window.WEDDING_CONFIG;
  if (!CFG) { console.error('[WEDDING] config.js 를 찾을 수 없습니다.'); return; }

  /* ── 0. 유틸 ───────────────────────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function digits(s) { return String(s || '').replace(/[^0-9+]/g, ''); }
  function givenName(full) {
    var n = String(full || '');
    return n.length > 2 ? n.slice(1) : n;
  }

  var WD_EN_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  var WD_KR = ['일', '월', '화', '수', '목', '금', '토'];
  var MONTH_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

  var WDATE = new Date(CFG.wedding.dateISO);   /* 설정이 바뀌면 다시 계산합니다 */

  function h12(d) { var h = d.getHours() % 12; return h === 0 ? 12 : h; }
  function ampm(d) { return d.getHours() < 12 ? 'AM' : 'PM'; }

  function shortDateEN(d) {
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }
  function dateLineEN(d) {
    return d.getFullYear() + '. ' + pad(d.getMonth() + 1) + '. ' + pad(d.getDate()) +
      ' ' + WD_EN_SHORT[d.getDay()] + ' · ' + ampm(d) + ' ' + h12(d) + ':' + pad(d.getMinutes());
  }
  function dateLineKR(d) {
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' +
      WD_KR[d.getDay()] + '요일 ' + (d.getHours() < 12 ? '오전' : '오후') + ' ' +
      h12(d) + '시' + (d.getMinutes() ? ' ' + d.getMinutes() + '분' : '');
  }
  function timeLineKR(d) {
    return (d.getHours() < 12 ? '오전' : '오후') + ' ' + h12(d) + '시' +
      (d.getMinutes() ? ' ' + d.getMinutes() + '분' : '');
  }

  /* 아이콘 (24×24 스트로크) */
  var ICONS = {
    phone: '<path d="M7.2 3.6 9.6 3l1.5 3.4-1.9 1.4a10.6 10.6 0 0 0 5 5l1.4-1.9L19 12.4l-.6 2.4a1.7 1.7 0 0 1-1.8 1.3C10.8 15.7 5.9 10.8 5.5 5a1.7 1.7 0 0 1 1.7-1.4z"/>',
    sms: '<path d="M20 13.3c0 .9-.7 1.6-1.6 1.6H9.2L5 18.6v-3.7H5.6C4.7 14.9 4 14.2 4 13.3V5.6C4 4.7 4.7 4 5.6 4h12.8c.9 0 1.6.7 1.6 1.6z"/><path d="M8.6 8.2h6.8M8.6 11.2h4.4"/>',
    copy: '<rect x="8.6" y="8.6" width="10.8" height="10.8" rx="1.4"/><path d="M6 15.4a1.5 1.5 0 0 1-1.5-1.5V5.5A1.5 1.5 0 0 1 6 4h8.4"/>',
    pin: '<path d="M12 21s6.4-6.2 6.4-11A6.4 6.4 0 0 0 5.6 10c0 4.8 6.4 11 6.4 11z"/><circle cx="12" cy="9.9" r="2.3"/>',
    subway: '<rect x="5" y="4" width="14" height="12" rx="3"/><path d="M5 10.8h14M9 16l-2 3M15 16l2 3"/><circle cx="9" cy="13.3" r=".75" fill="currentColor"/><circle cx="15" cy="13.3" r=".75" fill="currentColor"/>',
    bus: '<rect x="4" y="4.4" width="16" height="12.2" rx="2.6"/><path d="M4 10.6h16M8 16.6v2M16 16.6v2"/><circle cx="8" cy="13.4" r=".8" fill="currentColor"/><circle cx="16" cy="13.4" r=".8" fill="currentColor"/>',
    shuttle: '<path d="M4 16V9.6C4 7.6 5.4 6 7.4 6h9.2c2 0 3.4 1.6 3.4 3.6V16"/><path d="M3 16h18M7 16v2M17 16v2M4 11.4h16"/><circle cx="8" cy="13.6" r=".7" fill="currentColor"/><circle cx="16" cy="13.6" r=".7" fill="currentColor"/>',
    car: '<path d="M4.6 15.4V12l1.8-4.2A2 2 0 0 1 8.2 6.5h7.6a2 2 0 0 1 1.9 1.3L19.4 12v3.4"/><path d="M3.4 15.4h17.2M7 15.4v2.2M17 15.4v2.2"/><circle cx="8.4" cy="12.6" r=".8" fill="currentColor"/><circle cx="15.6" cy="12.6" r=".8" fill="currentColor"/>',
    walk: '<circle cx="13.2" cy="4.6" r="1.5"/><path d="M11.6 8.4 9 11l.7 3.6M11.6 8.4l2.8 1.8 2.2.4M11.6 8.4l-.8 3.8 2.7 2.2 1.2 4.2M10.4 21l-1.6-4.6"/>',
    info: '<circle cx="12" cy="12" r="8.4"/><path d="M12 11.2v5.4M12 7.6v.9"/>',
    meal: '<path d="M7 21V12.2a3 3 0 0 1 6 0V21M7 12.2h6"/><path d="M17 21V4.4a3.2 3.2 0 0 0-2.2 3v3.6h2.2"/>',
    camera: '<rect x="3.4" y="7.4" width="17.2" height="12" rx="2.2"/><path d="M9 7.4 10.2 5h3.6L15 7.4"/><circle cx="12" cy="13.4" r="3.1"/>',
    dress: '<path d="M9.6 3.4h4.8l-1.1 3 1.6 9.4-3 4.2-3-4.2 1.6-9.4z"/>',
    gift: '<rect x="4" y="9.4" width="16" height="10.6" rx="1.4"/><path d="M3 9.4h18M12 9.4V20"/><path d="M12 9.4c-2.6 0-4.4-.8-4.4-2.4S8.4 4.4 9.6 4.4c1.6 0 2.4 2.4 2.4 5zm0 0c2.6 0 4.4-.8 4.4-2.4S15.6 4.4 14.4 4.4C12.8 4.4 12 6.8 12 9.4z"/>',
    parking: '<rect x="4.6" y="3.6" width="14.8" height="16.8" rx="2"/><path d="M9.8 16.4V8h3a2.6 2.6 0 0 1 0 5.2h-3"/>',
    check: '<path d="M4.8 12.4 9.6 17.2 19.4 6.6"/>',
    chevL: '<path d="M14.6 5.4 8 12l6.6 6.6"/>',
    chevR: '<path d="M9.4 5.4 16 12l-6.6 6.6"/>',
    close: '<path d="M6.2 6.2 17.8 17.8M17.8 6.2 6.2 17.8"/>',
    link: '<path d="M9.6 14.4 14.4 9.6"/><path d="M11.2 6.9 12.5 5.6a3.5 3.5 0 0 1 5 5L16.2 11.9M12.8 17.1 11.5 18.4a3.5 3.5 0 0 1-5-5L7.8 12.1"/>',
    share: '<circle cx="17.4" cy="6" r="2.4"/><circle cx="6.6" cy="12" r="2.4"/><circle cx="17.4" cy="18" r="2.4"/><path d="M8.7 10.8 15.3 7.2M8.7 13.2l6.6 3.6"/>',
    kakao: '<path d="M12 4.6c-4.1 0-7.4 2.6-7.4 5.9 0 2 1.2 3.7 3.1 4.8l-.8 2.8 3.2-1.8c.6.1 1.2.2 1.9.2 4.1 0 7.4-2.7 7.4-6S16.1 4.6 12 4.6z"/>',
    expand: '<path d="M9 4.4H4.4V9M15 4.4h4.6V9M15 19.6h4.6V15M9 19.6H4.4V15"/>',
    heart: '<path d="M12 20s-7.4-4.6-7.4-9.4A4.1 4.1 0 0 1 12 8.1a4.1 4.1 0 0 1 7.4 2.5C19.4 15.4 12 20 12 20z"/>'
  };

  function ico(name, cls) {
    var p = ICONS[name] || ICONS.info;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* 인쇄물 질감 에셋은 assets/paper (tools/gen-paper.py 가 렌더)에 들어 있습니다. */

  /* 토스트 */
  var toastTimer = null;
  function toast(msg) {
    var t = el('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-show'); }, 2200);
  }

  /* 복사 */
  function copyText(text) {
    var value = String(text);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).catch(function () { return legacyCopy(value); });
    }
    return legacyCopy(value);
  }
  function legacyCopy(value) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, value.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) { reject(e); }
    });
  }

  /* 모달 */
  var modalRoot = el('modalRoot');
  var openModals = [];
  function openModal(html, opts) {
    opts = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'modal';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = '<div class="modal__panel" role="document">' +
      '<button type="button" class="modal__close" aria-label="닫기">' + ico('close') + '</button>' +
      html + '</div>';
    modalRoot.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { wrap.classList.add('is-open'); });
    function close() {
      wrap.classList.remove('is-open');
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        openModals = openModals.filter(function (m) { return m !== close; });
        if (!openModals.length && !$('.modal.is-open') && !$('.lightbox.is-open')) document.body.style.overflow = '';
      }, 360);
    }
    openModals.push(close);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('.modal__close')) close();
    });
    if (opts.onRender) opts.onRender(wrap, close);
    return close;
  }

  /* ── 1. 테마 · 시작화면 상태 ───────────────────────────────────────────── */
  var STORE_THEME = 'wv2-theme';
  var STORE_OPEN = 'wv2-opening';
  var STORE_CLOSE = 'wv2-closing';

  var THEMES = ['dark', 'light', 'wine', 'gray', 'mint'];
  var THEME_LABEL = { dark: '다크', light: '라이트', wine: '와인', gray: '그레이', mint: '민트' };
  var THEME_BAR = { dark: '#141312', light: '#FDFCF9', wine: '#3B0D17', gray: '#F7F7F5', mint: '#F8FBF6' };
  function normTheme(v) { return THEMES.indexOf(v) >= 0 ? v : 'dark'; }

  var OPENINGS = ['emboss-frame', 'envelope', 'ribbon-letter', 'contact-sheet',
    'polaroid', 'lace-ribbon', 'sheer-drape', 'ring-binder'];
  var OPENING_LABEL = {
    'emboss-frame': '엠보싱', 'envelope': '봉투', 'ribbon-letter': '리본레터',
    'contact-sheet': '필름', 'polaroid': '폴라로이드', 'lace-ribbon': '레이스',
    'sheer-drape': '시어', 'ring-binder': '바인더'
  };
  var CLOSINGS = ['letter', 'polaroid', 'editorial'];
  var CLOSING_LABEL = { letter: '레터', polaroid: '폴라로이드', editorial: '매거진' };

  var STATE = {
    theme: normTheme(CFG.theme && CFG.theme.mode),
    opening: (CFG.opening && CFG.opening.style) || 'emboss-frame',
    closing: (CFG.closing && CFG.closing.style) || 'letter'
  };
  if (OPENINGS.indexOf(STATE.opening) < 0) STATE.opening = 'emboss-frame';
  if (CLOSINGS.indexOf(STATE.closing) < 0) STATE.closing = 'letter';

  if (CFG.demoMode) {
    try {
      var st = localStorage.getItem(STORE_THEME);
      var so = localStorage.getItem(STORE_OPEN);
      var sc = localStorage.getItem(STORE_CLOSE);
      if (THEMES.indexOf(st) >= 0) STATE.theme = st;
      if (OPENINGS.indexOf(so) >= 0) STATE.opening = so;
      if (CLOSINGS.indexOf(sc) >= 0) STATE.closing = sc;
    } catch (e) { /* 사생활 보호 모드 등 */ }
  }

  function applyTheme(mode) {
    STATE.theme = normTheme(mode);
    document.documentElement.setAttribute('data-theme', STATE.theme);
    var bar = (CFG.theme && CFG.theme.browserBar) || THEME_BAR[STATE.theme] || '#141312';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bar);
    if (CFG.theme && CFG.theme.accent) {
      document.documentElement.style.setProperty('--accent', CFG.theme.accent);
    }
    syncDemoBar();
  }

  function setTheme(mode) {
    applyTheme(mode);
    if (CFG.demoMode) { try { localStorage.setItem(STORE_THEME, STATE.theme); } catch (e) {} }
  }

  function setOpening(style, replay) {
    if (OPENINGS.indexOf(style) < 0) style = 'emboss-frame';
    STATE.opening = style;
    document.documentElement.setAttribute('data-opening', style);
    if (CFG.demoMode) { try { localStorage.setItem(STORE_OPEN, style); } catch (e) {} }
    renderCover();
    syncDemoBar();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (replay) playOpening();
  }

  function setClosing(style) {
    if (CLOSINGS.indexOf(style) < 0) style = 'letter';
    STATE.closing = style;
    if (CFG.demoMode) { try { localStorage.setItem(STORE_CLOSE, style); } catch (e) {} }
    renderClosing();
    setupReveal();
    syncDemoBar();
  }

  /* ── 2. 커버 (오프닝 8종) ──────────────────────────────────────────────── */
  function namesAlt() {
    return esc(CFG.groom.name + ' · ' + CFG.bride.name);
  }
  function initials() {
    var a = String(CFG.groom.englishName || 'G').charAt(0).toUpperCase();
    var b = String(CFG.bride.englishName || 'B').charAt(0).toUpperCase();
    return esc(a + '&' + b);
  }
  /* 새틴 리본 매듭 (레이스 커버) — 루프 두 장 + 매듭 + 자락 */
  function bowSVG(id) {
    return '<svg viewBox="0 0 120 62" role="presentation">' +
      '<defs>' +
        '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="var(--bow-2)"/><stop offset=".45" stop-color="var(--bow-1)"/>' +
          '<stop offset="1" stop-color="var(--bow-2)"/></linearGradient>' +
      '</defs>' +
      '<path fill-rule="evenodd" d="M57 26C50 13 28 5 18 10 8 15 7 27 14 33c8 6 30 3 43-1Z' +
        'M30 16c-8 0-13 4-12 10 1 6 9 7 16 3Z" fill="url(#' + id + ')"/>' +
      '<path fill-rule="evenodd" d="M63 26c7-13 29-21 39-16 10 5 11 17 4 23-8 6-30 3-43-1Z' +
        'M90 16c8 0 13 4 12 10-1 6-9 7-16 3Z" fill="url(#' + id + ')"/>' +
      '<path d="M56 32l-9 22 10-3 4 6z" fill="var(--bow-2)"/>' +
      '<path d="M64 32l9 22-10-3-4 6z" fill="var(--bow-2)"/>' +
      '<rect x="54" y="22" width="12" height="15" rx="3" fill="var(--bow-1)"/>' +
      '</svg>';
  }
  /* 링 바인더 링 (H 커버) */
  function ringSVG(id) {
    return '<svg viewBox="0 0 44 56" role="presentation">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#F2F1EE"/><stop offset=".35" stop-color="#B9B7B0"/>' +
        '<stop offset=".55" stop-color="#6E6C66"/><stop offset=".78" stop-color="#CFCDC6"/>' +
        '<stop offset="1" stop-color="#8A8880"/></linearGradient></defs>' +
      '<path d="M36 6C24 2 10 6 8 16c-2 9 6 14 14 12" fill="none" stroke="url(#' + id + ')" ' +
        'stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M36 6C40 8 42 12 41 16" fill="none" stroke="url(#' + id + ')" stroke-width="5" ' +
        'stroke-linecap="round"/>' +
      '</svg>';
  }
  function krNames() {
    return esc(CFG.groom.name) + '<span class="cover__amp">·</span>' + esc(CFG.bride.name);
  }

  /* 신랑·신부 이름 개별 배치 (config.coupleLayout) */
  function coupleStyle(key) {
    var L = (CFG.coupleLayout && CFG.coupleLayout[key]) || {};
    var out = '';
    if (L.align === 'left' || L.align === 'right' || L.align === 'center') out += '--al:' + L.align + ';';
    if (Number(L.size) > 0) out += '--sz:' + Number(L.size) + 'px;';
    if (Number(L.width) > 0 && Number(L.width) !== 100) out += '--w:' + Number(L.width) + '%;';
    if (Number(L.offsetX)) out += '--dx:' + Number(L.offsetX) + 'px;';
    if (Number(L.offsetY)) out += '--dy:' + Number(L.offsetY) + 'px;';
    return out;
  }
  function coupleBlock(cls, parts) {
    function item(key, label) {
      return '<span class="couple__item couple__item--' + key + '" style="' + coupleStyle(key) + '">' +
        label + '</span>';
    }
    return '<div class="couple ' + (cls || '') + '">' +
      item('groom', esc(parts.groom)) +
      item('amp', parts.amp || '&amp;') +
      item('bride', esc(parts.bride)) +
      '</div>';
  }
  function photoPool(count) {
    var pool = [CFG.cover.photo];
    (CFG.gallery || []).forEach(function (it) { if (it && it.src) pool.push(it.thumb || it.src); });
    var out = [];
    for (var i = 0; i < count; i++) out.push(pool[i % pool.length]);
    return out;
  }
  function coverMeta(venueLine) {
    var w = CFG.wedding;
    return '<div class="cv-meta">' +
      '<p class="cover__date">' + esc(dateLineEN(WDATE)) + '</p>' +
      '<p class="cover__venue">' + esc(venueLine || (w.venue + ' ' + w.hall)) + '</p>' +
      '</div>';
  }

  /* A · 엠보싱 프레임 — 종이를 눌러 올린 무채색 부조 + 사진 창 (IMG_4106 · IMG_4074) */
  function coverEmboss() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.embossFrame) || {};
    return '<div class="cv-emb">' +
      '<p class="cv-emb__kicker">' + esc(o.kicker || c.kicker || 'THE WEDDING OF') + '</p>' +
      '<div class="cv-emb__sheet sheet sheet--deckle">' +
        '<span class="cv-emb__art" aria-hidden="true"></span>' +
        '<figure class="cv-emb__window">' +
          '<img src="' + esc(c.photo) + '" alt="' + namesAlt() + '" fetchpriority="high" decoding="async">' +
        '</figure>' +
        '<p class="cv-emb__inscription">' + esc(o.inscription || 'Save the Date') + '</p>' +
      '</div>' +
      '<div class="cv-emb__names cv-names">' +
        coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
      '</div>' +
      '<p class="cv-emb__kr cv-kr">' + krNames() + '</p>' +
      '<div class="cv-emb__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* B · 편지 봉투 — 봉투 플랩이 열리며 사진 카드가 올라옴 (IMG_4067 · IMG_4070 · IMG_4101) */
  function coverEnvelope() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.envelope) || {};
    return '<div class="cv-env" id="cvEnv" role="button" tabindex="0" aria-expanded="false" ' +
        'aria-label="봉투 열어 보기">' +
      '<div class="cv-env__stage">' +
        '<div class="cv-env__back" aria-hidden="true"></div>' +
        '<div class="cv-env__card sheet">' +
          (o.cardTop ? '<p class="cv-env__card-top">' + esc(o.cardTop) + '</p>' : '') +
          '<figure class="cv-env__photo">' +
            '<img src="' + esc(c.photo) + '" alt="' + namesAlt() + '" fetchpriority="high" decoding="async">' +
          '</figure>' +
        '</div>' +
        '<div class="cv-env__pocket" aria-hidden="true"><span class="l"></span><span class="r"></span>' +
          '<span class="b"></span></div>' +
        '<div class="cv-env__flap" aria-hidden="true"></div>' +
        '<div class="cv-env__mono" aria-hidden="true">' +
          '<span class="cv-env__mono-txt">' + initials() + '</span></div>' +
        '<p class="cv-env__brand">' + esc(o.brand || (g.englishName + ' & ' + b.englishName)) + '</p>' +
        '<p class="cv-env__tap">' + esc(o.tapLabel || 'TAP TO OPEN') + '</p>' +
      '</div>' +
      '<div class="cv-env__names cv-names">' +
        coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
      '</div>' +
      '<div class="cv-env__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* C · 실버 리본 레터 — 순백 카드 + 가로 새틴 리본 (IMG_3982) */
  function coverRibbon() {
    var g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.ribbonLetter) || {};
    return '<div class="cv-rib">' +
      '<div class="cv-rib__card sheet sheet--deckle">' +
        '<div class="cv-rib__inner">' +
          '<p class="cv-rib__script">' + esc(o.script || 'Save the Date') + '</p>' +
          '<div class="cv-rib__names cv-names">' +
            coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
          '</div>' +
          '<p class="cv-rib__date">' + esc(shortDateEN(WDATE)) + '</p>' +
        '</div>' +
        '<span class="cv-rib__band" aria-hidden="true"><i></i></span>' +
      '</div>' +
      '<div class="cv-rib__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* D · 필름 콘택트 시트 — 검정 시트 4컷 + 가장자리 인쇄 (IMG_4085) */
  function coverContact() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.contactSheet) || {};
    var n = Math.max(2, Math.min(4, o.frames || 4));
    var shots = photoPool(n);
    var frames = shots.map(function (src, i) {
      return '<figure class="cv-film2__frame">' +
        '<img src="' + esc(src) + '" alt="" ' + (i === 0 ? 'fetchpriority="high"' : 'loading="lazy"') +
        ' decoding="async"><span class="cv-film2__no">' + pad(i + 1) + 'A</span></figure>';
    }).join('');
    function holes() {
      return '<div class="cv-film2__holes" aria-hidden="true">' +
        '<span></span><span></span><span></span><span></span><span></span><span></span>' +
        '<span></span><span></span><span></span><span></span></div>';
    }
    return '<div class="cv-film2">' +
      '<div class="cv-film2__sheet">' +
        '<p class="cv-film2__edge"><b>' + esc(o.label || c.filmLabel || '2027 · SEOUL · FILM 400') +
          '</b><span>' + esc(shortDateEN(WDATE)) + '</span></p>' +
        holes() +
        '<div class="cv-film2__grid">' + frames + '</div>' +
        holes() +
        '<p class="cv-film2__brand">' + esc(o.stock || 'KODAK 400TX · 35mm') + '</p>' +
      '</div>' +
      '<div class="cv-film2__names cv-names">' +
        coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
      '</div>' +
      '<p class="cv-film2__kr">' + krNames() + '</p>' +
      '<div class="cv-film2__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* E · 폴라로이드 — 벽에 살짝 기울어 붙은 한 장 (IMG_4086) */
  function coverPolaroid() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.polaroid) || {};
    return '<div class="cv-pol">' +
      '<div class="cv-pol__card">' +
        (o.tape === false ? '' : '<span class="cv-pol__tape" aria-hidden="true"></span>') +
        '<figure class="cv-pol__photo">' +
          '<img src="' + esc(c.photo) + '" alt="' + namesAlt() + '" fetchpriority="high" decoding="async">' +
        '</figure>' +
        '<p class="cv-pol__hand">' + esc(o.script || 'our first day') + '</p>' +
      '</div>' +
      '<div class="cv-pol__names cv-names">' +
        coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
      '</div>' +
      '<div class="cv-pol__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* F · 레이스 & 리본 — 레이스 테두리 + 검정 새틴 리본 + 스티치 (IMG_4087) */
  function coverLace() {
    var g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.laceRibbon) || {};
    return '<div class="cv-lace">' +
      '<div class="cv-lace__card sheet sheet--deckle">' +
        '<span class="cv-lace__lace cv-lace__lace--t" aria-hidden="true"></span>' +
        '<span class="cv-lace__lace cv-lace__lace--b" aria-hidden="true"></span>' +
        '<div class="cv-lace__bow" aria-hidden="true">' + bowSVG('bowLace') + '</div>' +
        '<p class="cv-lace__script">' + esc(o.script || 'Together with our families') + '</p>' +
        '<div class="cv-lace__names cv-names">' +
          coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
        '</div>' +
        '<p class="cv-lace__kr cv-kr">' + krNames() + '</p>' +
      '</div>' +
      '<div class="cv-lace__meta">' + coverMeta() + '</div>' +
    '</div>';
  }

  /* G · 시어 드레이프 — 흰 원단이 화면을 채우고 중앙 창에 사진 (IMG_4090) */
  function coverSheer() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.sheerDrape) || {};
    return '<div class="cv-sheer">' +
      '<figure class="cv-sheer__window">' +
        '<img src="' + esc(c.photo) + '" alt="' + namesAlt() + '" fetchpriority="high" decoding="async">' +
      '</figure>' +
      '<div class="cv-sheer__type">' +
        '<p class="cv-sheer__script">' + esc(o.script || 'Two hearts, one day') + '</p>' +
        '<div class="cv-sheer__names cv-names">' +
          coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
        '</div>' +
        '<p class="cv-sheer__kr cv-kr">' + krNames() + '</p>' +
        '<div class="cv-sheer__meta">' + coverMeta() + '</div>' +
      '</div>' +
    '</div>';
  }

  /* H · 링 바인더 — 금속 링 세 개로 묶인 아카이브 페이지 (IMG_4098) */
  function coverBinder() {
    var c = CFG.cover, g = CFG.groom, b = CFG.bride;
    var o = (CFG.opening && CFG.opening.ringBinder) || {};
    return '<div class="cv-bind">' +
      '<div class="cv-bind__page sheet sheet--deckle">' +
        '<div class="cv-bind__rings" aria-hidden="true">' +
          ringSVG('ringB1') + ringSVG('ringB2') + ringSVG('ringB3') + '</div>' +
        '<figure class="cv-bind__photo">' +
          '<img src="' + esc(c.photo) + '" alt="' + namesAlt() + '" fetchpriority="high" decoding="async">' +
        '</figure>' +
        '<p class="cv-bind__label">' + esc(o.label || 'WEDDING ARCHIVE') + '</p>' +
        '<div class="cv-bind__names cv-names">' +
          coupleBlock('', { groom: g.englishName, bride: b.englishName }) +
        '</div>' +
        '<p class="cv-bind__kr cv-kr">' + krNames() + '</p>' +
        '<div class="cv-bind__meta">' + coverMeta() + '</div>' +
      '</div>' +
    '</div>';
  }

  var COVERS = {
    'emboss-frame': { cls: 'cover--emboss', html: coverEmboss },
    'envelope': { cls: 'cover--envelope', html: coverEnvelope },
    'ribbon-letter': { cls: 'cover--ribbon', html: coverRibbon },
    'contact-sheet': { cls: 'cover--contact', html: coverContact },
    'polaroid': { cls: 'cover--polaroid', html: coverPolaroid },
    'lace-ribbon': { cls: 'cover--lace', html: coverLace },
    'sheer-drape': { cls: 'cover--sheer', html: coverSheer },
    'ring-binder': { cls: 'cover--binder', html: coverBinder }
  };

  function renderCover() {
    var sec = el('sec-cover');
    var pick = COVERS[STATE.opening] || COVERS['emboss-frame'];
    sec.className = 'cover ' + pick.cls;
    sec.innerHTML = pick.html();
    document.documentElement.setAttribute('data-opening', STATE.opening);
    bindEnvelope();
    setupReveal();
  }

  /* 편지 봉투 — 누르면 플랩이 열리고 사진 카드가 올라옵니다 */
  function bindEnvelope(autoOpen) {
    var box = el('cvEnv');
    if (!box) return;
    function open() {
      box.classList.add('is-open');
      box.setAttribute('aria-expanded', 'true');
    }
    box.addEventListener('click', open);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
    if (autoOpen) setTimeout(open, 520);
  }

  /* ── 2-1. 하단 클로징 (3종) ────────────────────────────────────────────── */
  function closingPhoto() {
    var items = CFG.gallery || [];
    var last = items.filter(function (g) { return g && g.src; }).pop();
    return last ? last.src : CFG.cover.photo;
  }

  function closingLetter() {
    var o = (CFG.closing && CFG.closing.letter) || {};
    var g = CFG.groom, b = CFG.bride;
    return '<div class="cl-letter sheet sheet--deckle">' +
        '<span class="cl-letter__mono" aria-hidden="true"></span>' +
        '<span class="cl-letter__initials">' + initials() + '</span>' +
        '<p class="cl-letter__script">' + esc(o.script || 'Thank you') + '</p>' +
        '<p class="cl-letter__line">' + esc(o.line ||
          '두 사람의 첫날을 함께해 주셔서 감사합니다.\n보내 주신 마음 오래 간직하겠습니다.') + '</p>' +
        '<span class="cl-letter__ribbon" aria-hidden="true"></span>' +
        '<p class="cl-letter__names">' + esc(g.name) + ' · ' + esc(b.name) + '</p>' +
        '<p class="cl-letter__date">' + esc(dateLineEN(WDATE)) + '</p>' +
      '</div>';
  }

  function closingPolaroid() {
    var o = (CFG.closing && CFG.closing.polaroid) || {};
    var g = CFG.groom, b = CFG.bride;
    return '<div class="cl-pol">' +
        '<div class="cl-pol__card">' +
          '<figure class="cl-pol__photo"><img src="' + esc(closingPhoto()) + '" alt="" loading="lazy" decoding="async"></figure>' +
          '<p class="cl-pol__hand">' + esc(o.script || ('with love, ' + g.englishName.charAt(0) + ' & ' + b.englishName.charAt(0))) + '</p>' +
        '</div>' +
        '<p class="cl-pol__names">' + esc(g.name) + ' · ' + esc(b.name) + '</p>' +
        '<p class="cl-pol__date">' + esc(dateLineEN(WDATE)) + '</p>' +
      '</div>';
  }

  function closingEditorial() {
    var o = (CFG.closing && CFG.closing.editorial) || {};
    var g = CFG.groom, b = CFG.bride;
    var B = CFG.brand || {};
    return '<div class="cl-edit">' +
        '<div class="cl-edit__head"><span>' + esc(o.fig || 'FIG.03') + '</span>' +
          '<span>' + esc(o.label || 'THE END') + '</span></div>' +
        '<figure class="cl-edit__photo"><img src="' + esc(closingPhoto()) + '" alt="" loading="lazy" decoding="async"></figure>' +
        '<h2 class="cl-edit__title">' + esc(o.line ||
          '함께해 주신 모든 분께 감사드립니다.\n오늘의 이 장면을 오래 기억하겠습니다.') + '</h2>' +
        '<div class="cl-edit__credit">' +
          '<span>PHOTOGRAPHY <b>' + esc(o.photography || B.name || 'YEGENIE STUDIO') + '</b></span>' +
          '<span>ART DIRECTION <b>' + esc(o.artDirection || B.name || 'YEGENIE STUDIO') + '</b></span>' +
          '<span>LOCATION <b>' + esc(CFG.wedding.venue) + '</b></span>' +
        '</div>' +
        '<div class="cl-edit__foot"><span>' + esc(g.englishName) + ' &amp; ' + esc(b.englishName) + '</span>' +
          '<span>' + esc(shortDateEN(WDATE)) + '</span></div>' +
      '</div>';
  }

  var CLOSING_FN = {
    'letter': closingLetter,
    'polaroid': closingPolaroid,
    'editorial': closingEditorial
  };

  function renderClosing() {
    var sec = el('sec-closing');
    if (!sec) return;
    var fn = CLOSING_FN[STATE.closing] || CLOSING_FN['letter'];
    sec.className = 'section section--closing closing closing--' + STATE.closing;
    sec.innerHTML = fn();
  }

  /* 푸터 — 클로징 아래 브랜드 영역 */
  function renderFooter() {
    var host = el('siteFooter');
    if (!host) return;
    var B = CFG.brand || {};
    if (B.show === false) { host.innerHTML = ''; host.hidden = true; return; }
    host.hidden = false;
    host.innerHTML =
      '<p class="site-footer__brand">' + esc(B.name || '') + '</p>' +
      '<p class="site-footer__tag">' + esc(B.tagline || '') + '</p>' +
      (B.link ? '<a class="site-footer__link" href="' + esc(B.link) + '" target="_blank" rel="noopener">' +
        esc(B.linkLabel || 'LINK') + '</a>' : '') +
      '<p class="site-footer__copy">' + esc(B.copyright || '') + '</p>';
  }

  /* ── 3. 오프닝 연출 ─────────────────────────────────────────────────────── */
  /* 스플래시 인트로는 없앴습니다. 편지 봉투만 스스로 열립니다. */
  function playOpening() {
    if (STATE.opening === 'envelope') bindEnvelope(true);
  }

  /* ── 4. 초대의 글 ──────────────────────────────────────────────────────── */
  function parentsLine(person) {
    var names = [];
    if (person.father && person.father.name) names.push(person.father.name);
    if (person.mother && person.mother.name) names.push(person.mother.name);
    var prefix = names.length ? names.join(' · ') + '의 ' : '';
    var rel = person.relation ? '<em>' + esc(person.relation) + '</em> ' : '';
    return prefix + rel + '<b>' + esc(givenName(person.name)) + '</b>';
  }

  function renderInvitation() {
    var inv = CFG.invitation;
    el('sec-invitation').innerHTML =
      eyebrow('INVITATION', '초대의 글') +
      (inv.quote ?
      '<blockquote class="quote reveal">' +
        '<p class="quote__text">' + esc(inv.quote) + '</p>' +
        (inv.quoteBy ? '<cite class="quote__by">' + esc(inv.quoteBy) + '</cite>' : '') +
      '</blockquote>' : '') +
      '<div class="divider reveal" aria-hidden="true"></div>' +
      '<p class="letter reveal">' + esc(inv.message) + '</p>' +
      '<div class="parents reveal">' +
        '<div class="parents__row"><span class="parents__side">신랑측</span>' +
          '<span class="parents__line">' + parentsLine(CFG.groom) + '</span></div>' +
        '<div class="parents__row"><span class="parents__side">신부측</span>' +
          '<span class="parents__line">' + parentsLine(CFG.bride) + '</span></div>' +
      '</div>' +
      '<div class="actions reveal">' +
        '<button type="button" class="btn" id="contactBtn">' + ico('phone') + '축하 연락하기</button>' +
      '</div>';

    var btn = el('contactBtn');
    if (btn) btn.addEventListener('click', openContactModal);
  }

  function contactRows() {
    var rows = [];
    function push(label, role, person) {
      if (!person || !person.name || !person.phone) return;
      rows.push({ label: label, role: role, name: person.name, phone: person.phone });
    }
    push(CFG.groom.name, '신랑', CFG.groom);
    push(CFG.bride.name, '신부', CFG.bride);
    if (CFG.groom.father) push(CFG.groom.father.name, '신랑 아버지', CFG.groom.father);
    if (CFG.groom.mother) push(CFG.groom.mother.name, '신랑 어머니', CFG.groom.mother);
    if (CFG.bride.father) push(CFG.bride.father.name, '신부 아버지', CFG.bride.father);
    if (CFG.bride.mother) push(CFG.bride.mother.name, '신부 어머니', CFG.bride.mother);
    return rows;
  }

  function openContactModal() {
    var rows = contactRows().map(function (r) {
      var tel = digits(r.phone);
      return '<div class="contact-row">' +
        '<span class="contact-row__name">' + esc(r.name) + '<small>' + esc(r.role) + '</small></span>' +
        '<span class="contact-row__btns">' +
          '<a href="tel:' + esc(tel) + '" aria-label="' + esc(r.name) + '에게 전화">' + ico('phone') + '전화</a>' +
          '<a href="sms:' + esc(tel) + '" aria-label="' + esc(r.name) + '에게 문자">' + ico('sms') + '문자</a>' +
        '</span></div>';
    }).join('');
    openModal(
      '<p class="modal__sub">CONGRATULATION</p>' +
      '<h2 class="modal__title">축하 연락하기</h2>' +
      '<div class="contact-list">' + rows + '</div>'
    );
  }

  /* ── 5. 예식 안내 (Information) ────────────────────────────────────────── */
  function renderInfo() {
    el('sec-info').style.display = '';
    var w = CFG.wedding, d = WDATE;
    var dateVal = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    var cards = (CFG.info || []).map(function (c, i) {
      return '<div class="card reveal" style="--d:' + (i * 70) + 'ms">' +
        '<span class="card__icon">' + ico(c.icon) + '</span>' +
        '<p class="card__title">' + esc(c.title) + '</p>' +
        '<p class="card__text">' + esc(c.text) + '</p>' +
      '</div>';
    }).join('');

    el('sec-info').innerHTML =
      eyebrow('INFORMATION', '예식 안내') +
      '<div class="info-head reveal">' +
        '<p class="info-venue">' + esc(w.venue) + '</p>' +
        '<p class="info-hall">' + esc(w.hall) + '<br>' + esc(w.address) + '</p>' +
      '</div>' +
      '<div class="info-rule reveal" aria-hidden="true"></div>' +
      '<div class="dt reveal">' +
        '<div class="dt__col">' +
          '<span class="dt__label">DATE</span>' +
          '<span class="dt__value">' + esc(dateVal) + '</span>' +
          '<span class="dt__sub">' + esc(WD_KR[d.getDay()] + '요일') + '</span>' +
        '</div>' +
        '<div class="dt__col">' +
          '<span class="dt__label">TIME</span>' +
          '<span class="dt__value">' + esc(timeLineKR(d)) + '</span>' +
          '<span class="dt__sub">예식 시작</span>' +
        '</div>' +
      '</div>' +
      '<div class="reveal">' +
        '<button type="button" class="btn btn--fill" id="mapBtn">지도 보기</button>' +
        '<button type="button" class="btn btn--line" id="guideBtn">' + ico('info') + '식사 · 주차 안내</button>' +
      '</div>' +
      (cards ? '<div class="cards">' + cards + '</div>' : '');

    var mBtn = el('mapBtn');
    if (mBtn) mBtn.addEventListener('click', openMapModal);
    var gBtn = el('guideBtn');
    if (gBtn) gBtn.addEventListener('click', openGuideModal);
  }

  function mapLinks() {
    var w = CFG.wedding;
    var q = encodeURIComponent(w.mapQuery || w.venue);
    return {
      naver: 'https://map.naver.com/p/search/' + q,
      kakao: 'https://map.kakao.com/link/map/' + q + ',' + w.lat + ',' + w.lng,
      tmap: 'tmap://route?goalname=' + q + '&goalx=' + w.lng + '&goaly=' + w.lat
    };
  }

  function mapSVG() {
    var venue = esc(CFG.wedding.venue);
    return '<svg viewBox="0 0 320 196" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + venue + ' 약도">' +
      '<rect class="m-bg" width="320" height="196"/>' +
      '<g class="m-block">' +
        '<rect x="16" y="16" width="76" height="50" rx="2"/>' +
        '<rect x="108" y="10" width="70" height="56" rx="2"/>' +
        '<rect x="16" y="106" width="62" height="36" rx="2"/>' +
        '<rect x="16" y="156" width="86" height="28" rx="2"/>' +
        '<rect x="196" y="150" width="108" height="34" rx="2"/>' +
        '<rect x="228" y="106" width="76" height="32" rx="2"/>' +
      '</g>' +
      '<rect class="m-park" x="228" y="16" width="76" height="70" rx="4"/>' +
      '<circle class="m-park-dot" cx="252" cy="42" r="7"/><circle class="m-park-dot" cx="276" cy="58" r="9"/>' +
      '<g class="m-road">' +
        '<path d="M0 86h320" stroke-width="15"/>' +
        '<path d="M100 0v196" stroke-width="12"/>' +
        '<path d="M196 0v196" stroke-width="8"/>' +
        '<path d="M0 148h320" stroke-width="9"/>' +
      '</g>' +
      '<g class="m-dash"><path d="M0 86h320"/><path d="M100 0v196"/></g>' +
      '<rect class="m-building" x="140" y="96" width="40" height="30" rx="1.5"/>' +
      '<text class="m-label" x="106" y="176" letter-spacing="1.4">EONJU-RO</text>' +
      '<text class="m-label" x="216" y="142" letter-spacing="1.4" transform="rotate(-90 216 142)">APGUJEONG</text>' +
      '<g transform="translate(160,96)">' +
        '<circle class="m-halo" r="30"/><circle class="m-halo2" r="19"/>' +
        '<path class="m-pin" d="M0-17c-6.6 0-12 5.4-12 12 0 8.6 12 21 12 21s12-12.4 12-21c0-6.6-5.4-12-12-12z"/>' +
        '<circle class="m-pin-dot" cy="-5" r="4"/>' +
      '</g>' +
      '<g transform="translate(160,42)">' +
        '<rect class="m-card" x="-52" y="-13" width="104" height="24" rx="2"/>' +
        '<text class="m-card-text" x="0" y="4" text-anchor="middle" letter-spacing="1">' + venue + '</text>' +
      '</g>' +
      '<g class="m-compass" transform="translate(292,140)">' +
        '<circle r="9"/><path class="m-compass-needle" d="M0-6 3 0 0 6 -3 0z"/>' +
      '</g>' +
      '<text class="m-label" x="292" y="128" text-anchor="middle" font-size="6.5">N</text>' +
    '</svg>';
  }

  function mapBlockHtml() {
    var w = CFG.wedding, links = mapLinks();
    return '<div class="map-card">' + mapSVG() +
        '<a class="map-card__link" href="' + links.naver + '" target="_blank" rel="noopener">' +
          ico('expand') + '지도 크게 보기</a>' +
      '</div>' +
      '<div class="addr-row"><span>' + esc(w.address) + '</span>' +
        '<button type="button" class="copy-btn" data-copy-addr>' + ico('copy') + '주소 복사</button></div>' +
      '<div class="nav-btns">' +
        '<a class="nav-btn" href="' + links.naver + '" target="_blank" rel="noopener">' + ico('pin') + '<span>네이버 지도</span></a>' +
        '<a class="nav-btn" href="' + links.kakao + '" target="_blank" rel="noopener">' + ico('pin') + '<span>카카오맵</span></a>' +
        '<a class="nav-btn" href="' + links.tmap + '">' + ico('car') + '<span>티맵</span></a>' +
      '</div>';
  }

  function bindCopyAddr(root) {
    var b = root.querySelector('[data-copy-addr]');
    if (!b) return;
    b.addEventListener('click', function () {
      var w = CFG.wedding;
      copyText(w.addressDetail || w.address).then(function () {
        toast('주소를 복사했어요');
      }).catch(function () { toast('복사에 실패했어요'); });
    });
  }

  function openMapModal() {
    var L = CFG.location || {};
    openModal(
      '<p class="modal__sub">LOCATION</p>' +
      '<h2 class="modal__title">' + esc(CFG.wedding.venue) + '</h2>' +
      mapBlockHtml() +
      (L.notice ? '<p class="map-notice">' + esc(L.notice) + '</p>' : ''),
      { onRender: function (wrap) { bindCopyAddr(wrap); } }
    );
  }

  function openGuideModal() {
    var items = (CFG.info || []).map(function (c) {
      return '<div class="info-list__item">' +
        '<span class="info-list__icon">' + ico(c.icon) + '</span>' +
        '<div><p class="info-list__title">' + esc(c.title) + '</p>' +
        '<p class="info-list__text">' + esc(c.text) + '</p></div>' +
      '</div>';
    }).join('');
    openModal(
      '<p class="modal__sub">GUIDE</p>' +
      '<h2 class="modal__title">식사 · 주차 안내</h2>' +
      '<div class="info-list">' + items + '</div>' +
      ((CFG.location && CFG.location.notice)
        ? '<p class="map-notice">' + esc(CFG.location.notice) + '</p>' : '')
    );
  }

  /* ── 6. 갤러리 ─────────────────────────────────────────────────────────── */
  var galleryState = { index: 0, items: [] };

  function renderGallery() {
    el('sec-gallery').style.display = '';
    var items = (CFG.gallery || []).filter(function (g) { return g && g.src; });
    galleryState.items = items;
    if (!items.length) { el('sec-gallery').style.display = 'none'; return; }

    var slides = items.map(function (g, i) {
      return '<div class="gallery__slide' + (i === 0 ? ' is-active' : '') + '" data-i="' + i + '">' +
        '<img src="' + esc(g.src) + '" alt="' + esc(g.alt || ('웨딩 사진 ' + (i + 1))) + '"' +
        ' loading="' + (i === 0 ? 'eager' : 'lazy') + '" decoding="async">' +
      '</div>';
    }).join('');

    var thumbs = items.map(function (g, i) {
      return '<button type="button" class="thumb' + (i === 0 ? ' is-active' : '') + '" data-i="' + i + '" aria-label="사진 ' + (i + 1) + '">' +
        '<img src="' + esc(g.thumb || g.src) + '" alt="" loading="lazy" decoding="async"></button>';
    }).join('');

    el('sec-gallery').innerHTML =
      eyebrow('GALLERY', '우리의 순간') +
      '<div class="gallery reveal">' +
        '<div class="gallery__stage" id="galleryStage">' + slides +
          '<span class="gallery__count" id="galleryCount">01 / ' + pad(items.length) + '</span>' +
          '<button type="button" class="gallery__arrow gallery__arrow--prev" id="galleryPrev" aria-label="이전 사진">' + ico('chevL') + '</button>' +
          '<button type="button" class="gallery__arrow gallery__arrow--next" id="galleryNext" aria-label="다음 사진">' + ico('chevR') + '</button>' +
        '</div>' +
        '<div class="thumbs" id="galleryThumbs">' + thumbs + '</div>' +
        '<p class="gallery__hint">사진을 눌러 크게 볼 수 있어요</p>' +
      '</div>';

    var stage = el('galleryStage');
    var countEl = el('galleryCount');

    function goTo(i) {
      var n = items.length;
      var next = ((i % n) + n) % n;
      galleryState.index = next;
      $$('.gallery__slide', stage).forEach(function (s, idx) {
        s.classList.toggle('is-active', idx === next);
      });
      countEl.textContent = pad(next + 1) + ' / ' + pad(n);
      $$('.thumb', el('galleryThumbs')).forEach(function (t, idx) {
        t.classList.toggle('is-active', idx === next);
        if (idx === next) {
          var scroller = el('galleryThumbs');
          var left = t.offsetLeft - (scroller.clientWidth - t.clientWidth) / 2;
          if (scroller.scrollTo) scroller.scrollTo({ left: left, behavior: 'smooth' });
          else scroller.scrollLeft = left;
        }
      });
    }

    el('galleryPrev').addEventListener('click', function () { goTo(galleryState.index - 1); });
    el('galleryNext').addEventListener('click', function () { goTo(galleryState.index + 1); });
    $$('.thumb', el('galleryThumbs')).forEach(function (t) {
      t.addEventListener('click', function () { goTo(parseInt(t.dataset.i, 10)); });
    });

    stage.addEventListener('click', function (e) {
      if (e.target.closest('.gallery__arrow')) return;
      openLightbox(galleryState.index);
    });

    var sx = 0, sy = 0, moved = false;
    stage.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false;
    }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (Math.abs(e.touches[0].clientX - sx) > 12) moved = true;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (moved && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        goTo(galleryState.index + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });

    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') goTo(galleryState.index - 1);
      if (e.key === 'ArrowRight') goTo(galleryState.index + 1);
    });
    stage.setAttribute('tabindex', '0');
  }

  /* ── 7. 라이트박스 ─────────────────────────────────────────────────────── */
  var lb = null;
  function ensureLightbox() {
    if (lb) return lb;
    lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML =
      '<button type="button" class="lightbox__close" aria-label="닫기">' + ico('close') + '</button>' +
      '<span class="lightbox__count"></span>' +
      '<button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="이전">' + ico('chevL') + '</button>' +
      '<img class="lightbox__img" alt="">' +
      '<button type="button" class="lightbox__nav lightbox__nav--next" aria-label="다음">' + ico('chevR') + '</button>';
    document.body.appendChild(lb);

    lb.querySelector('.lightbox__close').addEventListener('click', closeLightbox);
    lb.querySelector('.lightbox__nav--prev').addEventListener('click', function () { lbGo(-1); });
    lb.querySelector('.lightbox__nav--next').addEventListener('click', function () { lbGo(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });

    var lx = 0;
    lb.addEventListener('touchstart', function (e) { lx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - lx;
      if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') lbGo(-1);
      if (e.key === 'ArrowRight') lbGo(1);
    });
    return lb;
  }

  function openLightbox(i) {
    var items = galleryState.items;
    if (!items.length) return;
    ensureLightbox();
    galleryState.lbIndex = i;
    lbImg(i);
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function lbImg(i) {
    var items = galleryState.items;
    var n = items.length;
    var idx = ((i % n) + n) % n;
    galleryState.lbIndex = idx;
    var img = lb.querySelector('.lightbox__img');
    img.style.opacity = '0';
    var src = items[idx].src;
    var pre = new Image();
    pre.onload = function () { img.src = src; img.style.opacity = '1'; };
    pre.src = src;
    img.alt = items[idx].alt || '';
    lb.querySelector('.lightbox__count').textContent = pad(idx + 1) + ' / ' + pad(n);
  }
  function lbGo(step) { lbImg(galleryState.lbIndex + step); }
  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove('is-open');
    document.body.style.overflow = openModals.length ? 'hidden' : '';
  }

  /* ── 8. 캘린더 · D-DAY ─────────────────────────────────────────────────── */
  function ddayMarkup() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var target = new Date(WDATE.getFullYear(), WDATE.getMonth(), WDATE.getDate());
    var diff = Math.round((target - today) / 86400000);
    var who = esc(givenName(CFG.groom.name) + ' · ' + givenName(CFG.bride.name));
    if (diff > 0) return who + '의 결혼식이 <b>' + diff + '</b>일 남았습니다';
    if (diff === 0) return '오늘이 <b>' + who + '</b>의 결혼식입니다';
    return who + '의 결혼식이 <b>' + (-diff) + '</b>일 지났습니다';
  }

  function calendarMarkup() {
    var y = WDATE.getFullYear(), m = WDATE.getMonth();
    var firstDay = new Date(y, m, 1).getDay();
    var lastDate = new Date(y, m + 1, 0).getDate();
    var now = new Date();
    var isThisMonth = (now.getFullYear() === y && now.getMonth() === m);

    var dows = WD_KR.map(function (d, i) {
      var cls = i === 0 ? ' cal__dow--sun' : (i === 6 ? ' cal__dow--sat' : '');
      return '<div class="cal__dow' + cls + '">' + d + '</div>';
    }).join('');

    var cells = '';
    for (var i = 0; i < firstDay; i++) cells += '<div class="cal__cell cal__cell--empty"></div>';
    for (var d = 1; d <= lastDate; d++) {
      var dow = new Date(y, m, d).getDay();
      var cls = 'cal__cell';
      if (dow === 0) cls += ' cal__cell--sun';
      if (dow === 6) cls += ' cal__cell--sat';
      if (d === WDATE.getDate()) cls += ' cal__cell--wedding';
      if (isThisMonth && d === now.getDate()) cls += ' cal__cell--today';
      cells += '<div class="' + cls + '"><span>' + d + '</span></div>';
    }

    return '<div class="cal reveal">' +
      '<div class="cal__head">' +
        '<span class="cal__month">' + MONTH_EN[m] + ' ' + y + '</span>' +
        '<span class="cal__month-kr">' + y + '년 ' + (m + 1) + '월</span>' +
      '</div>' +
      '<div class="cal__grid">' + dows + cells + '</div>' +
    '</div>';
  }

  function renderDay() {
    var w = CFG.wedding;
    el('sec-day').innerHTML =
      eyebrow('CALENDAR', '예식일') +
      '<p class="dday reveal">' + ddayMarkup() + '</p>' +
      calendarMarkup() +
      '<ul class="facts reveal">' +
        '<li class="fact"><span class="fact__label">DATE</span>' +
          '<span class="fact__value">' + esc(dateLineKR(WDATE)) + '</span></li>' +
        '<li class="fact"><span class="fact__label">PLACE</span>' +
          '<span class="fact__value">' + esc(w.venue) + '<small>' + esc(w.hall) + ' · ' + esc(w.address) + '</small></span></li>' +
      '</ul>';
  }

  /* ── 9. 오시는 길 ──────────────────────────────────────────────────────── */
  function renderLocation() {
    var w = CFG.wedding, L = CFG.location || {};
    var transit = (L.transit || []).map(function (t) {
      return '<li class="transit__item">' +
        '<span class="transit__icon">' + ico(t.icon) + '</span>' +
        '<div><p class="transit__label">' + esc(t.label) + '</p>' +
        '<p class="transit__text">' + esc(t.text) + '</p></div>' +
      '</li>';
    }).join('');

    el('sec-location').innerHTML =
      eyebrow('LOCATION', '오시는 길') +
      '<div class="venue reveal">' +
        '<p class="venue__name">' + esc(w.venue) + '</p>' +
        '<p class="venue__hall">' + esc(w.hall) + '</p>' +
      '</div>' +
      '<div class="reveal">' + mapBlockHtml() + '</div>' +
      (L.notice ? '<p class="map-notice reveal">' + esc(L.notice) + '</p>' : '') +
      '<ul class="transit reveal">' + transit + '</ul>';

    bindCopyAddr(el('sec-location'));
  }

  /* ── 10. 마음 전하실 곳 (탭) ───────────────────────────────────────────── */
  function accountRows(list) {
    return (list || []).map(function (a) {
      var rel = a.relation ? '<span class="acct__rel">' + esc(a.relation) + '</span>' : '';
      return '<div class="acct">' +
        '<div class="acct__meta">' +
          '<div class="acct__top"><span class="acct__bank">' + esc(a.bank) + '</span>' + rel +
            '<span class="acct__holder">' + esc(a.holder) + '</span></div>' +
          '<span class="acct__num">' + esc(a.number) + '</span>' +
        '</div>' +
        '<button type="button" class="copy-btn" data-copy="' + esc(String(a.number).replace(/[^0-9]/g, '')) + '" data-label="' + esc(a.holder + ' ' + a.bank) + '">' +
          ico('copy') + '복사</button>' +
      '</div>';
    }).join('');
  }

  function renderAccounts() {
    el('sec-accounts').style.display = '';
    var A = CFG.accounts || {};
    if (!A.groom && !A.bride) { el('sec-accounts').style.display = 'none'; return; }
    el('sec-accounts').innerHTML =
      eyebrow('WITH LOVE', '마음 전하실 곳') +
      (A.note ? '<p class="accounts__note reveal">' + esc(A.note) + '</p>' : '') +
      '<div class="side-tabs reveal" role="tablist" aria-label="계좌 구분">' +
        '<button type="button" class="side-tab is-on" role="tab" aria-selected="true" data-side="groom">신랑측</button>' +
        '<button type="button" class="side-tab" role="tab" aria-selected="false" data-side="bride">신부측</button>' +
      '</div>' +
      '<div class="side-panel reveal" data-panel="groom">' + accountRows(A.groom) + '</div>' +
      '<div class="side-panel reveal" data-panel="bride" hidden>' + accountRows(A.bride) + '</div>';

    var tabs = $$('.side-tab', el('sec-accounts'));
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) {
          var on = (t === tab);
          t.classList.toggle('is-on', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        $$('.side-panel', el('sec-accounts')).forEach(function (p) {
          p.hidden = (p.dataset.panel !== tab.dataset.side);
        });
      });
    });

    $$('[data-copy]', el('sec-accounts')).forEach(function (b) {
      b.addEventListener('click', function () {
        copyText(b.dataset.copy).then(function () {
          toast(b.dataset.label + ' 계좌번호를 복사했어요');
        }).catch(function () { toast('복사에 실패했어요'); });
      });
    });
  }

  /* ── 11. RSVP ──────────────────────────────────────────────────────────── */
  function renderRsvp() {
    var R = CFG.rsvp || {};
    el('sec-rsvp').style.display = '';
    if (R.enabled === false) { el('sec-rsvp').style.display = 'none'; return; }

    if (R.googleFormUrl) {
      el('sec-rsvp').innerHTML =
        eyebrow('RSVP', '참석 여부') +
        '<p class="rsvp__note reveal">' + esc(R.note || '') + '</p>' +
        '<div class="actions reveal"><a class="btn btn--fill" style="max-width:260px" href="' + esc(R.googleFormUrl) + '" target="_blank" rel="noopener">참석 여부 남기기</a></div>' +
        (R.deadlineText ? '<p class="rsvp__deadline">' + esc(R.deadlineText) + '</p>' : '');
      return;
    }

    el('sec-rsvp').innerHTML =
      eyebrow('RSVP', '참석 여부') +
      '<p class="rsvp__note reveal">' + esc(R.note || '') + '</p>' +
      '<form class="form reveal" id="rsvpForm" novalidate>' +
        '<div class="field">' +
          '<span class="field__label">구분</span>' +
          '<div class="seg" data-group="side">' +
            '<button type="button" class="seg__btn is-on" data-value="신랑측">신랑측</button>' +
            '<button type="button" class="seg__btn" data-value="신부측">신부측</button>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<span class="field__label">참석 여부</span>' +
          '<div class="seg" data-group="attend">' +
            '<button type="button" class="seg__btn is-on" data-value="참석">참석</button>' +
            '<button type="button" class="seg__btn" data-value="미정">미정</button>' +
            '<button type="button" class="seg__btn" data-value="미참석">불참</button>' +
          '</div>' +
        '</div>' +
        '<div class="field" id="mealField">' +
          '<span class="field__label">식사 여부</span>' +
          '<div class="seg" data-group="meal">' +
            '<button type="button" class="seg__btn is-on" data-value="가능">식사 가능</button>' +
            '<button type="button" class="seg__btn" data-value="불가">식사 불가</button>' +
          '</div>' +
        '</div>' +
        '<div class="field" data-field="name">' +
          '<label class="field__label" for="rsvpName">성함<span class="req">*</span></label>' +
          '<input class="input" id="rsvpName" name="name" type="text" placeholder="성함을 적어 주세요" autocomplete="name">' +
          '<p class="field__error">성함을 적어 주세요</p>' +
        '</div>' +
        '<div class="row-2">' +
          '<div class="field">' +
            '<label class="field__label" for="rsvpCount">인원</label>' +
            '<select class="input" id="rsvpCount" name="count">' +
              [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) {
                return '<option value="' + n + '">' + n + '명</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field" data-field="phone">' +
            '<label class="field__label" for="rsvpPhone">연락처<span class="req">*</span></label>' +
            '<input class="input" id="rsvpPhone" name="phone" type="tel" inputmode="numeric" placeholder="010-0000-0000" autocomplete="tel">' +
            '<p class="field__error">연락처를 확인해 주세요</p>' +
          '</div>' +
        '</div>' +
        '<div class="agree">' +
          '<input type="checkbox" id="rsvpAgree">' +
          '<label for="rsvpAgree">개인정보 수집·이용에 동의합니다.' +
            '<button type="button" id="privacyBtn">보기</button></label>' +
        '</div>' +
        '<button type="submit" class="submit" id="rsvpSubmit">참석 여부 보내기</button>' +
      '</form>' +
      (R.deadlineText ? '<p class="rsvp__deadline">' + esc(R.deadlineText) + '</p>' : '');

    var form = el('rsvpForm');
    var state = { side: '신랑측', attend: '참석', meal: '가능' };

    $$('.seg', form).forEach(function (seg) {
      seg.setAttribute('role', 'group');
      $$('.seg__btn', seg).forEach(function (b) {
        b.setAttribute('aria-pressed', b.classList.contains('is-on') ? 'true' : 'false');
      });
      seg.addEventListener('click', function (e) {
        var btn = e.target.closest('.seg__btn');
        if (!btn) return;
        $$('.seg__btn', seg).forEach(function (b) {
          b.classList.remove('is-on');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-on');
        btn.setAttribute('aria-pressed', 'true');
        var group = seg.dataset.group;
        state[group] = btn.dataset.value;
        if (group === 'attend') {
          var mealField = el('mealField');
          mealField.style.display = (btn.dataset.value === '미참석') ? 'none' : '';
          if (btn.dataset.value === '미참석') state.meal = '불가';
        }
      });
    });

    el('privacyBtn').addEventListener('click', function () {
      openModal(
        '<p class="modal__sub">PRIVACY</p>' +
        '<h2 class="modal__title">개인정보 수집·이용 안내</h2>' +
        '<p class="modal__body">' + esc(R.privacy || '') + '</p>'
      );
    });

    function setError(name, on) {
      var f = form.querySelector('[data-field="' + name + '"]');
      if (f) f.classList.toggle('has-error', !!on);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = el('rsvpName').value.trim();
      var phone = el('rsvpPhone').value.trim();
      var agree = el('rsvpAgree').checked;
      var phoneOk = /^[0-9()+\-\s]{8,20}$/.test(phone);

      setError('name', !name);
      setError('phone', !phoneOk);
      if (!name) { el('rsvpName').focus(); toast('성함을 적어 주세요'); return; }
      if (!phoneOk) { el('rsvpPhone').focus(); toast('연락처를 확인해 주세요'); return; }
      if (!agree) { toast('개인정보 수집에 동의해 주세요'); return; }

      var payload = {
        side: state.side,
        attend: state.attend,
        meal: state.attend === '미참석' ? '-' : state.meal,
        name: name,
        count: el('rsvpCount').value,
        phone: phone,
        submittedAt: new Date().toISOString(),
        page: CFG.meta && CFG.meta.url ? CFG.meta.url : location.href
      };

      var btn = el('rsvpSubmit');
      btn.disabled = true;
      btn.textContent = '보내는 중…';

      sendRsvp(payload).then(function () {
        btn.disabled = false;
        btn.textContent = '참석 여부 보내기';
        form.reset();
        $$('.seg__btn', form).forEach(function (b) { b.classList.remove('is-on'); });
        $$('.seg').forEach(function (seg) {
          var first = seg.querySelector('.seg__btn');
          if (first) { first.classList.add('is-on'); first.setAttribute('aria-pressed', 'true'); }
        });
        state = { side: '신랑측', attend: '참석', meal: '가능' };
        el('mealField').style.display = '';
        showRsvpDone(payload);
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = '참석 여부 보내기';
        openModal(
          '<p class="modal__sub">TRY AGAIN</p>' +
          '<h2 class="modal__title">전송하지 못했습니다</h2>' +
          '<p class="modal__body">잠시 후 다시 시도해 주세요.\n계속 문제가 있으면 신랑·신부에게 직접 알려 주세요.</p>'
        );
      });
    });
  }

  function sendRsvp(payload) {
    /* 플랫폼(청첩장 SaaS) 연동 훅 — w.js 가 정의하면 Supabase rsvps 로 저장합니다. */
    if (typeof window.__WEDDING_RSVP_SEND__ === 'function') {
      return window.__WEDDING_RSVP_SEND__(payload);
    }
    var ep = ((CFG.rsvp && CFG.rsvp.endpoint) || '').trim();
    if (!ep) {
      return new Promise(function (res) { setTimeout(res, 450); });
    }
    return fetch(ep, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    });
  }

  function showRsvpDone(p) {
    var attended = p.attend === '참석';
    var day = (WDATE.getMonth() + 1) + '월 ' + WDATE.getDate() + '일';
    var body = attended
      ? esc(p.name) + '님, ' + day + '에 반갑게 뵙겠습니다.\n자리와 식사를 준비하는 데 큰 도움이 됩니다.'
      : esc(p.name) + '님, 따뜻한 마음 감사합니다.\n다음 자리에서 꼭 뵙겠습니다.';
    var demo = !(CFG.rsvp && CFG.rsvp.endpoint);
    openModal(
      '<div class="success__mark">' + ico('check') + '</div>' +
      '<h2 class="modal__title">' + (attended ? '참석 의사가 전달되었습니다' : '마음 감사히 받았습니다') + '</h2>' +
      '<p class="modal__body">' + body + '</p>' +
      (demo ? '<p class="modal__body" style="margin-top:14px;font-size:10.5px;color:var(--ink-faint)">데모 모드입니다. config.js 의 rsvp.endpoint 를 설정하면 실제로 전송됩니다.</p>' : '') +
      '<div class="modal__actions"><button type="button" class="btn" data-close>확인</button></div>',
      {
        onRender: function (wrap, close) {
          var b = wrap.querySelector('[data-close]');
          if (b) b.addEventListener('click', close);
        }
      }
    );
  }

  /* ── 12. 공유 · 푸터 ──────────────────────────────────────────────────── */
  function shareUrl() {
    return (CFG.meta && CFG.meta.url) ? CFG.meta.url : location.href;
  }

  function loadKakao() {
    var key = CFG.share && CFG.share.kakaoKey;
    if (!key) return Promise.reject(new Error('no-key'));
    if (window.Kakao && window.Kakao.isInitialized && window.Kakao.isInitialized()) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js';
      s.crossOrigin = 'anonymous';
      s.onload = function () {
        try {
          if (!window.Kakao.isInitialized()) window.Kakao.init(key);
          resolve();
        } catch (e) { reject(e); }
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function renderShare() {
    el('sec-share').innerHTML =
      eyebrow('SHARE', '초대장 나누기') +
      '<div class="share reveal">' +
        '<button type="button" class="share__btn" id="copyLinkBtn">' + ico('link') + '<span>링크 복사</span></button>' +
        '<button type="button" class="share__btn" id="kakaoBtn">' + ico('kakao') + '<span>카카오톡</span></button>' +
        '<button type="button" class="share__btn" id="moreShareBtn">' + ico('share') + '<span>공유하기</span></button>' +
      '</div>';

    el('copyLinkBtn').addEventListener('click', function () {
      copyText(shareUrl()).then(function () { toast('링크를 복사했어요'); })
        .catch(function () { toast('복사에 실패했어요'); });
    });

    el('kakaoBtn').addEventListener('click', function () {
      loadKakao().then(function () {
        var S = CFG.share || {};
        window.Kakao.Share.sendDefault({
          objectType: 'feed',
          content: {
            title: S.kakaoTitle || (CFG.groom.name + ' · ' + CFG.bride.name + ' 결혼합니다'),
            description: S.kakaoDescription || dateLineKR(WDATE),
            imageUrl: (CFG.meta && CFG.meta.ogImage) || (location.origin + '/' + CFG.cover.photo),
            link: { mobileWebUrl: shareUrl(), webUrl: shareUrl() }
          },
          buttons: [{ title: '청첩장 열기', link: { mobileWebUrl: shareUrl(), webUrl: shareUrl() } }]
        });
      }).catch(function () {
        openModal(
          '<p class="modal__sub">KAKAO TALK</p>' +
          '<h2 class="modal__title">카카오톡으로 보내기</h2>' +
          '<p class="modal__body">아래 버튼으로 링크를 복사한 뒤,\n카카오톡 대화창에 붙여넣어 주세요.\n\n(카카오 JavaScript 키를 config.js 에 넣으면\n카카오톡 공유 카드가 바로 뜹니다.)</p>' +
          '<div class="modal__actions"><button type="button" class="btn btn--fill" data-copy-link>링크 복사하기</button></div>',
          {
            onRender: function (wrap) {
              wrap.querySelector('[data-copy-link]').addEventListener('click', function () {
                copyText(shareUrl()).then(function () { toast('링크를 복사했어요'); })
                  .catch(function () { toast('복사에 실패했어요'); });
              });
            }
          }
        );
      });
    });

    el('moreShareBtn').addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({
          title: (CFG.share && CFG.share.kakaoTitle) || document.title,
          text: (CFG.share && CFG.share.kakaoDescription) || dateLineKR(WDATE),
          url: shareUrl()
        }).catch(function () { /* 사용자가 취소 */ });
      } else {
        copyText(shareUrl()).then(function () { toast('링크를 복사했어요'); })
          .catch(function () { toast('복사에 실패했어요'); });
      }
    });
  }

  /* ── 13. 배경 음악 ─────────────────────────────────────────────────────── */
  /*  · 내장곡 3종(피아노 · 오르골/하프 · 왈츠)을 브라우저에서 직접 연주합니다.
   *  · config.bgm.customAudioDataUrl(첨부 파일) 또는 config.bgm.url(mp3 주소)이 있으면
   *    내장곡 대신 그 음원을 재생합니다. */
  var BGM = (function () {
    var ctx = null, master = null, timer = null, playing = false, nextTime = 0, step = 0, audioEl = null;
    var loadedSrc = null;

    /* 4마디 코드 진행 — Cmaj7 · Am7 · Fmaj7 · G7 */
    var PROG = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 329.63],
      [196.00, 246.94, 293.66, 349.23]
    ];

    function initCtx() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      return ctx;
    }

    function note(freq, at, dur, vol, type, cut) {
      if (!ctx) return;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      var f = ctx.createBiquadFilter();
      o.type = type || 'triangle';
      o.frequency.value = freq;
      f.type = 'lowpass';
      f.frequency.value = cut || 2400;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol, at + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(g); g.connect(f); f.connect(master);
      o.start(at); o.stop(at + dur + 0.05);
    }

    /* 내장곡 3종 — at(step, bar) 이 그 박자의 음들을 돌려줍니다 */
    var TRACKS = {
      /* ① 잔잔한 피아노 아르페지오 */
      piano: {
        stepDur: 0.44, steps: 8,
        at: function (step, bar) {
          var chord = PROG[bar % 4];
          var pat = [0, 2, 1, 3, 2, 1, 3, 2];
          var i = step % 8;
          var ev = [];
          var up = (step % 16) >= 8 ? 2 : 1;
          ev.push({ f: chord[pat[i]] * up, dur: 1.4, vol: 0.075, type: 'triangle' });
          if (i === 0) ev.push({ f: chord[0] / 2, dur: 3.2, vol: 0.045, type: 'triangle' });
          return ev;
        }
      },
      /* ② 따뜻한 오르골 · 하프 */
      musicbox: {
        stepDur: 0.5, steps: 6,
        at: function (step, bar) {
          var chord = PROG[bar % 4];
          var pat = [0, 2, 3, 2, 1, 2];
          var i = step % 6;
          var base = chord[pat[i]] * 2;
          var ev = [
            { f: base, dur: 1.7, vol: 0.05, type: 'sine', cut: 5200 },
            { f: base * 2, dur: 0.8, vol: 0.016, type: 'sine', cut: 7200 }
          ];
          if (i === 0) ev.push({ f: chord[0] / 2, dur: 2.8, vol: 0.032, type: 'sine', cut: 1200 });
          return ev;
        }
      },
      /* ③ 로맨틱 왈츠 (3/4 박자) */
      waltz: {
        stepDur: 0.62, steps: 3,
        at: function (step, bar) {
          var chord = PROG[bar % 4];
          var i = step % 3;
          var ev = [];
          if (i === 0) {
            ev.push({ f: chord[0] / 2, dur: 1.25, vol: 0.05, type: 'triangle', cut: 900 });
            var mel = [2, 3, 1, 3][bar % 4];
            ev.push({ f: chord[mel] * 2, dur: 1.05, vol: 0.038, type: 'sine', cut: 3200 });
          } else {
            for (var k = 0; k < 3; k++) {
              ev.push({ f: chord[k], dur: 0.55, vol: 0.016, type: 'triangle', cut: 2200 });
            }
          }
          return ev;
        }
      }
    };

    function trackId() {
      var id = (CFG.bgm && CFG.bgm.track) || 'piano';
      return TRACKS[id] ? id : 'piano';
    }

    function schedule() {
      if (!playing || !ctx) return;
      var T = TRACKS[trackId()];
      while (nextTime < ctx.currentTime + 0.8) {
        var bar = Math.floor(step / T.steps);
        var evts = T.at(step, bar);
        for (var i = 0; i < evts.length; i++) {
          var e = evts[i];
          note(e.f, nextTime + (e.offset || 0), e.dur, e.vol, e.type, e.cut);
        }
        nextTime += T.stepDur;
        step++;
      }
      timer = setTimeout(schedule, 260);
    }

    /* 첨부 음원(data URI) · mp3 주소 · 내장곡 중 무엇을 쓸지 */
    function audioSource() {
      var b = CFG.bgm || {};
      var src = (b.customAudioDataUrl || '').trim() || (b.url || '').trim();
      return src;
    }

    function startAudioFile(src) {
      if (!audioEl || loadedSrc !== src) {
        audioEl = new Audio(src);
        audioEl.loop = true;
        audioEl.volume = 0.45;
        audioEl.preload = 'auto';
        loadedSrc = src;
      }
      return audioEl.play();
    }

    function start() {
      if (playing) return Promise.resolve();
      playing = true;
      var src = audioSource();
      if (src) {
        return startAudioFile(src).catch(function () { playing = false; throw new Error('audio'); });
      }
      initCtx();
      if (!ctx) { playing = false; return Promise.reject(new Error('no-webaudio')); }
      var unlock = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
      return unlock.then(function () {
        if (ctx.state !== 'running') {
          playing = false;
          throw new Error('suspended');
        }
        nextTime = ctx.currentTime + 0.08;
        step = 0;
        schedule();
        return true;
      });
    }

    function stop() {
      playing = false;
      clearTimeout(timer);
      if (audioEl) audioEl.pause();
      if (ctx && master) {
        var t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setTargetAtTime(0.0001, t, 0.15);
        setTimeout(function () { if (master) master.gain.value = 0.55; }, 600);
      }
    }

    /* 설정이 바뀌면(편집기 미리보기 등) 음원을 새로 잡습니다 */
    function reset() {
      stop();
      if (audioEl) { try { audioEl.pause(); } catch (e) {} }
      audioEl = null;
      loadedSrc = null;
    }

    return {
      start: start,
      stop: stop,
      reset: reset,
      isPlaying: function () { return playing; },
      hasFile: function () { return !!audioSource(); }
    };
  })();

  function setupBgmButton() {
    var btn = el('bgmBtn');
    if (!btn) return;
    var supported = !!(window.AudioContext || window.webkitAudioContext) || !!(CFG.bgm && (CFG.bgm.url || CFG.bgm.customAudioDataUrl));

    var syncBtn = function () {
      var on = BGM.isPlaying();
      btn.classList.toggle('is-playing', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? '배경 음악 일시정지' : '배경 음악 재생');
    };

    btn.addEventListener('click', function () {
      if (!supported) { toast('이 브라우저에서는 음악을 재생할 수 없어요'); return; }
      // 화면에 표시된 재생 상태를 기준으로 토글합니다(자동 재생과 겹쳐도 어긋나지 않게)
      var on = btn.classList.contains('is-playing');
      if (!on) {
        BGM.start().then(syncBtn).catch(function () { syncBtn(); toast('음악을 재생할 수 없어요'); });
      } else {
        BGM.stop();
        syncBtn();
      }
    });

    if (CFG.bgm && CFG.bgm.autoplay && supported) {
      var GESTURES = ['pointerdown', 'touchstart', 'keydown'];
      var tryAutoplay = function (e) {
        // 음악 버튼을 누른 경우에는 자동 재생을 건너뜁니다(토글과 겹쳐 꺼지는 것 방지)
        if (e && e.target && e.target.closest && e.target.closest('#bgmBtn')) return;
        BGM.start().then(function () {
          syncBtn();
          remove();
        }).catch(function () { /* 다음 제스처에서 다시 시도 */ });
      };
      var remove = function () {
        GESTURES.forEach(function (ev) { window.removeEventListener(ev, tryAutoplay); });
      };
      GESTURES.forEach(function (ev) {
        window.addEventListener(ev, tryAutoplay, { passive: true });
      });
    }
  }

  /* ── 14. 스크롤 등장 · 기타 ────────────────────────────────────────────── */
  var revealIO = null;
  function setupReveal() {
    var nodes = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-in'); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            revealIO.unobserve(en.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    }
    nodes.forEach(function (n) {
      if (!n.classList.contains('is-in')) revealIO.observe(n);
    });
  }

  function setupToTop() {
    var btn = el('toTop');
    if (!btn) return;
    var onScroll = function () {
      btn.classList.toggle('is-show', window.pageYOffset > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    onScroll();
  }

  function setupMeta() {
    var M = CFG.meta || {};
    if (M.title) {
      document.title = M.title;
      setMeta('og:title', M.title);
      setMeta('twitter:title', M.title);
    }
    if (M.description) {
      setMeta('description', M.description, true);
      setMeta('og:description', M.description);
    }
    var img = M.ogImage || CFG.cover.photo;
    if (img) {
      var abs = /^https?:/.test(img) ? img : (location.origin + location.pathname.replace(/[^/]*$/, '') + img);
      setMeta('og:image', abs);
    }
    if (M.url) setMeta('og:url', M.url);
  }
  function setMeta(name, content, isName) {
    if (!content) return;
    var sel = isName ? 'meta[name="' + name + '"]' : 'meta[property="' + name + '"]';
    var tag = document.querySelector(sel);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(isName ? 'name' : 'property', name);
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', content);
  }

  /* ── 15. 공통 조각 ─────────────────────────────────────────────────────── */
  function eyebrow(en, kr) {
    return '<div class="eyebrow reveal">' +
      '<span class="eyebrow__en">' + esc(en) + '</span>' +
      '<span class="eyebrow__orn" aria-hidden="true"></span>' +
      '<span class="eyebrow__kr">' + esc(kr) + '</span>' +
    '</div>';
  }

  /* ── 16. 사업자용 전환 바 ──────────────────────────────────────────────── */
  function chip(kind, value, label) {
    return '<button type="button" class="demo-chip" data-kind="' + kind + '" data-value="' + value + '">' + label + '</button>';
  }

  function setupDemoBar() {
    var bar = el('demoBar');
    if (!bar) return;
    if (!CFG.demoMode) { bar.hidden = true; document.body.classList.remove('has-demo-bar'); return; }
    bar.hidden = false;
    document.body.classList.add('has-demo-bar');
    bar.innerHTML =
      '<div class="demo-row"><span class="demo-row__label">THEME</span>' +
        THEMES.map(function (t) { return chip('theme', t, THEME_LABEL[t]); }).join('') +
      '</div>' +
      '<div class="demo-row demo-row--opening"><span class="demo-row__label">OPENING</span>' +
        OPENINGS.map(function (o) { return chip('opening', o, OPENING_LABEL[o]); }).join('') +
      '</div>' +
      '<div class="demo-row"><span class="demo-row__label">END</span>' +
        CLOSINGS.map(function (c) { return chip('closing', c, CLOSING_LABEL[c]); }).join('') +
      '</div>';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('.demo-chip');
      if (!b) return;
      if (b.dataset.kind === 'theme') setTheme(b.dataset.value);
      else if (b.dataset.kind === 'closing') {
        setClosing(b.dataset.value);
        var sc = el('sec-closing');
        if (sc) window.scrollTo({ top: sc.getBoundingClientRect().top + window.scrollY - 40, behavior: 'smooth' });
      } else setOpening(b.dataset.value, true);
    });
    syncDemoBar();
  }

  function syncDemoBar() {
    var bar = el('demoBar');
    if (!bar || bar.hidden) return;
    $$('.demo-chip', bar).forEach(function (b) {
      var on = (b.dataset.kind === 'theme') ? (b.dataset.value === STATE.theme)
        : (b.dataset.kind === 'closing') ? (b.dataset.value === STATE.closing)
          : (b.dataset.value === STATE.opening);
      b.classList.toggle('is-on', on);
    });
  }

  /* ── 17. 설정 교체 (편집기 미리보기) ─────────────────────────────────── */
  function applyConfig(cfg) {
    if (!cfg || !cfg.wedding) return;
    CFG = cfg;
    WDATE = new Date(CFG.wedding.dateISO);
    STATE.theme = normTheme(CFG.theme && CFG.theme.mode);
    var op = (CFG.opening && CFG.opening.style) || 'emboss-frame';
    var cl = (CFG.closing && CFG.closing.style) || 'letter';
    STATE.opening = OPENINGS.indexOf(op) >= 0 ? op : 'emboss-frame';
    STATE.closing = CLOSINGS.indexOf(cl) >= 0 ? cl : 'letter';
    applyTheme(STATE.theme);
    setupMeta();
    renderCover();
    renderInvitation();
    renderInfo();
    renderGallery();
    renderDay();
    renderLocation();
    renderAccounts();
    renderRsvp();
    renderShare();
    renderClosing();
    renderFooter();
    setupReveal();
    BGM.reset();
  }
  window.__weddingApplyConfig = applyConfig;

  if (window.__WEDDING_EDITOR_PREVIEW__) {
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (d && d.type === 'wedding-config' && d.config) applyConfig(d.config);
    });
  }

  /* ── 18. 시작 ──────────────────────────────────────────────────────────── */
  function init() {
    applyTheme(STATE.theme);
    setupMeta();
    renderCover();
    renderInvitation();
    renderInfo();
    renderGallery();
    renderDay();
    renderLocation();
    renderAccounts();
    renderRsvp();
    renderShare();
    renderClosing();
    renderFooter();
    setupReveal();
    setupBgmButton();
    setupToTop();
    setupDemoBar();
    if (!CFG.preview) playOpening();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
