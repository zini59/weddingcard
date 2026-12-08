/* ============================================================================
 *  data-model.js — 편집기(app.js)와 공개 청첩장(w.js)이 함께 쓰는 데이터 모델
 *  ----------------------------------------------------------------------------
 *  · invitations.data (jsonb) 의 구조, 기본값, 병합, 그리고 템플릿 config 변환.
 *  · 화면(HTML)은 건드리지 않고 이 파일의 값만 바꾸면 기본값이 바뀝니다.
 *
 *  v5 (2026-12-08)
 *   · '템플릿'(표지 + 하단 전체 디자인) 4종: tv · editorial · lettering · noir
 *   · '오프닝'(청첩장을 열 때 열리는 화면) 4종: veil · curtain · fade · none
 *   · 드레스코드 · 레트로 스냅 · 빈티지 저널 · 추가 블록(섹션 추가) 삭제
 *   · 배경음악: 내장 음원 4곡 + 직접 등록(파일/주소)
 *   · 스케치 아이콘 켜고 끄기
 * ==========================================================================*/
(function (global) {
  'use strict';

  /* ── 1. 항목 구성(섹션) 목록 ───────────────────────────────────────────── */
  /*  fixed:true  = 끌 수 없는 필수 항목
   *  인트로(intro) = 청첩장을 열 때 처음 보이는 '오프닝' 화면입니다. */
  var SECTIONS = [
    { key: 'main',     label: '메인 (이름&날짜)', fixed: true },
    { key: 'greeting', label: '초대문구',         fixed: true },
    { key: 'calendar', label: '달력' },
    { key: 'dday',     label: 'D-Day 카운트다운' },
    { key: 'program',  label: '프로그램 (타임라인)' },
    { key: 'gallery',  label: '갤러리' },
    { key: 'venue',    label: '예식안내 · 오시는 길' },
    { key: 'meal',     label: '식사/피로연 안내' },
    { key: 'contacts', label: '축하 연락 버튼' },
    { key: 'rsvp',     label: 'RSVP 참석여부' },
    { key: 'guestbook',label: '방명록' },
    { key: 'accounts', label: '마음전하기(계좌)' },
    { key: 'intro',    label: '오프닝 (열리는 화면)' },
    { key: 'bgm',      label: 'BGM 플레이어' }
  ];

  var SECTION_DEFAULT_ON = {
    main: true, greeting: true, calendar: true, dday: true, gallery: true,
    venue: true, meal: false, contacts: true, rsvp: true, guestbook: true,
    accounts: true, intro: true, bgm: true, program: true
  };

  /* ── 2. 탭 ─────────────────────────────────────────────────────────────── */
  var TABS = [
    { key: 'intro',     label: '오프닝' },
    { key: 'main',      label: '메인' },
    { key: 'greeting',  label: '초대 문구' },
    { key: 'calendar',  label: '달력' },
    { key: 'gallery',   label: '갤러리' },
    { key: 'venue',     label: '예식 안내' },
    { key: 'contacts',  label: '연락처' },
    { key: 'rsvp',      label: 'RSVP' },
    { key: 'guestbook', label: '방명록' },
    { key: 'accounts',  label: '마음 전하기' },
    { key: 'theme',     label: '템플릿 · 테마' },
    { key: 'sections',  label: '항목 구성' }
  ];

  /* ── 3. 테마 · 템플릿 · 오프닝 · 클로징 ───────────────────────────────── */
  var THEMES = [
    { value: 'wine',     label: '와인',     desc: '딥 버건디 · 웜 크림',       color: '#4E1218' },
    { value: 'charcoal', label: '블랙',     desc: '딥 블랙 · 웜 크림',         color: '#121110' },
    { value: 'forest',   label: '딥그린',   desc: '딥 포레스트 · 웜 크림',     color: '#162920' },
    { value: 'navy',     label: '딥네이비', desc: '딥 미드나잇 · 웜 크림',     color: '#121C2D' },
    { value: 'light',    label: '아이보리', desc: '아이보리 종이 · 차콜 잉크', color: '#FAF6EE' },
    { value: 'gray',     label: '포그',     desc: '저채도 그레이 · 차콜',      color: '#F6F6F4' },
    { value: 'mint',     label: '세이지',   desc: '세이지 그린 · 차콜',        color: '#F1F3EA' }
  ];

  /* 전체 템플릿 4종 — 표지와 하단 영역이 한 벌로 바뀝니다. */
  var TEMPLATES = [
    { value: 'tv',        label: '레트로 TV',  desc: '브라운관 · 아날로그 티켓' },
    { value: 'editorial', label: '에디토리얼', desc: '잡지 화보 · 얇은 괘선' },
    { value: 'lettering', label: '레터링',     desc: '클래식 초대장 · 이중 테두리' },
    { value: 'noir',      label: '느와르',     desc: '다크 시네마 · 하이콘트라스트' }
  ];

  /* 오프닝(열리는 화면) 4종 */
  var OPENING_EFFECTS = [
    { value: 'veil',    label: '베일',   desc: '종이 베일이 위로 걷히며 열립니다' },
    { value: 'curtain', label: '커튼',   desc: '좌우 커튼이 열리며 청첩장이 드러납니다' },
    { value: 'fade',    label: '페이드', desc: '어두운 화면에서 천천히 밝아집니다' },
    { value: 'none',    label: '없음',   desc: '연출 없이 바로 열립니다' }
  ];

  var CLOSINGS = [
    { value: 'letter',    label: '레터' },
    { value: 'polaroid',  label: '포토' },
    { value: 'editorial', label: '매거진' }
  ];

  /* 배경음악 — 내장 음원 4곡 (template/assets/bgm) */
  var BGM_TRACKS = [
    { value: 'piano',    label: '잔잔한 피아노',   desc: '클래식 피아노 아르페지오', file: 'assets/bgm/piano.mp3' },
    { value: 'guitar',   label: '어쿠스틱 기타',   desc: '따뜻한 나일론 기타',       file: 'assets/bgm/guitar.mp3' },
    { value: 'waltz',    label: '스트링 왈츠',     desc: '로맨틱 3/4 박자 현악',      file: 'assets/bgm/waltz.mp3' },
    { value: 'musicbox', label: '오르골',          desc: '따뜻한 오르골 · 벨',        file: 'assets/bgm/musicbox.mp3' }
  ];

  /* 이전 이름 · 값 → 지금 템플릿 (저장된 데이터·주소 호환) */
  var TEMPLATE_ALIAS = {
    type: 'lettering', 'letter': 'lettering',
    snap: 'tv', 'retro-snap': 'tv',
    frame: 'editorial', journal: 'editorial', 'vintage-journal': 'editorial',
    'emboss-frame': 'editorial', envelope: 'editorial', arch: 'editorial',
    'lace-ribbon': 'editorial', 'sheer-drape': 'editorial',
    'ribbon-letter': 'lettering', 'contact-sheet': 'tv', polaroid: 'tv',
    'ring-binder': 'noir'
  };
  function normTemplate(v) {
    if (!v) return 'tv';
    if (TEMPLATE_ALIAS[v]) return TEMPLATE_ALIAS[v];
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].value === v) return v;
    return 'tv';
  }
  function normOpeningEffect(v) {
    for (var i = 0; i < OPENING_EFFECTS.length; i++) if (OPENING_EFFECTS[i].value === v) return v;
    return 'veil';
  }
  function bgmTrack(v) {
    for (var i = 0; i < BGM_TRACKS.length; i++) if (BGM_TRACKS[i].value === v) return BGM_TRACKS[i];
    return BGM_TRACKS[0];
  }

  /* 템플릿별 기본 문구 — template/config.js 기본값과 같습니다. */
  var TEMPLATE_DEFAULTS = {
    editorial: { script: "You're invited" },
    lettering: { kicker: 'THE WEDDING INVITATION', script: 'save the date', foot: 'INVITATION' },
    tv:        { line1: "YOU'RE INVITED", line2: 'TO THE WEDDING OF' },
    noir:      {}
  };

  /* 스케치(판화 일러스트)를 넣는 자리 */
  var SKETCH_PARTS = [
    { key: 'cover',      label: '표지' },
    { key: 'invitation', label: '초대의 글' },
    { key: 'info',       label: '예식 안내' },
    { key: 'day',        label: '예식일' },
    { key: 'closing',    label: '마무리' }
  ];

  /* ── 4. 기본값 ─────────────────────────────────────────────────────────── */
  var DEFAULT_DATA = {
    intro: { enabled: true, text: '' },

    couple: {
      groomName: '김도윤', groomNameEn: 'DOYUN',
      brideName: '이하윤', brideNameEn: 'HAYUN',
      order: 'groom',          /* groom | bride — 메인 이름 순서 */
      calendar: 'en',          /* en | kr — 달력 표기 */
      nameStyle: 'given',      /* given | full — 이름 표기 */
      customNames: false,      /* 성·이름 직접 지정 */
      nicknames: false,        /* 별명(세례명 등) */
      groomNick: '', brideNick: '',
      groomPhone: '010-2345-6789',
      bridePhone: '010-9876-5432',
      date: '2027-05-15',
      hour: '13',
      minute: '00',
      greeting:
        '서로 다른 계절을 걸어온 두 사람이\n' +
        '이제 같은 하루를 걷기로 했습니다.\n\n' +
        '낯선 길도 함께면 풍경이 되듯,\n' +
        '남은 날들도 나란히 걸어가겠습니다.\n\n' +
        '봄볕이 좋은 오후, 저희의 첫날에\n' +
        '따뜻한 걸음으로 와 주세요.\n' +
        '오시는 발걸음이 저희에게는 가장 큰 축하입니다.'
    },

    parents: {
      groomFather: { name: '김상원', phone: '', late: false, hidden: false },
      groomMother: { name: '이정아', phone: '', late: false, hidden: false },
      brideFather: { name: '이해성', phone: '', late: false, hidden: false },
      brideMother: { name: '최은주', phone: '', late: false, hidden: false }
    },

    children: { groom: '장남', bride: '장녀' },

    gallery: {
      cover: 'assets/photos/cover.jpg',
      coverRatio: '1:1.15',
      photos: [
        'assets/photos/gallery-1.jpg', 'assets/photos/gallery-2.jpg',
        'assets/photos/gallery-3.jpg', 'assets/photos/gallery-4.jpg',
        'assets/photos/gallery-5.jpg', 'assets/photos/gallery-6.jpg',
        'assets/photos/gallery-7.jpg', 'assets/photos/gallery-8.jpg',
        'assets/photos/gallery-9.jpg'
      ],
      ratioFix: false,
      zoom: true
    },

    venue: {
      country: 'domestic',     /* domestic | overseas */
      name: '더 채플 서울',
      address: '서울특별시 강남구 언주로 508',
      hall: '3층 그레이스홀',
      mapWidth: 'default',     /* default | wide | wider */
      extra: '주차장 입구는 건물 후문 쪽에 있습니다.',
      meal: { enabled: false, title: '식사 안내', text: '예식 후 3층 연회홀에서\n뷔페로 준비했습니다.' }
    },

    rsvp: {
      enabled: true,
      question: 'attend',      /* attend | bus */
      note: '참석 여부를 남겨 주시면\n자리와 식사를 준비하는 데 큰 도움이 됩니다.',
      deadline: '5월 1일까지 알려 주세요.'
    },

    guestbook: { enabled: true, note: '따뜻한 축하의 한마디를 남겨 주세요.' },

    accounts: {
      enabled: true,
      note: '참석이 어려우신 분들의 마음만으로도 충분히 감사합니다.\n부득이하게 축의금을 전하실 분들을 위해 계좌를 남겨 둡니다.',
      list: [
        { key: 'groom',       label: '신랑',        bank: '국민은행', holder: '김도윤', number: '123-456-789012' },
        { key: 'bride',       label: '신부',        bank: '우리은행', holder: '이하윤', number: '1002-123-456789' },
        { key: 'groomFather', label: '신랑 아버지', bank: '신한은행', holder: '김상원', number: '110-123-456789' },
        { key: 'groomMother', label: '신랑 어머니', bank: '하나은행', holder: '이정아', number: '123-456789-01234' },
        { key: 'brideFather', label: '신부 아버지', bank: '농협은행', holder: '이해성', number: '301-1234-5678-91' },
        { key: 'brideMother', label: '신부 어머니', bank: '카카오뱅크', holder: '최은주', number: '3333-01-1234567' }
      ]
    },

    /*  template : 표지 + 하단 전체 디자인 (tv | editorial | lettering | noir)
     *  opening  : 청첩장을 열 때 열리는 화면 (veil | curtain | fade | none)
     *  opening 은 예전 데이터의 '템플릿' 값을 그대로 물려받습니다. */
    theme: { mode: 'light', template: 'tv', opening: 'veil', closing: 'letter' },

    sketch: {
      enabled: true,
      cover: true, invitation: true, info: true, day: true, closing: true
    },

    bgm: {
      track: 'piano',        /* 내장 음원 4곡 */
      customName: '',        /* 직접 등록한 파일 이름 */
      customUrl: '',         /* 직접 등록한 음원 주소 */
      customDataUrl: '',     /* 직접 등록한 파일(base64) */
      title: '',
      autoplay: true
    },

    sections: SECTIONS.map(function (s) {
      return { key: s.key, label: s.label, enabled: !!SECTION_DEFAULT_ON[s.key], fixed: !!s.fixed };
    })
  };

  /* ── 5. 병합 (저장된 data 위에 기본값을 채움) ──────────────────────────── */
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

  function mergeData(base, patch) {
    var out = Array.isArray(base) ? base.slice() : {};
    if (isObj(base)) {
      Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    }
    if (!isObj(patch)) return out;
    Object.keys(patch).forEach(function (k) {
      var pv = patch[k];
      if (pv === undefined) return;
      if (isObj(base[k]) && isObj(pv)) out[k] = mergeData(base[k], pv);
      else if (Array.isArray(pv)) out[k] = pv.slice();
      else out[k] = pv;
    });
    return out;
  }

  /* 섹션 목록은 저장된 순서를 존중하되, 예전 데이터에 없는 기본 항목은 원래 자리에 채웁니다. */
  function sectionMeta(key) {
    return SECTIONS.filter(function (m) { return m.key === key; })[0] || null;
  }
  function normalizeSections(saved) {
    var list = Array.isArray(saved) ? saved : [];
    var out = [];
    var seen = {};
    list.forEach(function (s) {
      if (!s || !s.key) return;
      var meta = sectionMeta(s.key);
      if (!meta || seen[s.key]) return;
      seen[s.key] = 1;
      out.push({
        key: s.key, label: meta.label, fixed: !!meta.fixed,
        enabled: meta.fixed ? true : (s.enabled === undefined ? !!SECTION_DEFAULT_ON[s.key] : !!s.enabled)
      });
    });
    SECTIONS.forEach(function (m, ci) {
      if (seen[m.key]) return;
      var at = out.length;
      for (var i = ci - 1; i >= 0; i--) {
        var prev = -1;
        for (var j = 0; j < out.length; j++) { if (out[j].key === SECTIONS[i].key) { prev = j; break; } }
        if (prev >= 0) { at = prev + 1; break; }
      }
      out.splice(at, 0, {
        key: m.key, label: m.label, fixed: !!m.fixed,
        enabled: !!SECTION_DEFAULT_ON[m.key]
      });
      seen[m.key] = 1;
    });
    return out;
  }

  function isOpeningEffect(v) {
    return OPENING_EFFECTS.some(function (o) { return o.value === v; });
  }

  /* 예전 데이터(테마 안에 opening 만 있던 시절)를 새 구조로 옮깁니다.
     · raw.theme.template 이 없고 raw.theme.opening 이 있으면 그 값이 예전 템플릿 id 입니다.
     · opening 이름(veil·curtain·fade·none)이 들어 있으면 오프닝 효과로 읽습니다. */
  function migrateTheme(d, legacy, effectOverride) {
    var t = d.theme || (d.theme = {});
    if (legacy !== undefined && legacy !== null && legacy !== '') {
      if (isOpeningEffect(legacy)) {
        if (!effectOverride) t.openingEffect = legacy;
        if (!t.template) t.template = 'tv';
      } else {
        t.template = normTemplate(legacy);
      }
    }
    t.template = normTemplate(t.template);
    t.openingEffect = normOpeningEffect(effectOverride || t.openingEffect || 'veil');
    if (CLOSINGS.map(function (c) { return c.value; }).indexOf(t.closing) < 0) t.closing = 'letter';
    t.opening = t.template;            /* 예전 필드 — 저장·URL 호환용으로 같은 값을 둡니다 */
    return t;
  }

  function normalizeData(raw) {
    var src = raw || {};
    var d = mergeData(DEFAULT_DATA, src);
    var rawTheme = (src && src.theme) || {};
    d.sections = normalizeSections(d.sections);
    migrateTheme(d,
      rawTheme.template === undefined ? rawTheme.opening : undefined,
      rawTheme.openingEffect);
    /* 계좌 6개 고정 슬롯 */
    var base = DEFAULT_DATA.accounts.list;
    d.accounts.list = base.map(function (b, i) {
      var src = (d.accounts.list && d.accounts.list[i]) || {};
      return {
        key: b.key, label: b.label,
        bank: src.bank == null ? b.bank : src.bank,
        holder: src.holder == null ? b.holder : src.holder,
        number: src.number == null ? b.number : src.number
      };
    });
    /* 사진은 문자열 배열 */
    if (!Array.isArray(d.gallery.photos)) d.gallery.photos = [];
    d.gallery.photos = d.gallery.photos.filter(function (p) { return typeof p === 'string' && p; }).slice(0, 40);
    /* 배경 음원 */
    d.bgm.track = bgmTrack(d.bgm.track).value;
    if (d.bgm.customUrl === undefined) d.bgm.customUrl = '';
    if (d.bgm.customDataUrl === undefined) d.bgm.customDataUrl = '';
    /* 스케치 토글 — 예전 데이터에는 없으므로 기본 켜짐 */
    if (!isObj(d.sketch)) d.sketch = { enabled: true };
    if (d.sketch.enabled === undefined) d.sketch.enabled = true;
    return d;
  }

  /* ── 6. 날짜 도우미 ────────────────────────────────────────────────────── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function parseDate(date, hour, minute) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +hour || 0, +minute || 0, 0);
  }
  function dateISO(date, hour, minute) {
    return String(date) + 'T' + pad(+hour || 0) + ':' + pad(+minute || 0) + ':00+09:00';
  }
  var WD_KR = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDateKR(date, hour, minute) {
    var d = parseDate(date, hour, minute);
    if (!d) return '';
    var ampm = d.getHours() < 12 ? '오전' : '오후';
    var h = d.getHours() % 12; if (h === 0) h = 12;
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' +
      WD_KR[d.getDay()] + '요일 ' + ampm + ' ' + h + '시' + (d.getMinutes() ? ' ' + d.getMinutes() + '분' : '');
  }
  function addDays(date, days) {
    var d = parseDate(date, 0, 0);
    if (!d) return '';
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* ── 7. 사진 · 음원 경로 ─────────────────────────────────────────────── */
  /* 기본 샘플 사진·음원은 template/assets 안에 있습니다. 루트 페이지(w.html)에서
     상대경로가 깨지지 않도록 template/ 접두사를 붙입니다. */
  function asset(path) {
    var p = String(path || '');
    if (!p) return '';
    if (/^(https?:|data:|blob:)/.test(p)) return p;
    if (p.indexOf('assets/') === 0) return 'template/' + p;
    return p;
  }
  function bgmSource(d) {
    var b = d.bgm || {};
    if (b.customDataUrl) return b.customDataUrl;
    if (b.customUrl) return /^(https?:|data:|blob:)/.test(b.customUrl) ? b.customUrl : asset(b.customUrl);
    return asset(bgmTrack(b.track).file);
  }

  /* ── 8. 템플릿 config 변환 ────────────────────────────────────────────── */
  function parentOf(p) {
    if (!p || !p.name || p.hidden) return null;
    return { name: (p.late ? '故 ' : '') + p.name, phone: p.phone || '' };
  }

  function accountRows(d, side) {
    var keys = side === 'groom' ? ['groom', 'groomFather', 'groomMother'] : ['bride', 'brideFather', 'brideMother'];
    var rel = { groom: '', bride: '', groomFather: '부', groomMother: '모', brideFather: '부', brideMother: '모' };
    return d.accounts.list.filter(function (a) { return keys.indexOf(a.key) >= 0; })
      .filter(function (a) { return (a.bank || a.number) && a.holder; })
      .map(function (a) {
        var o = { bank: a.bank, holder: a.holder, number: a.number };
        if (rel[a.key]) o.relation = rel[a.key];
        return o;
      });
  }

  function dataToConfig(rawData, opts) {
    var d = normalizeData(rawData);
    var o = opts || {};
    var c = d.couple;
    var dateText = fmtDateKR(c.date, c.hour, c.minute);
    var isBrideFirst = c.order === 'bride';
    var titleNames = (isBrideFirst ? c.brideName + ' · ' + c.groomName : c.groomName + ' · ' + c.brideName);
    var track = bgmTrack(d.bgm.track);

    var info = [];
    if (d.venue.meal.enabled) {
      info.push({ icon: 'meal', title: d.venue.meal.title || '식사 안내', text: d.venue.meal.text || '' });
    }

    var gallery = d.gallery.photos.map(function (src, i) {
      return { src: asset(src), thumb: asset(src), alt: '웨딩 사진 ' + (i + 1) };
    });

    var sketch = { enabled: d.sketch.enabled !== false, parts: {} };
    SKETCH_PARTS.forEach(function (p) {
      sketch.parts[p.key] = sketch.enabled && d.sketch[p.key] !== false;
    });

    return {
      demoMode: false,
      preview: !!o.preview,
      meta: {
        title: titleNames + ' 결혼합니다',
        description: dateText + ' · ' + d.venue.name,
        url: o.url || '',
        ogImage: ''
      },
      theme: { mode: d.theme.mode, template: d.theme.template, accent: '', browserBar: '' },
      opening: Object.assign({
        style: d.theme.template,          /* 예전 이름 — 렌더러가 그대로 읽습니다 */
        effect: d.theme.openingEffect
      }, TEMPLATE_DEFAULTS),
      intro: { enabled: d.intro.enabled !== false, text: d.intro.text || '' },
      sketch: sketch,
      /* 항목 순서·표시 여부 — 공개 페이지·미리보기가 같은 값을 씁니다 */
      sections: (d.sections || []).map(function (s) {
        return { key: s.key, label: s.label, enabled: !!s.enabled };
      }),
      closing: {
        style: d.theme.closing,
        letter: {
          script: 'Thank you',
          line: '두 사람의 첫날을 함께해 주셔서 감사합니다.\n보내 주신 마음 오래 간직하겠습니다.'
        },
        polaroid: { script: '' },
        editorial: {
          fig: 'FIG.03', label: 'THE END',
          line: '함께해 주신 모든 분께 감사드립니다.\n오늘의 이 장면을 오래 기억하겠습니다.',
          photography: '', artDirection: ''
        }
      },
      coupleLayout: {
        groom: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
        amp:   { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
        bride: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 }
      },
      cover: {
        kicker: 'THE WEDDING OF',
        title: 'WEDDING DAY',
        photo: asset(d.gallery.cover),
        photoRatio: '4 / 5'
      },
      groom: {
        name: c.groomName,
        englishName: c.groomNameEn,
        relation: d.children.groom || '',
        phone: c.groomPhone || '',
        father: parentOf(d.parents.groomFather),
        mother: parentOf(d.parents.groomMother)
      },
      bride: {
        name: c.brideName,
        englishName: c.brideNameEn,
        relation: d.children.bride || '',
        phone: c.bridePhone || '',
        father: parentOf(d.parents.brideFather),
        mother: parentOf(d.parents.brideMother)
      },
      wedding: {
        dateISO: dateISO(c.date, c.hour, c.minute),
        venue: d.venue.name,
        hall: d.venue.hall,
        address: d.venue.address,
        addressDetail: (d.venue.name ? d.venue.name + ' ' : '') + (d.venue.hall || ''),
        lat: 0, lng: 0,
        mapQuery: d.venue.address || d.venue.name
      },
      invitation: {
        quote: '',
        quoteBy: '',
        message: c.greeting
      },
      gallery: gallery,
      location: {
        notice: d.venue.extra || '',
        transit: []
      },
      info: info,
      accounts: {
        note: d.accounts.note || '',
        groom: accountRows(d, 'groom'),
        bride: accountRows(d, 'bride')
      },
      rsvp: {
        enabled: !!d.rsvp.enabled,
        note: d.rsvp.note || '',
        endpoint: '',
        googleFormUrl: '',
        deadlineText: d.rsvp.deadline || '',
        privacy: '성함, 참석 인원은 예식 준비(좌석·식사 배정) 목적으로만 사용되며,\n예식 후 30일 이내에 모두 파기합니다.'
      },
      bgm: {
        track: track.value,
        trackLabel: track.label,
        customUrl: d.bgm.customUrl || '',
        customDataUrl: d.bgm.customDataUrl || '',
        url: bgmSource(d),
        title: d.bgm.title || track.label,
        artist: 'for the wedding day',
        autoplay: d.bgm.autoplay !== false
      },
      share: {
        kakaoKey: '',
        kakaoTitle: titleNames + ' 결혼합니다',
        kakaoDescription: dateText + ' · ' + d.venue.name
      },
      brand: {
        show: true,
        name: 'YEGENIE STUDIO',
        tagline: 'MOBILE WEDDING INVITATION',
        link: '',
        linkLabel: 'INSTAGRAM',
        copyright: '© ' + new Date().getFullYear() + ' YEGENIE STUDIO. All rights reserved.'
      }
    };
  }

  /* ── 9. 샘플 (데모 모드) ───────────────────────────────────────────────── */
  var DEMO_INVITATION = {
    id: 'demo-0000-0000-0000-000000000000',
    user_id: 'demo-user',
    slug: 'doyun-hayun',
    status: 'published',
    theme: 'light',
    opening: 'tv',
    closing: 'letter',
    expires_at: '2027-07-15',
    created_at: '2026-12-05T09:00:00.000Z',
    updated_at: '2026-12-05T09:00:00.000Z',
    data: null
  };

  var DEMO_RSVPS = [
    { id: 'r1', invitation_id: 'demo', side: 'groom', name: '박서준', attending: 'yes',     guests: 2, meal: 'yes',     created_at: '2026-12-01T04:12:00Z' },
    { id: 'r2', invitation_id: 'demo', side: 'bride', name: '이수민', attending: 'yes',     guests: 1, meal: 'no',      created_at: '2026-12-01T06:40:00Z' },
    { id: 'r3', invitation_id: 'demo', side: 'groom', name: '정민호', attending: 'undecided', guests: 1, meal: 'undecided', created_at: '2026-12-02T01:05:00Z' },
    { id: 'r4', invitation_id: 'demo', side: 'bride', name: '한지연', attending: 'no',      guests: 0, meal: null,      created_at: '2026-12-03T09:22:00Z' },
    { id: 'r5', invitation_id: 'demo', side: 'bride', name: '최예린', attending: 'yes',     guests: 3, meal: 'yes',     created_at: '2026-12-04T11:31:00Z' }
  ];

  var DEMO_GUESTBOOK = [
    { id: 'g1', invitation_id: 'demo', name: '박서준', message: '두 사람의 앞날을 늘 응원할게요. 축하해!', created_at: '2026-12-02T02:10:00Z' },
    { id: 'g2', invitation_id: 'demo', name: '한지연', message: '초대장이 너무 예뻐서 한참 봤어요. 행복하세요 :)', created_at: '2026-12-03T09:25:00Z' }
  ];

  var DEMO_SLUGS = ['doyun-hayun', 'wedding-day', 'our-first-day'];

  /* RSVP 저장값 매핑 (한글 라벨 → DB 값) */
  function attendingValue(label) {
    if (label === '참석' || label === 'yes') return 'yes';
    if (label === '미참석' || label === 'no') return 'no';
    return 'undecided';
  }
  function sideValue(label) {
    if (label === '신랑측' || label === 'groom') return 'groom';
    if (label === '신부측' || label === 'bride') return 'bride';
    return null;
  }
  function mealValue(label) {
    if (label === '가능' || label === '식사 가능' || label === 'yes') return 'yes';
    if (label === '불가' || label === '식사 불가' || label === 'no') return 'no';
    if (label === '-') return null;
    return 'undecided';
  }

  global.WP = {
    SECTIONS: SECTIONS,
    TABS: TABS,
    THEMES: THEMES,
    TEMPLATES: TEMPLATES,
    OPENINGS: TEMPLATES,          /* 예전 이름 — 편집기·랜딩 호환 */
    OPENING_EFFECTS: OPENING_EFFECTS,
    CLOSINGS: CLOSINGS,
    BGM_TRACKS: BGM_TRACKS,
    SKETCH_PARTS: SKETCH_PARTS,
    DEFAULT_DATA: DEFAULT_DATA,
    DEMO_INVITATION: DEMO_INVITATION,
    DEMO_RSVPS: DEMO_RSVPS,
    DEMO_GUESTBOOK: DEMO_GUESTBOOK,
    DEMO_SLUGS: DEMO_SLUGS,
    mergeData: mergeData,
    normalizeData: normalizeData,
    normalizeSections: normalizeSections,
    normTemplate: normTemplate,
    normOpeningEffect: normOpeningEffect,
    bgmTrack: bgmTrack,
    bgmSource: bgmSource,
    dataToConfig: dataToConfig,
    asset: asset,
    fmtDateKR: fmtDateKR,
    dateISO: dateISO,
    addDays: addDays,
    attendingValue: attendingValue,
    sideValue: sideValue,
    mealValue: mealValue
  };
})(window);
