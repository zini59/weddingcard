/* ============================================================================
 *  w.js — 공개 청첩장
 *  ----------------------------------------------------------------------------
 *  주소
 *   · w.html?s={slug}                  발행된 청첩장
 *   · w.html?demo=1                    데모 (로컬 샘플 데이터)
 *   · w.html?preview=1&draft={id}      편집기 미리보기 (편집 중 데이터 반영)
 *
 *  하는 일
 *   1) Supabase 에서 청첩장 데이터를 읽어 window.WEDDING_CONFIG 로 변환
 *   2) template/app.js(기존 렌더러)를 불러와 그림
 *   3) 항목 구성(순서·표시) 적용, 방명록·하트·RSVP 저장 연결
 * ==========================================================================*/
(function () {
  'use strict';

  var WP = window.WP;
  var q = new URLSearchParams(location.search);
  var isPreview = q.get('preview') === '1';
  var isDemo = q.get('demo') === '1';
  var draftId = q.get('draft');
  var slug = q.get('s');

  if (isPreview) window.__WEDDING_EDITOR_PREVIEW__ = true;
  if (isPreview) document.documentElement.classList.add('is-preview');

  var sb = null;
  try {
    if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
      sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
  } catch (e) { sb = null; }

  var state = {
    mode: 'public',        /* public | preview | demo */
    inv: null,
    data: null,
    hearts: 0,
    hearted: false,
    guestbook: []
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function sectionOn(key) {
    var s = (state.data && state.data.sections || []).filter(function (x) { return x.key === key; })[0];
    return !!s && s.enabled;
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2) +
      ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  /* ── 1. 데이터 준비 ────────────────────────────────────────────────────── */
  function boot() {
    var ready;
    if (isDemo || (isPreview && (!draftId || draftId === 'demo'))) {
      state.mode = isPreview ? 'preview' : 'demo';
      state.data = WP.normalizeData(null);
      state.hearts = 12;
      ready = Promise.resolve();
    } else if (isPreview) {
      state.mode = 'preview';
      ready = loadDraft(draftId);
    } else {
      state.mode = 'public';
      ready = loadPublic(slug);
    }

    ready.then(function () {
      if (!state.data) { renderNotFound(); return; }
      start(WP.dataToConfig(state.data, { preview: isPreview, url: location.href.replace(/[?].*$/, '') + '?s=' + (state.inv && state.inv.slug || slug || '') }));
    }).catch(function () { renderNotFound(); });
  }

  function loadPublic(s) {
    if (!s) return Promise.reject(new Error('no-slug'));
    if (!sb) return Promise.reject(new Error('no-supabase'));
    return sb.from('invitations').select('*').eq('slug', s).eq('status', 'published').maybeSingle()
      .then(function (res) {
        if (res.error) throw res.error;
        if (!res.data) throw new Error('not-found');
        state.inv = res.data;
        state.data = WP.normalizeData(res.data.data);
      });
  }

  function loadDraft(id) {
    if (!sb) return Promise.reject(new Error('no-supabase'));
    return sb.from('invitations').select('*').eq('id', id).maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      if (!res.data) throw new Error('not-found');
      state.inv = res.data;
      state.data = WP.normalizeData(res.data.data);
    });
  }

  /* ── 2. 렌더러 실행 ────────────────────────────────────────────────────── */
  function start(cfg) {
    window.WEDDING_CONFIG = cfg;
    document.documentElement.setAttribute('data-theme', cfg.theme.mode);
    if (cfg.meta && cfg.meta.title) document.title = cfg.meta.title;
    var md = document.querySelector('meta[name="description"]');
    if (md && cfg.meta) md.setAttribute('content', cfg.meta.description || '');
    var og = document.querySelector('meta[property="og:title"]');
    if (og && cfg.meta) og.setAttribute('content', cfg.meta.title || '');

    var sc = document.createElement('script');
    sc.src = 'template/app.js';
    sc.onload = function () {
      /* 렌더러의 init 이 끝난 뒤 후처리 */
      setTimeout(function () { afterRender(cfg); }, 30);
    };
    sc.onerror = function () { renderNotFound(); };
    document.body.appendChild(sc);

    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d) return;
      if (d.type === 'wedding-config' && d.config) {
        if (d.data) state.data = WP.normalizeData(d.data);
        state.mode = 'preview';
        setTimeout(function () { afterRender(d.config); }, 40);
      }
    });
  }

  /* 편집기 미리보기: 준비됐다고 알려 부모가 데이터를 보내게 함 */
  function notifyParent() {
    if (!isPreview || !window.parent || window.parent === window) return;
    try { window.parent.postMessage({ type: 'wedding-ready' }, '*'); } catch (e) {}
  }

  function afterRender(cfg) {
    if (!state.data) return;
    hideBrokenImages();
    applySections();
    applyCalendarStyle();
    fixMapLinks();
    renderGuestbook();
    renderHearts();
    showIntro();
    notifyParent();
  }

  /* 사진이 아직 없을 때 깨진 이미지 아이콘이 보이지 않게 */
  function hideBrokenImages() {
    document.querySelectorAll('img').forEach(function (img) {
      if (!img.getAttribute('src')) img.style.visibility = 'hidden';
    });
  }

  /* ── 3. 항목 구성 반영 ────────────────────────────────────────────────── */
  var KNOWN = ['sec-cover', 'sec-invitation', 'sec-day', 'sec-gallery', 'sec-info',
    'sec-location', 'sec-accounts', 'sec-rsvp', 'sec-guestbook', 'sec-share', 'sec-closing'];

  function applySections() {
    var app = document.getElementById('app');
    if (!app) return;

    var seq = [];
    function push(id) { if (seq.indexOf(id) < 0) seq.push(id); }

    (state.data.sections || []).forEach(function (s) {
      if (!s.enabled) return;
      switch (s.key) {
        case 'main': push('sec-cover'); break;
        case 'greeting': push('sec-invitation'); break;
        case 'calendar':
        case 'dday': push('sec-day'); break;
        case 'gallery': push('sec-gallery'); break;
        case 'venue': push('sec-info'); push('sec-location'); break;
        case 'rsvp': push('sec-rsvp'); break;
        case 'guestbook': if (document.getElementById('sec-guestbook')) push('sec-guestbook'); break;
        case 'accounts': push('sec-accounts'); break;
      }
    });
    /* 마무리 섹션은 항상 마지막 */
    push('sec-share');
    push('sec-closing');

    KNOWN.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.style.display = seq.indexOf(id) >= 0 ? '' : 'none';
    });

    var closing = document.getElementById('sec-closing');
    var footer = document.getElementById('siteFooter');
    seq.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) app.appendChild(el);
    });
    /* 숨긴 섹션은 맨 뒤로 보내 화면 순서에 끼어들지 않게 합니다 */
    KNOWN.forEach(function (id) {
      if (seq.indexOf(id) >= 0) return;
      var el = document.getElementById(id);
      if (el) app.appendChild(el);
    });
    if (closing) app.appendChild(closing);
    if (footer) app.appendChild(footer);

    /* 하트 바는 공유 섹션 바로 위에 둡니다 */
    var hb = document.getElementById('heartBar');
    var share = document.getElementById('sec-share');
    if (hb && share) app.insertBefore(hb, share);

    /* 사진이나 계좌가 비어 있으면 빈 섹션을 남기지 않습니다 */
    var galleryEl = document.getElementById('sec-gallery');
    if (galleryEl && !galleryEl.querySelector('.gallery__slide')) galleryEl.style.display = 'none';
    var acctEl = document.getElementById('sec-accounts');
    if (acctEl && !acctEl.querySelector('.acct')) acctEl.style.display = 'none';

    /* 달력 / D-Day 개별 토글 */
    var dday = $('#sec-day .dday');
    if (dday) dday.style.display = sectionOn('dday') ? '' : 'none';
    var cal = $('#sec-day .cal');
    if (cal) cal.style.display = sectionOn('calendar') ? '' : 'none';

    /* 연락처(축하 연락하기) */
    var cbtn = document.getElementById('contactBtn');
    if (cbtn) {
      var wrap = cbtn.closest('.actions');
      if (wrap) wrap.style.display = sectionOn('contacts') ? '' : 'none';
    }

    /* BGM 버튼 */
    var bgm = document.getElementById('bgmBtn');
    if (bgm) {
      var hud = bgm.closest('.fixed-ui');
      if (hud) hud.style.display = sectionOn('bgm') ? '' : 'none';
    }
  }

  function applyCalendarStyle() {
    var en = $('#sec-day .cal__month');
    var kr = $('#sec-day .cal__month-kr');
    var korean = state.data.couple.calendar === 'kr';
    if (en) en.style.display = korean ? 'none' : '';
    if (kr) kr.style.display = korean ? '' : 'none';
  }

  /* 주소만으로 여는 카카오맵 링크(좌표 없음) */
  function fixMapLinks() {
    var query = (state.data.venue.address || state.data.venue.name || '');
    document.querySelectorAll('a[href*="map.kakao.com"]').forEach(function (a) {
      a.setAttribute('href', 'https://map.kakao.com/?q=' + encodeURIComponent(query));
    });
  }

  /* ── 4. 방명록 ────────────────────────────────────────────────────────── */
  function renderGuestbook() {
    if (!sectionOn('guestbook')) {
      var gone = document.getElementById('sec-guestbook');
      if (gone) gone.remove();
      gbSig = '';
      return;
    }
    var sig = (state.data.guestbook.note || '') + '|' + (state.mode);
    if (sig === gbSig && document.getElementById('sec-guestbook')) return;
    gbSig = sig;

    var share = document.getElementById('sec-share');
    if (!share || !share.parentNode) return;

    var sec = document.createElement('section');
    sec.className = 'section';
    sec.id = 'sec-guestbook';
    sec.setAttribute('aria-label', '방명록');
    sec.innerHTML =
      '<div class="eyebrow"><span class="eyebrow__en">GUESTBOOK</span>' +
        '<span class="eyebrow__orn" aria-hidden="true"></span>' +
        '<span class="eyebrow__kr">방명록</span></div>' +
      (state.data.guestbook.note
        ? '<p class="gb-note">' + esc(state.data.guestbook.note) + '</p>' : '') +
      '<form class="form gb-form" id="gbForm" novalidate>' +
        '<div class="field">' +
          '<label class="field__label" for="gbName">성함</label>' +
          '<input class="input" id="gbName" name="name" type="text" maxlength="20" placeholder="성함" autocomplete="name">' +
        '</div>' +
        '<div class="field">' +
          '<label class="field__label" for="gbMsg">메시지</label>' +
          '<textarea class="gb-textarea" id="gbMsg" name="message" maxlength="300" placeholder="축하의 한마디를 남겨 주세요."></textarea>' +
        '</div>' +
        '<button type="submit" class="submit" id="gbSubmit">남기기</button>' +
        '<p class="gb-status" id="gbStatus" role="status"></p>' +
      '</form>' +
      '<div class="gb-list" id="gbList"><p class="gb-empty">첫 번째 메시지를 남겨주세요.</p></div>';

    share.parentNode.insertBefore(sec, share);

    var form = document.getElementById('gbForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('gbName').value.trim();
      var msg = document.getElementById('gbMsg').value.trim();
      var status = document.getElementById('gbStatus');
      if (!name) { toast('성함을 적어 주세요'); document.getElementById('gbName').focus(); return; }
      if (!msg) { toast('메시지를 적어 주세요'); document.getElementById('gbMsg').focus(); return; }
      var btn = document.getElementById('gbSubmit');
      btn.disabled = true;
      btn.textContent = '남기는 중…';
      status.className = 'gb-status';
      status.textContent = '';

      writeGuestbook(name, msg).then(function () {
        form.reset();
        btn.disabled = false;
        btn.textContent = '남기기';
        status.textContent = '방명록을 남겼어요. 고맙습니다.';
        loadGuestbook();
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = '남기기';
        status.className = 'gb-status is-error';
        status.textContent = '남기지 못했어요. 잠시 뒤 다시 시도해 주세요.';
      });
    });

    loadGuestbook();
  }

  var gbSig = '';

  function writeGuestbook(name, message) {
    if (state.mode === 'public' && sb && state.inv) {
      return sb.from('guestbook').insert({
        invitation_id: state.inv.id, name: name, message: message
      }).then(function (res) { if (res.error) throw res.error; });
    }
    /* 데모 · 미리보기 */
    state.guestbook.unshift({
      id: 'local-' + Date.now(), name: name, message: message, created_at: new Date().toISOString()
    });
    return new Promise(function (res) { setTimeout(res, 320); });
  }

  function loadGuestbook() {
    var host = document.getElementById('gbList');
    if (!host) return;

    var paint = function (items) {
      if (!items.length) {
        host.innerHTML = '<p class="gb-empty">첫 번째 메시지를 남겨주세요.</p>';
        return;
      }
      host.innerHTML = items.map(function (g) {
        return '<div class="gb-entry">' +
            '<div class="gb-entry__head"><p class="gb-entry__name">' + esc(g.name || '익명') + '</p>' +
            '<span class="gb-entry__date">' + esc(fmtDate(g.created_at)) + '</span></div>' +
            '<p class="gb-entry__msg">' + esc(g.message || '') + '</p>' +
          '</div>';
      }).join('');
    };

    if (state.mode === 'public' && sb && state.inv) {
      sb.from('guestbook').select('*').eq('invitation_id', state.inv.id)
        .order('created_at', { ascending: false }).limit(50)
        .then(function (res) {
          if (res.error) { paint([]); return; }
          paint(res.data || []);
        }).catch(function () { paint([]); });
      return;
    }
    paint(state.guestbook || []);
  }

  /* ── 5. 하트 ──────────────────────────────────────────────────────────── */
  function renderHearts() {
    if (!sectionOn('accounts') && !sectionOn('guestbook')) return;
    var old = document.getElementById('heartBar');
    if (old) old.remove();
    var share = document.getElementById('sec-share');
    if (!share || !share.parentNode) return;

    var bar = document.createElement('section');
    bar.className = 'section';
    bar.id = 'heartBar';
    bar.setAttribute('aria-label', '마음 보내기');
    bar.innerHTML =
      '<button type="button" class="gb-heart" id="heartBtn">' +
        '<span class="gb-heart__heart" aria-hidden="true">♥</span>' +
        '<span>마음 보내기</span>' +
        '<span class="gb-heart__count" id="heartCount">' + (state.hearts || 0) + '</span>' +
      '</button>';
    share.parentNode.insertBefore(bar, share);

    document.getElementById('heartBtn').addEventListener('click', function () {
      var btn = this;
      if (btn.classList.contains('is-on')) { toast('이미 마음을 보냈어요'); return; }
      addHeart().then(function (count) {
        state.hearts = count;
        state.hearted = true;
        btn.classList.add('is-on');
        document.getElementById('heartCount').textContent = count;
        toast('마음을 보냈어요');
      }).catch(function () { toast('잠시 뒤 다시 시도해 주세요'); });
    });

    if (state.mode === 'public' && sb && state.inv) {
      sb.from('hearts').select('count').eq('invitation_id', state.inv.id).maybeSingle()
        .then(function (res) {
          if (res.data && typeof res.data.count !== 'undefined') {
            state.hearts = res.data.count;
            var el = document.getElementById('heartCount');
            if (el) el.textContent = res.data.count;
          }
        }).catch(function () {});
    }
  }

  function addHeart() {
    if (state.mode === 'public' && sb && state.inv) {
      return sb.rpc('add_heart', { invitation_id: state.inv.id }).then(function (res) {
        if (res.error) throw res.error;
        return res.data;
      });
    }
    return new Promise(function (res) { setTimeout(function () { res((state.hearts || 0) + 1); }, 260); });
  }

  /* ── 6. 인트로 ────────────────────────────────────────────────────────── */
  function showIntro() {
    if (isPreview) return;
    if (!sectionOn('intro')) return;
    if (document.querySelector('.w-intro')) return;
    var c = state.data.couple;
    var text = state.data.intro.text || (c.groomName + ' · ' + c.brideName);
    var veil = document.createElement('div');
    veil.className = 'w-intro';
    veil.innerHTML = '<p class="w-intro__text">' + esc(text) + '</p>';
    document.body.appendChild(veil);
    requestAnimationFrame(function () { veil.classList.add('is-on'); });
    var close = function () {
      veil.classList.add('is-out');
      setTimeout(function () { veil.remove(); }, 720);
    };
    setTimeout(close, 2400);
    veil.addEventListener('click', close);
  }

  /* ── 7. RSVP 저장 ─────────────────────────────────────────────────────── */
  window.__WEDDING_RSVP_SEND__ = function (payload) {
    if (state.mode === 'public' && sb && state.inv) {
      var guests = parseInt(payload.count, 10);
      if (!guests || guests < 1) guests = 1;
      return sb.from('rsvps').insert({
        invitation_id: state.inv.id,
        side: WP.sideValue(payload.side),
        name: payload.name,
        attending: WP.attendingValue(payload.attend),
        guests: guests,
        meal: WP.mealValue(payload.meal)
      }).then(function (res) { if (res.error) throw res.error; });
    }
    return new Promise(function (res) { setTimeout(res, 420); });
  };

  /* ── 8. 없음 ──────────────────────────────────────────────────────────── */
  function renderNotFound() {
    document.body.innerHTML =
      '<div class="w-404">' +
        '<p class="w-404__eyebrow">INVITATION</p>' +
        '<h1>청첩장을 찾을 수 없어요</h1>' +
        '<p>주소가 바뀌었거나 아직 발행하지 않은 청첩장입니다.<br>받으신 링크를 다시 확인해 주세요.</p>' +
        '<a href="index.html">홈으로</a>' +
      '</div>';
  }

  boot();
})();
