/* ============================================================================
 *  WEDDING DAY v2 — 모바일 청첩장 설정 파일
 *  ----------------------------------------------------------------------------
 *  이 파일 하나만 수정하면 청첩장 전체가 바뀝니다. HTML/CSS/JS는 건드릴 필요 없습니다.
 *  · 문자열은 반드시 작은따옴표(') 또는 큰따옴표(")로 감싸 주세요.
 *  · 각 줄 끝의 쉼표(,)를 지우면 화면이 비어 버립니다. 주의하세요.
 *  · 사진은 assets/photos 폴더에 넣고 'assets/photos/파일명.jpg' 처럼 적습니다.
 * ==========================================================================*/

const WEDDING_CONFIG = {

  /* ── 0. 사업자용 미리보기 모드 ───────────────────────────────────────────── */
  // true  : 화면 아래에 [DARK/LIGHT] [시작화면 3종] 전환 바가 떠서 시안을 바로 보여줄 수 있습니다.
  // false : 전환 바가 사라집니다. ★ 고객에게 납품할 때는 반드시 false 로 바꾸세요.
  demoMode: true,

  /* ── 1. 페이지 기본 정보 (브라우저 탭, 카카오톡 공유 미리보기) ───────────── */
  meta: {
    title: '김도윤 · 이하윤 결혼합니다',
    description: '2027년 5월 15일 토요일 오후 1시 · 더 채플 서울 그레이스홀',
    // 배포 후 실제 주소를 넣으면 공유 시 미리보기 카드가 정확해집니다.
    url: 'https://zini59.github.io/wedding-invitation/',
    // 카카오톡 공유 썸네일 (1200×630 권장). 비우면 메인 사진을 사용합니다.
    ogImage: ''
  },

  /* ── 2. 테마 (5종) ──────────────────────────────────────────────────────── */
  theme: {
    // 'dark'  : 딥 차콜 + 크림 아이보리 + 샴페인 골드 (기본값 · 고급스러운 톤)
    // 'light' : 웜 화이트 + 진한 차콜 (아워스페이퍼 화이트 무드 · 글씨는 선명하게)
    // 'wine'  : 딥 와인/버건디 벨벳 + 크림 + 앤티크 골드 (레퍼런스 2·3·4·6번 톤)
    // 'gray'  : 세련된 연그레이 + 페터 실버 몰딩 (저채도 에디토리얼)
    // 'mint'  : 차분하고 화사한 세이지/민트 + 앤티크 브라스
    mode: 'dark',
    // 포인트 색을 직접 바꾸고 싶을 때만 채우세요. 비우면 테마 기본 골드를 씁니다.
    accent: '',
    // 브라우저 상단 주소창 색 (모바일). 비우면 테마 기본 배경색을 씁니다.
    browserBar: ''
  },

  /* ── 3. 시작 화면 (오프닝) 8종 ─────────────────────────────────────────── */
  //  모두 '실제 인쇄물' 톤입니다. 금속 광택 없이 종이 결·엠보싱·그림자로만 입체를 냅니다.
  opening: {
    // 'emboss-frame'   : 종이를 눌러 올린 무채색 엠보싱 프레임 + 사진 창 (기본값)
    // 'envelope'       : 편지 봉투 — 플랩이 열리며 사진 카드가 올라옵니다
    // 'ribbon-letter'  : 순백 카드 + 가로 새틴 리본 + 중앙 세리프 이름
    // 'contact-sheet'  : 검정 콘택트 시트 4컷 + 필름 가장자리 인쇄
    // 'polaroid'       : 벽에 살짝 기울어 붙은 폴라로이드 + 손글씨 한 줄
    // 'lace-ribbon'    : 레이스 테두리 + 새틴 리본 + 스티치 카드
    // 'sheer-drape'    : 흰 시어 원단이 화면을 채우고 중앙 창에 사진
    // 'ring-binder'    : 금속 링 세 개로 묶인 아카이브 페이지
    style: 'emboss-frame',

    embossFrame: {
      kicker: 'THE WEDDING OF',   // 프레임 위 작은 문구
      inscription: 'Save the Date' // 프레임 아래 필기체 한 줄
    },
    envelope: {
      cardTop: '',                 // 카드 상단 문구 (비우면 날짜)
      brand: '',                   // 봉투 아래 브랜드/이름 (비우면 영문 이름)
      tapLabel: 'TAP TO OPEN'      // 닫힌 상태 안내
    },
    ribbonLetter: {
      script: 'Save the Date'      // 카드 위 필기체 한 줄
    },
    contactSheet: {
      label: '2027 · SEOUL · FILM 400',  // 시트 위 가장자리 인쇄
      stock: 'KODAK 400TX · 35mm',
      frames: 4                          // 2~4컷
    },
    polaroid: {
      script: 'our first day',     // 사진 아래 손글씨
      tape: true                   // 위쪽 마스킹 테이프
    },
    laceRibbon: {
      script: 'Together with our families'
    },
    sheerDrape: {
      script: 'Two hearts, one day'
    },
    ringBinder: {
      label: 'WEDDING ARCHIVE'
    }
  },

  /* ── 3-2. 하단 클로징 (3종) ────────────────────────────────────────────── */
  //  청첩장 맨 아래 마지막 인사입니다. 그 아래 브랜드 푸터와 구분됩니다.
  closing: {
    // 'letter'    : 마지막 인사 + 모노그램 엠보싱 + 리본
    // 'polaroid'  : 마지막 사진 폴라로이드 + 손글씨 사인
    // 'editorial' : FIG 넘버·크레딧으로 끝나는 매거진 마무리
    style: 'letter',
    letter: {
      script: 'Thank you',
      line: '두 사람의 첫날을 함께해 주셔서 감사합니다.\n보내 주신 마음 오래 간직하겠습니다.'
    },
    polaroid: {
      script: ''                   // 비우면 with love, D & H
    },
    editorial: {
      fig: 'FIG.03',
      label: 'THE END',
      line: '함께해 주신 모든 분께 감사드립니다.\n오늘의 이 장면을 오래 기억하겠습니다.',
      photography: '',
      artDirection: ''
    }
  },

  /* ── 3-0. 신랑·신부 이름 개별 배치 (커버) ──────────────────────────────── */
  // 스플래시 · 액자 · 바로크 · 에디토리얼 커버에 적용됩니다. (필름 커버는 한 줄 배치)
  // align  : 'left' | 'center' | 'right'  — 이름 정렬
  // size   : 글자 크기(px). 0 이면 커버 기본 크기
  // width  : 이름이 움직일 수 있는 가로 범위(%). 작게 주면 그 안에서만 정렬됩니다
  // offsetX / offsetY : 좌우 · 상하 미세 이동(px, 음수 가능)
  coupleLayout: {
    groom: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
    amp:   { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 },
    bride: { align: 'center', size: 0, width: 100, offsetX: 0, offsetY: 0 }
  },

  /* ── 3-1. 커버 공통 정보 ───────────────────────────────────────────────── */
  cover: {
    kicker: 'THE WEDDING OF',      // 커버 상단 작은 문구
    title: 'WEDDING DAY',          // (액자·필름 커버의 보조 타이틀)
    photo: 'assets/photos/cover.jpg',
    // 세로형 사진 비율: '4 / 5' · '3 / 4' · '1 / 1'
    photoRatio: '4 / 5',
    filmLabel: '2027 · SEOUL · FILM 400'
  },

  /* ── 4. 신랑 / 신부 / 혼주 ──────────────────────────────────────────────── */
  groom: {
    name: '김도윤',
    englishName: 'DOYUN',
    relation: '장남',              // 장남 · 차남 · 아들 · 삼남
    phone: '010-2345-6789',
    father: { name: '김상원', phone: '010-2345-1111' },
    mother: { name: '이정아', phone: '010-2345-2222' }
    // 한 분만 계실 때:  father: null,  mother: { ... }
  },

  bride: {
    name: '이하윤',
    englishName: 'HAYUN',
    relation: '장녀',              // 장녀 · 차녀 · 딸
    phone: '010-9876-5432',
    father: { name: '이해성', phone: '010-9876-1111' },
    mother: { name: '최은주', phone: '010-9876-2222' }
  },

  /* ── 5. 예식 정보 ──────────────────────────────────────────────────────── */
  wedding: {
    // 반드시 'YYYY-MM-DDTHH:mm:ss+09:00' 형식 (D-Day·달력 계산에 사용됩니다)
    dateISO: '2027-05-15T13:00:00+09:00',
    venue: '더 채플 서울',
    hall: '3층 그레이스홀',
    address: '서울특별시 강남구 언주로 508',
    addressDetail: '더 채플 서울 3층 그레이스홀',
    lat: 37.5045,
    lng: 127.0390,
    // 지도 버튼에 쓰이는 장소 검색어 (도로명 주소 또는 건물명)
    mapQuery: '더 채플 서울'
  },

  /* ── 6. 초대의 글 ──────────────────────────────────────────────────────── */
  invitation: {
    quote: '한 사람이 다른 한 사람의 하루가 되어,\n서로의 계절을 함께 걷겠습니다.',
    quoteBy: '두 사람의 약속 중에서',
    // 줄바꿈은 \n 으로. 화면에서 그대로 줄이 바뀝니다.
    message:
      '서로 다른 계절을 걸어온 두 사람이\n' +
      '이제 같은 하루를 걷기로 했습니다.\n\n' +
      '낯선 길도 함께면 풍경이 되듯,\n' +
      '남은 날들도 나란히 걸어가겠습니다.\n\n' +
      '봄볕이 좋은 오후, 저희의 첫날에\n' +
      '따뜻한 걸음으로 와 주세요.\n' +
      '오시는 발걸음이 저희에게는 가장 큰 축하입니다.'
  },

  /* ── 7. 갤러리 ─────────────────────────────────────────────────────────── */
  // 순서대로 노출됩니다. thumb을 비우면 원본을 축소해 씁니다.
  gallery: [
    { src: 'assets/photos/gallery-1.jpg', thumb: 'assets/thumbs/gallery-1.jpg', alt: '두 사람의 손과 반지' },
    { src: 'assets/photos/gallery-2.jpg', thumb: 'assets/thumbs/gallery-2.jpg', alt: '부케' },
    { src: 'assets/photos/gallery-3.jpg', thumb: 'assets/thumbs/gallery-3.jpg', alt: '햇살 아래 베일' },
    { src: 'assets/photos/gallery-4.jpg', thumb: 'assets/thumbs/gallery-4.jpg', alt: '예식장 테이블' },
    { src: 'assets/photos/gallery-5.jpg', thumb: 'assets/thumbs/gallery-5.jpg', alt: '야외 예식 의자' },
    { src: 'assets/photos/gallery-6.jpg', thumb: 'assets/thumbs/gallery-6.jpg', alt: '장미 한 송이' },
    { src: 'assets/photos/gallery-7.jpg', thumb: 'assets/thumbs/gallery-7.jpg', alt: '건배' },
    { src: 'assets/photos/gallery-8.jpg', thumb: 'assets/thumbs/gallery-8.jpg', alt: '들판의 두 사람' },
    { src: 'assets/photos/gallery-9.jpg', thumb: 'assets/thumbs/gallery-9.jpg', alt: '신부와 부케' }
  ],

  /* ── 8. 오시는 길 ──────────────────────────────────────────────────────── */
  location: {
    notice: '주차장 입구는 건물 후문 쪽에 있습니다.',
    // 아이콘: subway · bus · shuttle · car · walk · info
    transit: [
      { icon: 'subway', label: '지하철', text: '3호선 압구정역 4번 출구 → 도보 7분\n분당선 강남구청역 2번 출구 → 도보 9분' },
      { icon: 'bus', label: '버스', text: '간선 143 · 145 · 401 / 지선 4212\n"언주로입구" 정류장 하차' },
      { icon: 'shuttle', label: '셔틀', text: '예식 1시간 전부터 30분 간격 운행\n압구정역 4번 출구 앞 승차' },
      { icon: 'car', label: '주차', text: '건물 지하 1~3층 · 2시간 무료\n안내데스크에 차량 번호를 알려 주세요' }
    ]
  },

  /* ── 9. 안내 카드 (식사 · 포토부스 등) ─────────────────────────────────── */
  // 아이콘: meal · camera · dress · info · gift · parking
  // Information 섹션 카드 + '식사·주차 안내' 모달에 함께 쓰입니다.
  info: [
    { icon: 'meal', title: '식사 안내', text: '예식 후 3층 연회홀에서\n뷔페로 준비했습니다.' },
    { icon: 'parking', title: '주차 안내', text: '건물 지하 1~3층\n2시간 무료 주차' },
    { icon: 'camera', title: '포토부스', text: '2층 로비에서 사진을\n남겨 주세요.' },
    { icon: 'dress', title: '드레스 코드', text: '아이보리 · 베이지 톤으로\n맞춰 주시면 좋아요.' }
  ],

  /* ── 10. 마음 전하실 곳 (계좌) ─────────────────────────────────────────── */
  accounts: {
    note: '참석이 어려우신 분들의 마음만으로도 충분히 감사합니다.\n부득이하게 축의금을 전하실 분들을 위해 계좌를 남겨 둡니다.',
    groom: [
      { holder: '김도윤', bank: '국민은행', number: '123-456-789012' },
      { holder: '김상원', bank: '신한은행', number: '110-123-456789', relation: '부' }
    ],
    bride: [
      { holder: '이하윤', bank: '우리은행', number: '1002-123-456789' },
      { holder: '최은주', bank: '하나은행', number: '123-456789-01234', relation: '모' }
    ]
  },

  /* ── 11. RSVP (참석 여부) ──────────────────────────────────────────────── */
  rsvp: {
    // false 로 바꾸면 참석 여부 섹션이 통째로 사라집니다.
    enabled: true,
    note: '참석 여부를 남겨 주시면\n자리와 식사를 준비하는 데 큰 도움이 됩니다.',
    // 비워 두면 "전송된 것처럼" 완료 화면만 보여 줍니다(데모).
    // 실제 수집: Formspree 주소 또는 Google Apps Script 웹앱 URL을 넣으세요.
    endpoint: '',
    // 구글폼으로 받고 싶다면 주소를 넣으세요. 넣으면 폼 대신 버튼이 표시됩니다.
    googleFormUrl: '',
    deadlineText: '5월 1일까지 회신 부탁드립니다.',
    privacy: '성함, 연락처, 참석 인원은 예식 준비(좌석·식사 배정) 목적으로만 사용되며,\n예식 후 30일 이내에 모두 파기합니다.'
  },

  /* ── 12. 배경 음악 ─────────────────────────────────────────────────────── */
  bgm: {
    // ① 내장곡 3종 중 선택 — 음원 파일이 없어도 브라우저가 직접 연주합니다.
    //    'piano'      잔잔한 피아노 아르페지오
    //    'musicbox'   따뜻한 오르골 · 하프
    //    'waltz'      로맨틱 왈츠 (3/4 박자)
    track: 'piano',
    // ② 직접 첨부한 음원(base64 data URI). 비어 있으면 위 내장곡을 씁니다.
    //    editor.html 에서 mp3/m4a 파일을 고르면 이 값이 자동으로 채워집니다.
    customAudioDataUrl: '',
    // ③ mp3 주소(URL). 첨부 파일이 없을 때 이 주소를 재생합니다.
    url: '',
    title: 'Spring Letter',
    artist: 'for the wedding day',
    // true: 첫 화면에서 스크롤/터치하면 자동 재생 시도
    autoplay: true
  },

  /* ── 13. 공유하기 ──────────────────────────────────────────────────────── */
  share: {
    // 카카오톡 공유를 쓰려면 developers.kakao.com 에서 JavaScript 키를 발급받아 입력하세요.
    // 비워 두면 "링크 복사 → 카카오톡 붙여넣기" 안내가 표시됩니다.
    kakaoKey: '',
    kakaoTitle: '김도윤 · 이하윤 결혼합니다',
    kakaoDescription: '2027년 5월 15일 토요일 오후 1시 · 더 채플 서울'
  },

  /* ── 14. 푸터 / 브랜드 ─────────────────────────────────────────────────── */
  brand: {
    show: true,
    name: 'YEGENIE STUDIO',
    tagline: 'MOBILE WEDDING INVITATION',
    link: '',                       // 인스타그램·스튜디오 주소 (비우면 링크 없음)
    linkLabel: 'INSTAGRAM',
    copyright: '© 2027 YEGENIE STUDIO. All rights reserved.'
  }
};

/* app.js 가 읽어 갈 수 있도록 전역에 등록합니다. (이 줄은 지우지 마세요) */
window.WEDDING_CONFIG = WEDDING_CONFIG;
