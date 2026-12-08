/* ============================================================================
 *  app.js — 대시보드 · 편집기 · RSVP 대시보드
 *  ----------------------------------------------------------------------------
 *  · 해시 라우팅: #/dashboard, #/editor/{id}, #/rsvp/{id}
 *  · 편집기: 왼쪽 폰 미리보기(iframe) + 오른쪽 탭/카드, 1.5초 자동 저장
 *  · 데모 모드(app.html?demo=1): Supabase 없이 메모리 데이터로 전체 UI 확인
 * ==========================================================================*/
(function () {
  'use strict';

  var WP = window.WP;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function nowTime() {
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtStamp(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.getFullYear() + '. ' + pad(d.getMonth() + 1) + '. ' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  /* ── 상태 ───────────────────────────────────────────────────────────────── */
  var S = {
    demo: false,
    user: null,
    inv: null,
    data: null,
    list: [],
    tab: 'main',
    saveTimer: null,
    previewTimer: null,
    saving: false,
    saveState: 'idle',
    slugOk: null,
    slugChecking: false,
    slugTimer: null,
    demoSeq: 1,
    demoRsvps: null,
    demoGuestbook: null,
    demoSlugs: null
  };

  var sb = null;
  try {
    if (window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY) {
      sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    }
  } catch (e) { sb = null; }

  var view = document.getElementById('view');
  var topbar = document.getElementById('topbar');
  var modalRoot = document.getElementById('modalRoot');
  var toastEl = document.getElementById('toast');

  /* ── 공통 UI ────────────────────────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2400);
  }

  function openModal(html, opts) {
    var o = opts || {};
    modalRoot.innerHTML =
      '<div class="modal' + (o.wide ? ' modal--wide' : '') + '">' +
        '<button type="button" class="iconbtn modal__close" data-close aria-label="닫기">✕</button>' +
        html +
      '</div>';
    modalRoot.hidden = false;
    requestAnimationFrame(function () { modalRoot.classList.add('is-on'); });
    document.body.style.overflow = 'hidden';
    if (o.onRender) o.onRender(modalRoot, closeModal);
  }
  function closeModal() {
    modalRoot.classList.remove('is-on');
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
    document.body.style.overflow = '';
  }
  modalRoot.addEventListener('click', function (e) {
    if (e.target === modalRoot || e.target.closest('[data-close]')) closeModal();
  });
  /* 모달 안의 입력도 편집기 필드와 똑같이 반영합니다 (data-path) */
  modalRoot.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.dataset || !t.dataset.path) return;
    if (!S.data) return;
    setPath(S.data, t.dataset.path, t.value);
    if (t.dataset.counter) updateCounter(t);
    dataChanged();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modalRoot.hidden) closeModal();
  });

  function getPath(obj, path) {
    return String(path).split('.').reduce(function (o, k) {
      return (o == null) ? undefined : o[k];
    }, obj);
  }
  function setPath(obj, path, val) {
    var parts = String(path).split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      var k = parts[i];
      if (cur[k] == null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[k];
    }
    cur[parts[parts.length - 1]] = val;
  }

  function basePath() {
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }
  function publicUrl(slug) {
    return basePath() + 'w.html?s=' + encodeURIComponent(slug || '');
  }
  function previewUrl() {
    var id = (S.inv && S.inv.id) || 'demo';
    return basePath() + 'w.html?preview=1&draft=' + encodeURIComponent(id) + (S.demo ? '&demo=1' : '');
  }
  function thumbSrc(path) {
    if (!path) return '';
    if (/^(https?:|data:|blob:)/.test(path)) return path;
    return WP.asset(path);
  }

  function setSaveState(state) {
    S.saveState = state;
    var el = document.getElementById('saveState');
    if (!el) return;
    el.classList.remove('is-saved', 'is-error');
    if (state === 'saving') { el.textContent = '저장 중…'; }
    else if (state === 'saved') { el.textContent = '저장됨'; el.classList.add('is-saved'); }
    else if (state === 'error') { el.textContent = '저장 실패'; el.classList.add('is-error'); }
    else if (state === 'demo') { el.textContent = '저장됨 (데모)'; el.classList.add('is-saved'); }
    else { el.textContent = ''; }
  }

  /* ── 인증 ───────────────────────────────────────────────────────────────── */
  function ensureAuth() {
    if (S.demo) {
      S.user = { id: 'demo-user', email: 'demo@yegenie.studio' };
      return Promise.resolve(true);
    }
    if (!sb) return Promise.resolve(false);
    return sb.auth.getSession().then(function (res) {
      var session = res.data && res.data.session;
      if (!session) { location.replace('login.html'); return false; }
      S.user = session.user;
      return true;
    }).catch(function () { location.replace('login.html'); return false; });
  }

  /* ── 라우터 ─────────────────────────────────────────────────────────────── */
  function route() {
    var hash = location.hash || '#/dashboard';
    var m = /^#\/editor\/([^/?#]+)/.exec(hash);
    if (m) return renderEditor(decodeURIComponent(m[1]));
    var r = /^#\/rsvp\/([^/?#]+)/.exec(hash);
    if (r) return renderRsvp(decodeURIComponent(r[1]));
    return renderDashboard();
  }

  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  /* ── 상단 바 ────────────────────────────────────────────────────────────── */
  function barShell(opts) {
    var o = opts || {};
    var left = o.left || '';
    var title = o.title || '';
    var sub = o.sub || '';
    var actions = o.actions || '';
    return left +
      '<div class="topbar__title"><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div>' +
      '<div class="topbar__actions">' + actions + '</div>';
  }

  /* ==========================================================================
   *  대시보드
   * ========================================================================*/
  function renderDashboard() {
    ensureAuth().then(function (ok) {
      if (!ok) return;
      topbar.innerHTML = barShell({
        left: '<a class="topbar__brand" href="index.html"><b>YEGENIE STUDIO</b><small>MOBILE WEDDING INVITATION</small></a>',
        title: '',
        actions:
          '<span class="dash-user" style="font-size:11.5px;color:#8E887E;margin-right:6px">' + esc(S.user.email || '') + '</span>' +
          '<button type="button" class="btn btn--ghost btn--sm" data-act="logout">로그아웃</button>'
      });
      topbar.style.justifyContent = '';
      return loadList().then(paintDashboard);
    }).catch(function () {
      view.innerHTML = '<div class="loading"><p>대시보드를 불러오지 못했어요. 새로고침해 주세요.</p></div>';
    });
  }

  function loadList() {
    if (S.demo) {
      if (!S.list.length) {
        var d = WP.normalizeData(null);
        S.list = [Object.assign({}, WP.DEMO_INVITATION, { data: d })];
        S.demoSlugs = WP.DEMO_SLUGS.slice();
      }
      return Promise.resolve();
    }
    return sb.from('invitations').select('*').eq('user_id', S.user.id).order('created_at', { ascending: false })
      .then(function (res) {
        if (res.error) throw res.error;
        S.list = (res.data || []).map(function (row) {
          return Object.assign({}, row, { _data: WP.normalizeData(row.data) });
        });
      });
  }

  function invTitle(inv) {
    var d = WP.normalizeData(inv._data || inv.data);
    return d.couple.groomName + ' · ' + d.couple.brideName;
  }
  function invDate(inv) {
    var d = WP.normalizeData(inv._data || inv.data);
    return WP.fmtDateKR(d.couple.date, d.couple.hour, d.couple.minute);
  }

  function paintDashboard() {
    var cards = S.list.map(function (inv) {
      var d = inv._data || WP.normalizeData(inv.data);
      var published = inv.status === 'published' && inv.slug;
      return '<article class="inv-card" data-id="' + esc(inv.id) + '">' +
          '<div class="inv-card__thumb">' +
            (d.gallery.cover
              ? '<img src="' + esc(thumbSrc(d.gallery.cover)) + '" alt="">'
              : '<span>INVITATION</span>') +
          '</div>' +
          '<div class="inv-card__body">' +
            '<div class="inv-card__names">' + esc(invTitle(inv)) + '</div>' +
            '<div class="inv-card__date">' + esc(invDate(inv)) + '</div>' +
            '<div class="inv-card__foot">' +
              '<span class="badge ' + (published ? 'badge--on' : 'badge--draft') + '">' +
                (published ? '발행됨' : '작성 중') + '</span>' +
              '<span style="display:flex;gap:6px">' +
                (published ? '<button type="button" class="btn btn--sm" data-act="open-public" data-id="' + esc(inv.id) + '">링크</button>' : '') +
                '<button type="button" class="btn btn--sm" data-act="open-rsvp" data-id="' + esc(inv.id) + '">응답</button>' +
                '<button type="button" class="btn btn--sm btn--dark" data-act="open-editor" data-id="' + esc(inv.id) + '">편집</button>' +
              '</span>' +
            '</div>' +
          '</div>' +
        '</article>';
    }).join('');

    view.innerHTML =
      '<div class="dash">' +
        '<div class="dash__head">' +
          '<div>' +
            '<p class="dash__eyebrow">MY INVITATIONS</p>' +
            '<h2>내 청첩장</h2>' +
            '<p class="dash__sub">청첩장을 고치고, 발행하고, 참석 응답을 확인하세요.</p>' +
          '</div>' +
          '<button type="button" class="btn btn--dark" data-act="new">＋ 새 청첩장 만들기</button>' +
        '</div>' +
        (S.list.length
          ? '<div class="dash__grid">' + cards +
              '<button type="button" class="create-card" data-act="new"><b>＋</b>새 청첩장 만들기</button>' +
            '</div>'
          : '<div class="empty"><h3>아직 청첩장이 없어요</h3><p>하나 만들면 편집기에서 바로 고칠 수 있어요.</p>' +
            '<button type="button" class="btn btn--dark" data-act="new">새 청첩장 만들기</button></div>') +
      '</div>';
  }

  function createInvitation() {
    if (S.demo) {
      var d = WP.normalizeData(null);
      d.couple.groomName = '신랑';
      d.couple.brideName = '신부';
      d.couple.greeting = '';
      d.gallery.cover = '';
      d.gallery.photos = [];
      var fake = {
        id: 'demo-' + (++S.demoSeq), user_id: 'demo-user', slug: null, status: 'draft',
        theme: 'wine', opening: 'tv', closing: 'letter', expires_at: null,
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(), data: d
      };
      S.list.unshift(fake);
      go('#/editor/' + fake.id);
      return;
    }
    var btn = $('[data-act="new"]');
    if (btn) btn.disabled = true;
    var initial = WP.normalizeData(null);
    sb.from('invitations').insert({ user_id: S.user.id, data: initial }).select().single()
      .then(function (res) {
        if (res.error) throw res.error;
        go('#/editor/' + res.data.id);
      })
      .catch(function () {
        if (btn) btn.disabled = false;
        toast('청첩장을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      });
  }

  /* ==========================================================================
   *  편집기
   * ========================================================================*/
  function renderEditor(id) {
    ensureAuth().then(function (ok) {
      if (!ok) return;
      return loadInvitation(id).then(function (inv) {
        if (!inv) {
          view.innerHTML = '<div class="loading"><p>청첩장을 찾을 수 없어요.</p>' +
            '<p style="margin-top:16px"><a class="btn" href="#/dashboard">대시보드로</a></p></div>';
          return;
        }
        paintEditor();
      });
    }).catch(function () {
      view.innerHTML = '<div class="loading"><p>청첩장을 불러오지 못했어요.</p>' +
        '<p style="margin-top:16px"><a class="btn" href="#/dashboard">대시보드로</a></p></div>';
    });
  }

  function loadInvitation(id) {
    if (S.demo) {
      var found = S.list.filter(function (x) { return x.id === id; })[0];
      if (!found) {
        /* 데모: 새로 열어도 편집기·응답 화면을 볼 수 있게 샘플로 대신합니다 */
        var demoRow = Object.assign({}, WP.DEMO_INVITATION, { id: id });
        demoRow.data = WP.normalizeData(null);
        S.list.push(demoRow);
        found = demoRow;
      }
      S.inv = found;
      S.data = WP.normalizeData(found._data || found.data);
      S.demoRsvps = WP.DEMO_RSVPS.slice();
      S.demoGuestbook = WP.DEMO_GUESTBOOK.slice();
      return Promise.resolve(found);
    }
    return sb.from('invitations').select('*').eq('id', id).maybeSingle().then(function (res) {
      if (res.error) throw res.error;
      if (!res.data) return null;
      S.inv = res.data;
      S.data = WP.normalizeData(res.data.data);
      return res.data;
    });
  }

  function sectionsOf(key) {
    return S.data.sections.filter(function (s) { return s.key === key; })[0];
  }
  function sectionOn(key) {
    var s = sectionsOf(key);
    return !!(s && s.enabled);
  }
  function setSection(key, on) {
    var s = sectionsOf(key);
    if (!s || s.fixed) return;
    s.enabled = !!on;
    var bm = (WP.SECTIONS || []).filter(function (m) { return m.key === key; })[0];
    if (bm && bm.block && S.data[bm.block]) S.data[bm.block].enabled = !!on;
    /* 카드 토글과 동기화 */
    if (key === 'rsvp') S.data.rsvp.enabled = !!on;
    if (key === 'guestbook') S.data.guestbook.enabled = !!on;
    if (key === 'accounts') S.data.accounts.enabled = !!on;
    if (key === 'meal') S.data.venue.meal.enabled = !!on;
    if (key === 'intro') S.data.intro.enabled = !!on;
  }

  /* ── 편집기 화면 ───────────────────────────────────────────────────────── */
  function paintEditor() {
    document.title = '청첩장 편집 — YEGENIE STUDIO';
    topbar.innerHTML = barShell({
      left: '<button type="button" class="backbtn" data-act="back" aria-label="대시보드로">←</button>',
      title: '청첩장 편집',
      sub: '청첩장 편집기',
      actions:
        '<span class="save-state" id="saveState">저장됨</span>' +
        '<button type="button" class="btn" data-act="preview">미리보기</button>' +
        '<button type="button" class="btn btn--dark" data-act="publish">발행하기</button>'
    });

    view.innerHTML =
      '<div class="editor" id="editor">' +
        '<div class="stage" id="stage">' +
          '<div class="stage__inner" id="stageInner">' +
            '<div class="phone"><iframe id="previewFrame" title="청첩장 미리보기" src="' + esc(previewUrl()) + '"></iframe></div>' +
          '</div>' +
          '<p class="stage__hint"><b>드래그</b>로 너비 조절 · <b>더블클릭</b>으로 초기화</p>' +
        '</div>' +
        '<div class="splitter" id="splitter" role="separator" aria-orientation="vertical" aria-label="미리보기 너비 조절"></div>' +
        '<div class="panel" id="panel">' +
          '<div class="tabs" id="tabs"></div>' +
          '<div class="panel__body" id="panelBody"></div>' +
        '</div>' +
      '</div>';

    renderTabs();
    renderTab();
    setupSplitter();
    setupPreview();
    bindEditorEvents();
    setSaveState('saved');
  }

  function renderTabs() {
    $('#tabs').innerHTML = WP.TABS.map(function (t) {
      return '<button type="button" class="tab' + (t.key === S.tab ? ' is-on' : '') + '" data-tab="' + t.key + '">' + esc(t.label) + '</button>';
    }).join('');
  }

  function bindEditorEvents() {
    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (!b) return;
      S.tab = b.dataset.tab;
      renderTabs();
      renderTab();
    });

    var body = $('#panelBody');
    body.addEventListener('input', onFieldInput);
    body.addEventListener('change', onFieldInput);
    body.addEventListener('dragstart', onDragStart);
    body.addEventListener('dragend', onDragEnd);
    body.addEventListener('dragover', onDragOver);
    body.addEventListener('dragleave', onDragLeave);
    body.addEventListener('drop', onDrop);
  }

  function onFieldInput(e) {
    var t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.section) {
      setSection(t.dataset.section, !!t.checked);
      if (t.dataset.rerender === '1') renderTab();
      dataChanged();
      return;
    }
    if (t.dataset.toggle) {
      setPath(S.data, t.dataset.toggle, !!t.checked);
      if (t.dataset.rerender === '1') { renderTab(); dataChanged(); }
      else dataChanged();
      return;
    }
    if (t.dataset.path) {
      var v = (t.type === 'checkbox') ? t.checked : t.value;
      setPath(S.data, t.dataset.path, v);
      if (t.dataset.rerender === '1') { renderTab(); }
      else {
        if (t.dataset.counter) updateCounter(t);
        dataChanged();
      }
    }
  }

  function updateCounter(input) {
    var max = +input.getAttribute('maxlength') || 0;
    var counter = input.parentElement && input.parentElement.querySelector('.counter');
    if (counter && max) counter.textContent = input.value.length + ' / ' + max + '자';
  }

  function handleAct(b, e) {
    var act = b.dataset.act;
    var id = b.dataset.id;
    if (act === 'seg') {
      setPath(S.data, b.dataset.seg, b.dataset.value);
      var group = b.closest('.seg');
      if (group) $$('.seg__btn', group).forEach(function (x) { x.classList.toggle('is-on', x === b); });
      if (b.dataset.rerender === '1') renderTab(); else dataChanged();
      return;
    }
    switch (act) {
      case 'back': go('#/dashboard'); break;
      case 'preview': openPreviewModal(); break;
      case 'publish': openPublishModal(); break;
      case 'logout':
        if (S.demo) { location.replace('index.html'); break; }
        sb.auth.signOut().then(function () { location.replace('login.html'); });
        break;
      case 'new': createInvitation(); break;
      case 'open-editor': go('#/editor/' + id); break;
      case 'open-rsvp': go('#/rsvp/' + id); break;
      case 'open-public':
        if (id) {
          var inv = S.list.filter(function (x) { return x.id === id; })[0];
          if (inv && inv.slug) window.open(publicUrl(inv.slug), '_blank', 'noopener');
        } else if (S.inv && S.inv.slug) {
          window.open(publicUrl(S.inv.slug), '_blank', 'noopener');
        } else { toast('아직 발행하지 않았어요.'); }
        break;
      case 'csv': downloadCsv(); break;
      case 'gb-del': deleteGuestbook(id, b); break;
      case 'intro-preview': openIntroPreview(); break;
      case 'opening-preview': openIntroPreview(); break;
      case 'greeting-suggest': suggestGreeting(); break;
      case 'venue-search': openVenueSearch(); break;
      case 'pick-cover': pickPhoto('cover'); break;
      case 'pick-photos': pickPhoto('gallery'); break;
      case 'cover-url': setCoverByUrl(); break;
      case 'photo-del':
        S.data.gallery.photos.splice(+b.dataset.index, 1);
        renderTab(); dataChanged();
        break;
      case 'parent-late': toggleParent(b.dataset.key, 'late'); break;
      case 'parent-hidden': toggleParent(b.dataset.key, 'hidden'); break;
      case 'theme': setThemeValue(b.dataset.value); break;
      case 'opening': setThemeValue2('opening', b.dataset.value); break;
      case 'closing': setThemeValue2('closing', b.dataset.value); break;
      case 'sec-up': moveSection(+b.dataset.index, +b.dataset.index - 1); break;
      case 'sec-down': moveSection(+b.dataset.index, +b.dataset.index + 1); break;
      case 'template': setTemplateValue(b.dataset.value); break;
      case 'opening-effect': setOpeningEffectValue(b.dataset.value); break;
      case 'bgm-track': setBgmTrack(b.dataset.value); break;
      case 'bgm-test': playBgmTest(); break;
      case 'bgm-upload': pickBgmFile(); break;
      case 'bgm-url': setBgmByUrl(); break;
      case 'bgm-clear': clearBgmCustom(); break;
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    if (!S.data && ['seg', 'intro-preview', 'opening-preview', 'greeting-suggest', 'venue-search', 'pick-cover', 'pick-photos',
      'cover-url', 'photo-del', 'parent-late', 'parent-hidden', 'theme', 'opening', 'closing',
      'sec-up', 'sec-down', 'template', 'opening-effect', 'bgm-track',
      'bgm-test', 'bgm-upload', 'bgm-url', 'bgm-clear', 'preview', 'publish'].indexOf(b.dataset.act) >= 0) return;
    handleAct(b, e);
  });

  function toggleParent(key, flag) {
    var p = S.data.parents[key];
    if (!p) return;
    p[flag] = !p[flag];
    renderTab();
    dataChanged();
  }

  function setThemeValue(v) {
    S.data.theme.mode = v;
    renderTab();
    dataChanged();
  }
  function setThemeValue2(field, v) {
    S.data.theme[field] = v;
    renderTab();
    dataChanged();
  }
  function setTemplateValue(v) {
    S.data.theme.template = WP.normTemplate(v);
    S.data.theme.opening = S.data.theme.template;   /* 예전 필드 호환 */
    renderTab();
    dataChanged();
  }
  function setOpeningEffectValue(v) {
    S.data.theme.openingEffect = WP.normOpeningEffect(v);
    renderTab();
    dataChanged();
  }

  /* ── 배경 음악 ─────────────────────────────────────────────────────────── */
  var bgmPreview = null;
  function stopBgmPreview() {
    if (bgmPreview) { try { bgmPreview.pause(); } catch (e) {} }
    bgmPreview = null;
  }
  function playBgmTest() {
    var btn = document.querySelector('[data-act="bgm-test"]');
    if (bgmPreview && !bgmPreview.paused) {
      stopBgmPreview();
      if (btn) btn.textContent = '미리 듣기';
      return;
    }
    stopBgmPreview();
    var src = (S.data.bgm.customDataUrl || S.data.bgm.customUrl ||
      (WP.bgmTrack(S.data.bgm.track).file ? WP.asset(WP.bgmTrack(S.data.bgm.track).file) : ''));
    if (!src) { toast('재생할 음원이 없어요'); return; }
    bgmPreview = new Audio(src);
    window.__bgmPreviewEl = bgmPreview;
    bgmPreview.loop = true;
    bgmPreview.volume = 0.6;
    if (btn) btn.textContent = '정지';
    bgmPreview.play().catch(function () {
      toast('음원을 재생할 수 없어요');
      if (btn) btn.textContent = '미리 듣기';
    });
    bgmPreview.addEventListener('pause', function () { if (btn) btn.textContent = '미리 듣기'; });
  }
  function setBgmTrack(v) {
    S.data.bgm.track = WP.bgmTrack(v).value;
    stopBgmPreview();
    renderTab();
    dataChanged();
    setTimeout(playBgmTest, 60);
  }
  function pickBgmFile() {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.addEventListener('change', function () {
      var f = (input.files || [])[0];
      if (!f) return;
      if (f.size > 12 * 1024 * 1024) { toast('12MB 이하 음원만 올릴 수 있어요'); return; }
      toast('음원을 올리는 중…');
      var done = function (url, name) {
        S.data.bgm.customUrl = url || '';
        S.data.bgm.customDataUrl = '';
        S.data.bgm.customName = name || f.name;
        S.data.bgm.title = f.name.replace(/\.[^.]+$/, '');
        renderTab();
        dataChanged();
        toast('음원을 넣었어요');
      };
      var asDataUrl = function () {
        if (f.size > 3 * 1024 * 1024) {
          toast('3MB가 넘는 파일은 저장할 수 없어요. 음원 주소로 등록해 주세요.');
          return;
        }
        var fr = new FileReader();
        fr.onload = function () {
          S.data.bgm.customDataUrl = String(fr.result || '');
          S.data.bgm.customUrl = '';
          S.data.bgm.customName = f.name;
          S.data.bgm.title = f.name.replace(/\.[^.]+$/, '');
          renderTab();
          dataChanged();
          toast('음원을 넣었어요');
        };
        fr.readAsDataURL(f);
      };
      if (S.demo || !sb) { done(URL.createObjectURL(f), f.name); return; }
      var path = S.user.id + '/' + S.inv.id + '/bgm-' + Date.now() + '-' + f.name.replace(/[^\w.\-]/g, '_');
      sb.storage.from('photos').upload(path, f, { upsert: true, contentType: f.type || 'audio/mpeg' })
        .then(function (res) {
          if (res.error) throw res.error;
          return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
        })
        .then(function (url) { done(url, f.name); })
        .catch(asDataUrl);
    });
    input.click();
  }
  function setBgmByUrl() {
    openModal(
      '<p class="modal__eyebrow">BGM</p>' +
      '<h2>음원 주소 넣기</h2>' +
      '<p class="modal__desc">mp3 파일이 올라가 있는 주소를 붙여 넣어 주세요.</p>' +
      '<div class="modal__body"><input class="input" id="bgmUrl" placeholder="https://…mp3" value="' + esc(S.data.bgm.customUrl || '') + '"></div>' +
      '<div class="modal__foot"><button type="button" class="btn" data-close>취소</button>' +
      '<button type="button" class="btn btn--dark" id="bgmUrlSave">넣기</button></div>',
      {
        onRender: function (root, close) {
          $('#bgmUrlSave', root).addEventListener('click', function () {
            var v = $('#bgmUrl', root).value.trim();
            if (!/^https?:\/\//.test(v)) { toast('주소를 확인해 주세요'); return; }
            S.data.bgm.customUrl = v;
            S.data.bgm.customDataUrl = '';
            S.data.bgm.customName = v.split('/').pop() || '직접 등록한 음원';
            stopBgmPreview();
            close();
            renderTab();
            dataChanged();
            toast('음원 주소를 넣었어요');
          });
        }
      }
    );
  }
  function clearBgmCustom() {
    S.data.bgm.customUrl = '';
    S.data.bgm.customDataUrl = '';
    S.data.bgm.customName = '';
    stopBgmPreview();
    renderTab();
    dataChanged();
  }

  /* ── 섹션 드래그 ───────────────────────────────────────────────────────── */
  var dragIndex = null;
  function onDragStart(e) {
    var item = e.target.closest('.sec-item');
    if (!item) return;
    dragIndex = +item.dataset.index;
    item.classList.add('is-drag');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', String(dragIndex)); } catch (err) {}
    }
  }
  function onDragEnd(e) {
    $$('.sec-item').forEach(function (x) { x.classList.remove('is-drag', 'is-over'); });
    dragIndex = null;
  }
  function onDragOver(e) {
    var item = e.target.closest('.sec-item');
    if (!item) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    $$('.sec-item').forEach(function (x) { if (x !== item) x.classList.remove('is-over'); });
    item.classList.add('is-over');
  }
  function onDragLeave(e) {
    var item = e.target.closest('.sec-item');
    if (item) item.classList.remove('is-over');
  }
  function onDrop(e) {
    var item = e.target.closest('.sec-item');
    if (!item) return;
    e.preventDefault();
    var to = +item.dataset.index;
    var from = dragIndex;
    if (from == null) {
      var dt = e.dataTransfer && e.dataTransfer.getData('text/plain');
      if (dt) from = +dt;
    }
    item.classList.remove('is-over');
    if (from == null || isNaN(from)) return;
    moveSection(from, to);
  }

  function moveSection(from, to) {
    var list = S.data.sections;
    if (to < 0 || to >= list.length || from === to) return;
    var moved = list.splice(from, 1)[0];
    list.splice(to, 0, moved);
    renderTab();
    dataChanged();
  }

  /* ── 데이터 변경 → 자동 저장 + 미리보기 ────────────────────────────────── */
  function dataChanged() {
    scheduleSave();
    schedulePreview();
  }

  function scheduleSave() {
    setSaveState('saving');
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(saveNow, 1500);
  }

  function saveNow() {
    if (!S.data || !S.inv) return;
    if (S.demo) {
      setTimeout(function () {
        S.inv.data = JSON.parse(JSON.stringify(S.data));
        S.inv.theme = S.data.theme.mode;
        S.inv.opening = S.data.theme.template;
        S.inv.closing = S.data.theme.closing;
        setSaveState('saved');
      }, 260);
      return;
    }
    if (S.saving) { scheduleSave(); return; }
    S.saving = true;
    setSaveState('saving');
    var payload = {
      data: S.data,
      theme: S.data.theme.mode,
      opening: S.data.theme.template,
      closing: S.data.theme.closing
    };
    sb.from('invitations').update(payload).eq('id', S.inv.id).then(function (res) {
      S.saving = false;
      if (res.error) {
        setSaveState('error');
        toast('저장하지 못했어요. 연결을 확인해 주세요.');
        return;
      }
      setSaveState('saved');
    }).catch(function () {
      S.saving = false;
      setSaveState('error');
    });
  }

  function schedulePreview() {
    clearTimeout(S.previewTimer);
    S.previewTimer = setTimeout(pushPreview, 120);
  }
  function pushPreview() {
    var frame = document.getElementById('previewFrame');
    if (!frame || !frame.contentWindow) return;
    var cfg = WP.dataToConfig(S.data, { preview: true, url: publicUrl(S.inv.slug) });
    try { frame.contentWindow.postMessage({ type: 'wedding-config', config: cfg, data: S.data }, '*'); } catch (e) {}
  }

  function setupPreview() {
    var frame = document.getElementById('previewFrame');
    if (!frame) return;
    var push = function () { pushPreview(); };
    frame.addEventListener('load', function () { setTimeout(push, 60); });
    /* w.html 이 먼저 신호를 보내면 바로 반영 */
    window.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'wedding-ready') push();
    });
  }

  /* ── 미리보기 너비 조절 ───────────────────────────────────────────────── */
  function setupSplitter() {
    var editor = $('#editor');
    var splitter = $('#splitter');
    var stage = $('#stage');
    if (!editor || !splitter) return;

    var saved = null;
    try { saved = sessionStorage.getItem('wp.editor.split'); } catch (e) {}
    if (saved) editor.style.setProperty('--split', saved + '%');

    function applySplit(pct) {
      var p = Math.min(52, Math.max(22, pct));
      editor.style.setProperty('--split', p + '%');
      try { sessionStorage.setItem('wp.editor.split', String(p.toFixed(2))); } catch (e) {}
      scaleStage();
    }

    splitter.addEventListener('mousedown', function (e) {
      e.preventDefault();
      var rect = editor.getBoundingClientRect();
      function move(ev) {
        applySplit(((ev.clientX - rect.left) / rect.width) * 100);
      }
      function up() {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        document.body.style.userSelect = '';
      }
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
    });

    splitter.addEventListener('dblclick', function () {
      editor.style.setProperty('--split', '32%');
      try { sessionStorage.removeItem('wp.editor.split'); } catch (e) {}
      scaleStage();
    });

    window.addEventListener('resize', scaleStage);
    setTimeout(scaleStage, 30);

    function scaleStage() {
      if (!stage) return;
      var inner = $('#stageInner');
      if (!inner) return;
      var w = stage.clientWidth - 44;
      var h = stage.clientHeight - 58;
      var k = Math.min(1, w / 390, h / 844);
      k = Math.max(0.3, k);
      /* transform 대신 zoom — iframe을 transform으로 축소하면 테마를 바꿀 때
         다시 그려지지 않는(빈 화면) 브라우저 문제가 있어 zoom을 씁니다. */
      if (window.CSS && CSS.supports && CSS.supports('zoom', '0.9')) {
        inner.style.zoom = k.toFixed(4);
        inner.style.transform = '';
      } else {
        inner.style.transform = 'scale(' + k.toFixed(4) + ')';
        inner.style.transformOrigin = 'center center';
      }
    }
  }
  window.addEventListener('hashchange', function () {
    clearTimeout(S.saveTimer);
    clearTimeout(S.previewTimer);
    route();
    window.scrollTo(0, 0);
  });

  /* ==========================================================================
   *  탭별 화면
   * ========================================================================*/
  function fieldWrap(label, inner, desc) {
    return '<label class="f"><span class="f__label">' + esc(label) + '</span>' + inner +
      (desc ? '<span class="f__desc">' + esc(desc) + '</span>' : '') + '</label>';
  }
  function textF(label, path, opts) {
    var o = opts || {};
    var v = getPath(S.data, path);
    return '<label class="f"><span class="f__label">' + esc(label) + '</span>' +
      '<input class="input" type="' + (o.type || 'text') + '" data-path="' + path + '"' +
        (o.max ? ' maxlength="' + o.max + '"' : '') +
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') +
        (o.inputmode ? ' inputmode="' + o.inputmode + '"' : '') +
        ' value="' + esc(v == null ? '' : v) + '">' +
      (o.desc ? '<span class="f__desc">' + esc(o.desc) + '</span>' : '') +
      '</label>';
  }
  function areaF(label, path, opts) {
    var o = opts || {};
    var v = getPath(S.data, path);
    return '<label class="f"><span class="f__label">' + esc(label) + '</span>' +
      '<textarea class="textarea' + (o.small ? ' textarea--sm' : '') + '" data-path="' + path + '"' +
        (o.max ? ' maxlength="' + o.max + '" data-counter="1"' : '') +
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(v == null ? '' : v) + '</textarea>' +
      (o.max ? '<span class="counter">' + String(v || '').length + ' / ' + o.max + '자</span>' : '') +
      (o.desc ? '<span class="f__desc">' + esc(o.desc) + '</span>' : '') +
      '</label>';
  }
  function segF(label, path, options, desc) {
    var cur = getPath(S.data, path);
    return '<div class="f"><span class="f__label">' + esc(label) + '</span>' +
      '<div class="seg">' + options.map(function (op) {
        return '<button type="button" class="seg__btn' + (op.value === cur ? ' is-on' : '') +
          '" data-act="seg" data-seg="' + path + '" data-value="' + esc(op.value) + '">' + esc(op.label) + '</button>';
      }).join('') + '</div>' +
      (desc ? '<span class="f__desc">' + esc(desc) + '</span>' : '') + '</div>';
  }
  function switchHTML(path, on, opts) {
    var o = opts || {};
    return '<label class="switch"><input type="checkbox" data-toggle="' + path + '"' +
      (on ? ' checked' : '') +
      (o.section ? ' data-section="' + o.section + '"' : '') +
      (o.rerender ? ' data-rerender="1"' : '') + '><span class="switch__track"></span></label>';
  }
  function card(title, toggleHTML, desc, bodyHTML, cls) {
    return '<section class="card' + (cls ? ' ' + cls : '') + '">' +
      '<div class="card__head"><h3>' + title + '</h3>' + (toggleHTML || '') + '</div>' +
      (desc ? '<p class="card__desc">' + desc + '</p>' : '') +
      (bodyHTML ? '<div class="card__body">' + bodyHTML + '</div>' : '') +
      '</section>';
  }

  function renderTab() {
    var body = $('#panelBody');
    if (!body) return;
    var html = '';
    switch (S.tab) {
      case 'intro': html = tabIntro(); break;
      case 'main': html = tabMain(); break;
      case 'greeting': html = tabGreeting(); break;
      case 'calendar': html = tabCalendar(); break;
      case 'gallery': html = tabGallery(); break;
      case 'venue': html = tabVenue(); break;
      case 'contacts': html = tabContacts(); break;
      case 'rsvp': html = tabRsvp(); break;
      case 'guestbook': html = tabGuestbook(); break;
      case 'accounts': html = tabAccounts(); break;
      case 'theme': html = tabTheme(); break;
      case 'sections': html = tabSections(); break;
      default: html = tabMain();
    }
    body.innerHTML = html;
    body.scrollTop = 0;
    var panel = document.getElementById('panel');
    if (panel) panel.scrollTop = 0;
  }

  /* ── 오프닝 (열리는 화면) ───────────────────────────────────────────────── */
  function tabIntro() {
    var on = sectionOn('intro');
    var cur = S.data.theme.openingEffect || 'veil';
    var opts = WP.OPENING_EFFECTS.map(function (e) {
      return '<button type="button" class="oe-opt' + (cur === e.value ? ' is-on' : '') +
        '" data-act="opening-effect" data-value="' + e.value + '">' +
        '<span class="oe-opt__name">' + esc(e.label) + '</span>' +
        '<small>' + esc(e.desc) + '</small></button>';
    }).join('');
    return card('오프닝 — 열리는 화면',
      switchHTML('intro.enabled', on, { section: 'intro', rerender: true }),
      '청첩장을 열 때 처음 나타나는 연출입니다. 실제 하객에게는 한 번만 보입니다.',
      '<div class="oe-grid">' + opts + '</div>' +
      '<div style="margin-top:16px">' +
        areaF('오프닝 문구', 'intro.text', { small: true, max: 120, ph: '비우면 두 사람의 이름이 나타납니다.' }) +
      '</div>' +
      '<button type="button" class="btn btn--block" data-act="opening-preview" style="margin-top:14px">오프닝 미리보기</button>'
    ) +
    card('안내', '', '', '<p class="f__desc" style="margin:0">‘템플릿’ 탭에서 고른 표지·하단 디자인이 먼저 보이고, 그 위로 이 오프닝이 한 번 열립니다.</p>');
  }

  /* ── 메인 ───────────────────────────────────────────────────────────────── */
  function tabMain() {
    var c = S.data.couple;
    var hours = '';
    for (var h = 0; h < 24; h++) {
      var hv = pad(h);
      hours += '<option value="' + hv + '"' + (String(c.hour) === hv ? ' selected' : '') + '>' + hv + '시</option>';
    }
    var minutes = '';
    for (var m = 0; m < 60; m += 10) {
      var mv = pad(m);
      minutes += '<option value="' + mv + '"' + (String(c.minute) === mv ? ' selected' : '') + '>' + mv + '분</option>';
    }

    var nameCard = card('메인 — 이름', '', '',
      '<div class="grid2">' +
        textF('신랑 이름 (한글)', 'couple.groomName') +
        textF('신부 이름 (한글)', 'couple.brideName') +
        textF('신랑 이름 (영문)', 'couple.groomNameEn') +
        textF('신부 이름 (영문)', 'couple.brideNameEn') +
      '</div>' +
      '<div class="card__sub">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px">' +
          '<div><span class="f__label" style="margin:0">성·이름 직접 지정</span>' +
          '<span class="f__desc">보통은 성으로 받아 씁니다. 이름 전체를 그대로 쓰고 싶을 때만 켜 주세요.</span></div>' +
          switchHTML('couple.customNames', c.customNames) +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px">' +
          '<div><span class="f__label" style="margin:0">별명(세례명 등)</span>' +
          '<span class="f__desc">이름 옆에 작은 글씨로 함께 표시됩니다.</span></div>' +
          switchHTML('couple.nicknames', c.nicknames, { rerender: true }) +
        '</div>' +
        (c.nicknames
          ? '<div class="grid2" style="margin-top:12px">' + textF('신랑 별명', 'couple.groomNick') + textF('신부 별명', 'couple.brideNick') + '</div>'
          : '') +
        '<div style="margin-top:16px">' +
          segF('메인 이름 순서', 'couple.order', [{ value: 'groom', label: '신랑 먼저' }, { value: 'bride', label: '신부 먼저' }],
            '메인 화면에서 두 이름이 놓이는 순서입니다.') +
        '</div>' +
        '<div class="grid2" style="margin-top:16px">' +
          textF('신랑 연락처', 'couple.groomPhone', { inputmode: 'tel', ph: '010-0000-0000' }) +
          textF('신부 연락처', 'couple.bridePhone', { inputmode: 'tel', ph: '010-0000-0000' }) +
        '</div>' +
        '<p class="f__desc" style="margin-top:8px">부모님 연락처는 <b>연락처</b> 탭에서 입력합니다.</p>' +
      '</div>'
    );

    var dateCard = card('예식 일시', '', '',
      '<div class="grid3">' +
        '<label class="f"><span class="f__label">예식 일자</span>' +
          '<input class="input" type="date" data-path="couple.date" value="' + esc(c.date) + '"></label>' +
        '<label class="f"><span class="f__label">시</span>' +
          '<select class="select" data-path="couple.hour">' + hours + '</select></label>' +
        '<label class="f"><span class="f__label">분</span>' +
          '<select class="select" data-path="couple.minute">' + minutes + '</select></label>' +
      '</div>' +
      '<p class="f__desc" style="margin-top:8px">' + esc(WP.fmtDateKR(c.date, c.hour, c.minute)) + '</p>'
    );

    var parentRows = [
      ['groomFather', '신랑 아버지'], ['groomMother', '신랑 어머니'],
      ['brideFather', '신부 아버지'], ['brideMother', '신부 어머니']
    ].map(function (row) {
      var key = row[0], label = row[1];
      var p = S.data.parents[key];
      return '<div class="f"><span class="f__label">' + esc(label) + '</span>' +
        '<div class="inline">' +
          '<input class="input" data-path="parents.' + key + '.name" value="' + esc(p.name) + '" placeholder="성함">' +
          '<input class="input" data-path="parents.' + key + '.phone" value="' + esc(p.phone) + '" placeholder="연락처(선택)" inputmode="tel">' +
          '<button type="button" class="tinybtn tinybtn--late' + (p.late ? ' is-on' : '') + '" data-act="parent-late" data-key="' + key + '" title="고인 표시">故</button>' +
          '<button type="button" class="tinybtn tinybtn--hidden' + (p.hidden ? ' is-on' : '') + '" data-act="parent-hidden" data-key="' + key + '" title="청첩장에 표시하지 않음">비공개</button>' +
        '</div></div>';
    }).join('');

    var parentCard = card('혼주', '', '',
      '<div class="stack">' + parentRows + '</div>' +
      '<p class="f__desc" style="margin-top:12px">‘故’는 고인 표시, ‘비공개’는 청첩장에 이름을 올리지 않습니다.</p>'
    );

    var childCard = card('자녀 표기', '', '',
      '<div class="grid2">' +
        textF('신랑 표기', 'children.groom', { ph: '장남' }) +
        textF('신부 표기', 'children.bride', { ph: '장녀' }) +
      '</div>' +
      '<p class="f__desc" style="margin-top:8px">이름 앞에 붙는 표기입니다. 비우면 표시하지 않습니다.</p>'
    );

    var styleCard = card('이름 표기', '', '',
      segF('청첩장에 쓰는 이름', 'couple.nameStyle',
        [{ value: 'given', label: '이름만' }, { value: 'full', label: '성+이름' }],
        '초대 문구 안에서 이름을 어떻게 쓸지 정합니다.')
    );

    return nameCard + dateCard + parentCard + childCard + styleCard;
  }

  /* ── 초대 문구 ─────────────────────────────────────────────────────────── */
  function tabGreeting() {
    return card('초대 문구', '', '하객에게 처음 전하는 인사입니다. 600자까지 쓸 수 있어요.',
      areaF('인사말', 'couple.greeting', { max: 600, ph: '두 사람의 이야기를 적어 주세요.' }) +
      '<button type="button" class="btn btn--block" data-act="greeting-suggest" style="margin-top:12px">문구 추천</button>'
    ) +
    card('미리보기 안내', '', '',
      '<p class="f__desc" style="margin:0">왼쪽 폰 화면이나 상단 <b>미리보기</b>에서 바로 확인할 수 있어요. 입력하면 1.5초 뒤 자동 저장됩니다.</p>'
    );
  }

  /* ── 달력 ───────────────────────────────────────────────────────────────── */
  function tabCalendar() {
    var c = S.data.couple;
    return card('달력', '', '예식 날짜가 표시되는 달력의 요일·월 표기입니다.',
      segF('달력 표기', 'couple.calendar', [{ value: 'en', label: '영문' }, { value: 'kr', label: '한글' }],
        '영문은 MAY 2027 · 한글은 2027년 5월로 표시됩니다.')
    ) +
    card('D-Day 카운트다운', '', '',
      '<p class="f__desc" style="margin:0">예식일까지 남은 날을 세어 보여 줍니다. 표시 여부는 <b>항목 구성</b>에서 정합니다.</p>'
    ) +
    card('예식 일시', '', '',
      '<p style="margin:0;font-size:13px;color:#4A4640">' + esc(WP.fmtDateKR(c.date, c.hour, c.minute)) + '</p>' +
      '<p class="f__desc" style="margin-top:8px">날짜와 시간은 <b>메인</b> 탭에서 바꿀 수 있어요.</p>'
    );
  }

  /* ── 갤러리 ─────────────────────────────────────────────────────────────── */
  function tabGallery() {
    var g = S.data.gallery;
    var cover = g.cover
      ? '<img src="' + esc(thumbSrc(g.cover)) + '" alt="">'
      : '<span style="font-size:10.5px;color:#A9A399">사진 없음</span>';

    var photos = g.photos.map(function (src, i) {
      return '<div class="photo"><img src="' + esc(thumbSrc(src)) + '" alt="">' +
        '<button type="button" class="photo__del" data-act="photo-del" data-index="' + i + '" aria-label="사진 삭제">✕</button></div>';
    }).join('');

    return card('메인 사진', '', '권장 비율 1:1.15 — 커버와 클로징에 쓰입니다.',
      '<div class="photo-grid">' +
        '<div class="photo photo--cover">' + cover + '</div>' +
      '</div>' +
      '<div class="inline" style="margin-top:12px">' +
        '<button type="button" class="btn btn--sm" data-act="pick-cover">업로드</button>' +
        '<button type="button" class="btn btn--sm" data-act="cover-url">주소로 넣기</button>' +
      '</div>'
    ) +
    card('갤러리 <small>' + g.photos.length + ' / 40장</small>', '', '권장 비율 3:4 — 순서대로 노출됩니다.',
      '<div class="photo-grid">' + photos +
        (g.photos.length < 40 ? '<button type="button" class="photo-add" data-act="pick-photos"><b>＋</b>사진 추가</button>' : '') +
      '</div>'
    ) +
    card('사진 설정', '', '',
      '<label class="check"><input type="checkbox" data-toggle="gallery.ratioFix"' + (g.ratioFix ? ' checked' : '') + '>' +
        '<span>무늬 깨짐 수동 보정<br><span class="f__desc" style="margin-top:2px">무늬가 뭉개진 사진이 있을 때만 켜 주세요.</span></span></label>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px">' +
        '<div><span class="f__label" style="margin:0">사진 확대 허용</span>' +
        '<span class="f__desc">하객이 사진을 눌러 크게 볼 수 있습니다.</span></div>' +
        switchHTML('gallery.zoom', g.zoom) +
      '</div>'
    );
  }

  function pickPhoto(kind) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = (kind === 'gallery');
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      if (kind === 'gallery') files = files.slice(0, 40 - S.data.gallery.photos.length);
      uploadFiles(files, kind);
    });
    input.click();
  }

  function uploadFiles(files, kind) {
    if (!files.length) return;
    toast(files.length + '장 올리는 중…');

    var finish = function (urls) {
      if (kind === 'cover') {
        if (urls[0]) S.data.gallery.cover = urls[0];
      } else {
        urls.forEach(function (u) { if (S.data.gallery.photos.length < 40) S.data.gallery.photos.push(u); });
      }
      renderTab();
      dataChanged();
      toast('사진을 넣었어요');
    };

    if (S.demo || !sb) {
      finish(files.map(function (f) { return URL.createObjectURL(f); }));
      return;
    }

    Promise.all(files.map(function (f) {
      var path = S.user.id + '/' + S.inv.id + '/' + Date.now() + '-' + f.name.replace(/[^\w.\-]/g, '_');
      return sb.storage.from('photos').upload(path, f, { upsert: false }).then(function (res) {
        if (res.error) throw res.error;
        return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
      });
    })).then(finish).catch(function () {
      toast('사진을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    });
  }

  function setCoverByUrl() {
    openModal(
      '<p class="modal__eyebrow">COVER</p>' +
      '<h2>메인 사진 주소</h2>' +
      '<p class="modal__desc">사진이 올라가 있는 주소를 붙여 넣어 주세요.</p>' +
      '<div class="modal__body"><input class="input" id="coverUrl" placeholder="https://…" value="' + esc(/^https?:/.test(S.data.gallery.cover) ? S.data.gallery.cover : '') + '"></div>' +
      '<div class="modal__foot"><button type="button" class="btn" data-close>취소</button>' +
      '<button type="button" class="btn btn--dark" id="coverSave">넣기</button></div>',
      {
        onRender: function (root, close) {
          $('#coverSave', root).addEventListener('click', function () {
            var v = $('#coverUrl', root).value.trim();
            if (!/^https?:\/\//.test(v)) { toast('주소를 확인해 주세요'); return; }
            S.data.gallery.cover = v;
            close();
            renderTab();
            dataChanged();
          });
        }
      }
    );
  }

  /* ── 예식 안내 ─────────────────────────────────────────────────────────── */
  function tabVenue() {
    var v = S.data.venue;
    return card('예식장 정보', '', '',
      '<div class="radios" style="margin-bottom:14px">' +
        '<label><input type="radio" name="country" data-path="venue.country" value="domestic"' + (v.country === 'domestic' ? ' checked' : '') + '>국내</label>' +
        '<label><input type="radio" name="country" data-path="venue.country" value="overseas"' + (v.country === 'overseas' ? ' checked' : '') + '>해외</label>' +
      '</div>' +
      '<div class="grid2">' +
        '<label class="f"><span class="f__label">예식장명</span>' +
          '<div class="inline"><input class="input" data-path="venue.name" value="' + esc(v.name) + '" placeholder="예식장 이름">' +
          '<button type="button" class="btn btn--sm" data-act="venue-search" style="flex:0 0 auto">검색</button></div>' +
          '<span class="f__desc">검색하면 주소가 함께 채워집니다.</span></label>' +
        textF('상세 (층/홀)', 'venue.hall', { ph: '3층 그레이스홀' }) +
      '</div>' +
      '<div style="margin-top:14px">' + textF('주소', 'venue.address', { ph: '도로명 주소' }) + '</div>'
    ) +
    card('지도 표시', '', '오시는 길 지도를 어느 폭으로 보여 줄지 정합니다.',
      segF('지도 폭', 'venue.mapWidth',
        [{ value: 'default', label: '기본' }, { value: 'wide', label: '조금 넓게' }, { value: 'wider', label: '넓게' }])
    ) +
    card('추가 안내사항', '', '주차·셔틀·층 안내처럼 자유롭게 적어 주세요.',
      areaF('안내 문구', 'venue.extra', { small: true, max: 200, ph: '주차장 입구는 건물 후문 쪽에 있습니다.' })
    ) +
    card('식사 / 피로연 안내',
      switchHTML('venue.meal.enabled', sectionOn('meal'), { section: 'meal' }),
      '켜면 예식 안내에 식사 카드가 함께 보입니다.',
      (sectionOn('meal')
        ? '<div class="grid2">' + textF('카드 제목', 'venue.meal.title', { ph: '식사 안내' }) + '</div>' +
          '<div style="margin-top:12px">' + areaF('안내 문구', 'venue.meal.text', { small: true, max: 160 }) + '</div>'
        : '')
    );
  }

  function openVenueSearch() {
    var presets = [
      { name: '더 채플 서울', address: '서울특별시 강남구 언주로 508' },
      { name: '아모리스 웨딩홀', address: '서울특별시 서초구 강남대로 373' },
      { name: '라움 아트센터', address: '서울특별시 강남구 도산대로 327' },
      { name: '빌라 드 베일리', address: '서울특별시 강남구 선릉로 201' },
      { name: '그랜드 하얏트 서울', address: '서울특별시 용산구 소월로 322' }
    ];
    openModal(
      '<p class="modal__eyebrow">VENUE</p>' +
      '<h2>예식장 검색</h2>' +
      '<p class="modal__desc">예식장을 고르면 이름과 주소가 채워집니다. 없으면 직접 입력해 주세요.</p>' +
      '<div class="modal__body"><input class="input" id="venueQuery" placeholder="예식장 이름 검색"></div>' +
      '<div id="venueList" style="margin-top:12px"></div>' +
      '<div class="modal__foot"><button type="button" class="btn" data-close>닫기</button></div>',
      {
        onRender: function (root, close) {
          var listEl = $('#venueList', root);
          function paint(q) {
            var items = presets.filter(function (p) { return !q || p.name.indexOf(q) >= 0 || p.address.indexOf(q) >= 0; });
            listEl.innerHTML = items.length
              ? items.map(function (p) {
                  return '<button type="button" class="sec-item" data-pick="' + esc(p.name) + '|' + esc(p.address) + '" style="width:100%;text-align:left;margin-bottom:6px">' +
                    '<span class="sec-item__name"><b style="font-weight:500">' + esc(p.name) + '</b><br>' +
                    '<span style="font-size:11px;color:#8E887E">' + esc(p.address) + '</span></span></button>';
                }).join('')
              : '<p class="muted">검색 결과가 없어요. 주소를 직접 입력해 주세요.</p>';
          }
          paint('');
          $('#venueQuery', root).addEventListener('input', function (e) { paint(e.target.value.trim()); });
          listEl.addEventListener('click', function (e) {
            var b = e.target.closest('[data-pick]');
            if (!b) return;
            var parts = b.dataset.pick.split('|');
            S.data.venue.name = parts[0];
            S.data.venue.address = parts[1];
            close();
            renderTab();
            dataChanged();
            toast('예식장 정보를 넣었어요');
          });
        }
      }
    );
  }

  /* ── 연락처 ─────────────────────────────────────────────────────────────── */
  function tabContacts() {
    var c = S.data.couple;
    var rows = [
      ['groomFather', '신랑 아버지'], ['groomMother', '신랑 어머니'],
      ['brideFather', '신부 아버지'], ['brideMother', '신부 어머니']
    ].map(function (r) {
      return textF(r[1] + ' 연락처', 'parents.' + r[0] + '.phone', { inputmode: 'tel', ph: '010-0000-0000' });
    }).join('');

    return card('연락처 표시', switchHTML('', sectionOn('contacts'), { section: 'contacts', rerender: true }),
      '초대 문구의 ‘축하 연락하기’ 버튼과 연락처 목록을 보여 줍니다.',
      '<p class="f__desc" style="margin:0">비워 둔 연락처는 목록에 나오지 않습니다.</p>'
    ) +
    card('신랑 · 신부', '', '',
      '<div class="grid2">' +
        textF('신랑 연락처', 'couple.groomPhone', { inputmode: 'tel', ph: '010-0000-0000' }) +
        textF('신부 연락처', 'couple.bridePhone', { inputmode: 'tel', ph: '010-0000-0000' }) +
      '</div>'
    ) +
    card('혼주 연락처', '', '', '<div class="stack">' + rows + '</div>');
  }

  /* ── RSVP ───────────────────────────────────────────────────────────────── */
  function tabRsvp() {
    var r = S.data.rsvp;
    return card('결혼식 참석 여부',
      switchHTML('rsvp.enabled', sectionOn('rsvp'), { section: 'rsvp', rerender: true }),
      '하객에게 참석 여부와 동행 인원을 받습니다.',
      '<div class="radios" style="margin-bottom:14px">' +
        '<label><input type="radio" name="rsvpQ" data-path="rsvp.question" value="attend"' + (r.question === 'attend' ? ' checked' : '') + '>결혼식 참석 여부</label>' +
        '<label><input type="radio" name="rsvpQ" data-path="rsvp.question" value="bus"' + (r.question === 'bus' ? ' checked' : '') + '>버스 탑승 여부</label>' +
      '</div>' +
      areaF('안내 문구', 'rsvp.note', { small: true, max: 160 }) +
      '<div style="margin-top:12px">' + textF('전달 기한', 'rsvp.deadline', { ph: '5월 1일까지 알려 주세요.' }) + '</div>'
    ) +
    card('하객 화면', '', '실제 하객에게 보이는 참석 여부 화면입니다.',
      '<div style="border:1px solid #E9E6E0;border-radius:10px;padding:16px;background:#FCFBF9">' +
        '<p class="f__label">성함</p><input class="input" placeholder="성함" disabled>' +
        '<p class="f__label" style="margin-top:14px">구분</p>' +
        '<div class="seg"><button type="button" class="seg__btn is-on" disabled>신랑측</button><button type="button" class="seg__btn" disabled>신부측</button></div>' +
        '<p class="f__label" style="margin-top:14px">참석 여부</p>' +
        '<div class="seg"><button type="button" class="seg__btn is-on" disabled>참석</button><button type="button" class="seg__btn" disabled>미정</button><button type="button" class="seg__btn" disabled>불참</button></div>' +
        '<p class="f__label" style="margin-top:14px">동행 인원 (본인 포함)</p>' +
        '<div class="inline"><button type="button" class="tinybtn" disabled>−</button><input class="input" value="1" disabled style="text-align:center"><button type="button" class="tinybtn" disabled>＋</button></div>' +
        '<p class="f__label" style="margin-top:14px">식사 여부</p>' +
        '<div class="seg"><button type="button" class="seg__btn is-on" disabled>식사 가능</button><button type="button" class="seg__btn" disabled>식사 불가</button><button type="button" class="seg__btn" disabled>미정</button></div>' +
        '<button type="button" class="btn btn--block btn--dark" disabled style="margin-top:16px">응답 보내기</button>' +
      '</div>'
    );
  }

  /* ── 방명록 ─────────────────────────────────────────────────────────────── */
  function tabGuestbook() {
    return card('방명록',
      switchHTML('guestbook.enabled', sectionOn('guestbook'), { section: 'guestbook', rerender: true }),
      '하객이 짧은 축하 메시지를 남깁니다. 응답은 RSVP 대시보드에서 볼 수 있어요.',
      areaF('안내 문구', 'guestbook.note', { small: true, max: 120 }) +
      '<div style="border:1px solid #E9E6E0;border-radius:10px;padding:16px;background:#FCFBF9;margin-top:14px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between"><span class="f__label" style="margin:0">방명록</span>' +
        '<button type="button" class="btn btn--sm" disabled>남기기</button></div>' +
        '<p class="muted" style="margin:12px 0 0">' + esc(S.data.guestbook.note || '첫 번째 메시지를 남겨주세요.') + '</p>' +
      '</div>'
    );
  }

  /* ── 마음 전하기 ────────────────────────────────────────────────────────── */
  function tabAccounts() {
    var a = S.data.accounts;
    var rows = a.list.map(function (acc, i) {
      return '<div class="acct-row">' +
        '<div><span class="acct-row__label">' + esc(acc.label) + '</span>' +
          '<input class="input" data-path="accounts.list.' + i + '.bank" value="' + esc(acc.bank) + '" placeholder="은행"></div>' +
        '<input class="input" data-path="accounts.list.' + i + '.holder" value="' + esc(acc.holder) + '" placeholder="예금주">' +
        '<input class="input" data-path="accounts.list.' + i + '.number" value="' + esc(acc.number) + '" placeholder="계좌번호" inputmode="numeric">' +
      '</div>';
    }).join('');

    return card('마음 전하실 곳',
      switchHTML('accounts.enabled', sectionOn('accounts'), { section: 'accounts', rerender: true }),
      '신랑·신부와 양가 부모님 계좌를 각각 남길 수 있습니다. 비워 둔 줄은 표시하지 않습니다.',
      (sectionOn('accounts') ? rows : '') +
      (sectionOn('accounts') ? '<div style="margin-top:14px">' + areaF('안내 문구', 'accounts.note', { small: true, max: 200 }) + '</div>' : '')
    );
  }

  /* ── 템플릿 · 테마 ─────────────────────────────────────────────────────── */
  function templateCard() {
    var t = S.data.theme;
    var list = WP.TEMPLATES.map(function (o) {
      return '<button type="button" class="tpl-opt' + (t.template === o.value ? ' is-on' : '') +
        '" data-act="template" data-value="' + o.value + '">' +
        '<span class="tpl-opt__view tpl-opt__view--' + o.value + '"><i></i><b></b><em></em></span>' +
        '<span class="tpl-opt__cap">' + esc(o.label) + '<small>' + esc(o.desc) + '</small></span></button>';
    }).join('');
    return card('템플릿', '', '표지부터 마지막 인사까지 한 벌로 바뀝니다. 상단과 하단이 같은 무드로 이어집니다.',
      '<div class="tpl-grid">' + list + '</div>');
  }

  function bgmCard() {
    var b = S.data.bgm;
    var custom = !!(b.customUrl || b.customDataUrl);
    var tracks = WP.BGM_TRACKS.map(function (t) {
      return '<button type="button" class="bgm-opt' + (b.track === t.value ? ' is-on' : '') +
        '" data-act="bgm-track" data-value="' + t.value + '">' +
        '<span class="bgm-opt__name">' + esc(t.label) + '</span>' +
        '<small>' + esc(t.desc) + '</small></button>';
    }).join('');
    return card('배경 음악',
      switchHTML('bgm.autoplay', b.autoplay !== false, { rerender: true }),
      '내장 음원 4곡 중에 고르거나, 직접 음원 파일·주소를 등록할 수 있습니다.',
      '<div class="bgm-grid">' + tracks + '</div>' +
      '<div class="bgm-actions">' +
        '<button type="button" class="btn btn--sm" data-act="bgm-test">미리 듣기</button>' +
        '<button type="button" class="btn btn--sm" data-act="bgm-upload">음원 파일 올리기</button>' +
        '<button type="button" class="btn btn--sm" data-act="bgm-url">음원 주소 넣기</button>' +
      '</div>' +
      (custom
        ? '<div class="bgm-custom"><span><b>직접 등록한 음원</b>' + esc(b.customName || b.customUrl) + '</span>' +
          '<button type="button" class="tinybtn" data-act="bgm-clear">빼기</button></div>'
        : '') +
      '<div style="margin-top:14px">' +
        textF('곡 제목', 'bgm.title', { ph: '비우면 음원 이름으로 표시됩니다.', desc: '청첩장 플레이어 옆에 표시됩니다.' }) +
      '</div>'
    );
  }

  function tabTheme() {
    var t = S.data.theme;
    var themes = WP.THEMES.map(function (th) {
      return '<button type="button" class="theme-opt' + (t.mode === th.value ? ' is-on' : '') + '" data-act="theme" data-value="' + th.value + '">' +
        '<span class="theme-opt__sw" style="display:block;background:' + th.color + ';border-bottom:1px solid #EFEDE8"></span>' +
        '<span class="theme-opt__cap" style="color:#1C1B19">' + esc(th.label) +
        '<small>' + esc(th.desc) + '</small></span></button>';
    }).join('');

    var parts = WP.SKETCH_PARTS.map(function (p2) {
      var on = S.data.sketch[p2.key] !== false;
      return '<label class="check check--inline"><input type="checkbox" data-path="sketch.' + p2.key + '"' +
        (on ? ' checked' : '') + ' data-rerender="1"><span>' + esc(p2.label) + '</span></label>';
    }).join('');

    var closings = WP.CLOSINGS.map(function (c) {
      return '<button type="button" class="pill' + (t.closing === c.value ? ' is-on' : '') + '" data-act="closing" data-value="' + c.value + '">' + esc(c.label) + '</button>';
    }).join('');

    var sketchOn = S.data.sketch.enabled !== false;

    return templateCard() +
    card('테마', '', '청첩장 전체의 종이 색과 글자 색입니다. 템플릿 위에 색만 바뀝니다.',
      '<div class="theme-grid">' + themes + '</div>'
    ) +
    card('스케치 아이콘',
      switchHTML('sketch.enabled', sketchOn, { rerender: true }),
      '판화 느낌의 일러스트(꽃가지·비둘기·반지·리본)를 켜고 끕니다.',
      sketchOn ? '<div class="sketch-parts">' + parts + '</div>' : ''
    ) +
    card('클로징', '', '마지막 인사 화면입니다.',
      '<div class="pill-grid">' + closings + '</div>'
    ) +
    bgmCard();
  }

  /* ── 항목 구성 ──────────────────────────────────────────────────────────── */
  function tabSections() {
    var rows = S.data.sections.map(function (s, i) {
      return '<div class="sec-item' + (s.enabled ? '' : ' is-off') + '" data-index="' + i + '" draggable="true">' +
        '<span class="sec-item__handle" aria-hidden="true">⋮⋮</span>' +
        '<span class="sec-item__name">' + esc(s.label) + '</span>' +
        (s.fixed
          ? '<span class="sec-item__fixed">필수</span>'
          : switchHTML('', s.enabled, { section: s.key, rerender: true })) +
        '<span class="sec-item__moves">' +
          '<button type="button" class="tinybtn" data-act="sec-up" data-index="' + i + '" aria-label="위로">↑</button>' +
          '<button type="button" class="tinybtn" data-act="sec-down" data-index="' + i + '" aria-label="아래로">↓</button>' +
        '</span>' +
      '</div>';
    }).join('');

    return card('섹션 구성', '', '드래그하거나 ↑↓로 순서를 바꾸고, 토글로 켜고 끕니다. 메인·초대문구는 필수입니다.',
      '<div class="section-list">' + rows + '</div>'
    ) +
    card('알아두기', '', '', '<ul class="tips">' +
      '<li>끈 섹션은 청첩장에 나오지 않고, 켜면 다시 원래 자리에 나타납니다.</li>' +
      '<li>사진·계좌처럼 내용이 비어 있는 섹션은 청첩장에서 자동으로 숨겨집니다.</li>' +
      '</ul>');
  }

  /* ── 오프닝 미리보기 ───────────────────────────────────────────────────── */
  function openIntroPreview() {
    var frame = document.getElementById('previewFrame');
    if (!frame || !frame.contentWindow) { toast('미리보기를 먼저 불러와 주세요'); return; }
    if (sectionOn('intro') === false) { toast('오프닝이 꺼져 있어요. 먼저 켜 주세요.'); return; }
    pushPreview();
    setTimeout(function () {
      try { frame.contentWindow.postMessage({ type: 'wedding-play-opening' }, '*'); } catch (e) {}
      toast('왼쪽 미리보기에서 오프닝을 재생합니다');
    }, 150);
  }

  /* ── 문구 추천 ─────────────────────────────────────────────────────────── */
  var SUGGESTIONS = [
    '서로 다른 계절을 걸어온 두 사람이\n이제 같은 하루를 걷기로 했습니다.\n\n오시는 발걸음이 저희에게는 가장 큰 축하입니다.',
    '낯선 길도 함께면 풍경이 되듯,\n남은 날들도 나란히 걸어가겠습니다.\n\n봄볕이 좋은 오후, 저희의 첫날에 와 주세요.',
    '한 사람이 다른 한 사람의 하루가 되어\n서로의 계절을 함께 걷겠습니다.\n\n따뜻한 마음으로 축복해 주시면 감사하겠습니다.',
    '두 사람이 만나 하나의 계절을 만들었습니다.\n저희의 첫날, 함께해 주시면 큰 기쁨이 되겠습니다.'
  ];
  var suggestIdx = 0;
  function suggestGreeting() {
    S.data.couple.greeting = SUGGESTIONS[suggestIdx % SUGGESTIONS.length];
    suggestIdx++;
    renderTab();
    dataChanged();
    toast('문구를 넣었어요. 마음껏 고쳐 주세요.');
  }

  /* ==========================================================================
   *  발행
   * ========================================================================*/
  function slugStateText(state) {
    if (state === 'checking') return ['확인 중…', ''];
    if (state === 'ok') return ['사용 가능한 주소예요', 'is-ok'];
    if (state === 'bad') return ['이미 쓰는 주소예요', 'is-bad'];
    if (state === 'invalid') return ['3~30자의 소문자·숫자·하이픈만 쓸 수 있어요', 'is-bad'];
    return ['', ''];
  }

  function openPublishModal() {
    var c = S.data.couple;
    var slug = S.inv.slug || '';
    var expires = WP.addDays(c.date, 60);
    var published = S.inv.status === 'published' && S.inv.slug;

    openModal(
      '<p class="modal__eyebrow">PUBLISH</p>' +
      '<h2>' + (published ? '발행 정보' : '청첩장 발행하기') + '</h2>' +
      '<p class="modal__desc">하객에게 보낼 주소를 정해 주세요. 발행 후에도 편집과 주소 변경은 계속할 수 있습니다.</p>' +
      '<div class="modal__body">' +
        '<span class="f__label">청첩장 주소</span>' +
        '<div class="slug-row"><span>w.html?s=</span><input id="slugInput" maxlength="30" placeholder="doyun-hayun" value="' + esc(slug) + '" autocomplete="off" spellcheck="false"></div>' +
        '<p class="slug-state" id="slugState"></p>' +
        '<div class="publish-dates">' +
          '<div>예식일<b>' + esc(WP.fmtDateKR(c.date, c.hour, c.minute)) + '</b></div>' +
          '<div>공개 만료일 (예식일 + 60일)<b>' + esc(expires) + '</b></div>' +
        '</div>' +
        (published
          ? '<div class="publish-done"><p>지금 발행되어 있어요. 링크를 복사해 하객에게 보내세요.</p>' +
            '<div class="url"><input id="pubUrl" readonly value="' + esc(publicUrl(S.inv.slug)) + '">' +
            '<button type="button" class="btn btn--sm" id="copyUrl">복사</button></div></div>'
          : '') +
      '</div>' +
      '<div class="modal__foot">' +
        '<button type="button" class="btn" data-close>닫기</button>' +
        '<button type="button" class="btn btn--dark" id="publishGo">' + (published ? '주소 저장' : '발행하기') + '</button>' +
      '</div>',
      {
        onRender: function (root, close) {
          var input = $('#slugInput', root);
          var stateEl = $('#slugState', root);
          var goBtn = $('#publishGo', root);
          var copyBtn = $('#copyUrl', root);

          function paint(state) {
            var t = slugStateText(state);
            stateEl.textContent = t[0];
            stateEl.className = 'slug-state ' + t[1];
            S.slugOk = state === 'ok' || (state === 'idle' && !!slug);
          }

          function check() {
            var v = input.value.trim().toLowerCase();
            input.value = v;
            S.slugOk = false;
            if (!v) { paint('idle'); return; }
            if (!/^[a-z0-9-]{3,30}$/.test(v)) { paint('invalid'); return; }
            if (v === S.inv.slug) { paint('ok'); S.slugOk = true; return; }
            paint('checking');
            clearTimeout(S.slugTimer);
            S.slugTimer = setTimeout(function () { checkSlug(v, paint); }, 420);
          }

          input.addEventListener('input', check);
          if (slug) paint('ok');

          if (copyBtn) {
            copyBtn.addEventListener('click', function () {
              copyText(publicUrl(S.inv.slug)).then(function () { toast('주소를 복사했어요'); })
                .catch(function () { toast('복사하지 못했어요. 주소를 직접 선택해 주세요.'); });
            });
          }

          goBtn.addEventListener('click', function () {
            var v = input.value.trim().toLowerCase();
            if (!/^[a-z0-9-]{3,30}$/.test(v)) { paint('invalid'); input.focus(); return; }
            publish(v, goBtn, paint, root);
          });
        }
      }
    );
  }

  function checkSlug(slug, paint) {
    if (S.demo) {
      var list = S.demoSlugs || WP.DEMO_SLUGS;
      var used = list.indexOf(slug) >= 0 && slug !== S.inv.slug;
      paint(used ? 'bad' : 'ok');
      return;
    }
    sb.from('invitations').select('id').eq('slug', slug).then(function (res) {
      if (res.error) { paint('ok'); return; }
      var rows = res.data || [];
      var used = rows.some(function (r) { return r.id !== S.inv.id; });
      paint(used ? 'bad' : 'ok');
    }).catch(function () { paint('ok'); });
  }

  function publish(slug, btn, paint, root) {
    btn.disabled = true;
    btn.textContent = '발행 중…';
    var expires = WP.addDays(S.data.couple.date, 60);

    var done = function () {
      S.inv.slug = slug;
      S.inv.status = 'published';
      S.inv.expires_at = expires;
      var row = S.list.filter(function (x) { return x.id === S.inv.id; })[0];
      if (row) { row.slug = slug; row.status = 'published'; row.expires_at = expires; }
      setSaveState('saved');
      openPublishModal();
      toast('발행했어요. 링크를 복사해 보내세요.');
    };

    if (S.demo) {
      setTimeout(done, 500);
      return;
    }
    sb.from('invitations').update({
      slug: slug,
      status: 'published',
      expires_at: expires,
      data: S.data,
      theme: S.data.theme.mode,
      opening: S.data.theme.template,
      closing: S.data.theme.closing
    }).eq('id', S.inv.id).then(function (res) {
      if (res.error) {
        btn.disabled = false;
        btn.textContent = '발행하기';
        if (String(res.error.code) === '23505' || /duplicate|unique/i.test(res.error.message || '')) {
          paint('bad');
        } else {
          toast('발행하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
        }
        return;
      }
      done();
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = '발행하기';
      toast('발행하지 못했어요. 연결을 확인해 주세요.');
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); res(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }

  /* ── 미리보기 모달 ─────────────────────────────────────────────────────── */
  function openPreviewModal() {
    if (S.demo) {
      openModal(
        '<p class="modal__eyebrow">PREVIEW</p><h2>청첩장 미리보기</h2>' +
        '<p class="modal__desc">발행 전 화면을 그대로 확인합니다. 창을 닫아도 편집 내용은 남아 있어요.</p>' +
        '<div class="modal__body"><div style="height:min(74vh,660px);border:1px solid #E9E6E0;border-radius:10px;overflow:hidden;background:#141312;display:flex;justify-content:center">' +
          '<iframe src="' + esc(previewUrl() + '&full=1') + '" title="청첩장 미리보기" style="width:390px;max-width:100%;height:100%;border:0"></iframe>' +
        '</div></div>' +
        '<div class="modal__foot"><button type="button" class="btn" data-close>닫기</button></div>',
        { wide: true }
      );
      return;
    }
    window.open(previewUrl() + '&full=1', '_blank', 'noopener');
  }

  /* ==========================================================================
   *  RSVP 대시보드
   * ========================================================================*/
  function renderRsvp(id) {
    ensureAuth().then(function (ok) {
      if (!ok) return;
      return loadInvitation(id).then(function (inv) {
        if (!inv) {
          view.innerHTML = '<div class="loading"><p>청첩장을 찾을 수 없어요.</p></div>';
          return;
        }
        topbar.innerHTML = barShell({
          left: '<button type="button" class="backbtn" data-act="back" aria-label="뒤로">←</button>',
          title: '참석 응답',
          sub: 'RSVP 대시보드',
          actions: '<button type="button" class="btn" data-act="open-public">청첩장 열기</button>' +
            '<button type="button" class="btn btn--dark" data-act="csv">CSV 내려받기</button>'
        });
        return loadResponses().then(paintRsvp).catch(function () {
          view.innerHTML = '<div class="loading"><p>응답을 불러오지 못했어요.</p></div>';
        });
      });
    });
  }

  var R = { rsvps: [], guestbook: [] };
  function loadResponses() {
    if (S.demo) {
      R.rsvps = (S.demoRsvps || WP.DEMO_RSVPS).slice();
      R.guestbook = (S.demoGuestbook || WP.DEMO_GUESTBOOK).slice();
      return Promise.resolve();
    }
    return Promise.all([
      sb.from('rsvps').select('*').eq('invitation_id', S.inv.id).order('created_at', { ascending: false }),
      sb.from('guestbook').select('*').eq('invitation_id', S.inv.id).order('created_at', { ascending: false })
    ]).then(function (res) {
      if (res[0].error) throw res[0].error;
      R.rsvps = res[0].data || [];
      R.guestbook = res[1].error ? [] : (res[1].data || []);
    });
  }

  var ATTEND_LABEL = { yes: '참석', no: '불참', undecided: '미정' };
  var SIDE_LABEL = { groom: '신랑측', bride: '신부측' };
  var MEAL_LABEL = { yes: '식사함', no: '안 함', undecided: '미정' };

  function paintRsvp() {
    var yes = R.rsvps.filter(function (r) { return r.attending === 'yes'; });
    var no = R.rsvps.filter(function (r) { return r.attending === 'no'; });
    var undecided = R.rsvps.filter(function (r) { return r.attending === 'undecided'; });
    var guests = yes.reduce(function (s, r) { return s + (+r.guests || 1); }, 0);

    var rows = R.rsvps.map(function (r) {
      return '<tr>' +
        '<td>' + esc(r.name || '') + '</td>' +
        '<td>' + esc(SIDE_LABEL[r.side] || '-') + '</td>' +
        '<td><span class="tag tag--' + esc(r.attending || 'undecided') + '">' + esc(ATTEND_LABEL[r.attending] || '-') + '</span></td>' +
        '<td class="num">' + esc(r.guests == null ? '-' : r.guests) + '</td>' +
        '<td>' + esc(MEAL_LABEL[r.meal] || '-') + '</td>' +
        '<td>' + esc(fmtStamp(r.created_at)) + '</td>' +
      '</tr>';
    }).join('');

    var gb = R.guestbook.map(function (g) {
      return '<div class="gb-item" data-gb="' + esc(g.id) + '">' +
        '<div class="gb-item__body">' +
          '<div class="gb-item__name">' + esc(g.name || '익명') + '</div>' +
          '<p class="gb-item__msg">' + nl2br(g.message || '') + '</p>' +
          '<div class="gb-item__date">' + esc(fmtStamp(g.created_at)) + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn--sm btn--danger" data-act="gb-del" data-id="' + esc(g.id) + '">삭제</button>' +
      '</div>';
    }).join('');

    view.innerHTML =
      '<div class="rsvp">' +
        '<p class="dash__eyebrow">RSVP</p>' +
        '<h2>' + esc(invTitle(S.inv)) + '</h2>' +
        '<p class="rsvp__sub">' + esc(invDate(S.inv)) + ' · 응답 ' + R.rsvps.length + '건</p>' +
        '<div class="stats">' +
          '<div class="stat"><div class="stat__label">참석</div><div class="stat__value">' + yes.length + '<small>건</small></div></div>' +
          '<div class="stat"><div class="stat__label">불참</div><div class="stat__value">' + no.length + '<small>건</small></div></div>' +
          '<div class="stat"><div class="stat__label">미정</div><div class="stat__value">' + undecided.length + '<small>건</small></div></div>' +
          '<div class="stat"><div class="stat__label">참석 인원 합계</div><div class="stat__value">' + guests + '<small>명</small></div></div>' +
        '</div>' +
        '<div class="block">' +
          '<div class="block__head"><h3>응답 목록</h3>' +
            '<button type="button" class="btn btn--sm" data-act="csv">CSV 내려받기</button></div>' +
          (R.rsvps.length
            ? '<div class="table-wrap"><table><thead><tr>' +
                '<th>이름</th><th>구분</th><th>참석</th><th class="num">인원</th><th>식사</th><th>응답 시각</th>' +
              '</tr></thead><tbody>' + rows + '</tbody></table></div>'
            : '<p class="pad muted">아직 응답이 없어요. 청첩장을 발행하면 응답이 이곳에 쌓입니다.</p>') +
        '</div>' +
        '<div class="block">' +
          '<div class="block__head"><h3>방명록</h3><span class="muted">' + R.guestbook.length + '개</span></div>' +
          (R.guestbook.length
            ? '<div class="gb-list">' + gb + '</div>'
            : '<p class="pad muted">아직 방명록이 없어요.</p>') +
        '</div>' +
      '</div>';
  }

  function deleteGuestbook(id, btn) {
    if (!confirm('이 방명록 글을 지울까요?')) return;
    if (S.demo) {
      S.demoGuestbook = (S.demoGuestbook || []).filter(function (g) { return String(g.id) !== String(id); });
      R.guestbook = S.demoGuestbook.slice();
      paintRsvp();
      toast('지웠어요');
      return;
    }
    btn.disabled = true;
    sb.from('guestbook').delete().eq('id', id).then(function (res) {
      if (res.error) { btn.disabled = false; toast('지우지 못했어요'); return; }
      loadResponses().then(paintRsvp);
      toast('지웠어요');
    });
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function downloadCsv() {
    if (!R.rsvps.length) { toast('내려받을 응답이 없어요'); return; }
    var head = ['이름', '구분', '참석', '인원', '식사', '응답 시각'];
    var lines = [head.join(',')].concat(R.rsvps.map(function (r) {
      return [
        r.name || '',
        SIDE_LABEL[r.side] || '',
        ATTEND_LABEL[r.attending] || '',
        r.guests == null ? '' : r.guests,
        MEAL_LABEL[r.meal] || '',
        fmtStamp(r.created_at)
      ].map(csvCell).join(',');
    }));
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'rsvp-' + (S.inv.slug || 'invitation') + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('CSV를 내려받았어요');
  }

  /* ==========================================================================
   *  시작
   * ========================================================================*/
  document.addEventListener('DOMContentLoaded', function () {
    S.demo = new URLSearchParams(location.search).get('demo') === '1';
    if (S.demo) {
      S.list = [];
      S.demoSeq = 1;
    }
    if (!location.hash) location.hash = '#/dashboard';
    route();
  });
})();
