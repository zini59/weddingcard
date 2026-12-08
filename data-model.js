/* ============================================================================
 *  data-model.js — 편집기(app.js)와 공개 청첩장(w.js)이 함께 쓰는 데이터 모델
 *  ----------------------------------------------------------------------------
 *  · invitations.data (jsonb) 의 구조, 기본값, 병합, 그리고 템플릿 config 변환.
 *  · 화면(HTML)은 건드리지 않고 이 파일의 값만 바꾸면 기본값이 바뀝니다.
 * ==========================================================================*/
(function (global) {
  'use strict';

  /* ── 1. 항목 구성(섹션) 목록 ───────────────────────────────────────────── */
  /* opt:true  = 처음에는 목록에 없는 '블록'입니다. 편집기의 [섹션 추가]로 끼워 넣습니다.
     opt 키가 아닌 항목은 예전 데이터에 없더라도 원래 자리에 자동으로 채워집니다. */
  var SECTIONS = [
    { key: 'main',     label: '메인 (이름&날짜)', fixed: true },
    { key: 'greeting', label: '초대문구',         fixed: true },
    { key: 'calendar', label: '달력' },
    { key: 'dday',     label: 'D-Day 카운트다운' },
    { key: 'program',  label: '프로그램 (타임라인)' },
    { key: 'gallery',  label: '갤러리' },
    { key: 'venue',    label: '예식안내 · 오시는 길' },
    { key: 'meal',     label: '식사/피로연 안내' },
    { key: 'dresscode', label: '드레스코드 스와치', opt: true, block: 'dresscode',
      desc: '붓 터치 컬러 견본과 안내 문구' },
    { key: 'form',     label: '신청 폼 (참석 여부)', opt: true, block: 'form',
      desc: '외부 신청서(구글폼 등)로 연결하는 버튼' },
    { key: 'contacts', label: '축하 연락 버튼' },
    { key: 'contactcard', label: '연락처 봉투', opt: true, block: 'contactcard',
      desc: '봉투를 열어 전화번호를 보여 줍니다' },
    { key: 'rsvp',     label: 'RSVP 참석여부' },
    { key: 'guestbook',label: '방명록' },
    { key: 'accounts', label: '마음전하기(계좌)' },
    { key: 'intro',    label: '인트로' },
    { key: 'bgm',      label: 'BGM 플레이어' }
  ];

  var SECTION_DEFAULT_ON = {
    main: true, greeting: true, calendar: true, dday: true, gallery: true,
    venue: true, meal: false, contacts: true, rsvp: true, guestbook: true,
    accounts: true, intro: false, bgm: true,
    program: true,
    dresscode: false, form: false, contactcard: false
  };

  /* ── 2. 탭 ─────────────────────────────────────────────────────────────── */
  var TABS = [
    { key: 'intro',     label: '인트로' },
    { key: 'main',      label: '메인' },
    { key: 'greeting',  label: '초대 문구' },
    { key: 'calendar',  label: '달력' },
    { key: 'gallery',   label: '갤러리' },
    { key: 'venue',     label: '예식 안내' },
    { key: 'contacts',  label: '연락처' },
    { key: 'rsvp',      label: 'RSVP' },
    { key: 'guestbook', label: '방명록' },
    { key: 'accounts',  label: '마음 전하기' },
    { key: 'theme',     label: '테마·오프닝' },
    { key: 'sections',  label: '항목 구성' }
  ];

  /* ── 3. 테마 · 오프닝 · 클로징 ─────────────────────────────────────────── */
  var THEMES = [
    { value: 'wine',     label: '와인',     desc: '딥 버건디 · 웜 크림',       color: '#4E1218' },
    { value: 'charcoal', label: '블랙',     desc: '딥 블랙 · 웜 크림',         color: '#121110' },
    { value: 'forest',   label: '딥그린',   desc: '딥 포레스트 · 웜 크림',     color: '#162920' },
    { value: 'navy',     label: '딥네이비', desc: '딥 미드나잇 · 웜 크림',     color: '#121C2D' },
    { value: 'light',    label: '아이보리', desc: '아이보리 종이 · 차콜 잉크', color: '#FAF6EE' },
    { value: 'gray',     label: '포그',     desc: '저채도 그레이 · 차콜',      color: '#F6F6F4' },
    { value: 'mint',     label: '세이지',   desc: '세이지 그린 · 차콜',        color: '#F1F3EA' }
  ];

  var OPENINGS = [
    { value: 'tv',        label: '레트로 TV' },
    { value: 'editorial', label: '에디토리얼' },
    { value: 'frame',     label: '빈티지 저널' },
    { value: 'type',      label: '레터링' },
    { value: 'snap',      label: '레트로 스냅' },
    { value: 'noir',      label: '느와르' }
  ];

  var CLOSINGS = [
    { value: 'letter',    label: '레터' },
    { value: 'polaroid',  label: '포토' },
    { value: 'editorial', label: '매거진' }
  ];

  /* 오프닝별 기본 문구 — 템플릿(config.js) 기본값과 같습니다. */
  var OPENING_DEFAULTS = {
    editorial: { kicker: 'THE WEDDING OF', script: "You're invited" },
    frame:     { the: 'The', headline: 'WEDDING', day: 'day' },
    tv:        { line1: "YOU'RE INVITED", line2: 'TO THE WEDDING OF', cta: 'OPEN INVITATION' },
    type:      { kicker: 'THE WEDDING INVITATION', script: 'save the date', foot: 'INVITATION' },
    snap:      { script: 'our first day' },
    noir:      { label: 'THE WEDDING INVITATION' }
  };

  /* ── 4. 기본값 ─────────────────────────────────────────────────────────── */
  var DEFAULT_DATA = {
    intro: { enabled: false, text: '' },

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
      deadline: '5월 1일까지 회신 부탁드립니다.'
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

    theme: { mode: 'light', opening: 'tv', closing: 'letter' },

    bgm: { title: 'Spring Letter' },

    /* ── 섹션 추가 블록 (편집기 [섹션 추가]로 넣을 때 켜집니다) ─────────── */
    form: {
      enabled: false,
      title: '참석 여부와 식사 선택',
      note: '신청서에 참석 여부와 식사 선택을 남겨 주세요.\n' +
        '자리와 식사를 준비하는 데 큰 도움이 됩니다.',
      button: '신청서 작성하기',
      url: ''            /* 구글폼 등 외부 신청서 주소. 비우면 이 청첩장의 RSVP로 연결됩니다. */
    },

    contactcard: {
      enabled: false,
      title: '',
      note: '궁금한 점은 편하게 연락 주세요.',
      role: '신랑',
      name: '김도윤',
      phone: '010-2345-6789',
      script: 'with love'
    },

    dresscode: {
      enabled: false,
      title: '',
      note: '특별한 날, 함께 어울리는 색으로 와 주시면\n더없이 기쁘겠습니다.',
      colors: ['#4E1218', '#8A7A5F', '#EDE4D4']   /* 붓 터치 견본 (2~3개) */
    },

    sections: SECTIONS.filter(function (s) { return !s.opt; }).map(function (s) {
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

  /* 섹션 목록은 저장된 순서를 존중하되,
     · 예전 데이터(섹션 순서 필드가 없거나 일부만 있는 경우)에는 빠진 기본 항목을 '원래 자리'에 채웁니다.
     · opt(블록) 항목은 자동으로 채우지 않습니다 — 편집기에서 추가한 것만 남습니다. */
  function sectionMeta(key) {
    return SECTIONS.filter(function (m) { return m.key === key; })[0] || null;
  }
  function normalizeSections(saved, edited) {
    var list = Array.isArray(saved) ? saved : [];
    var out = [];
    var seen = {};
    list.forEach(function (s) {
      if (!s || !s.key) return;
      var meta = sectionMeta(s.key);
      if (!meta || seen[s.key]) return;
      seen[s.key] = 1;
      out.push({
        key: s.key, label: meta.label, fixed: !!meta.fixed, opt: !!meta.opt,
        enabled: meta.fixed ? true : (s.enabled === undefined ? !!SECTION_DEFAULT_ON[s.key] : !!s.enabled)
      });
    });
    /* 빠진 기본 항목은 앞선 항목 바로 뒤에 끼워 넣습니다 (기존 화면 순서를 그대로 유지)
       단, 편집기에서 목록을 직접 고친 데이터(sectionsEdited)에는 채우지 않습니다. */
    SECTIONS.forEach(function (m, ci) {
      if (edited) return;
      if (seen[m.key] || m.opt) return;
      var at = out.length;
      for (var i = ci - 1; i >= 0; i--) {
        var prev = -1;
        for (var j = 0; j < out.length; j++) { if (out[j].key === SECTIONS[i].key) { prev = j; break; } }
        if (prev >= 0) { at = prev + 1; break; }
      }
      out.splice(at, 0, {
        key: m.key, label: m.label, fixed: !!m.fixed, opt: false,
        enabled: !!SECTION_DEFAULT_ON[m.key]
      });
      seen[m.key] = 1;
    });
    return out;
  }

  /* 블록(form/contactcard/dresscode)의 enabled 를 섹션 목록과 맞춥니다. */
  var BLOCK_KEYS = { form: 'form', contactcard: 'contactcard', dresscode: 'dresscode' };
  function syncBlocks(d) {
    Object.keys(BLOCK_KEYS).forEach(function (key) {
      var sec = d.sections.filter(function (s) { return s.key === key; })[0];
      if (!d[key]) d[key] = {};
      d[key].enabled = !!(sec && sec.enabled);
    });
    return d;
  }

  function normalizeData(raw) {
    var d = mergeData(DEFAULT_DATA, raw || {});
    d.sections = normalizeSections(d.sections, !!d.sectionsEdited);
    syncBlocks(d);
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

  /* ── 7. 사진 경로 ──────────────────────────────────────────────────────── */
  /* 기본 샘플 사진은 template/assets 안에 있습니다. 루트 페이지(w.html)에서
     상대경로가 깨지지 않도록 template/ 접두사를 붙입니다. */
  function asset(path) {
    var p = String(path || '');
    if (!p) return '';
    if (/^(https?:|data:|blob:)/.test(p)) return p;
    if (p.indexOf('assets/') === 0) return 'template/' + p;
    return p;
  }

  /* ── 8. 템플릿 config 변환 ─────────────────────────────────────────────── */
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

    var info = [];
    if (d.venue.meal.enabled) {
      info.push({ icon: 'meal', title: d.venue.meal.title || '식사 안내', text: d.venue.meal.text || '' });
    }

    var gallery = d.gallery.photos.map(function (src, i) {
      return { src: asset(src), thumb: asset(src), alt: '웨딩 사진 ' + (i + 1) };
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
      theme: { mode: d.theme.mode, accent: '', browserBar: '' },
      opening: Object.assign({ style: d.theme.opening }, OPENING_DEFAULTS),
      /* 항목 순서·표시 여부와 추가 블록 — 공개 페이지·미리보기가 같은 값을 씁니다 */
      sections: (d.sections || []).map(function (s) {
        return { key: s.key, label: s.label, enabled: !!s.enabled };
      }),
      form: {
        enabled: !!d.form.enabled,
        title: d.form.title, note: d.form.note,
        button: d.form.button, url: d.form.url
      },
      contactcard: {
        enabled: !!d.contactcard.enabled,
        title: d.contactcard.title, note: d.contactcard.note,
        role: d.contactcard.role, name: d.contactcard.name,
        phone: d.contactcard.phone, script: d.contactcard.script
      },
      dresscode: {
        enabled: !!d.dresscode.enabled,
        title: d.dresscode.title, note: d.dresscode.note,
        colors: (d.dresscode.colors || []).slice(0, 3)
      },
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
        track: 'piano',
        customAudioDataUrl: '',
        url: '',
        title: d.bgm.title || 'Spring Letter',
        artist: 'for the wedding day',
        autoplay: true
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
    OPENINGS: OPENINGS,
    CLOSINGS: CLOSINGS,
    DEFAULT_DATA: DEFAULT_DATA,
    DEMO_INVITATION: DEMO_INVITATION,
    DEMO_RSVPS: DEMO_RSVPS,
    DEMO_GUESTBOOK: DEMO_GUESTBOOK,
    DEMO_SLUGS: DEMO_SLUGS,
    mergeData: mergeData,
    normalizeData: normalizeData,
    normalizeSections: normalizeSections,
    syncBlocks: syncBlocks,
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
