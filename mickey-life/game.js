'use strict';
/* ==========================================================================
   미키의 생활 — PHOTOREAL FINAL EDITION (PR #17)
   1991 《존의 사생활》 오마주 → 2027 서울 실사 스테이지 인생 레이스
   ========================================================================== */

/* ---------- UTILS ---------- */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(Math.abs(n)).toLocaleString('ko-KR');
const won = (n) => (n < 0 ? '−' : '') + fmt(n) + '원';
function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/* ---------- CONSTANTS ---------- */
const SAVE_KEY = 'mickey-life-save-v4';
const MB_KEY = 'mickey-life-mb';
const SOUND_KEY = 'mickey-life-sound';
const THEME_KEY = 'mickey-life-theme';   /* '' / 'light' = ☀️ 낮의 서울(기본), 'dark' = 🌙 밤의 서울 */
const WEEKS_HOURS = 60;
const MAX_WEEKS = 16;
const SHIFT_HOURS = 8;            /* 8시간 근무 = 1교대 */
const WORK_HUNGER = 20;           /* 8시간 근무 후 포만감 감소 */
const WORK_RELAX = 4;             /* 8시간 근무 후 행복(휴식) 감소 */
const WORK_STRESS = 15;           /* 8시간 근무 후 스트레스 증가 */
const CLASS_HOURS = 3;
const MOVE_HOURS = 3;             /* 이사(계약·짐 싸기) 시간 */
const CLOTHING_HOURS = 2;         /* 의상 구매·피팅 시간 */
const ITEM_HOURS = 1;             /* 쇼핑·취미·가전·자동차 구매 시간 */
const BANK_HOURS = 1;             /* 예적금·대출·투자 거래 시간 */
const BASE_LIVING = 120000;       /* 매주 기본 식비·생활비 */
const LIVING_PER_HOUSE = 20000;   /* 주거 단계별 추가 생활비 */
const RELAX_CAP = 60;
const MAX_LOAN = 5000000;
const SAVINGS_RATE = 0.01;        /* 주 1% — 과한 패시브 소득 억제 */
const LOAN_RATE = 0.04;
const pctTxt = (v) => (Math.round(v * 1000) / 10) + '%';

const BUILDINGS = {
  burger:  { id: 'burger',  emoji: '🍔', name: '버거·카페',        short: '버거',  blurb: '수제버거 · 카페 · 21가지 메뉴',            bg: 'assets/bg-burger.jpg',  npc: 'assets/npc-burger.jpg',  npcName: '알바 매니저 김햇살', npcShort: '김햇살 매니저' },
  company: { id: 'company', emoji: '🏢', name: '회사·취업센터',     short: '회사',  blurb: '커리어 16단계 · 사이드 프로젝트 3종',      bg: 'assets/bg-company.jpg', npc: 'assets/npc-company.jpg', npcName: 'HR 팀장 박까칠',     npcShort: '박까칠 팀장' },
  school:  { id: 'school',  emoji: '🎓', name: '대학교·평생교육원', short: '대학',  blurb: '부트캠프 → AI 자격증 → 학·석·박사',        bg: 'assets/bg-school.jpg',  npc: 'assets/npc-school.jpg',  npcName: '열정 교수님 정연구', npcShort: '정연구 교수' },
  shop:    { id: 'shop',    emoji: '👔', name: '쇼핑몰·백화점',     short: '쇼핑',  blurb: '패션·가전·자동차·여행·취미 33종',          bg: 'assets/bg-shop.jpg',    npc: 'assets/npc-shop.jpg',    npcName: '스타일리스트 윤센스', npcShort: '윤센스 스타일리스트' },
  realty:  { id: 'realty',  emoji: '🏠', name: '부동산·분양라운지', short: '부동산', blurb: '반지하 → 한강뷰 → 펜트하우스 6단계',        bg: 'assets/bg-realty.jpg',  npc: 'assets/npc-realty.jpg',  npcName: '공인중개사 오능글',   npcShort: '오능글 중개사' },
  bank:    { id: 'bank',    emoji: '🏦', name: '프라이빗 뱅크',     short: '은행',  blurb: '예적금 · 대출 · ETF·주식 투자',            bg: 'assets/bg-bank.jpg',    npc: 'assets/npc-bank.jpg',    npcName: '지점장 최냉철',       npcShort: '최냉철 지점장' },
  park:    { id: 'park',    emoji: '🌳', name: '한강 공원·카페',    short: '공원',  blurb: '산책 · 러닝 · 피크닉 · 힐링 스파',          bg: 'assets/bg-park.jpg',    npc: 'assets/npc-park.jpg',    npcName: '바리스타 겸 코치 한활력', npcShort: '한활력 코치' },
};
const BUILDING_ORDER = ['burger', 'company', 'school', 'shop', 'realty', 'bank', 'park'];

/* 4인 플레이어블 캐릭터 — 각자 전용 실사 세트(5벌: worn / casual / street / suit / ceo) */
const CHAR_OUTFITS = {
  miki:   { worn: 'assets/hero-worn.webp',        casual: 'assets/hero-casual.webp',        street: 'assets/hero-street.webp',        suit: 'assets/hero-suit.webp',        ceo: 'assets/hero-ceo.webp' },
  sujin:  { worn: 'assets/char-sujin-worn.webp',  casual: 'assets/char-sujin-casual.webp',  street: 'assets/char-sujin-street.webp',  suit: 'assets/char-sujin-suit.webp',  ceo: 'assets/char-sujin-ceo.webp' },
  gihong: { worn: 'assets/char-gihong-worn.webp', casual: 'assets/char-gihong-casual.webp', street: 'assets/char-gihong-street.webp', suit: 'assets/char-gihong-suit.webp', ceo: 'assets/char-gihong-ceo.webp' },
  jimin:  { worn: 'assets/char-jimin-worn.webp',  casual: 'assets/char-jimin-casual.webp',  street: 'assets/char-jimin-street.webp',  suit: 'assets/char-jimin-suit.webp',  ceo: 'assets/char-jimin-ceo.webp' },
};
const OUTFIT_KEYS = ['worn', 'casual', 'street', 'suit', 'ceo'];

/* 실사 에셋 목록 (검증용 — 캐릭터 4인×5벌 + 존 5종 + 배경·집·NPC) */
const HERO_IMGS = Object.keys(CHAR_OUTFITS).flatMap((c) => OUTFIT_KEYS.map((o) => CHAR_OUTFITS[c][o]));
const JOHN_IMGS = ['assets/john-worn.webp', 'assets/john-casual.webp', 'assets/john-street.webp', 'assets/john-suit.webp', 'assets/john-ceo.webp'];
const BG_IMGS = ['assets/bg-burger.jpg', 'assets/bg-company.jpg', 'assets/bg-school.jpg', 'assets/bg-shop.jpg', 'assets/bg-realty.jpg', 'assets/bg-bank.jpg', 'assets/bg-park.jpg'];
const HOUSE_IMGS = ['assets/house-1.jpg', 'assets/house-2.jpg', 'assets/house-3.jpg', 'assets/house-4.jpg'];
const ASSET_LIST = [...HERO_IMGS, ...JOHN_IMGS, ...BG_IMGS, ...HOUSE_IMGS, ...BUILDING_ORDER.map((b) => BUILDINGS[b].npc)];

const GOAL_PRESETS = {
  easy:   { key: 'easy',   name: '쉬움', emoji: '🌱', desc: '부담 없이 입문',     wealth: 2000000,  happiness: 50, edu: 1, career: 2 },
  normal: { key: 'normal', name: '보통', emoji: '🔥', desc: '표준 인생 레이스',   wealth: 5000000,  happiness: 65, edu: 3, career: 8 },
  hard:   { key: 'hard',   name: '하드', emoji: '💎', desc: '박사·CEO·한강뷰',    wealth: 15000000, happiness: 90, edu: 5, career: 16 },
};
const GOAL_LIMITS = {
  wealth: { min: 1000000, max: 100000000, step: 1000000 },
  happiness: { min: 20, max: 100, step: 5 },
  edu: { min: 1, max: 5, step: 1 },
  career: { min: 1, max: 16, step: 1 },
};

const EDU_LEVELS = [
  { short: '고졸', name: '고졸', emoji: '🏫' },
  { short: '부트캠프', name: '온라인 부트캠프 수료', emoji: '💻' },
  { short: 'AI 자격증', name: 'AI 활용 자격증', emoji: '📜' },
  { short: '실무 학사', name: '실무 학사 (IT·경영)', emoji: '🎓' },
  { short: '석사', name: '석사 (AI·데이터)', emoji: '🔬' },
  { short: '박사', name: '박사 (AI·경영)', emoji: '🎖️' },
];
const DEGREES = [
  { id: 'bootcamp', emoji: '💻', name: '온라인 부트캠프', school: '패스트캠퍼스 온라인', hours: 6, cost: 100000, desc: '비전공자도 6시간이면 수료! IT·기획 실무 기초.' },
  { id: 'aicert', emoji: '📜', name: 'AI 활용 자격증', school: '생성형 AI 활용능력 시험', hours: 9, cost: 250000, desc: 'AI 도구로 일하는 법 — 요즘 회사가 제일 찾는 스킬.' },
  { id: 'bachelor', emoji: '🎓', name: '실무 학사 (IT·경영)', school: '사이버 평생교육원', hours: 18, cost: 1000000, desc: '프로덕트 리드·데이터 자리를 여는 실무 학위.' },
  { id: 'master', emoji: '🔬', name: '석사 (AI·데이터)', school: 'AI 대학원 야간 과정', hours: 24, cost: 2500000, desc: 'AI 엔지니어·테크 리드의 기본 스펙.' },
  { id: 'phd', emoji: '🎖️', name: '박사 (AI·경영)', school: '글로벌 AI 경영대학원', hours: 30, cost: 4000000, desc: 'AI 아키텍트·대표이사 자리의 마지막 관문.' },
];

/* 수강 계획 — '수강 중'이면 남은 과정 시간과 이번 주 남은 시간 중 가능한 만큼(1~3h) 이어 듣기,
   신규 강의는 과정 전체 시간(d.hours)을 한 번에 수강한다. */
function classPlan(s, deg) {
  const inProgress = s.eduProg > 0;
  const remainCourse = Math.max(0, deg.hours - s.eduProg);
  const rem = Math.max(0, s.hoursLeft);
  if (inProgress) {
    if (remainCourse === 0) return { inProgress: true, remainCourse: 0, step: 0, required: 0, canTime: true };
    const step = Math.min(CLASS_HOURS, remainCourse, rem);
    return { inProgress: true, remainCourse, step, required: step > 0 ? step : Math.min(CLASS_HOURS, remainCourse), canTime: rem >= 1 };
  }
  return { inProgress: false, remainCourse: deg.hours, step: deg.hours, required: deg.hours, canTime: rem >= deg.hours };
}

/* 직업 16단계 — 시급(원/시간), 필요 학력·복장 */
const JOBS = [
  null,
  { level: 1,  emoji: '🏪', name: '편의점 알바',        wage: 10500, reqEdu: 0, reqCloth: 1, desc: '첫 알바의 설렘 — 성실함이 무기!' },
  { level: 2,  emoji: '☕', name: '카페 바리스타',      wage: 11500, reqEdu: 0, reqCloth: 1, desc: '라떼 아트와 함께 커피 향 가득한 하루.' },
  { level: 3,  emoji: '🛵', name: '배달 라이더',        wage: 14500, reqEdu: 0, reqCloth: 1, desc: '바람을 가르며 달린다. 많이 일할수록 많이 번다.' },
  { level: 4,  emoji: '🎨', name: '디자인 어시스턴트',  wage: 15500, reqEdu: 1, reqCloth: 2, desc: '스튜디오에서 툴을 손에 익히는 첫 걸음.' },
  { level: 5,  emoji: '📣', name: '마케팅 인턴',        wage: 16500, reqEdu: 1, reqCloth: 2, desc: '캠페인 기획의 A부터 Z까지 경험한다.' },
  { level: 6,  emoji: '🛠️', name: 'IT QA·테크 서포트',  wage: 19000, reqEdu: 1, reqCloth: 2, desc: '버그를 잡고 사용자를 구하는 히어로.' },
  { level: 7,  emoji: '💻', name: '주니어 개발자',      wage: 26000, reqEdu: 2, reqCloth: 2, desc: '첫 사수와 함께하는 실전 개발.' },
  { level: 8,  emoji: '📊', name: '데이터 분석가',      wage: 32000, reqEdu: 3, reqCloth: 2, desc: '숫자에서 인사이트를 캐내는 사람.' },
  { level: 9,  emoji: '📈', name: '그로스 PM',          wage: 38000, reqEdu: 3, reqCloth: 2, desc: '성장 지표를 설계하는 전략가.' },
  { level: 10, emoji: '🚀', name: '프로덕트 리드',      wage: 45000, reqEdu: 3, reqCloth: 3, desc: '팀을 이끄는 프로덕트의 캡틴. 정장이 교복.' },
  { level: 11, emoji: '🤖', name: 'AI 엔지니어',        wage: 58000, reqEdu: 4, reqCloth: 3, desc: '모델을 학습시키고 세상을 바꾼다.' },
  { level: 12, emoji: '🧭', name: '테크 리드',          wage: 70000, reqEdu: 4, reqCloth: 3, desc: '기술 조직의 방향을 결정한다.' },
  { level: 13, emoji: '🦄', name: '스타트업 창업가',    wage: 88000, reqEdu: 4, reqCloth: 4, desc: '내 아이디어로 회사를 세웠다.' },
  { level: 14, emoji: '🧠', name: 'AI 아키텍트·임원',   wage: 98000, reqEdu: 5, reqCloth: 4, desc: '회사의 AI 전략을 설계하는 핵심 임원.' },
  { level: 15, emoji: '🎬', name: '크리에이터·유튜버',  wage: 55000, reqEdu: 3, reqCloth: 2, desc: '구독자와 함께 만드는 브랜드. 사이드 수익까지.' },
  { level: 16, emoji: '👑', name: '대표이사 (CEO)',     wage: 135000, reqEdu: 5, reqCloth: 4, desc: '박사 + 임원룩 + 근성. 이제 당신이 주인공.' },
];
/* 현 직장에서 다음 단계 지원에 필요한 근무 시간 (index = 현재 career) */
const PROMOTE_HOURS = [0, 8, 8, 8, 10, 10, 10, 12, 12, 12, 14, 14, 14, 16, 16, 18, 0];

const CLOTHING = [
  { level: 0, name: '낡은 트레이닝복', emoji: '🧦', happy: 0, cost: 0, img: 'assets/hero-worn.webp', desc: '집에서 입던 낡은 트레이닝복. 면접에 가면… 아찔.' },
  { level: 1, name: '편한복 데일리룩', emoji: '👕', happy: 6, cost: 60000, img: 'assets/hero-casual.webp', desc: '어디에나 어울리는 편한 데일리룩. 알바 첫 출근룩!' },
  { level: 2, name: '캐주얼 OOTD', emoji: '🧥', happy: 10, cost: 150000, img: 'assets/hero-street.webp', desc: '2027 서울 스트릿 무드. IT 회사 입구 통과!' },
  { level: 3, name: '비즈니스 정장', emoji: '👔', happy: 16, cost: 450000, img: 'assets/hero-suit.webp', desc: '프로덕트 리드의 품격, 네이비 수트.' },
  { level: 4, name: '임원룩 테일러드 수트', emoji: '🕴️', happy: 28, cost: 1500000, img: 'assets/hero-ceo.webp', desc: '회의실 문을 열면 모두가 일어난다.' },
];

const FASHION = [
  { id: 'watch', emoji: '⌚', name: '골드 명품 시계', cost: 8000000, happy: 14, desc: '손목에서 빛나는 성공의 증표.' },
  { id: 'shades', emoji: '🕶️', name: '명품 선글라스', cost: 450000, happy: 5, desc: '캐주얼에도 임원룩에도 완벽한 마무리.' },
  { id: 'perfume', emoji: '🧴', name: '퍼스널 향수·그루밍', cost: 220000, happy: 4, desc: '첫인상을 바꾸는 은은한 시그니처 향.' },
  { id: 'streetEdition', emoji: '🧥', name: '스트릿 에디션 재킷', cost: 3000000, happy: 8, desc: '한정판 컬래버 재킷. 오늘의 OOTD 완성.' },
];

const APPLIANCES = [
  { id: 'aircleaner', emoji: '🌬️', name: '공기청정기', cost: 450000, happy: 5, desc: '미세먼지 걱정 끝, 집 안 공기가 달라진다.' },
  { id: 'robot', emoji: '🤖', name: '로봇청소기', cost: 700000, happy: 8, desc: '집안일 해방 — 쉬는 시간이 행복해진다.' },
  { id: 'washer', emoji: '🧺', name: '드럼세탁기·건조기', cost: 1100000, happy: 8, desc: '빨래 걱정 끝. 삶의 질 +1.' },
  { id: 'oled', emoji: '📺', name: '올레드 TV', cost: 1800000, happy: 12, desc: '주말 밤의 영화관이 우리 집에.' },
  { id: 'macbook', emoji: '💻', name: '맥북 프로 + AI 구독', cost: 2600000, happy: 12, desc: '작업도 취미도 AI와 함께. 생산성과 행복 모두 UP.' },
  { id: 'hub', emoji: '🏠', name: 'AI 홈허브', cost: 890000, happy: 6, desc: '조명·난방·음악을 목소리로. 스마트한 집.' },
  { id: 'coffee', emoji: '☕', name: '홈 커피 머신', cost: 650000, happy: 5, desc: '매일 아침 카페 라떼를 집에서.' },
  { id: 'gaming', emoji: '🎮', name: '게이밍 데스크 셋업', cost: 1300000, happy: 8, desc: '4K 모니터와 기계식 키보드, 나만의 성.' },
];

const CARS = [
  { id: 'kei', emoji: '🚗', name: '중고 경차 (모닝)', cost: 3500000, happy: 8, desc: '주차 걱정 없는 첫 차. 비 오는 날 출근이 편해진다.' },
  { id: 'sedan', emoji: '🚘', name: '준중형 세단', cost: 12000000, happy: 14, desc: '주말 드라이브가 하고 싶어지는 차.' },
  { id: 'suv', emoji: '🚙', name: '중형 SUV', cost: 28000000, happy: 20, desc: '가족 여행도 캠핑도 거뜬한 든든한 차.' },
  { id: 'ev', emoji: '⚡', name: '전기차 세단', cost: 55000000, happy: 28, desc: '조용하고 빠르고 스마트한 미래.' },
  { id: 'sports', emoji: '🏎️', name: '포르쉐급 스포츠카', cost: 160000000, happy: 45, desc: '한강 북단을 달리는 꿈의 슈퍼카.' },
];

const TRAVELS = [
  { id: 'osaka', emoji: '🏯', name: '오사카 2박 3일', cost: 690000, hours: 8, relax: 22, desc: '도톤보리 야경과 타코야키 투어.' },
  { id: 'tokyo', emoji: '🗼', name: '도쿄 3박 4일', cost: 890000, hours: 8, relax: 26, desc: '시부야·아오야마·긴자의 감각을 담아서.' },
  { id: 'hiroshima', emoji: '⛩️', name: '히로시마 2박 3일', cost: 750000, hours: 8, relax: 24, desc: '미야지마 토리이와 평화기념공원.' },
  { id: 'singapore', emoji: '🦁', name: '싱가포르 4박 5일', cost: 1400000, hours: 10, relax: 30, desc: '마리나베이 샌즈와 가든스 바이 더 베이.' },
  { id: 'paris', emoji: '🗼', name: '파리 5박 6일', cost: 3200000, hours: 12, relax: 38, desc: '에펠탑 아래에서 와인 한 잔, 꿈의 도시.' },
  { id: 'nyc', emoji: '🗽', name: '뉴욕 6박 7일', cost: 4500000, hours: 12, relax: 45, desc: '맨해튼의 밤, 센트럴파크의 아침.' },
];

const HOBBIES = [
  { id: 'gym', emoji: '👟', name: '러닝 크루·헬스 멤버십', cost: 200000, happy: 6, desc: '한강 러닝 크루 참여 가능! 아침 러닝으로 건강 UP.' },
  { id: 'cafePass', emoji: '☕', name: '카페 구독 패스', cost: 150000, happy: 4, desc: '공원 카페 커피가 무료!' },
  { id: 'golf', emoji: '⛳', name: '골프 클럽 멤버십', cost: 2500000, happy: 10, desc: '주말 라운드가 인생의 낙이 된다.' },
  { id: 'tennis', emoji: '🎾', name: '테니스 레슨', cost: 900000, happy: 7, desc: '땀 흘리는 취미, 체력과 기분 모두 상승.' },
  { id: 'camping', emoji: '⛺', name: '캠핑 풀세트', cost: 800000, happy: 8, desc: '텐트·버너·체어 한 번에. 주말은 자연으로.' },
  { id: 'wine', emoji: '🍷', name: '와인 클래스', cost: 600000, happy: 6, desc: '소믈리에와 함께하는 우아한 취미.' },
];

const HOUSING = [
  { level: 0, name: '반지하 원룸', emoji: '🏚️', deposit: 0, rent: 100000, happy: 4, img: 'assets/house-1.jpg', cls: '', desc: '햇빛은 없지만 내 공간. 월세 10만 원.' },
  { level: 1, name: '역세권 오피스텔', emoji: '🏢', deposit: 2000000, rent: 300000, happy: 12, img: 'assets/house-2.jpg', cls: 'h2', desc: '역 3분 거리, 창문이 있다는 게 이렇게 좋다니.' },
  { level: 2, name: '신축 투룸', emoji: '🏡', deposit: 4000000, rent: 450000, happy: 18, img: 'assets/house-2.jpg', cls: 'h3', desc: '드레스룸까지 있는 신축 투룸.' },
  { level: 3, name: '브랜드 아파트', emoji: '🏙️', deposit: 9000000, rent: 700000, happy: 28, img: 'assets/house-3.jpg', cls: 'h4', desc: '커뮤니티·엘리베이터·브랜드 타운.' },
  { level: 4, name: '한강뷰 주상복합', emoji: '🌉', deposit: 18000000, rent: 1100000, happy: 38, img: 'assets/house-4.jpg', cls: 'h5', desc: '거실 창 너머로 한강 야경이 흐른다.' },
  { level: 5, name: '한강뷰 펜트하우스', emoji: '👑', deposit: 35000000, rent: 1800000, happy: 50, img: 'assets/house-4.jpg', cls: 'h6', desc: '하늘 위의 집. 밤마다 도시가 발아래 보인다.' },
];

HOUSING.push({"level":0,"name":"신림 셰어하우스","emoji":"🛏️","deposit":500000,"rent":180000,"happy":7,"img":"assets/house-1.jpg","cls":"h1","desc":"공용 주방이 있는 실속형 개인 방."},
  {"level":1,"name":"홍대 복층 원룸","emoji":"🏠","deposit":2300000,"rent":340000,"happy":15,"img":"assets/house-2.jpg","cls":"h2","desc":"홍대 골목과 가까운 작은 복층."},
  {"level":2,"name":"성수 로프트","emoji":"🎨","deposit":5500000,"rent":520000,"happy":24,"img":"assets/house-2.jpg","cls":"h3","desc":"높은 층고와 작업 공간이 있는 개조형 주택."},
  {"level":2,"name":"익선동 한옥 임대","emoji":"🏮","deposit":6500000,"rent":550000,"happy":27,"img":"assets/house-3.jpg","cls":"h3","desc":"작은 마당과 전통적인 지붕이 있는 주거."},
  {"level":3,"name":"마포 가족형 아파트","emoji":"🏢","deposit":12000000,"rent":800000,"happy":32,"img":"assets/house-3.jpg","cls":"h4","desc":"넓은 거실과 어린이 공원이 있는 단지."},
  {"level":4,"name":"남산 테라스 빌라","emoji":"🌿","deposit":22000000,"rent":1250000,"happy":42,"img":"assets/house-4.jpg","cls":"h5","desc":"테라스에서 도시와 산을 바라보는 주거."},
  {"level":5,"name":"청담 프라이빗 레지던스","emoji":"💎","deposit":45000000,"rent":2200000,"happy":55,"img":"assets/house-4.jpg","cls":"h6","desc":"프라이빗 라운지와 넓은 거실을 갖춘 고급 주거."});
const housingRank=s=>HOUSING[s.housing]?.level||0;
const ASSETS = [
  { id: 'sp500', emoji: '📈', name: 'S&P500 ETF', price0: 100000, drift: 0.010, vol: 0.045, dividend: 0, desc: '미국 500대 기업에 한 번에 — 변동성 낮음' },
  { id: 'usa', emoji: '🚀', name: '미국 빅테크 주식', price0: 185000, drift: 0.014, vol: 0.085, dividend: 0, desc: 'AI·빅테크 집중 — 변동성 큼, 기대 수익도 큼' },
  { id: 'dividend', emoji: '💵', name: '고배당·리츠', price0: 52000, drift: 0.005, vol: 0.02, dividend: 0.0025, desc: '매주 배당 0.25% — 든든한 현금흐름' },
];

const CITY_GIGS=[{"id":"cafe","name":"성수 팝업스토어 스태프","emoji":"☕","hours":4,"pay":56000,"edu":0,"cloth":0},{"id":"street","name":"홍대 공연장 운영 스태프","emoji":"🎸","hours":4,"pay":64000,"edu":0,"cloth":0},{"id":"tour","name":"익선동 도보 투어 가이드","emoji":"🏮","hours":3,"pay":48000,"edu":0,"cloth":0},{"id":"photo","name":"브랜드 사진 촬영 보조","emoji":"📷","hours":4,"pay":76000,"edu":1,"cloth":1},{"id":"deliver","name":"자전거 배달 파트타임","emoji":"🚲","hours":3,"pay":48000,"edu":0,"cloth":0},{"id":"design","name":"UX 리서치 단기 계약","emoji":"🎨","hours":5,"pay":130000,"edu":2,"cloth":2},{"id":"dev","name":"웹사이트 프리랜서 개발","emoji":"💻","hours":6,"pay":210000,"edu":2,"cloth":2},{"id":"ai","name":"AI 업무 자동화 컨설팅","emoji":"🤖","hours":6,"pay":300000,"edu":3,"cloth":3}];
const SIDE_PROJECTS = [
  { id: 'blog', emoji: '✍️', name: '블로그·뉴스레터 수익화', reqEdu: 0, effort: [4, 8, 12], income: [20000, 60000, 150000], desc: '경험을 글로 쓰면 광고·제휴 수익이 매주 들어온다.' },
  { id: 'tube', emoji: '🎬', name: '유튜브·숏폼 채널', reqEdu: 0, effort: [6, 10, 14], income: [15000, 50000, 130000], desc: '짧은 영상 한 편이 브랜드가 되는 시대.' },
  { id: 'app', emoji: '📱', name: 'AI 앱·마이크로 SaaS', reqEdu: 1, effort: [8, 12, 16], income: [40000, 120000, 300000], desc: 'AI를 얹은 작은 앱 하나로 매주 구독 수익을. (부트캠프 수료 필요)' },
];

/* 식사·카페 21종 */
const FOODS = [
  { id: 'triangle', emoji: '🍙', name: '삼각김밥', cat: 'meal', cost: 2500, hours: 1, hunger: 22, relax: 0, desc: '가성비 최강. 바쁠 때 한 입에 해결.' },
  { id: 'cupramen', emoji: '🍜', name: '컵라면', cat: 'meal', cost: 2000, hours: 1, hunger: 20, relax: 0, desc: '짭짤한 국물의 위로. 오늘은 이걸로 버틴다.' },
  { id: 'kimbap', emoji: '🥢', name: '김밥 한 줄', cat: 'meal', cost: 3800, hours: 1, hunger: 32, relax: 2, desc: '국민 간식. 든든하게 한 끼.' },
  { id: 'lunchbox', emoji: '🍱', name: '편의점 도시락', cat: 'meal', cost: 5500, hours: 1, hunger: 40, relax: 2, desc: '오늘의 도시락은 어떤 반찬일까.' },
  { id: 'sundaeguk', emoji: '🍲', name: '순대국밥', cat: 'meal', cost: 9000, hours: 1, hunger: 55, relax: 3, desc: '뜨끈한 국물로 기력 충전.' },
  { id: 'jeyuk', emoji: '🍛', name: '제육덮밥', cat: 'meal', cost: 9500, hours: 1, hunger: 58, relax: 3, desc: '매콤달콤 든든한 한 그릇.', buff: { cond: 2 } },
  { id: 'salad', emoji: '🥗', name: '닭가슴살 샐러드', cat: 'meal', cost: 8500, hours: 1, hunger: 42, relax: 2, desc: '가볍게 먹고 몸 관리! 컨디션 버프.', buff: { cond: 6 } },
  { id: 'burgerSet', emoji: '🍔', name: '수제버거 세트', cat: 'meal', cost: 12900, hours: 1, hunger: 68, relax: 5, desc: '패티 두툼 + 감자튀김 + 콜라! 기분까지 충전.' },
  { id: 'protein', emoji: '🥤', name: '프로틴 쉐이크', cat: 'meal', cost: 6000, hours: 1, hunger: 28, relax: 3, desc: '운동 후 속을 편하게 채우는 단백질.', buff: { cond: 5 } },
  { id: 'pasta', emoji: '🍝', name: '트러플 파스타', cat: 'meal', cost: 19000, hours: 2, hunger: 62, relax: 9, desc: '트러플 향 가득한 근사한 점심.' },
  { id: 'katsu', emoji: '🍤', name: '수제 돈카츠', cat: 'meal', cost: 15000, hours: 2, hunger: 70, relax: 7, desc: '두툼한 등심 카츠, 산미소스와 함께.' },
  { id: 'pho', emoji: '🍜', name: '쌀국수', cat: 'meal', cost: 11000, hours: 1, hunger: 50, relax: 5, desc: '맑고 깊은 육수로 가볍게.' },
  { id: 'sushi', emoji: '🍣', name: '초밥 오마카세', cat: 'fine', cost: 65000, hours: 3, hunger: 80, relax: 18, desc: '셰프가 차려주는 12점. 인생 첫 오마카세.' },
  { id: 'hanwoo', emoji: '🥩', name: '한우 등심', cat: 'meal', cost: 120000, hours: 3, hunger: 92, relax: 24, desc: '입에서 녹는 1++ 한우, 오늘만큼은 특별하게.' },
  { id: 'americano', emoji: '☕', name: '아메리카노', cat: 'cafe', cost: 3500, hours: 1, hunger: 2, relax: 4, desc: '출근 전 필수템. 집중력 버프!', buff: { cond: 4 } },
  { id: 'matcha', emoji: '🍵', name: '말차라떼', cat: 'cafe', cost: 5500, hours: 1, hunger: 4, relax: 6, desc: '달콤쌉싸름한 힐링 한 잔.' },
  { id: 'croissant', emoji: '🥐', name: '크로아상 브런치', cat: 'cafe', cost: 12000, hours: 2, hunger: 45, relax: 8, desc: '바삭한 크루아상과 주말 아침 여유.' },
  { id: 'afternoon', emoji: '🍰', name: '호텔 애프터눈티', cat: 'cafe', cost: 45000, hours: 3, hunger: 40, relax: 20, desc: '3단 트레이와 홍차, 우아한 오후.' },
  { id: 'chicken', emoji: '🍗', name: '야식 치킨', cat: 'night', cost: 22000, hours: 2, hunger: 75, relax: 12, desc: '치킨은 옳다. 스트레스도 함께 날아가요.' },
  { id: 'fineDining', emoji: '🍷', name: '파인다이닝 코스', cat: 'fine', cost: 150000, hours: 4, hunger: 85, relax: 30, desc: '코스 요리와 와인 페어링의 밤.' },
  { id: 'michelin', emoji: '👨‍🍳', name: '미슐랭 셰프 특선', cat: 'fine', cost: 320000, hours: 4, hunger: 100, relax: 40, desc: '별 하나가 더해진 특별한 한 끼. 행운까지!', buff: { luck: 10 } },
];
const FOOD_TABS = [
  { key: 'all', label: '전체 메뉴' }, { key: 'meal', label: '한 끼' }, { key: 'cafe', label: '카페·디저트' }, { key: 'night', label: '야식' }, { key: 'fine', label: '파인다이닝' },
];

const PARK_ACTIONS = [
  { id: 'walk', emoji: '🚶', name: '공원 한 바퀴 산책', hours: 1, cost: 0, relax: 8, stressRelief: 8, desc: '10분만 걸어도 기분이 풀린다. 스트레스 -8.' },
  { id: 'nightwalk', emoji: '🌙', name: '야간 산책', hours: 1, cost: 0, relax: 6, stressRelief: 6, desc: '한강 바람 맞으며 생각 정리. 스트레스 -6.' },
  { id: 'coffee', emoji: '☕', name: '카페에서 커피 한 잔', hours: 2, cost: 6000, relax: 12, stressRelief: 8, desc: '카페 구독 패스 보유 시 무료! 스트레스 -8.' },
  { id: 'run', emoji: '🏃', name: '한강 러닝', hours: 2, cost: 0, relax: 16, stressRelief: 14, reqGym: true, desc: '러닝 크루·헬스 멤버십 보유 시 가능. 컨디션 +4 · 스트레스 -14.' },
  { id: 'runcrew', emoji: '👟', name: '러닝 크루 합류', hours: 2, cost: 0, relax: 14, stressRelief: 16, reqGym: true, desc: '함께 뛰면 더 멀리 간다. 컨디션 +5 · 스트레스 -16.' },
  { id: 'picnic', emoji: '🧺', name: '피크닉·힐링 타임', hours: 4, cost: 15000, relax: 24, stressRelief: 18, desc: '돗자리 펴고 아무것도 안 하기. 스트레스 -18.' },
  { id: 'spa', emoji: '💆', name: '힐링 스파', hours: 4, cost: 90000, relax: 30, stressRelief: 30, desc: '온몸이 녹는다. 행운 버프 +5 · 스트레스 -30.' },
];

/* ---------- 돌발 양자택일 이벤트 18종 ---------- */
const EVENTS = [
  { id: 'coin', emoji: '🪙', title: '선배의 비상장 코인 투자 제안!', text: '“야, 이번 코인 상장 전에 들어가면 3배는 간다. 지금 100만 원만 넣어봐.”',
    a: { label: '과감히 투자한다', sub: '성공하면 3배 수익! 실패하면 원금 증발', prob: 0.4, req: (s) => s.cash >= 1000000, reqTxt: '현금 100만 원 필요',
      win: (s) => { s.cash += 3000000; s.wkEarned += 3000000; return '대박! 상장 직후 4배 폭등 — 현금 +₩3,000,000'; },
      lose: (s) => { s.cash -= 1000000; return '상장 폐지… 투자금 ₩1,000,000이 증발했다'; } },
    b: { label: '정중히 패스한다', sub: '리스크 없이 안정적으로', result: (s) => { s.cash += 50000; s.wkEarned += 50000; return '“다음에 기회 되면…” — 안도의 한숨, 현금 +₩50,000'; } } },
  { id: 'scout', emoji: '🕴️', title: '헤드헌팅 스카우트의 러브콜!', text: '“연봉 40% 인상 오퍼입니다. 다만 첫 3개월은 적응 기간이에요.”',
    a: { label: '이직에 도전한다', sub: '성공 시 커리어 +1 & 사인 보너스', prob: 0.65, req: (s) => s.career >= 2, reqTxt: '경력 2단계 이상 필요',
      win: (s) => { s.cash += 1500000; s.wkEarned += 1500000; s.career = Math.min(16, s.career + 1); s.workHours = 0; return `이직 성공! ${JOBS[s.career].name} 합류 & 사인 보너스 +₩1,500,000`; },
      lose: (s) => { s.relax = Math.max(0, s.relax - 10); return '적응 실패… 커리어는 그대로, 멘탈 −10'; } },
    b: { label: '현 회사에 집중한다', sub: '연봉협상 카드로 활용', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 8); return '오히려 연봉 협상에 성공! 휴식 +8'; } } },
  { id: 'jeonse', emoji: '🏚️', title: '전세 사기 경고? 월세 전환 고민!', text: '집주인이 보증금을 올리자고 한다. 등기부등본이 좀 찜찜한데…',
    a: { label: '보증금 늘려 전세 계약', sub: '성공 시 주거 +1 & 지원금, 실패 시 보증금 위험', prob: 0.55, req: (s) => s.cash >= 2000000 && housingRank(s) < 5, reqTxt: '현금 200만 원 & 이사 여유 필요',
      win: (s) => { s.cash += 2000000; s.wkEarned += 2000000; s.housing = Math.min(5, housingRank(s) + 1); return '안전한 매물 확인! 지원금 +₩2,000,000 & 주거 한 단계 상승!'; },
      lose: (s) => { s.cash = Math.max(0, s.cash - 2000000); return '깡통전세… 보증금 ₩2,000,000을 날렸다'; } },
    b: { label: '월세 유지 + 안전하게', sub: '집주인과 재협상', result: (s) => { s.cash += 300000; s.wkEarned += 300000; return '집주인과 재협상 성공, 현금 +₩300,000'; } } },
  { id: 'lotto', emoji: '🎰', title: '로또 한 장? 아니면 적금?', text: '편의점 앞에서 본 로또 1등 62억… 오늘은 1,000원이 아깝지 않다?',
    a: { label: '로또 5게임 산다 (−₩5,000)', sub: '8% 확률로 인생 역전!', prob: 0.08,
      win: (s) => { s.cash += 30000000; s.wkEarned += 30000000; return '🎉 1등 당첨!! 세후 ₩30,000,000 입금!!'; },
      lose: (s) => { s.cash -= 5000; return '5게임 모두 꽝… ₩5,000이 허공으로'; } },
    b: { label: '그 돈으로 적금 증액', sub: '현금 → 예금 이동', result: (s) => { const v = Math.min(s.cash, 100000); s.cash -= v; s.savings += v; return `예금 +${won(v)} (현금에서 이동)`; } } },
  { id: 'resale', emoji: '📦', title: '중고거래 대박의 기회!', text: '안 쓰는 옛날 물건을 정리했는데, 수집가가 연락이 왔다.',
    a: { label: '당장 판매한다', sub: '70% 확률로 대박', prob: 0.7,
      win: (s) => { s.cash += 400000; s.wkEarned += 400000; return '희귀템 인정! 현금 +₩400,000'; },
      lose: (s) => { s.cash += 50000; s.wkEarned += 50000; return '흥정 끝에 ₩50,000에 판매'; } },
    b: { label: '더 기다려 본다', sub: '느긋하게 정리', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 5); return '뿌듯하게 정리 완료, 휴식 +5'; } } },
  { id: 'parents', emoji: '💐', title: '부모님 환갑 효도 여행!', text: '평생 고생하신 부모님. 환갑 여행을 모셔 갈 기회가 왔다.',
    a: { label: '제주도 효도 여행 모시기 (−₩1,200,000)', sub: '행복은 돈으로 살 수 있는 것', req: (s) => s.cash >= 1200000, reqTxt: '현금 120만 원 필요',
      result: (s) => { s.cash -= 1200000; s.relax = Math.min(RELAX_CAP, s.relax + 25); return '부모님의 환한 미소! 행복 +25 · 인생 필름에 영구 기록'; } },
    b: { label: '다음 기회에', sub: '지갑을 지킨다', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 2); return '마음 한켠이 찜찜하지만… 휴식 +2'; } } },
  { id: 'viral', emoji: '🚀', title: 'AI 사이드 프로젝트 바이럴 폭발!', text: '주말에 만든 AI 앱이 SNS에서 터졌다. 투자자 DM이 쏟아진다.',
    a: { label: '전업해서 창업 도전!', sub: '55% 대박 / 45% 서버비만 날림', prob: 0.55, req: (s) => s.cash >= 1000000, reqTxt: '현금 100만 원 필요',
      win: (s) => { s.cash += 5000000; s.wkEarned += 5000000; s.side.app = Math.min(3, s.side.app + 1); s.relax = Math.min(RELAX_CAP, s.relax + 15); return '시드 투자 유치! 현금 +₩5,000,000 & 앱 레벨 업!'; },
      lose: (s) => { s.cash = Math.max(0, s.cash - 1000000); s.relax = Math.max(0, s.relax - 10); return '서버비만 날아갔다… 현금 −₩1,000,000 · 멘탈 −10'; } },
    b: { label: '사이드로만 유지', sub: '안정적인 부업 수익', result: (s) => { s.cash += 500000; s.wkEarned += 500000; s.side.app = Math.min(3, s.side.app + 1); return '부업으로 안정 수익 +₩500,000 · 앱 레벨 업'; } } },
  { id: 'health', emoji: '🩺', title: '건강 적신호 — 쉬어갈까 달릴까?', text: '눈밑이 퀭하다. 병원에서 “휴식이 필요하다”는 말을 들었다.',
    a: { label: '일주일 쉬어간다 (−8시간)', sub: '몸이 우선', result: (s) => { s.hoursLeft = Math.max(0, s.hoursLeft - 8); s.relax = Math.min(RELAX_CAP, s.relax + 22); s.hunger = Math.min(100, s.hunger + 10); return '푹 쉬었다! 휴식 +22 · 배고픔 +10 (남은 시간 −8h)'; } },
    b: { label: '강행군 돌입!', sub: '60% 성과급 / 40% 번아웃', prob: 0.6,
      win: (s) => { s.cash += 1000000; s.wkEarned += 1000000; return '성과급 폭탄! 현금 +₩1,000,000'; },
      lose: (s) => { s.relax = Math.max(0, s.relax - 20); return '번아웃… 휴식 −20'; } } },
  { id: 'hackathon', emoji: '💡', title: '사내 AI 해커톤 개최!', text: '48시간 동안 AI로 회사 문제를 푸는 대회가 열렸다. 상금이 걸려 있다.',
    a: { label: '무조건 참가!', sub: '65% 우승 / 35% 아쉬운 2위', prob: 0.65,
      win: (s) => { s.cash += 2000000; s.wkEarned += 2000000; s.relax = Math.min(RELAX_CAP, s.relax + 8); return '우승! 상금 +₩2,000,000 · 휴식 +8'; },
      lose: (s) => { s.relax = Math.max(0, s.relax - 10); return '아쉽게 2위… 휴식 −10'; } },
    b: { label: '이번엔 패스', sub: '주말을 온전히 즐긴다', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 5); return '주말을 온전히 즐겼다, 휴식 +5'; } } },
  { id: 'cheongyak', emoji: '🏗️', title: '청약 특별공급 기회!', text: '드디어 청약 가점이 통했다. 특별공급 신청 기회가 왔다.',
    a: { label: '청약 신청한다 (−₩200,000)', sub: '50% 당첨 시 분양 프리미엄', prob: 0.5, req: (s) => s.cash >= 200000, reqTxt: '현금 20만 원 필요',
      win: (s) => { s.cash += 5000000; s.wkEarned += 5000000; return '🎉 당첨! 분양 프리미엄 +₩5,000,000'; },
      lose: (s) => { s.cash -= 200000; return '아까운 낙첨… 청약비 −₩200,000'; } },
    b: { label: '다음 청약을 노린다', sub: '차분히 준비', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 5); return '차분히 다음 기회 준비, 휴식 +5'; } } },
  { id: 'friend', emoji: '🤝', title: '절친의 긴급 자금 요청', text: '“잠깐만… 급하게 50만 원이 필요해. 다음 달에 꼭 갚을게.”',
    a: { label: '빌려준다 (−₩500,000)', sub: '60% 이자까지 갚는다', prob: 0.6, req: (s) => s.cash >= 500000, reqTxt: '현금 50만 원 필요',
      win: (s) => { s.cash += 650000; s.wkEarned += 650000; return '약속대로 이자까지 갚았다! 현금 +₩650,000'; },
      lose: (s) => { s.cash = Math.max(0, s.cash - 500000); return '잠적한 친구… ₩500,000을 떼였다'; } },
    b: { label: '정중히 거절한다', sub: '관계는 조금 어색해진다', result: (s) => { s.relax = Math.max(0, s.relax - 4); return '관계가 어색해졌다, 휴식 −4'; } } },
  { id: 'flashsale', emoji: '🛍️', title: '새벽 한정 플래시 세일!', text: '카트에 담아둔 명품 아이템이 70% 할인 중이다. 3시간 한정!',
    a: { label: '질러버린다 (−₩1,500,000)', sub: '행복 +18, 지갑은 −', req: (s) => s.cash >= 1500000, reqTxt: '현금 150만 원 필요',
      result: (s) => { s.cash -= 1500000; s.relax = Math.min(RELAX_CAP, s.relax + 18); return '현명한 소비(?) 행복 +18 · 현금 −₩1,500,000'; } },
    b: { label: '이성과 합리로 참는다', sub: '지출 대신 저축', result: (s) => { const v = Math.min(s.cash, 200000); s.cash -= v; s.savings += v; return `지출 대신 저축! 예금 +${won(v)}`; } } },
  { id: 'scholarship', emoji: '🏅', title: '평생교육원 장학금 공고!', text: '“AI 인재 육성 장학생” 3명. 합격하면 학업 시간이 두 배로!',
    a: { label: '장학생에 도전한다 (2시간)', sub: '50% 합격 시 학업 +6시간', prob: 0.5,
      win: (s) => { s.eduProg += CLASS_HOURS * 2; return '장학생 선정! 학업 진행도 +6시간!'; },
      lose: (s) => { s.hoursLeft = Math.max(0, s.hoursLeft - 2); return '탈락… 준비한 2시간이 날아갔다'; } },
    b: { label: '묵묵히 혼자 공부', sub: '3시간 투자해 학업 +3시간', result: (s) => { s.hoursLeft = Math.max(0, s.hoursLeft - 3); s.eduProg += CLASS_HOURS; return '혼자서도 척척! 학업 진행도 +3시간'; } } },
  { id: 'pt', emoji: '🏋️', title: '헬스장 PT 무료 체험권!', text: '단 하루 무료 PT 체험권이 들어왔다. 몸이 근질근질…',
    a: { label: '체험 받아본다', sub: '땀 흘리면 기분도 UP', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 12); s.cond = Math.min(30, s.cond + 5); return '땀 흘리니 스트레스 싹! 휴식 +12 · 컨디션 +5'; } },
    b: { label: '저녁은 맛있는 걸로', sub: '간식비도 아끼고', result: (s) => { s.cash += 50000; s.wkEarned += 50000; s.relax = Math.min(RELAX_CAP, s.relax + 4); return '간식비를 아꼈다, 현금 +₩50,000 · 휴식 +4'; } } },
  { id: 'wedding', emoji: '💌', title: '친구 결혼식 청첩장 도착!', text: '이번 달에만 세 통… 축의금의 늪에 빠지려 한다.',
    a: { label: '성심껏 축의금 (−₩300,000)', sub: '마음이 편해진다', result: (s) => { const v = Math.min(s.cash, 300000); s.cash -= v; s.relax = Math.min(RELAX_CAP, s.relax + 10); return `든든한 마음, 행복 +10 · 현금 −${won(v)}`; } },
    b: { label: '축의만 간소하게 (−₩100,000)', sub: '형편껏 축하', result: (s) => { const v = Math.min(s.cash, 100000); s.cash -= v; return `그래도 축하했다, 현금 −${won(v)}`; } } },
  { id: 'crash', emoji: '📉', title: '주식 시장 급락 경보!', text: '빨간불이 켜졌다. 보유 종목이 흔들린다. 손절할까, 버틸까?',
    a: { label: '일부 손절한다', sub: '50% 위기 탈출 / 50% 후회', prob: 0.5,
      win: (s) => { s.cash += 400000; s.wkEarned += 400000; return '위기 탈출! 현금 +₩400,000'; },
      lose: (s) => { s.cash = Math.max(0, s.cash - 300000); return '손절하자마자 반등… 현금 −₩300,000'; } },
    b: { label: '장기 투자로 버틴다', sub: '55% 반등 성공', prob: 0.55,
      win: (s) => { s.cash += 600000; s.wkEarned += 600000; return '시간이 답을 줬다! 현금 +₩600,000'; },
      lose: (s) => { s.relax = Math.max(0, s.relax - 8); return '추가 하락을 켜켜이 지켜봤다… 휴식 −8'; } } },
  { id: 'mileage', emoji: '✈️', title: '항공사 마일리지 특가!', text: '파리 왕복이 마일리지로 반값. 지금 아니면 없다!',
    a: { label: '파리 티켓 구매 (−₩1,200,000)', sub: '행복 +22 & 스페셜 컷', req: (s) => s.cash >= 1200000, reqTxt: '현금 120만 원 필요',
      result: (s) => { s.cash -= 1200000; s.relax = Math.min(RELAX_CAP, s.relax + 22); s.travelDone.paris = (s.travelDone.paris || 0) + 1; return '에펠탑이 부른다! 행복 +22 · 인생 필름 스페셜 컷'; } },
    b: { label: '마일리지 적립만', sub: '차곡차곡 모은다', result: (s) => { const v = Math.min(s.cash, 100000); s.cash -= v; s.savings += v; return `차곡차곡, 예금 +${won(v)}`; } } },
  { id: 'dinner', emoji: '🍻', title: '팀장이 쏘는 회식 vs 나만의 저녁', text: '“오늘 다 같이 한잔!” 팀장의 부름. 하지만 내일도 출근인데…',
    a: { label: '회식 참석 (−₩50,000)', sub: '팀장님께 점수 따기', result: (s) => { const v = Math.min(s.cash, 50000); s.cash -= v; s.relax = Math.min(RELAX_CAP, s.relax + 8); return `팀장님께 점수 땄다! 휴식 +8 · 현금 −${won(v)}`; } },
    b: { label: '스킵하고 집에서 휴식', sub: '소소하지만 확실한 행복', result: (s) => { s.relax = Math.min(RELAX_CAP, s.relax + 12); return '소소한 행복, 휴식 +12'; } } },
];

/* ---------- 인생 챕터 5막 ---------- */
const CHAPTERS = [
  { n: 1, name: '제1막', title: '반지하의 꿈', sub: '월세 10만 원, 그러나 꿈은 크다' },
  { n: 2, name: '제2막', title: '첫 월급의 설렘', sub: '내 손으로 번 첫 돈' },
  { n: 3, name: '제3막', title: '성장 궤도', sub: '커리어와 자산이 함께 오른다' },
  { n: 4, name: '제4막', title: '한강뷰를 향해', sub: '이제 시야가 달라진다' },
  { n: 5, name: '제5막', title: '정상의 풍경', sub: '도시가 발아래 보인다' },
];

/* ---------- 6개 코스 엔딩 ---------- */
const COURSES = {
  ai:      { id: 'ai',      emoji: '🧠', tag: 'AI 아키텍트 · 테크 리더 코스', title: 'AI 아키텍트 · 테크 리더', bg: 'assets/bg-company.jpg', hero: 'assets/hero-ceo.webp', john: 'assets/john-suit.webp',
             story: '데이터와 모델, 그리고 사람을 이해하는 기술 리더. 당신이 설계한 AI가 회사의 다음 10년을 바꿨다.',
             cardTitle: '🏆 AI 아키텍트 대상', cardText: '초거대 AI 플랫폼 설계 · 글로벌 컨퍼런스 기조연설 · AI 특허 12건' },
  ceo:     { id: 'ceo',     emoji: '👑', tag: '창업가 · 대표이사 코스', title: '스타트업 창업가 · 대표이사', bg: 'assets/bg-bank.jpg', hero: 'assets/hero-ceo.webp', john: 'assets/john-ceo.webp',
             story: '아이디어 하나로 회사를 세우고, 사람을 모으고, 시장을 만들었다. 이제 모두가 당신의 이야기를 한다.',
             cardTitle: '🦄 유니콘 창업가 상', cardText: '기업가치 1조 돌파 · 직원 320명 · 해외 5개 법인 설립' },
  wealth:  { id: 'wealth',  emoji: '💎', tag: '자산가 · 투자 달인 코스', title: '자산가 · 투자 달인', bg: 'assets/house-4.jpg', hero: 'assets/hero-ceo.webp', john: 'assets/john-ceo.webp',
             story: '복리의 마법을 누구보다 일찍 이해했다. 한강뷰 창가에서 오늘의 포트폴리오를 바라본다.',
             cardTitle: '💎 한강뷰 자산가 상', cardText: '복리 수익률 연 34% · 한강뷰 펜트하우스 · 배당금으로 은퇴 준비 완료' },
  creator: { id: 'creator', emoji: '🎬', tag: '크리에이터 코스', title: '크리에이터 · 인플루언서', bg: 'assets/bg-park.jpg', hero: 'assets/hero-street.webp', john: 'assets/john-street.webp',
             story: '일상의 순간을 콘텐츠로 만들었다. 구독자 100만이 당신의 다음 여행을 기다린다.',
             cardTitle: '🎥 밀리언 크리에이터 상', cardText: '구독자 128만 · 브랜드 콜라보 40건 · 자체 굿즈 완판' },
  scholar: { id: 'scholar', emoji: '🎓', tag: '학자 · 박사 코스', title: '학자 · AI 박사', bg: 'assets/bg-school.jpg', hero: 'assets/hero-suit.webp', john: 'assets/john-suit.webp',
             story: '끝없는 질문과 연구. 당신의 논문은 다음 세대가 AI를 이해하는 언어가 됐다.',
             cardTitle: '🎓 우수 AI 박사 학위', cardText: 'SCI 논문 18편 · 국제학회 최우수논문상 · 대학원 특임교수' },
  happy:   { id: 'happy',   emoji: '🌿', tag: '행복한 라이프 디자이너 코스', title: '행복한 라이프 디자이너', bg: 'assets/house-3.jpg', hero: 'assets/hero-casual.webp', john: 'assets/john-casual.webp',
             story: '돈과 성공 너머, 매일 아침이 기다려지는 삶을 설계했다. 이게 진짜 승리다.',
             cardTitle: '🌿 행복 지수 만렙 상', cardText: '행복도 100 · 가족과 6개국 여행 · 취미 6개 · 워라밸 밸런스 마스터' },
};

const CHARACTERS = {
  miki:   { id: 'miki',   name: '미키', en: 'MIKI',   role: '쿨한 올라운더',        theme: 'tone-sky',    img: 'assets/hero-casual.webp',        tag: '스카이블루 · 올라운더', desc: '어디서든 통하는 쿨한 기본기 — 부·행복·학력·커리어 밸런스의 정석' },
  sujin:  { id: 'sujin',  name: '수진', en: 'SUJIN',  role: '시크 글램 커리어 러너', theme: 'tone-gold',   img: 'assets/char-sujin-casual.webp',  tag: '블랙 · 시크 글램', desc: '블랙 수트 한 벌로 판을 뒤집는다 — 시크한 카리스마로 커리어를 치고 나가는 승부사' },
  gihong: { id: 'gihong', name: '기홍', en: 'GIHONG', role: '든든한 전략가',        theme: 'tone-lav',    img: 'assets/char-gihong-casual.webp', tag: '라벤더 · 전략가', desc: '계획대로 이룬다 — 학력·투자·ETF를 탄탄하게 쌓는 전략가' },
  jimin:  { id: 'jimin',  name: '지민', en: 'JIMIN',  role: '우아한 프로페셔널 크리에이터', theme: 'tone-mint',   img: 'assets/char-jimin-casual.webp',  tag: '아이보리 · 우아한 정중', desc: '단정한 트위드 한 벌, 말투는 정중하게 실력은 확실하게 — 감각과 품격의 크리에이터' },
};
const CHAR_IDS = ['miki', 'sujin', 'gihong', 'jimin'];

/* ---------- STATE ---------- */
let state = null;
let ui = { building: 'burger', tab: 0 };
let titleState = { step: 'menu', rival: true, charId: 'miki', preset: 'normal', goals: { wealth: 5000000, happiness: 65, edu: 3, career: 8 } };
let audioCtx = null;
let soundOn = true;
let theme = 'light';   /* 기본은 밝은 '☀️ 낮의 서울' 테마 */
let mbOn = true;
let _poseTimer = null;
let _settling = false;
let _endingTimer = null;
let _pendingEventSource = null;
let _curEvent = null;
let _eventChoiceBusy = false;
let _endingConfettiTimer = null;
let _shownCash = 500000;
let _lastPose = 'idle';
let boardOpen = false;
let _hubTimer = null;
let _hubLineIdx = 0;
let _hubBusy = false;
let _hubDelay = null;
const _tw = { timer: null, full: '', segs: [], done: true, speed: 28 };
let _dlgHold = false, _dlgHoldTimer = null;

/* ---------- DERIVED ---------- */
function ownedHappyOf(s) {
  let h = 0;
  for (const a of APPLIANCES) if (s.appliances[a.id + ':app']) h += a.happy;
  for (const f of FASHION) if (s.owned['fashion:' + f.id]) h += f.happy;
  for (const c of CARS) if (s.owned['car:' + c.id]) h += c.happy;
  for (const hb of HOBBIES) if (s.appliances[hb.id + ':hobby']) h += hb.happy;
  return h;
}
function lifeHappiness(s) {
  const stressPen = Math.round((s.stress || 0) * 0.15);
  return clamp(6 + s.relax + HOUSING[s.housing].happy + CLOTHING[s.clothing].happy + ownedHappyOf(s) - stressPen, 0, 100);
}
function livingCostOf(s) { return BASE_LIVING + (s.housing || 0) * LIVING_PER_HOUSE; }
function holdingsValueOf(s) {
  let v = 0;
  for (const a of ASSETS) v += (s.holdings[a.id] || 0) * (s.price[a.id] || a.price0);
  return v;
}
function netWorthOf(s) {
  return Math.round(s.cash + s.savings + holdingsValueOf(s) + HOUSING[s.housing].deposit - s.loan);
}
function sideIncomeOf(s) {
  let total = 0;
  for (const sp of SIDE_PROJECTS) { const lv = s.side[sp.id] || 0; if (lv > 0) total += sp.income[lv - 1]; }
  return total;
}
function goalRatios(s) {
  const g = s.goals;
  return {
    wealth: clamp(netWorthOf(s) / g.wealth, 0, 1.5),
    happiness: clamp(lifeHappiness(s) / g.happiness, 0, 1.5),
    edu: clamp(s.edu / g.edu, 0, 1.5),
    career: clamp(s.career / g.career, 0, 1.5),
  };
}
/* 목표 달성률 — 실제 비율 기준.
   부 % = clamp(순자산 ÷ 목표 부, 0, 1) × 100  (1억 목표에 99만 원이면 0.99% → 1.0%)
   종합 % = (부 % + 행복 % + 학력 % + 커리어 %) ÷ 4  */
function goalBreakdown(s) {
  const g = s.goals;
  const nw = netWorthOf(s), hap = lifeHappiness(s);
  const raw = {
    wealth:    { key: 'wealth',    label: '부 (순자산)', ico: '💰', cur: nw,                goal: g.wealth,    pct: clamp(nw / g.wealth, 0, 1) * 100,          curText: '순자산 ' + won(nw),                   goalText: won(g.wealth) },
    happiness: { key: 'happiness', label: '행복도',      ico: '😊', cur: hap,               goal: g.happiness, pct: clamp(hap / g.happiness, 0, 1) * 100,     curText: hap + '',                            goalText: g.happiness + '' },
    edu:       { key: 'edu',       label: '학력',        ico: '🎓', cur: s.edu,             goal: g.edu,       pct: clamp(s.edu / g.edu, 0, 1) * 100,         curText: EDU_LEVELS[s.edu] ? EDU_LEVELS[s.edu].short : '고졸', goalText: EDU_LEVELS[Math.min(5, g.edu)].short },
    career:    { key: 'career',    label: '커리어',      ico: '🚀', cur: s.career,          goal: g.career,    pct: clamp(s.career / g.career, 0, 1) * 100,   curText: s.career ? JOBS[s.career].name : '무직', goalText: JOBS[g.career] ? JOBS[g.career].name : '' },
  };
  const overall = (raw.wealth.pct + raw.happiness.pct + raw.edu.pct + raw.career.pct) / 4;
  return { ...raw, overall, overallPct: Math.round(overall) };
}
function pct1(v) { return (Math.round(v * 10) / 10).toFixed(1) + '%'; }
function overallPct(s) { return goalBreakdown(s).overallPct; }
function allGoalsMet(s) {
  const b = goalBreakdown(s);
  return b.wealth.pct >= 100 && b.happiness.pct >= 100 && b.edu.pct >= 100 && b.career.pct >= 100;
}
function johnProgressOf(s) {
  const J = s.jones; if (!J || !J.active) return 0;
  const g = s.goals;
  const r = [clamp(J.netWorth / g.wealth, 0, 1), clamp(J.happiness / g.happiness, 0, 1), clamp(J.edu / g.edu, 0, 1), clamp(J.career / g.career, 0, 1)];
  return Math.round((r[0] + r[1] + r[2] + r[3]) / 4 * 100);
}
function outfitKeyOf(level) { return level >= 4 ? 'ceo' : level === 3 ? 'suit' : level === 2 ? 'street' : level === 1 ? 'casual' : 'worn'; }
function charOutfitImg(charId, level) { const set = CHAR_OUTFITS[charId] || CHAR_OUTFITS.miki; return set[outfitKeyOf(clamp(level, 0, 4))]; }
function outfitImg(s) { return charOutfitImg(s.charId || 'miki', s.clothing); }
function johnOutfitImg(s) {
  const c = s.jones ? s.jones.clothing : 1;
  const key = outfitKeyOf(clamp(c, 0, 4));
  return 'assets/john-' + key + '.webp';
}
function gradeOf(s) {
  const p = overallPct(s);
  if (p >= 100) return { letter: 'S', title: '인생 만렙', note: '4대 목표 100% 달성' };
  if (p >= 80) return { letter: 'A', title: '인생 승리자', note: '4대 목표 80% 이상' };
  if (p >= 60) return { letter: 'B', title: '성장 중', note: '4대 목표 60% 이상' };
  return { letter: 'C', title: '새로운 시작', note: '다시 도전해 보자' };
}
function chapterOf(s) {
  const nw = netWorthOf(s);
  if (nw >= 12000000 || s.career >= 13 || housingRank(s) >= 5) return 5;
  if (housingRank(s) >= 3 || nw >= 7000000 || s.career >= 10) return 4;
  if (nw >= 3000000 || s.career >= 6 || s.week >= 5) return 3;
  if (s.career >= 1 || s.week >= 3) return 2;
  return 1;
}
function emptyLedger() {
  return { salary: 0, side: 0, event: 0, dividend: 0, interest: 0, loanInterest: 0, rent: 0, living: 0, purchase: 0, travel: 0, education: 0, other: 0, market: 0 };
}
function ledgerOf(s) { if (!s.ledger) s.ledger = emptyLedger(); return s.ledger; }
let _lastSettle = null;
function newJohn(active) {
  return { active, netWorth: 620000, happiness: 18, edu: 1, career: 1, housing: 0, clothing: 1, log: [] };
}
function newState(presetKey = 'normal', charId = 'miki', rival = true, goalsOverride = null) {
  const p = GOAL_PRESETS[presetKey] || GOAL_PRESETS.normal;
  const goals = goalsOverride ? { ...goalsOverride } : { wealth: p.wealth, happiness: p.happiness, edu: p.edu, career: p.career };
  const s = {
    v: 4, week: 1, hoursLeft: WEEKS_HOURS, cash: 500000, savings: 0, loan: 0, hunger: 75, relax: 8, stress: 0,
    housing: 0, clothing: 0, edu: 0, eduProg: 0, career: 0, workHours: 0, cond: 0, luck: 0,
    appliances: {}, owned: {}, travelDone: {}, side: { blog: 0, tube: 0, app: 0 },
    holdings: { sp500: 0, usa: 0, dividend: 0 },
    price: { sp500: 100000, usa: 185000, dividend: 52000 },
    prevPrice: { sp500: 100000, usa: 185000, dividend: 52000 },
    flags: {}, film: [], seenEvents: [], chapter: 1, charId, preset: presetKey, rival,
    goals, jones: newJohn(rival), wkEarned: 0, wkSpent: 0, wkStartNet: 500000, rentMissed: 0, ended: false,
    ledger: emptyLedger(), weekEventClaimed: false, claimedEventWeek: 0, lastAutoEventWeek: 0,
    eventClaims: {}, pendingEvent: null, prevWeek: null, eventCount: 0,
  };
  return s;
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
    const s = JSON.parse(raw); if (!s || s.v !== 4) return null;
    if (!s.jones) s.jones = newJohn(true);
    if (!s.price) s.price = { sp500: 100000, usa: 185000, dividend: 52000 };
    if (!s.prevPrice) s.prevPrice = { ...s.price };
    if (!s.holdings) s.holdings = { sp500: 0, usa: 0, dividend: 0 };
    if (!s.side) s.side = { blog: 0, tube: 0, app: 0 };
    if (!s.flags) s.flags = {};
    if (!s.film) s.film = [];
    if (!s.seenEvents) s.seenEvents = [];
    /* 구버전 저장 마이그레이션 */
    if (typeof s.stress !== 'number') s.stress = 0;
    if (!s.ledger) { s.ledger = emptyLedger(); s.wkStartNet = netWorthOf(s); s.prevWeek = null; }
    if (typeof s.wkStartNet !== 'number') s.wkStartNet = netWorthOf(s);
    if (typeof s.weekEventClaimed !== 'boolean') s.weekEventClaimed = false;
    if (typeof s.claimedEventWeek !== 'number') s.claimedEventWeek = 0;
    if (typeof s.lastAutoEventWeek !== 'number') s.lastAutoEventWeek = 0;
    if (!s.eventClaims) s.eventClaims = {};
    if (typeof s.pendingEvent === 'undefined') s.pendingEvent = null;
    if (typeof s.prevWeek === 'undefined') s.prevWeek = null;
    return s;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

/* ==========================================================================
   BGM TRACKS — 90년대 DOS / 롤랜드 MT-32 신스 감성 오리지널 창작 9트랙
   ========================================================================== */
const CH = {
  C:   [48, [60, 64, 67]],      Am:  [45, [57, 60, 64]],      F:   [41, [53, 57, 60]],     G:   [43, [55, 59, 62]],
  Dm:  [38, [50, 53, 57]],      Em:  [40, [52, 55, 59]],      E7:  [40, [52, 56, 59, 62]], A:   [45, [57, 61, 64]],
  A7:  [45, [57, 61, 64, 67]],  D:   [38, [50, 54, 57]],      D7:  [38, [50, 54, 57, 60]], Bb:  [46, [58, 62, 65]],
  Gm:  [43, [55, 58, 62]],      C7:  [48, [60, 64, 67, 70]],  Bm:  [47, [59, 62, 66]],     Cmaj7: [48, [59, 64, 67]],
};
/* 드럼 패턴 헬퍼 — 4스텝(16분음표) × 4 = 16스텝 */
const P16 = (...c) => c.join('');

/* 9트랙 — 완전 오리지널 창작 (Ken Allen 원곡 멜로디 미사용) */
const TRACKS = {
  /* 1. 오프닝 / 메인 메뉴 — 밝고 통통 튀는 신스 팡파르 루프 */
  title: {
    label: '오프닝 테마', bpm: 132,
    chords: ['C', 'C', 'F', 'G', 'C', 'Am', 'F', 'G'],
    lead: { inst: 'bell', vol: 0.21, len: 1.7, bars: [
      [72,0,76,0,79,0,84,0, 79,0,76,0,79,0,0,0],
      [76,0,79,0,84,0,79,0, 81,0,79,0,76,0,72,0],
      [77,0,81,0,84,0,81,0, 79,0,77,0,81,0,0,0],
      [79,0,83,0,86,0,83,0, 81,0,79,0,74,0,0,0],
      [84,0,79,0,76,0,79,0, 84,0,88,0,84,0,0,0],
      [81,0,76,0,72,0,76,0, 81,0,84,0,81,0,0,0],
      [77,0,81,0,84,0,81,0, 79,0,77,0,76,0,0,0],
      [74,0,79,0,83,0,86,0, 84,0,83,0,79,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.40, pat: [0, null, 7, 12, 0, null, 7, null] },
    comp: { inst: 'brass', vol: 0.11, rhythm: P16('x...', '....', 'x.x.', '....') },
    arp: { inst: 'pluck', vol: 0.07, oct: 12, pat: [0,-1,1,-1, 2,-1,1,-1, 0,-1,1,-1, 2,-1,3,-1] },
    drums: { kick: P16('x...','..x.','x...','..x.'), snare: P16('....','x...','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), open: P16('....','....','....','..x.') },
  },
  /* 2. 3D 마을 기본 BGM — 경쾌한 MT-32 풍 아케이드 신스 */
  town: {
    label: '마을 테마', bpm: 118,
    chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'D'],
    lead: { inst: 'sawlead', vol: 0.16, len: 1.65, bars: [
      [79,0,0,83,0,86,0,83, 79,0,74,0,79,0,0,0],
      [76,0,0,79,0,83,0,79, 76,0,71,0,76,0,0,0],
      [72,0,0,76,0,79,0,76, 72,0,74,0,76,0,79,0],
      [74,0,0,78,0,81,0,78, 76,0,74,0,78,0,0,0],
      [83,0,86,0,91,0,86,0, 83,0,79,0,83,0,0,0],
      [79,0,83,0,88,0,83,0, 79,0,76,0,79,0,0,0],
      [81,0,84,0,88,0,84,0, 81,0,79,0,76,0,0,0],
      [78,0,81,0,86,0,81,0, 78,0,74,0,78,0,81,0],
    ] },
    bass: { inst: 'bass', vol: 0.42, pat: [0, null, 0, 7, 0, null, 7, 12] },
    comp: { inst: 'brass', vol: 0.10, rhythm: P16('....','x...','....','x.x.') },
    arp: { inst: 'bell', vol: 0.06, oct: 12, pat: [0,-1,2,-1, 1,-1,2,-1, 0,-1,2,-1, 1,-1,2,-1] },
    drums: { kick: P16('x...','..x.','x...','..x.'), snare: P16('....','x...','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), open: P16('....','....','....','..x.') },
  },
  /* 3. 버거·편의점 — 경쾌한 패스트푸드 셔플 */
  burger: {
    label: '버거·편의점 테마', bpm: 140, swing: 0.18,
    chords: ['F', 'Bb', 'C', 'F', 'F', 'Bb', 'C', 'F'],
    lead: { inst: 'ep', vol: 0.20, len: 1.6, bars: [
      [72,0,77,0,81,0,77,0, 72,0,74,0,77,0,0,0],
      [74,0,77,0,82,0,77,0, 74,0,72,0,70,0,0,0],
      [76,0,79,0,84,0,79,0, 76,0,74,0,72,0,0,0],
      [77,0,81,0,84,0,81,0, 77,0,74,0,72,0,0,0],
      [81,0,77,0,72,0,77,0, 79,0,77,0,76,0,0,0],
      [82,0,77,0,74,0,77,0, 81,0,77,0,74,0,0,0],
      [84,0,79,0,76,0,79,0, 81,0,79,0,76,0,0,0],
      [77,0,0,79,81,0,77,0, 72,0,0,0,0,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.42, pat: [0, null, 7, 4, 0, null, 7, 12] },
    comp: { inst: 'organ', vol: 0.08, rhythm: P16('x...','..x.','x...','..x.') },
    arp: { inst: 'bell', vol: 0.05, oct: 12, pat: [0,-1,-1,2, -1,-1,1,-1, 0,-1,-1,2, -1,-1,1,-1] },
    drums: { kick: P16('x...','..x.','x...','..x.'), snare: P16('....','x...','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), rim: P16('..x.','..x.','..x.','..x.') },
  },
  /* 4. 회사·취업센터 — 바쁜 도시 신스 팝 */
  company: {
    label: '회사·취업센터 테마', bpm: 122,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E7'],
    lead: { inst: 'sawlead', vol: 0.15, len: 1.55, bars: [
      [69,0,72,0,76,0,72,0, 69,0,71,0,72,0,0,0],
      [65,0,69,0,72,0,69,0, 65,0,67,0,69,0,0,0],
      [67,0,72,0,76,0,72,0, 67,0,69,0,72,0,0,0],
      [67,0,71,0,74,0,71,0, 67,0,69,0,71,0,0,0],
      [76,0,72,0,69,0,72,0, 76,0,79,0,81,0,0,0],
      [77,0,72,0,69,0,72,0, 77,0,76,0,72,0,0,0],
      [74,0,77,0,81,0,77,0, 74,0,72,0,69,0,0,0],
      [71,0,74,0,80,0,76,0, 74,0,71,0,68,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.40, pat: [0, 0, 12, 0, 7, 0, 12, 0] },
    comp: { inst: 'brass', vol: 0.09, rhythm: P16('x...','....','..x.','....') },
    arp: { inst: 'ep', vol: 0.07, oct: 12, pat: [0,-1,1,-1, 2,-1,1,-1, 0,-1,1,-1, 2,-1,1,-1] },
    drums: { kick: P16('x...','..x.','x...','..x.'), snare: P16('....','x...','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), open: P16('....','....','....','..x.') },
  },
  /* 5. 대학교 — 밝은 캠퍼스 벨 / 아르페지오 */
  school: {
    label: '대학교 테마', bpm: 112,
    chords: ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'Em', 'A'],
    arp: { inst: 'bell', vol: 0.10, oct: 12, pat: [0,1,2,3, 2,1,0,1, 2,3,4,3, 2,1,2,3] },
    lead: { inst: 'ep', vol: 0.15, len: 1.7, bars: [
      [74,0,78,0,81,0,78,0, 74,0,0,0,76,0,0,0],
      [71,0,74,0,78,0,74,0, 71,0,0,0,74,0,0,0],
      [67,0,71,0,74,0,71,0, 67,0,0,0,69,0,0,0],
      [69,0,73,0,76,0,73,0, 69,0,71,0,73,0,0,0],
      [78,0,81,0,86,0,81,0, 78,0,76,0,74,0,0,0],
      [78,0,74,0,71,0,74,0, 78,0,81,0,83,0,0,0],
      [76,0,79,0,83,0,79,0, 76,0,74,0,71,0,0,0],
      [73,0,76,0,81,0,76,0, 73,0,69,0,76,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.36, pat: [0, null, 7, null, 0, null, 7, null] },
    comp: { inst: 'organ', vol: 0.065, rhythm: P16('x...','....','....','x...') },
    pad: { inst: 'pad', vol: 0.045 },
    drums: { kick: P16('x...','....','x...','....'), snare: P16('....','x...','....','x...'), shaker: P16('x.x.','x.x.','x.x.','x.x.'), rim: P16('..x.','....','..x.','....') },
  },
  /* 6. 쇼핑몰 — 펑키한 레트로 디스코/일렉 */
  shop: {
    label: '쇼핑몰 테마', bpm: 126,
    chords: ['Am', 'F', 'D7', 'E7', 'Am', 'F', 'G', 'E7'],
    lead: { inst: 'ep', vol: 0.18, len: 1.45, bars: [
      [69,0,0,72,0,76,0,0, 74,0,72,0,69,0,0,0],
      [65,0,0,69,0,72,0,0, 71,0,69,0,65,0,0,0],
      [66,0,0,69,0,72,0,0, 74,0,72,0,69,0,0,0],
      [64,0,0,68,0,71,0,0, 74,0,71,0,68,0,0,0],
      [76,0,74,0,72,0,69,0, 72,0,76,0,79,0,0,0],
      [77,0,76,0,72,0,69,0, 72,0,74,0,77,0,0,0],
      [79,0,77,0,74,0,71,0, 74,0,76,0,79,0,0,0],
      [80,0,79,0,76,0,71,0, 68,0,71,0,74,0,76,0],
    ] },
    bass: { inst: 'bass', vol: 0.44, len: 1.15, pat: [0,null,0,12, null,0,7,null, 0,null,12,0, 7,null,10,7] },
    comp: { inst: 'brass', vol: 0.085, rhythm: P16('x..x','..x.','x...','..x.') },
    arp: { inst: 'bell', vol: 0.05, oct: 12, pat: [0,-1,2,-1, 3,-1,2,-1, 0,-1,2,-1, 3,-1,2,-1] },
    drums: { kick: P16('x...','..x.','x...','..x.'), snare: P16('....','x...','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), open: P16('....','..x.','....','..x.') },
  },
  /* 7. 부동산 — 살짝 능글맞은 스윙 재즈 베이스 */
  realty: {
    label: '부동산 테마', bpm: 108, swing: 0.24,
    chords: ['Gm', 'C7', 'Gm', 'D7', 'Gm', 'C7', 'Gm', 'D7'],
    lead: { inst: 'vibe', vol: 0.18, len: 1.7, bars: [
      [70,0,74,0,0,79,0,77, 74,0,0,70,0,72,0,0],
      [72,0,76,0,0,79,0,76, 72,0,79,0,76,0,0,0],
      [79,0,77,0,74,0,0,70, 72,0,74,0,77,0,0,0],
      [74,0,78,0,81,0,78,0, 74,0,0,72,0,69,0,0],
      [74,0,70,0,67,0,70,0, 74,0,77,0,79,0,0,0],
      [76,0,79,0,72,0,76,0, 79,0,77,0,76,0,0,0],
      [74,0,0,70,67,0,70,0, 74,0,72,0,70,0,0,0],
      [69,0,72,0,74,0,78,0, 81,0,78,0,74,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.44, len: 1.2, pat: [0,null,null,null, 4,null,null,null, 7,null,null,null, 5,null,4,null] },
    comp: { inst: 'brass', vol: 0.09, rhythm: P16('x...','..x.','x...','..x.') },
    drums: { kick: P16('x...','....','....','x...'), hat: P16('x.x.','x.x.','x.x.','x.x.'), rim: P16('....','x...','....','x...') },
  },
  /* 8. 은행 — 단정하고 묵직한 바로크/클래식 신스 */
  bank: {
    label: '은행 테마', bpm: 96,
    chords: ['Dm', 'A7', 'Dm', 'Gm', 'Bb', 'A7', 'Dm', 'A7'],
    arp: { inst: 'pluck', vol: 0.10, oct: 12, pat: [0,1,2,3, 2,1,0,2, 1,2,3,4, 3,2,1,0] },
    lead: { inst: 'organ', vol: 0.14, len: 1.85, bars: [
      [74,0,0,77,0,81,0,0, 77,0,74,0,72,0,0,0],
      [73,0,0,76,0,79,0,0, 81,0,79,0,76,0,0,0],
      [74,0,77,0,81,0,84,0, 81,0,77,0,74,0,0,0],
      [79,0,0,74,0,70,0,0, 74,0,77,0,79,0,0,0],
      [82,0,0,77,0,74,0,0, 77,0,79,0,82,0,0,0],
      [81,0,0,76,0,73,0,0, 76,0,79,0,81,0,0,0],
      [74,0,77,0,81,0,77,0, 74,0,72,0,74,0,0,0],
      [73,0,76,0,81,0,76,0, 73,0,69,0,76,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.42, len: 1.9, pat: [0,null,null,null, 0,null,null,null, 7,null,null,null, 0,null,null,null] },
    comp: { inst: 'brass', vol: 0.08, rhythm: P16('x...','....','x...','....') },
    pad: { inst: 'pad', vol: 0.055 },
    drums: { kick: P16('x...','....','x...','....'), rim: P16('....','..x.','....','..x.'), hat: P16('..x.','..x.','..x.','..x.') },
  },
  /* 9. 중앙 공원 — 따뜻하고 편안한 어쿠스틱/플럭 멜로디 */
  park: {
    label: '중앙 공원 테마', bpm: 92,
    chords: ['G', 'G', 'C', 'D', 'G', 'Em', 'C', 'D'],
    lead: { inst: 'pluck', vol: 0.20, len: 1.8, bars: [
      [74,0,79,0,83,0,79,0, 74,0,0,0,76,0,0,0],
      [83,0,0,79,0,74,0,0, 76,0,79,0,74,0,0,0],
      [76,0,79,0,84,0,79,0, 76,0,0,0,74,0,0,0],
      [74,0,78,0,81,0,78,0, 76,0,74,0,78,0,0,0],
      [81,0,79,0,74,0,79,0, 83,0,0,0,79,0,0,0],
      [79,0,76,0,71,0,76,0, 79,0,0,0,76,0,0,0],
      [84,0,79,0,76,0,72,0, 76,0,79,0,84,0,0,0],
      [81,0,78,0,74,0,78,0, 81,0,0,0,0,0,0,0],
    ] },
    bass: { inst: 'bass', vol: 0.34, len: 1.9, pat: [0, null, null, 7, 0, null, 7, null] },
    comp: { inst: 'organ', vol: 0.05, rhythm: P16('x...','....','....','....') },
    arp: { inst: 'bell', vol: 0.06, oct: 12, pat: [0,-1,1,-1, 2,-1,3,-1, 0,-1,1,-1, 2,-1,3,-1] },
    pad: { inst: 'pad', vol: 0.06 },
    drums: { kick: P16('x...','....','....','....'), shaker: P16('x.x.','x.x.','x.x.','x.x.'), rim: P16('....','..x.','....','..x.') },
  },
};
const TRACK_IDS = Object.keys(TRACKS);
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
/* ==========================================================================
   BGM — 9트랙 MT-32 신스 감성 Web Audio 시퀀서 (외부 오디오 파일 0)
   오프닝(title) · 마을/보드판(town) · 건물 7동(burger·company·school·shop·realty·bank·park)
   건물에 들어가면 해당 건물 테마로, 보드판/타이틀로 돌아오면 town/title 로 전환된다.
   ========================================================================== */
const Bgm = {
  ctx: null, bgmGain: null, bgmFilter: null, noiseBuf: null,
  want: false, enabled: true, playing: false, paused: false,
  track: 'title', pending: null, step: 0, nextT: 0, timer: null,
  bar: 0, loops: 0, steps: 0, notes: 0, switches: 0, history: [],
  trackLabelOf(id) { return (TRACKS[id] || TRACKS.title).label; },
  currentTrackLabel() { return this.trackLabelOf(this.pending || this.track); },
  attach() {
    if (!audioCtx) return false;
    if (this.ctx === audioCtx) return true;
    try {
      this.ctx = audioCtx;
      this.bgmFilter = audioCtx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass'; this.bgmFilter.frequency.value = 6800; this.bgmFilter.Q.value = 0.4;
      this.bgmGain = audioCtx.createGain(); this.bgmGain.gain.value = 0;
      this.bgmFilter.connect(this.bgmGain); this.bgmGain.connect(audioCtx.destination);
      audioCtx.onstatechange = () => { if (audioCtx && audioCtx.state === 'running' && this.enabled) this._maybeStartBgm(); };
      return true;
    } catch (e) { this.ctx = null; return false; }
  },
  _sync() {
    try {
      document.body.dataset.bgmTrack = this.track;
      if (this.pending) document.body.dataset.bgmPending = this.pending; else delete document.body.dataset.bgmPending;
    } catch (e) {}
    const b = document.getElementById('btnSound');
    if (b) {
      const lbl = this.trackLabelOf(this.pending || this.track);
      b.dataset.bgm = lbl;
      b.title = (this.enabled ? '소리 켜짐' : '소리 꺼짐') + ` · ♪ ${lbl} — 눌러서 ` + (this.enabled ? '끄기' : '켜기');
      b.setAttribute('aria-label', b.title);
    }
  },
  start() { this.want = true; this._sync(); },
  unlock() {
    if (!this.enabled) return false;
    initAudioOnce();
    if (!audioCtx) return false;
    this.attach();
    this.want = true;
    try {
      if (audioCtx.state === 'suspended') {
        const p = audioCtx.resume();
        if (p && p.then) p.then(() => this._maybeStartBgm()).catch(() => {});
      }
    } catch (e) {}
    this._maybeStartBgm();
    this._sync();
    return true;
  },
  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) {
      this._stopBgmScheduler();
      if (this.bgmGain && audioCtx) { try { this.bgmGain.gain.cancelScheduledValues(audioCtx.currentTime); this.bgmGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } catch (e) {} }
      this._sync();
      return;
    }
    this.unlock();
  },
  setTrack(id) {
    if (!TRACKS[id]) id = 'town';
    this.want = true;
    if (this.track === id && !this.pending) { this._sync(); return; }
    if (this.track === id && this.pending) { this.pending = null; this._sync(); return; }
    if (!this.playing) {
      this.track = id; this.pending = null; this.step = 0; this.bar = 0; this.loops = 0; this.switches++;
      this.history.push(id); if (this.history.length > 80) this.history.shift();
      this._sync();
      return;
    }
    this.pending = id; /* 재생 중이면 다음 16분음표 경계에서 부드럽게 전환 */
    this._sync();
  },
  _applyPendingTrack() {
    const id = this.pending; if (!id) return;
    this.track = id; this.pending = null; this.step = 0; this.bar = 0; this.loops = 0; this.switches++;
    this.history.push(id); if (this.history.length > 80) this.history.shift();
    if (this.ctx && this.bgmGain && this.playing) {
      const now = this.ctx.currentTime, g = this.bgmGain.gain;
      try { g.cancelScheduledValues(now); g.setValueAtTime(0.08, now); g.setTargetAtTime(0.2, now + 0.06, 0.07); } catch (e) {}
    }
    this._sync();
  },
  _stopBgmScheduler() { this.playing = false; if (this.timer != null) { clearInterval(this.timer); this.timer = null; } },
  _maybeStartBgm() {
    if (!this.want || !this.enabled || this.paused || this.playing) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.playing = true;
    this.nextT = this.ctx.currentTime + 0.06;
    if (this.timer != null) clearInterval(this.timer);
    this.timer = setInterval(() => this._bgmTick(), 25);
    this._applyMix();
    this._bgmTick();
  },
  _applyMix() {
    if (!this.ctx || !this.bgmGain) return;
    const target = (this.playing && this.enabled) ? 0.2 : 0;
    try { this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08); } catch (e) {}
  },
  _bgmTick() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const tr = TRACKS[this.track] || TRACKS.title;
    const stepDur = 60 / tr.bpm / 4;
    if (this.nextT < this.ctx.currentTime - 0.25) this.nextT = this.ctx.currentTime + 0.05;
    if (this.pending && (this.step % 4 === 0)) this._applyPendingTrack();
    while (this.nextT < this.ctx.currentTime + 0.16) {
      const cur = TRACKS[this.track] || TRACKS.title;
      const nSteps = cur.chords.length * 16;
      this._bgmStep(this.step, this.nextT, stepDur);
      this.step = (this.step + 1) % nSteps;
      if (this.step === 0) this.loops++;
      this.nextT += stepDur;
    }
  },
  _bgmStep(step, t0, stepDur) {
    if (!this.ctx || !this.bgmFilter) return;
    const tr = TRACKS[this.track] || TRACKS.title;
    const nBars = tr.chords.length;
    const bar = Math.floor(step / 16) % nBars, s = step % 16;
    this.bar = bar;
    const chordEntry = CH[tr.chords[bar]] || CH.C;
    const root = chordEntry[0], tones = chordEntry[1];
    const sw = tr.swing ? (s % 2 === 1 ? stepDur * tr.swing : 0) : 0;
    const tt = t0 + sw;
    this.steps++;
    if (tr.bass) {
      const pat = tr.bass.pat; let v = null;
      if (pat.length === 16) v = pat[s];
      else if ((s & 1) === 0) v = pat[(s >> 1) % pat.length];
      if (v != null) this._bgmInst(tr.bass.inst || 'bass', mtof(root + v), tt, stepDur * (tr.bass.len || 1.75), tr.bass.vol ?? 0.4);
    }
    if (tr.lead) {
      const line = tr.lead.bars[bar % tr.lead.bars.length];
      const n = line[s];
      if (n) this._bgmInst(tr.lead.inst, mtof(n), tt, stepDur * (tr.lead.len || 1.7), tr.lead.vol ?? 0.18);
    }
    if (tr.comp && tr.comp.rhythm[s] && tr.comp.rhythm[s] !== '.') {
      const dur = stepDur * (tr.comp.len || 2.3);
      const cnt = Math.min(tones.length, tr.comp.voices || 3);
      for (let k = 0; k < cnt; k++) {
        const tone = tones[k % tones.length] + (tr.comp.oct || 0);
        this._bgmInst(tr.comp.inst, mtof(tone), tt + k * 0.006, dur, tr.comp.vol ?? 0.09);
      }
    }
    if (tr.arp) {
      const v = tr.arp.pat[s];
      if (v != null && v >= 0) {
        const len = tones.length;
        const note = tones[v % len] + 12 * Math.floor(v / len) + (tr.arp.oct || 0);
        this._bgmInst(tr.arp.inst, mtof(note), tt, stepDur * (tr.arp.len || 0.95), tr.arp.vol ?? 0.07);
      }
    }
    if (tr.pad && s === 0) {
      tones.forEach((tone, k) => this._bgmInst(tr.pad.inst || 'pad', mtof(tone + (tr.pad.oct || 0)), tt + k * 0.01, stepDur * 16 * (tr.pad.len || 1.02), tr.pad.vol ?? 0.05));
    }
    if (tr.drums) {
      const d = tr.drums;
      if (d.kick && d.kick[s] !== '.') this._bgmKick(tt, d.kick[s] === 'o' ? 0.45 : 0.72);
      if (d.snare && d.snare[s] !== '.') this._bgmNoise(tt, 0.13, 'bandpass', 1900, 0.9, d.snare[s] === 'o' ? 0.16 : 0.25);
      if (d.hat && d.hat[s] !== '.') this._bgmNoise(tt, 0.035, 'highpass', 7200, 0.7, d.hat[s] === 'o' ? 0.05 : 0.085);
      if (d.open && d.open[s] !== '.') this._bgmNoise(tt, 0.17, 'highpass', 6200, 0.6, 0.075);
      if (d.rim && d.rim[s] !== '.') this._bgmNoise(tt, 0.05, 'bandpass', 3200, 2.2, 0.11);
      if (d.shaker && d.shaker[s] !== '.') this._bgmNoise(tt, 0.055, 'highpass', 5400, 0.5, 0.05);
    }
  },
  _adsr(g, t0, a, dur, peak) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.03, dur));
  },
  _bgmInst(inst, freq, t0, dur, vol) {
    if (!this.ctx || !this.bgmFilter) return;
    const c = this.ctx, out = this.bgmFilter;
    const st = (o, end) => { o.start(t0); o.stop(Math.max(t0 + 0.05, end) + 0.05); };
    try {
      if (inst === 'bell' || inst === 'vibe') {
        const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(freq, t0);
        const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2.004, t0);
        const o3 = c.createOscillator(); o3.type = 'sine'; o3.frequency.setValueAtTime(freq * (inst === 'vibe' ? 4.01 : 3.01), t0);
        const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain();
        this._adsr(g1, t0, 0.004, dur * 1.15, vol);
        this._adsr(g2, t0, 0.002, dur * 0.45, vol * (inst === 'vibe' ? 0.22 : 0.32));
        this._adsr(g3, t0, 0.002, dur * 0.18, vol * (inst === 'vibe' ? 0.28 : 0.14));
        o1.connect(g1).connect(out); o2.connect(g2).connect(out); o3.connect(g3).connect(out);
        st(o1, t0 + dur * 1.2); st(o2, t0 + dur * 0.5); st(o3, t0 + dur * 0.25);
      } else if (inst === 'ep') {
        const car = c.createOscillator(); car.type = 'sine'; car.frequency.setValueAtTime(freq, t0);
        const mod = c.createOscillator(); mod.type = 'sine'; mod.frequency.setValueAtTime(freq * 2, t0);
        const modG = c.createGain();
        modG.gain.setValueAtTime(freq * 1.35, t0);
        modG.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.08), t0 + Math.max(0.15, dur * 0.6));
        mod.connect(modG); modG.connect(car.frequency);
        const g = c.createGain(); this._adsr(g, t0, 0.008, dur, vol);
        car.connect(g).connect(out);
        const t2 = c.createOscillator(); t2.type = 'triangle'; t2.frequency.setValueAtTime(freq, t0);
        const g2 = c.createGain(); this._adsr(g2, t0, 0.006, dur * 0.8, vol * 0.36);
        t2.connect(g2).connect(out);
        st(car, t0 + dur + 0.05); st(mod, t0 + dur + 0.05); st(t2, t0 + dur);
      } else if (inst === 'brass') {
        const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, t0); o1.detune.value = -6;
        const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(freq, t0); o2.detune.value = 7;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.8;
        lp.frequency.setValueAtTime(Math.min(4400, freq * 1.6), t0);
        lp.frequency.linearRampToValueAtTime(Math.min(4800, freq * 5.5), t0 + 0.055);
        lp.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.5), t0 + Math.max(0.16, dur));
        const g = c.createGain(); this._adsr(g, t0, 0.018, dur, vol);
        o1.connect(lp); o2.connect(lp); lp.connect(g).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur + 0.05);
      } else if (inst === 'sawlead') {
        const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, t0); o1.detune.value = -4;
        const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(freq, t0); o2.detune.value = 5;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(3600, freq * 3.2), t0); lp.Q.value = 2.2;
        const g = c.createGain(); this._adsr(g, t0, 0.012, dur, vol);
        const g2 = c.createGain(); this._adsr(g2, t0, 0.012, dur, vol * 0.35);
        o1.connect(lp); lp.connect(g).connect(out); o2.connect(g2).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur + 0.05);
      } else if (inst === 'organ') {
        const o1 = c.createOscillator(); o1.type = 'square'; o1.frequency.setValueAtTime(freq, t0);
        const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, t0);
        const o3 = c.createOscillator(); o3.type = 'triangle'; o3.frequency.setValueAtTime(freq * 0.5, t0);
        const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain();
        this._adsr(g1, t0, 0.018, dur, vol * 0.62);
        this._adsr(g2, t0, 0.015, dur, vol * 0.3);
        this._adsr(g3, t0, 0.02, dur, vol * 0.42);
        o1.connect(g1).connect(out); o2.connect(g2).connect(out); o3.connect(g3).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur + 0.05); st(o3, t0 + dur + 0.05);
      } else if (inst === 'pluck') {
        const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.setValueAtTime(freq, t0);
        const o2 = c.createOscillator(); o2.type = 'square'; o2.frequency.setValueAtTime(freq, t0);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(4200, freq * 4), t0); lp.frequency.exponentialRampToValueAtTime(Math.max(300, freq), t0 + Math.max(0.12, dur));
        const g = c.createGain(); this._adsr(g, t0, 0.005, dur, vol);
        const g2 = c.createGain(); this._adsr(g2, t0, 0.004, dur * 0.55, vol * 0.22);
        o1.connect(lp); lp.connect(g).connect(out); o2.connect(g2).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur);
      } else if (inst === 'bass') {
        const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.setValueAtTime(freq, t0);
        const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(freq, t0);
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(680, t0); lp.Q.value = 1.1;
        const g = c.createGain(); this._adsr(g, t0, 0.008, dur, vol);
        const g2 = c.createGain(); this._adsr(g2, t0, 0.008, dur * 0.85, vol * 0.3);
        o1.connect(lp); lp.connect(g).connect(out); o2.connect(g2).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur + 0.05);
      } else if (inst === 'pad') {
        const o1 = c.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, t0); o1.detune.value = -8;
        const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.setValueAtTime(freq, t0); o2.detune.value = 8;
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1100, t0); lp.Q.value = 0.6;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.09);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.15, dur));
        o1.connect(lp); o2.connect(lp); lp.connect(g).connect(out);
        st(o1, t0 + dur + 0.05); st(o2, t0 + dur + 0.05);
      }
      this.notes++;
    } catch (e) {}
  },
  _bgmNoise(t0, dur, type, freq, q, vol) {
    if (!this.ctx || !this.bgmFilter) return;
    if (!this.noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 1.0);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter(); flt.type = type; flt.frequency.value = freq; flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(this.bgmFilter);
    src.start(t0, Math.random() * 0.4, dur + 0.02); src.stop(t0 + dur + 0.03);
  },
  _bgmKick(t0, amp = 0.7) {
    if (!this.ctx || !this.bgmFilter) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t0);
    o.frequency.exponentialRampToValueAtTime(46, t0 + 0.09);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(amp, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.17);
    o.connect(g); g.connect(this.bgmFilter);
    o.start(t0); o.stop(t0 + 0.2);
  },
  debugState() {
    const tr = TRACKS[this.track] || TRACKS.title;
    return {
      playing: this.playing, want: this.want, enabled: this.enabled, paused: this.paused,
      step: this.step, steps: this.steps, notes: this.notes,
      gain: +(this.bgmGain ? this.bgmGain.gain.value : 0).toFixed(4),
      ctxState: this.ctx ? this.ctx.state : 'none',
      track: this.track, trackLabel: tr.label, bpm: tr.bpm, bar: this.bar, loops: this.loops,
      pending: this.pending, pendingLabel: this.pending ? (TRACKS[this.pending] || {}).label || null : null,
      switches: this.switches, history: this.history.slice(), trackCount: TRACK_IDS.length,
      trackIds: TRACK_IDS.slice(),
    };
  },
};

/* ==========================================================================
   EFFECTS · SOUND · TOAST · POSE
   ========================================================================== */
function initAudioOnce() { if (audioCtx) return; try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function sfx(kind) {
  if (!soundOn) return; initAudioOnce(); if (!audioCtx) return;
  try {
    const ctx = audioCtx, t = ctx.currentTime;
    const play = (freq, t0, dur, type = 'sine', vol = 0.05, freqEnd = null) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.03);
    };
    if (kind === 'click') play(620, t, 0.07, 'triangle', 0.045);
    else if (kind === 'ok') { play(740, t, 0.09, 'sine', 0.045); play(980, t + 0.08, 0.11, 'sine', 0.045); }
    else if (kind === 'coin') { play(1180, t, 0.07, 'square', 0.03); play(1560, t + 0.06, 0.12, 'square', 0.03); }
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => play(f, t + i * 0.085, 0.2, 'triangle', 0.055));
    else if (kind === 'bad') play(200, t, 0.26, 'sawtooth', 0.045, 110);
    else if (kind === 'eat') { play(420, t, 0.08, 'sine', 0.045); play(520, t + 0.09, 0.1, 'sine', 0.045); }
    else if (kind === 'dice') { play(300, t, 0.05, 'square', 0.035); play(420, t + 0.11, 0.05, 'square', 0.035); play(360, t + 0.22, 0.05, 'square', 0.035); }
    else if (kind === 'lose') { play(330, t, 0.18, 'sawtooth', 0.045, 160); play(220, t + 0.16, 0.28, 'sawtooth', 0.045, 110); }
  } catch (e) {}
}
function toast(msg, tone = '') {
  const wrap = $('toasts'); if (!wrap) return;
  const el = document.createElement('div'); el.className = 'toast ' + tone; el.textContent = msg;
  wrap.appendChild(el);
  while (wrap.children.length > 3) wrap.firstChild.remove();
  setTimeout(() => { if (el.parentNode) el.remove(); }, 2700);
}
const POSE_PARTICLES = {
  work: ['💼', '⌨️', '📄', '💰', '✨'], study: ['💡', '📚', '✏️', '🎓', '✨'], eat: ['♨️', '❤️', '😋', '🍽️', '✨'],
  up: ['🪙', '📈', '💵', '✨', '💰'], down: ['💧', '📉', '💦', '😱'], celebrate: ['🎉', '🎊', '✨', '🏆', '💛'],
  rest: ['🍃', '☕', '🌿', '✨'], walk: ['💨', '✨'], move: ['🏠', '✨', '💛', '🔑'], shop: ['🛍️', '✨', '💳', '💛'],
};
const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let _npcReactTimer = null;
function reactNpc(n = 3) {
  const frame = $('npcFrame'), zone = $('npcZone');
  if (frame) { frame.classList.remove('react'); void frame.offsetWidth; frame.classList.add('react'); clearTimeout(_npcReactTimer); _npcReactTimer = setTimeout(() => frame.classList.remove('react'), 640); }
  if (!zone || reducedMotion()) return;
  const sparks = ['✨', '💫', '⭐', '💛', '🌟'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.className = 'npc-spark'; s.textContent = sparks[Math.floor(Math.random() * sparks.length)];
    s.style.left = (18 + Math.random() * 56) + '%'; s.style.setProperty('--sx', (Math.random() * 44 - 22).toFixed(0) + 'px'); s.style.setProperty('--sr', (Math.random() * 44 - 22).toFixed(0) + 'deg');
    s.style.animationDelay = (i * 0.06) + 's'; zone.appendChild(s); setTimeout(() => s.remove(), 980);
  }
}
function cameraPulse() {
  const st = $('stage'); if (!st || reducedMotion()) return;
  st.classList.remove('pulse'); void st.offsetWidth; st.classList.add('pulse');
  clearTimeout(cameraPulse._t); cameraPulse._t = setTimeout(() => st.classList.remove('pulse'), 600);
}
function playPose(pose, badge, opts = {}) {
  const zone = $('heroZone'); if (!zone) return;
  zone.dataset.pose = 'idle'; void zone.offsetWidth; zone.dataset.pose = pose; _lastPose = pose;
  if (badge) { const b = $('poseBadge'); b.textContent = badge; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  spawnParticles(opts.particles || POSE_PARTICLES[pose] || ['✨'], opts);
  if (opts.beam) beam(opts.beam);
  if (opts.confetti) confettiBurst(opts.confetti === true ? 28 : opts.confetti);
  if (opts.trail !== false) mbTrail();
  cameraPulse(); reactNpc(pose === 'work' || pose === 'celebrate' || pose === 'shop' ? 4 : 2);
  clearTimeout(_poseTimer);
  _poseTimer = setTimeout(() => { if (zone.dataset.pose === pose) zone.dataset.pose = 'idle'; }, opts.dur || 1900);
}
function spawnParticles(list, opts = {}) {
  const fx = $('heroFx'); if (!fx) return;
  const n = opts.count || 12;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'fx-p' + (opts.fall ? ' fall' : '') + (opts.steam ? ' steam' : '');
    s.textContent = list[Math.floor(Math.random() * list.length)];
    s.style.setProperty('--x', (22 + Math.random() * 58) + '%');
    s.style.setProperty('--y', (8 + Math.random() * 32) + '%');
    s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
    s.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
    s.style.setProperty('--d', (1 + Math.random() * 0.8) + 's');
    s.style.setProperty('--dl', (Math.random() * 0.4) + 's');
    s.style.setProperty('--s', (13 + Math.random() * 12) + 'px');
    fx.appendChild(s); setTimeout(() => s.remove(), 2600);
  }
}
function beam(kind) { const el = $('stageBeam'); if (!el) return; el.className = 'stage-beam'; void el.offsetWidth; el.className = 'stage-beam beam-' + kind; setTimeout(() => { el.className = 'stage-beam'; }, 1700); }
function mbTrail() { if (!mbOn) return; const g = $('heroGhost'); if (!g || !g.firstChild) return; g.classList.remove('play'); void g.offsetWidth; g.classList.add('play'); setTimeout(() => g.classList.remove('play'), 900); }
function confettiBurst(n = 28) {
  const layer = $('confetti'); if (!layer) return;
  const colors = ['#e8c77a', '#f6e6bd', '#c9a24b', '#9b7cff', '#6fb6ff', '#3ddc97', '#ff8a8a', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'conf' + (Math.random() < 0.35 ? ' circle' : '');
    c.style.left = (Math.random() * 100) + '%'; c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
    c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
    c.style.setProperty('--d', (1.8 + Math.random() * 1.6) + 's');
    c.style.setProperty('--dl', (Math.random() * 0.5) + 's');
    layer.appendChild(c); setTimeout(() => c.remove(), 4400);
  }
}
function startEndingConfetti() { stopEndingConfetti(); const tick = () => confettiBurst(10); tick(); _endingConfettiTimer = setInterval(tick, 560); }
function stopEndingConfetti() { if (_endingConfettiTimer) { clearInterval(_endingConfettiTimer); _endingConfettiTimer = null; } const c = $('confetti'); if (c) c.innerHTML = ''; }
function cutin(kicker, title, sub = '') {
  const el = $('cutin'); if (!el) return;
  el.innerHTML = `<div class="cutin-inner"><div class="cutin-kicker">${kicker}</div><div class="cutin-title">${title}</div>${sub ? `<div class="cutin-sub">${sub}</div>` : ''}</div>`;
  el.classList.remove('hidden'); clearTimeout(cutin._t); cutin._t = setTimeout(() => el.classList.add('hidden'), 2150);
}
function shakeDeck() { const d = $('deck'); if (d && d.animate) d.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 280 }); }
function rollMoney(to) {
  const el = $('hudMoney'); if (!el) return;
  const from = _shownCash; _shownCash = to; if (from === to) { el.textContent = fmt(to); return; }
  const dur = 460, t0 = performance.now();
  const step = (t) => { const k = clamp((t - t0) / dur, 0, 1); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(to); };
  requestAnimationFrame(step);
}
function deny(msg) { toast(msg, 'bad'); sfx('bad'); shakeDeck(); }
/* cat: living / purchase / travel / education / transfer(순자산 변동 없음) */
function pay(v, cat = 'transfer') { state.cash -= v; state.wkSpent += v; const L = ledgerOf(state); if (cat && cat !== 'transfer' && L[cat] != null) L[cat] += v; }
function earn(v, cat = 'transfer') { state.cash += v; state.wkEarned += v; const L = ledgerOf(state); if (cat && cat !== 'transfer' && L[cat] != null) L[cat] += v; }
function spendTime(h) { state.hoursLeft = Math.max(0, state.hoursLeft - h); }
/* 행동 직후 시간·돈·스탯 변화를 칩으로 즉시 노출 */
function dTime(h) { return h > 0 ? { ico: '⏱', t: `-${h}h`, cls: 'time' } : null; }
function dStat(ico, label, v) { const n = Math.round(v); if (!n) return null; return { ico, t: `${label} ${n > 0 ? '+' : '-'}${Math.abs(n)}`, cls: n > 0 ? 'up' : 'down' }; }
function showDeltas(list) {
  const el = $('deltaChips'); if (!el) return;
  const items = (list || []).filter(Boolean);
  el.innerHTML = items.map((d) => `<span class="delta-chip ${d.cls || ''}">${d.ico ? d.ico + ' ' : ''}${esc(d.t)}</span>`).join('');
  el.dataset.stamp = String(Date.now());
  clearTimeout(showDeltas._t);
  showDeltas._t = setTimeout(() => { if (el) el.innerHTML = ''; }, 6000);
}
/* 스탯 스냅샷 — 이벤트 등 예측하기 어려운 변화를 측정해 칩·원장에 기록 */
function statSnap(s) { return { cash: s.cash, savings: s.savings, loan: s.loan, hunger: s.hunger, relax: s.relax, stress: s.stress || 0, hours: s.hoursLeft, cond: s.cond || 0, luck: s.luck || 0 }; }
function deltaChipsFrom(before, after) {
  const out = [];
  const dh = before.hours - after.hoursLeft; if (dh > 0) out.push(dTime(dh));
  const dc = after.cash - before.cash; if (dc) out.push(dStat('💰', '현금', dc));
  const ds = (after.savings - before.savings) + (before.loan - after.loan); if (ds) out.push(dStat('🏦', '예금·대출', ds));
  const dg = after.hunger - before.hunger; if (dg) out.push(dStat('🍚', '포만감', dg));
  const dr = after.relax - before.relax; if (dr) out.push(dStat('😊', '행복', dr));
  const dst = (after.stress || 0) - (before.stress || 0); if (dst) out.push(dStat('😵', '스트레스', dst));
  return out;
}
function actGuard(hours = 0, cost = 0) {
  if (hours > state.hoursLeft) { deny(`⏳ 남은 시간이 부족해요 (필요 ${hours}h · 남은 ${state.hoursLeft}h)`); return false; }
  if (cost > state.cash) { deny(`💸 현금이 부족해요 (필요 ₩${fmt(cost)})`); return false; }
  return true;
}
function film(icon, title, text, tone = '') {
  if (!state) return;
  state.film.unshift({ week: state.week, icon, title, text, tone });
  if (state.film.length > 80) state.film.length = 80;
}

/* ==========================================================================
   HUD · STAGE · NPC · DOCK
   ========================================================================== */
function updateHUD(opts = {}) {
  if (!state) return; const s = state;
  $('hudWeek').textContent = 'W' + s.week;
  $('hudHours').textContent = s.hoursLeft;
  const totalMin = s.hoursLeft * 12, h = (totalMin / 60) % 12, m = totalMin % 60;
  $('clockHour').setAttribute('transform', `rotate(${(h * 30 + m * 0.5).toFixed(1)} 18 18)`);
  $('clockMin').setAttribute('transform', `rotate(${(m * 6).toFixed(1)} 18 18)`);
  const C = 2 * Math.PI * 13.2;
  $('clockRing').setAttribute('stroke-dashoffset', (C * (1 - s.hoursLeft / WEEKS_HOURS)).toFixed(2));
  if (opts.instant) { $('hudMoney').textContent = fmt(s.cash); _shownCash = s.cash; } else rollMoney(s.cash);
  $('hudSavings').textContent = '예금 ' + fmt(s.savings);
  const H = HOUSING[s.housing];
  $('hudHouseIco').textContent = H.emoji; $('hudHouseName').textContent = H.name;
  const ch = CHAPTERS[clamp(s.chapter, 1, 5) - 1];
  $('hudChapter').innerHTML = `<span class="ch-n">${ch.name}</span><span class="ch-t"> · ${ch.title}</span>`;
  const jp = s.rival ? johnProgressOf(s) : 0;
  $('hudVsPct').textContent = jp + '%'; $('hudVsFill').style.width = jp + '%';
  $('filmCount').textContent = s.film.length;
  const hap = lifeHappiness(s);
  $('hungerFill').style.width = clamp(s.hunger, 0, 100) + '%'; $('hungerVal').textContent = Math.round(s.hunger);
  $('happyFill').style.width = hap + '%'; $('happyVal').textContent = hap;
  const st = Math.round(s.stress || 0);
  if ($('stressFill')) $('stressFill').style.width = clamp(st, 0, 100) + '%';
  if ($('stressVal')) $('stressVal').textContent = st;
  const buffs = [];
  if (s.cond > 0) buffs.push(`<span class="buff-chip">💪 컨디션 +${s.cond}%</span>`);
  if (s.luck > 0) buffs.push(`<span class="buff-chip">🍀 행운 +${s.luck}</span>`);
  $('buffChips').innerHTML = buffs.join('');
  // hero actor
  const zone = $('heroZone'), chId = s.charId || 'miki';
  const wantClass = 'hero-zone char-' + chId + ' outfit-' + clamp(s.clothing, 0, 4);
  if (zone.className !== wantClass) zone.className = wantClass;
  const himg = outfitImg(s);
  if ($('heroImg').getAttribute('src') !== himg) {
    $('heroImg').src = himg;
    $('heroGhost').innerHTML = `<img class="ghost-img g1" src="${himg}" alt=""><img class="ghost-img g2" src="${himg}" alt="">`;
  }
  $('heroTag').textContent = '나 · ' + (CHARACTERS[chId] || CHARACTERS.miki).name;
  $('heroOutfitTag').textContent = CLOTHING[s.clothing].name;
  document.querySelectorAll('#dock .dock-btn').forEach((b) => b.classList.toggle('active', b.dataset.b === ui.building));
  if (boardOpen) updateBoard();
}
function npcLine(id, s) {
  if (id === 'burger') {
    if (s.hunger < 25) return { text: '어머, 얼굴이 핼쓸해요! **삼각김밥 2,500원**으로 영혼부터 구출하시죠~ 🍙', mood: 'worried' };
    if (s.hunger < 82) return { text: '오늘도 갓성비 **삼각김밥**이냐, 영혼을 채우는 **수제버거**냐! 21가지 메뉴 골라 드세요 💛', mood: 'happy' };
    return { text: '배부르신가요? 여기 단기 알바해요 — 시급 **10,500원**! 배부른 김에 지갑도 채우고 가시죠 ㅋㅋ', mood: 'happy' };
  }
  if (id === 'company') {
    if (s.career >= 16) return { text: '대표이사님, 오늘도 **사옥 뷰**가 멋지시네요. …회의실 비품 좀 아껴 쓰세요 ㅎㅎ', mood: 'happy' };
    if (s.career === 0) {
      if (s.clothing < 1) return { text: '면접장에 트레이닝복이요? **용기엔 박수, 합격엔 탈락**입니다~ 쇼핑몰부터 다녀오세요! 입구컷 🚫', mood: 'strict' };
      return { text: '어서 오세요! 편한복 차림이면 **편의점·카페 알바는 당장 면접** 가능합니다. 오늘부터 출근?', mood: 'happy' };
    }
    const next = JOBS[s.career + 1]; if (!next) return { text: '이미 정상이시네요! 여기서 더 오르시면 제 자리를 뺏겠는데요 ㅋㅋ', mood: 'happy' };
    if (s.clothing < next.reqCloth) return { text: `복장 불량! **${next.name}** 자리는 **${CLOTHING[next.reqCloth].name}**이 필요해요. 옷이 곧 이력서입니다!`, mood: 'strict' };
    if (s.edu < next.reqEdu) return { text: `학력이 조금 부족해요! 대학교에서 **${EDU_LEVELS[next.reqEdu].short}** 과정부터 들으세요~ 커피는 제가 살게요`, mood: 'worried' };
    if (s.workHours < PROMOTE_HOURS[s.career]) return { text: `근무 기록이 **${s.workHours}/${PROMOTE_HOURS[s.career]}시간**이에요. 8시간씩 좀 더 출근하시죠~ 월급은 거짓말 안 합니다`, mood: 'worried' };
    return { text: `서류 다 되셨어요! **${next.name}** 자리, 지금 지원하시면 바로 합격입니다 🎉`, mood: 'happy' };
  }
  if (id === 'school') {
    if (s.edu >= 5) return { text: '박사님이시군요! 이제 제가 가르칠 게 없습니다. **후배들** 좀 도와주세요 ㅎㅎ', mood: 'happy' };
    const deg = DEGREES[s.edu];
    const plan = classPlan(s, deg);
    if (plan.inProgress) {
      if (plan.remainCourse === 0) return { text: `**${deg.name}** ${s.eduProg}/${deg.hours}시간 — 수료 조건을 다 채웠어요! **수료 확인**만 누르면 학위가 올라갑니다 🎓`, mood: 'happy' };
      if (s.hoursLeft < 1) return { text: `**${deg.name}** ${s.eduProg}/${deg.hours}시간 들으셨네요. 남은 ${plan.remainCourse}시간! 이번 주 시간을 다 써서 정산 후 이어 들을 수 있어요.`, mood: 'worried' };
      return { text: `**${deg.name}** ${s.eduProg}/${deg.hours}시간 들으셨네요. **남은 ${plan.remainCourse}시간** — 이번 주 남은 ${s.hoursLeft}시간으로 **${plan.step}시간**부터 이어 들을 수 있어요!`, mood: 'neutral' };
    }
    if (s.cash < deg.cost) return { text: `등록금이 먼저랍니다~ **${fmt(deg.cost)}원**! 카드 결제는 안 된답니다.`, mood: 'worried' };
    if (s.hoursLeft < deg.hours) return { text: `**${deg.name}**은 **${deg.hours}시간**이 필요한 과정이에요. 지금은 ${s.hoursLeft}시간 남았으니 정산 후 도전해요~`, mood: 'worried' };
    return { text: `잠은 무덤에서 잔다고 했습니다! **${deg.hours}시간**이면 AI 시대가 열립니다. **${deg.name}**부터 시작하죠!`, mood: 'happy' };
  }
  if (id === 'shop') {
    if (s.clothing >= 4) return { text: '임원룩 핏 미쳤어요! 대표님 냄새가 솔솔~ ✨ 오늘은 **명품 시계** 어때요?', mood: 'happy' };
    return { text: '신상 입고됐어요~ 옷은 **면접 복장**, 가전·자동차·여행은 **행복도**가 쑥쑥 올라갑니다!', mood: 'happy' };
  }
  if (id === 'realty') {
    if (housingRank(s) >= 5) return { text: '한강뷰 펜트하우스! 여기 사시는 분들은 다들 성공하시더라고요~ 다음 목표는 **남산뷰**인가요? ㅋㅋ', mood: 'happy' };
    if (s.rentMissed > 0) return { text: `월세가 **${s.rentMissed}주 연체**됐네요… 3주 연체하면 반지하로 쫓겨납니다!`, mood: 'strict' };
    return { text: `로또 맞으셨죠? **한강뷰는 야경 값이 반**입니다, 고객님~ 지금 **${HOUSING[s.housing].name}**에서 어느 집이든 바로 이사 가능해요!`, mood: 'neutral' };
  }
  if (id === 'bank') {
    if (s.loan > 0) return { text: `대출 잔액 **${fmt(s.loan)}원**, 주 ${pctTxt(LOAN_RATE)} 이자가 붙고 있습니다. 상환하실 의향 있으신가요?`, mood: 'worried' };
    if (holdingsValueOf(s) > 0) return { text: `ETF 잘 운용하고 계시군요. 배당주는 매주 **${pctTxt(ASSETS[2].dividend)} 현금**이 들어옵니다. 드립니다.`, mood: 'happy' };
    if (s.cash < 50000 && (s.savings || 0) < 50000) return { text: '정말 죄송합니다만~ **잔고가 부족**하셔서… (원작의 그 대사)', mood: 'worried' };
    return { text: `예적금 **주 ${pctTxt(SAVINGS_RATE)}**, ETF는 매주 시세가 움직입니다. 분산 투자가 정답이죠.`, mood: 'neutral' };
  }
  if (id === 'park') {
    if ((s.relax || 0) >= 45) return { text: '마음이 이미 **충만**하시네요! 오늘 바람이 참 좋아요~ 🌤️', mood: 'happy' };
    if (s.appliances['gym:hobby']) return { text: '러닝 크루 오늘 **한 바퀴** 어때요? 제가 페이스메이커 해드릴게요! 🏃', mood: 'happy' };
    return { text: '산책 1시간이면 휴식 **+8**! 커피 한 잔도 좋고요. 헬스 멤버십이 있으면 러닝도 가능해요!', mood: 'neutral' };
  }
  return { text: '어서 오세요! 오늘도 좋은 하루 보내세요~', mood: 'neutral' };
}
const MOOD_META = { neutral: ['응대 중', '🙂'], happy: ['아주 좋아요!', '😄'], strict: ['엄격!', '🚫'], worried: ['걱정 중', '💦'] };
function setNpcMood(mood, flash = true) {
  const f = $('npcFrame'), cd = $('centerDialogue');
  const ms = ['mood-neutral', 'mood-happy', 'mood-strict', 'mood-worried'];
  if (f) { f.classList.remove(...ms); f.classList.add('mood-' + mood); }
  if (cd) { cd.classList.remove(...ms); cd.classList.add('mood-' + mood); }
  const m = MOOD_META[mood] || MOOD_META.neutral;
  $('ibMood').textContent = m[0]; $('npcMood').textContent = m[1];
  if (flash && cd) { cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); }
}

/* ---------- 중앙 비주얼노벨 대사창 타자기(typewriter) — **골드 강조** 마크업 지원 ---------- */
/* 이모지·ZWJ·결합 문자를 한 글자로 세는 그래핌 분리 (서로게이트 깨짐 방지) */
const _GRAPHEME_SEG = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
function graphemesOf(str) {
  const s = String(str == null ? '' : str);
  if (_GRAPHEME_SEG) { const out = []; for (const part of _GRAPHEME_SEG.segment(s)) out.push(part.segment); return out; }
  return Array.from(s);
}
function parseDlgSegs(text) {
  const src = String(text == null ? '' : text), segs = []; let gold = false, buf = '';
  const cps = Array.from(src);
  for (let i = 0; i < cps.length; i++) {
    if (cps[i] === '*' && cps[i + 1] === '*') { if (buf) { segs.push({ t: buf, g: gold, chars: graphemesOf(buf) }); buf = ''; } gold = !gold; i++; continue; }
    buf += cps[i];
  }
  if (buf) segs.push({ t: buf, g: gold, chars: graphemesOf(buf) });
  return segs;
}
function renderDlg(el, segs, count) {
  let out = '', left = count;
  for (const sg of segs) {
    if (left <= 0) break;
    const chars = sg.chars || graphemesOf(sg.t);
    const part = chars.slice(0, left).join(''); left -= Math.min(left, chars.length);
    out += sg.g ? `<span class="dlg-hl">${esc(part)}</span>` : esc(part);
  }
  el.innerHTML = out;
}
function finishTypewriter() {
  if (_tw.timer) { clearInterval(_tw.timer); _tw.timer = null; }
  const el = $('dlgText'); if (el) {
    const segs = (_tw.segs && _tw.segs.length) ? _tw.segs : parseDlgSegs(_tw.full);
    const total = segs.reduce((n, sg) => n + (sg.chars ? sg.chars.length : graphemesOf(sg.t).length), 0);
    renderDlg(el, segs, total);
  }
  _tw.done = true;
  const cd = $('centerDialogue'); if (cd) { cd.classList.remove('typing'); cd.classList.add('done'); }
  const f = $('npcFrame'); if (f) f.classList.remove('speaking');
}
function typeDialogue(text, opts = {}) {
  const el = $('dlgText'); if (!el) return;
  if (_tw.timer) { clearInterval(_tw.timer); _tw.timer = null; }
  _tw.segs = parseDlgSegs(text);
  _tw.full = _tw.segs.map((sg) => sg.t).join('');
  _tw.total = _tw.segs.reduce((n, sg) => n + sg.chars.length, 0);
  _tw.done = false;
  el.innerHTML = '';
  const cd = $('centerDialogue');
  if (cd) { cd.classList.remove('done'); cd.classList.add('typing'); }
  const f = $('npcFrame'); if (f) f.classList.add('speaking');
  if (!_tw.total) { finishTypewriter(); return; }
  const speed = opts.speed || _tw.speed;
  let i = 0;
  _tw.timer = setInterval(() => {
    i = Math.min(_tw.total, i + 1);
    renderDlg(el, _tw.segs, i);
    if (i >= _tw.total) finishTypewriter();
  }, speed);
}
function clearDialogueHold() { clearTimeout(_dlgHoldTimer); _dlgHold = false; }
function sayDialogue(text, mood, opts = {}) {
  if (mood) setNpcMood(mood, false);
  typeDialogue(text, opts);
  const cd = $('centerDialogue');
  if (cd) { cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); }
  clearTimeout(_dlgHoldTimer); _dlgHold = false;
  if (opts.hold) {
    _dlgHold = true;
    _dlgHoldTimer = setTimeout(() => {
      _dlgHold = false;
      if (!state) return;
      const info = npcLine(ui.building, state);
      sayDialogue(info.text, info.mood);
    }, opts.hold);
  }
}
function refreshNpc(flash = false) {
  if (!state) return;
  if (_dlgHold) return; /* 행동 직후 대사가 타이핑되는 동안엔 덮어쓰지 않음 */
  const info = npcLine(ui.building, state);
  sayDialogue(info.text, info.mood, { flash });
}
function refreshNpcAfterFlash(mood, text) {
  sayDialogue(text, mood, { hold: 3200 });
}
function renderStage(animate = true) {
  if (!state) return;
  const b = BUILDINGS[ui.building];
  const bg = $('stageBg');
  bg.style.backgroundImage = `url("${b.bg}")`;
  if (animate) { bg.classList.remove('switching'); void bg.offsetWidth; bg.classList.add('switching'); setTimeout(() => bg.classList.remove('switching'), 900); }
  $('stageEmoji').textContent = b.emoji; $('stageName').textContent = b.name; $('stageBlurb').textContent = b.blurb;
  $('npcImg').src = b.npc; $('npcName').textContent = b.npcName; $('dlgName').textContent = b.npcShort; $('dlgEmoji').textContent = b.emoji;
  $('deckEmoji').textContent = b.emoji; $('deckName').textContent = b.name; $('deckSub').textContent = b.blurb;
  refreshNpc(true);
}
function buildDock() {
  const d = $('dock');
  /* PR #26 — '← 🗺️ 보드판으로' 복귀 버튼은 #dock-row 왼쪽에 독립 고정(index.html). #dock 에는 7동 칩만 채운다 */
  d.innerHTML = BUILDING_ORDER.map((id) => { const b = BUILDINGS[id]; return `<button class="dock-btn" type="button" data-b="${id}" title="${b.name} 입장" aria-label="${b.name} 입장"><em aria-hidden="true">${b.emoji}</em><span>${b.short}</span></button>`; }).join('');
  const bb = $('btnBoard');
  if (bb) bb.addEventListener('click', () => { sfx('click'); showBoard(); });
  d.querySelectorAll('.dock-btn[data-b]').forEach((btn) => btn.addEventListener('click', () => { sfx('click'); enterBuilding(btn.dataset.b); }));
}
function enterBuilding(id, opts = {}) {
  if (!BUILDINGS[id]) return; const changed = ui.building !== id;
  Bgm.setTrack(id); /* 건물마다 다른 BGM 테마로 전환 */
  hideBoard();
  clearDialogueHold();
  ui.building = id; ui.tab = id==='company'&&opts.tab==='gigs'?1:0;
  renderStage(changed); renderDeck(); updateHUD();
  window.dispatchEvent(new CustomEvent('seoul:enter-building',{detail:{id,tab:opts.tab||null}}));
  if (changed && !opts.silent) playPose('walk', `${BUILDINGS[id].emoji} ${BUILDINGS[id].name} 입장!`, { particles: ['💨', '✨'], dur: 1500, trail: false });
}

/* ==========================================================================
   인터랙티브 서울 라이프 보드판 허브 (#boardHub)
   ========================================================================== */
function buildBoard() {
  const board = $('board'); if (!board || board.dataset.built) return;
  const center = $('boardCenter');
  BUILDING_ORDER.forEach((id, i) => {
    const b = BUILDINGS[id];
    const el = document.createElement('button');
    el.type = 'button'; el.className = 'tile'; el.dataset.b = id; el.title = b.name + ' 입장';
    el.style.animationDelay = (i * 55) + 'ms';
    el.innerHTML = `<span class="tile-thumb" style="background-image:url('${b.bg}')"></span>
      <span class="tile-top"><span class="tile-emoji">${b.emoji}</span><span class="tile-badges" data-badges></span></span>
      <span class="tile-john" data-john hidden>🏃 존</span>
      <span class="tile-txt"><b>${b.name}</b><small>${b.blurb}</small></span>`;
    el.addEventListener('click', () => pickBuilding(id));
    /* 호버·포커스 시 주인공이 그 건물 방향을 바라보며 기울는 반응 */
    el.addEventListener('pointerenter', () => peekTile(id));
    el.addEventListener('pointerleave', () => clearPeek());
    el.addEventListener('focus', () => peekTile(id));
    el.addEventListener('blur', () => clearPeek());
    board.insertBefore(el, center);
  });
  board.dataset.built = '1';
}
function peekTile(id) {
  if (!boardOpen || _hubBusy) return;
  const board = $('board'), img = $('hubHeroImg'); if (!board || !img) return;
  const tile = board.querySelector(`.tile[data-b="${id}"]`); if (!tile) return;
  const br = board.getBoundingClientRect(), tr = tile.getBoundingClientRect(), hr = img.getBoundingClientRect();
  const rel = clamp(((tr.left + tr.width / 2) - (hr.left + hr.width / 2)) / (br.width * 0.42), -1, 1);
  board.style.setProperty('--peek-x', rel.toFixed(2));
  board.classList.add('peeking');
}
function clearPeek() {
  const board = $('board'); if (!board) return;
  board.classList.remove('peeking'); board.style.removeProperty('--peek-x');
}
function recommendedTiles(s) {
  const out = [];
  if (s.hunger < 55) out.push('burger');
  if (s.career === 0) out.push('company');
  else if (jobEligible(s.career + 1).ok) out.push('company');
  if (s.eduProg > 0) out.push('school');
  if (s.clothing < 1) out.push('shop');
  if (s.relax < 16) out.push('park');
  return out;
}
function goalTiles(s) {
  const g = s.goals, out = [];
  if (s.career < g.career) out.push('company');
  if (s.edu < g.edu) out.push('school');
  if (netWorthOf(s) < g.wealth) out.push('bank');
  if (housingRank(s) < 2) out.push('realty');
  if (lifeHappiness(s) < g.happiness) out.push('park');
  return out;
}
function johnLocation(s) {
  if (!s.rival || !s.jones || !s.jones.active) return null;
  const J = s.jones, pool = [];
  if (J.career >= 1) pool.push('company');
  if (J.edu >= 1) pool.push('school');
  if (J.clothing >= 2) pool.push('shop');
  if (J.housing >= 1) pool.push('realty');
  if (J.netWorth >= 1000000) pool.push('bank');
  if (!pool.length) pool.push('burger', 'park');
  return pool[(Math.max(1, s.week) - 1) % pool.length];
}
function hubThoughtLines(s) {
  const rec = recommendedTiles(s);
  const jl = johnLocation(s);
  const lines = ['오늘 뭐부터 해볼까? 🤔', '돈부터 벌까, 공부부터 할까?', `이번 주 남은 시간 ${s.hoursLeft}시간… 어떻게 쓸까?`];
  if (s.hunger < 55) lines.push('배고파… 일단 밥부터 먹을까? 🍚');
  if (rec[0]) lines.push(`${BUILDINGS[rec[0]].emoji} ${BUILDINGS[rec[0]].name}부터 가볼까?`);
  if (jl) lines.push(`존이 ${BUILDINGS[jl].name}에 있어요! 🏃`);
  if (s.rival) lines.push(`존은 벌써 ${johnProgressOf(s)}%… 나도 서둘러야지!`);
  lines.push('첫 알바를 구해볼까? 💼', '올해는 꼭 한강뷰에서 살고 싶다… 🌉', '오늘은 어떤 하루로 만들까? ✨');
  return lines;
}
function updateBoard() {
  if (!state) return;
  buildBoard();
  const s = state;
  const rec = recommendedTiles(s), goals = goalTiles(s), jl = johnLocation(s);
  document.querySelectorAll('#board .tile').forEach((t) => {
    const id = t.dataset.b, badges = [];
    if (rec.includes(id)) badges.push('<span class="tile-badge rec">추천</span>');
    if (goals.includes(id)) badges.push('<span class="tile-badge goal">목표</span>');
    const bw = t.querySelector('[data-badges]'); if (bw) bw.innerHTML = badges.join('');
    const jm = t.querySelector('[data-john]'); if (jm) jm.hidden = (jl !== id);
    t.classList.toggle('is-rec', rec.includes(id));
  });
  const ch = CHARACTERS[s.charId] || CHARACTERS.miki;
  const himg = outfitImg(s);
  const hi = $('hubHeroImg'); if (hi && hi.getAttribute('src') !== himg) hi.src = himg;
  if (hi) hi.alt = `${ch.name} 실사 전신`;
  $('hubHeroTag').textContent = `나 · ${ch.name} · ${CLOTHING[s.clothing].name}`;
  const meta = [`<span class="hub-chip" title="이번 주 남은 시간 (최대 60시간)">⏱ <b>${s.hoursLeft}h</b> / 60h</span>`, `<button class="hub-chip hub-goal" id="btnGoalInfo" type="button" title="목표 달성률 산식 보기 — 종합 = (부 % + 행복 % + 학력 % + 커리어 %) ÷ 4 · 눌러서 확인">🎯 <b>${overallPct(s)}%</b> <small>산식</small></button>`];
  if (s.rival) meta.push(`<span class="hub-chip hub-vs-chip" title="라이벌 존 진행도">⚔ 존 <b>${johnProgressOf(s)}%</b></span>`);
  $('hubMeta').innerHTML = meta.join('');
  const recTile = rec[0] ? BUILDINGS[rec[0]] : null;
  $('hubSub').textContent = recTile ? `추천: ${recTile.emoji} ${recTile.name} · 타일을 누르면 입장!` : '건물 타일을 누르면 입장! · 오늘은 어디부터 가볼까?';
  _hubLineIdx = 0;
  $('hubThoughtTxt').textContent = hubThoughtLines(s)[0];
}
function startHubThoughts() {
  stopHubThoughts();
  _hubTimer = setInterval(() => {
    if (!state || !boardOpen) return;
    const lines = hubThoughtLines(state);
    _hubLineIdx = (_hubLineIdx + 1) % lines.length;
    $('hubThoughtTxt').textContent = lines[_hubLineIdx];
    const box = $('hubThought'); if (box) { box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); }
  }, 3200);
}
function stopHubThoughts() { if (_hubTimer) { clearInterval(_hubTimer); _hubTimer = null; } }
function showBoard(opts = {}) {
  if (!state) return;
  boardOpen = true;
  window.dispatchEvent(new CustomEvent('seoul:leave-building'));
  Bgm.setTrack('town');
  $('game').classList.add('board-mode');
  updateBoard();
  startHubThoughts();
  clearDialogueHold();
  if (opts.animate !== false) { const b = $('board'); if (b) { b.classList.remove('board-in'); void b.offsetWidth; b.classList.add('board-in'); } }
}
function hideBoard() {
  if (!boardOpen) return;
  boardOpen = false;
  $('game').classList.remove('board-mode');
  stopHubThoughts();
  const board = $('board'); if (board) { board.classList.remove('peeking'); board.style.removeProperty('--peek-x'); }
}
let _hubMoveCleanup = null;
function cleanupBoardMove() {
  if (_hubMoveCleanup) { try { _hubMoveCleanup(); } catch (e) {} _hubMoveCleanup = null; }
  const board = $('board'), img = $('hubHeroImg');
  if (board) {
    board.classList.remove('moving', 'zooming', 'peeking'); board.style.removeProperty('--peek-x');
    board.querySelectorAll('.hub-ghost,.hub-dust,.board-route').forEach((n) => n.remove());
    board.querySelectorAll('.tile.picked').forEach((t) => t.classList.remove('picked'));
  }
  if (img && img.getAnimations) img.getAnimations().forEach((a) => { if (!a.animationName) { try { a.cancel(); } catch (e) {} } });
}
function pickBuilding(id) {
  if (!state || _hubBusy || !BUILDINGS[id]) return;
  sfx('click');if(window.__indoor3d?.travelFromBoard(id))return;
  const tile = document.querySelector(`#board .tile[data-b="${id}"]`);
  const board = $('board'), img = $('hubHeroImg');
  _hubBusy = true;
  clearTimeout(_hubDelay);
  const finish = () => {
    _hubBusy = false;
    cleanupBoardMove();
    enterBuilding(id, { fromBoard: true });
  };
  /* 모션 최소화 설정 또는 기준 요소가 없으면 짧은 하이라이트 후 바로 입장 */
  if (!tile || !board || !img || reducedMotion()) {
    if (tile) tile.classList.add('picked');
    if (board) board.classList.add('zooming');
    _hubDelay = setTimeout(finish, reducedMotion() ? 140 : 60);
    return;
  }
  board.classList.remove('peeking'); board.style.removeProperty('--peek-x');
  board.classList.add('moving');
  if (tile) tile.classList.add('picked');
  const br = board.getBoundingClientRect(), hr = img.getBoundingClientRect(), tr = tile.getBoundingClientRect();
  const sx = hr.left + hr.width / 2 - br.left, sy = hr.bottom - hr.height * 0.04 - br.top;
  const ex = tr.left + tr.width / 2 - br.left, ey = tr.top + tr.height * 0.56 - br.top;
  const dx = ex - sx, dy = ey - sy, dist = Math.hypot(dx, dy) || 1, dir = dx >= 0 ? 1 : -1;
  /* 위로 살짝 솟는 곡선 경로 (2차 베지어) */
  const mx = (sx + ex) / 2, my = (sy + ey) / 2, nx = -dy / dist, ny = dx / dist;
  let bow = Math.min(150, dist * 0.3);
  let cx = mx + nx * bow, cy = my + ny * bow;
  if (cy > my - dist * 0.1) { cx = mx - nx * bow; cy = my - ny * bow; }
  cx = clamp(cx, 40, br.width - 40); cy = clamp(cy, 24, br.height - 24);
  const qx = (t) => (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex;
  const qy = (t) => (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;
  /* 골드 궤적 라인 (SVG) */
  const NS = 'http://www.w3.org/2000/svg';
  const route = document.createElementNS(NS, 'svg'); route.id = 'boardRoute'; route.setAttribute('class', 'board-route');
  route.setAttribute('viewBox', `0 0 ${br.width} ${br.height}`); route.setAttribute('preserveAspectRatio', 'none'); route.setAttribute('aria-hidden', 'true');
  const dPath = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  const mkPath = (cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', dPath); p.setAttribute('class', cls); return p; };
  const pathLen = (dist * 1.08 + 24).toFixed(1);
  const lead = mkPath('rt-lead'); lead.style.setProperty('--len', pathLen); lead.setAttribute('stroke-dasharray', `${pathLen} ${pathLen}`); lead.setAttribute('stroke-dashoffset', pathLen);
  route.append(mkPath('rt-glow'), mkPath('rt-line'), lead);
  const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('cx', ex.toFixed(1)); dot.setAttribute('cy', ey.toFixed(1)); dot.setAttribute('r', '7'); dot.setAttribute('class', 'rt-dot'); route.appendChild(dot);
  board.appendChild(route);
  if (route.hasAttribute('class')) route.classList.add('fade');
  requestAnimationFrame(() => route.classList.remove('fade'));
  /* 발밑 먼지 */
  for (let i = 0; i < 6; i++) {
    const d = document.createElement('span'); d.className = 'hub-dust';
    d.style.left = (sx + (Math.random() * 18 - 9)).toFixed(1) + 'px'; d.style.top = (sy + (Math.random() * 6 - 3)).toFixed(1) + 'px';
    d.style.setProperty('--dx', (-dir * (18 + Math.random() * 46)).toFixed(0) + 'px'); d.style.setProperty('--dy', (-(4 + Math.random() * 16)).toFixed(0) + 'px');
    d.style.animationDelay = (i * 34) + 'ms'; d.style.opacity = '0'; d.style.animationFillMode = 'both';
    board.appendChild(d);
  }
  /* 스피드 잔상 (잔상 효과가 켜져 있을 때) */
  if (mbOn) {
    for (let i = 0; i < 3; i++) {
      const g = document.createElement('img'); g.src = img.getAttribute('src'); g.alt = ''; g.draggable = false; g.className = 'hub-ghost';
      g.style.left = (hr.left - br.left) + 'px'; g.style.top = (hr.top - br.top) + 'px'; g.style.width = hr.width + 'px'; g.style.height = hr.height + 'px';
      g.style.setProperty('--gx', (dx * 0.26 * (i + 1)).toFixed(1) + 'px'); g.style.setProperty('--gy', (dy * 0.26 * (i + 1)).toFixed(1) + 'px');
      g.style.animationDelay = (i * 70) + 'ms'; board.appendChild(g);
    }
  }
  /* 주인공 달리기 — 경로를 따라 통통 튀며 기울어지며 이동 */
  const frames = []; const steps = 8, samples = 16;
  for (let k = 0; k < samples; k++) {
    const t = k / samples, px = qx(t) - sx, py = qy(t) - sy;
    const bob = (k === 0) ? 0 : -Math.abs(Math.sin(t * Math.PI * steps)) * 11 * (1 - 0.3 * t);
    const tilt = dir * 6.5 * Math.sin(t * Math.PI) + dir * 2.6 * Math.sin(t * Math.PI * steps * 2) * (1 - t);
    const sc = 1 + 0.03 * Math.sin(t * Math.PI);
    frames.push({ transform: `translate(${px.toFixed(1)}px, ${(py + bob).toFixed(1)}px) scale(${sc.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`, offset: t });
  }
  frames.push({ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(1.05) rotate(${(dir * 2).toFixed(1)}deg)`, offset: 1 });
  const duration = 620;
  const anim = img.animate(frames, { duration, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'both' });
  _hubMoveCleanup = () => { try { anim.cancel(); } catch (e) {} };
  clearTimeout(pickBuilding._z); pickBuilding._z = setTimeout(() => { if (_hubBusy && board) board.classList.add('zooming'); }, duration - 140);
  anim.finished.then(() => {
    if (!_hubBusy) return;
    /* 도착 바운스 */
    img.animate([
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(1.1) rotate(${(dir * 3).toFixed(1)}deg)` },
      { transform: `translate(${dx.toFixed(1)}px, ${(dy - 7).toFixed(1)}px) scale(.97) rotate(0deg)` },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(1) rotate(0deg)` },
    ], { duration: 150, easing: 'ease-out', fill: 'both' });
    _hubDelay = setTimeout(finish, 105);
  }).catch(() => {});
}

/* ==========================================================================
   DECK — 카테고리 탭 + 컴팩트 액션 카드 그리드
   ========================================================================== */
function tabsOf(bid) {
  if (bid === 'burger') return FOOD_TABS.map((t) => ({ key: t.key, label: t.key === 'all' ? `전체 ${FOODS.length}` : t.label }));
  if (bid === 'company') return [{ key: 'jobs', label: `커리어 ${JOBS.length - 1}` }, { key:'gigs', label:'서울 구인 '+CITY_GIGS.length }, { key: 'side', label: '사이드 프로젝트 3' }];
  if (bid === 'school') return [{ key: 'deg', label: '학위 과정 5' }];
  if (bid === 'shop') return [{ key: 'all', label: '전체 33' }, { key: 'clothing', label: '패션·의상' }, { key: 'appliance', label: '가전·라이프' }, { key: 'car', label: '자동차' }, { key: 'travel', label: '해외여행' }, { key: 'hobby', label: '취미' }];
  if (bid === 'realty') return [{ key: 'house', label: `전체 매물 ${HOUSING.length}` }];
  if (bid === 'bank') return [{ key: 'save', label: '예적금' }, { key: 'loan', label: '대출' }, { key: 'invest', label: '투자 3종' }];
  if (bid === 'park') return [{ key: 'park', label: `휴식·액티비티 ${PARK_ACTIONS.length}` }];
  return [];
}
function cardHtml(c, i) {
  const chips = (c.chips || []).map((ch) => `<span class="ac-chip ${ch.cls || ''}">${ch.t}</span>`).join('');
  const acts = c.acts || (c.btn ? [c.btn] : []);
  const btns = acts.map((a, j) => `<button class="ac-btn ${a.ghost ? 'ghost' : ''} ${a.multi ? 'multi' : ''}" type="button" data-act="${j}" data-card="${i}" ${a.disabled ? 'disabled' : ''}>${a.label}</button>`).join('');
  return `<article class="act-card ${c.cls || ''}" style="animation-delay:${Math.min(i * 16, 200)}ms">
    ${c.badge && c.badge !== 'NEXT' ? `<span class="ac-badge">${c.badge}</span>` : ''}
    ${c.photo ? `<div class="ac-photo" style="background-image:url('${c.photo}')"></div>` : ''}
    <div class="ac-top"><span class="ac-emoji">${c.emoji}</span><span class="ac-name">${esc(c.name)}</span></div>
    <div class="ac-meta">${chips}</div>
    ${c.desc ? `<div class="ac-desc">${esc(c.desc)}</div>` : ''}
    ${c.bar != null ? `<div class="ac-bar"><i style="width:${clamp(c.bar, 0, 100)}%"></i></div>` : ''}
    ${btns ? `<div class="ac-btn-row">${btns}</div>` : ''}
  </article>`;
}
function renderDeck() {
  if (!state) return;
  const bid = ui.building, tabs = tabsOf(bid);
  if (ui.tab >= tabs.length) ui.tab = 0;
  $('tabRow').innerHTML = tabs.length > 1 ? tabs.map((t, i) => `<button class="tab-btn ${i === ui.tab ? 'active' : ''}" type="button" role="tab" data-t="${i}">${t.label}</button>`).join('') : '';
  $('tabRow').querySelectorAll('.tab-btn').forEach((b) => { b.onclick = () => { ui.tab = +b.dataset.t; sfx('click'); renderDeck(); }; });
  const pack = deckPack(bid, tabs[ui.tab].key);
  $('deckCount').textContent = pack.count;
  $('deckFoot').textContent = pack.foot || '';
  const grid = $('cardGrid');
  const deckKey = bid + ':' + tabs[ui.tab].key;
  const keepScroll = renderDeck._key === deckKey ? grid.scrollTop : 0;
  renderDeck._key = deckKey;
  grid.innerHTML = pack.cards.map((c, i) => cardHtml(c, i)).join('');
  grid.scrollTop = keepScroll;
  grid.querySelectorAll('button[data-act]').forEach((b) => {
    b.onclick = (ev) => {
      ev.stopPropagation();
      const card = pack.cards[+b.dataset.card];
      const act = card.acts ? card.acts[+b.dataset.act] : card.btn;
      if (!act || act.disabled) return;
      sfx('click'); act.fn();
    };
  });
}
function deckPack(bid, tab) {
  const s = state;
  if (bid === 'burger') {
    const list = tab === 'all' ? FOODS : FOODS.filter((f) => f.cat === tab);
    const cards = list.map((f) => {
      const shortCash = f.cost > s.cash, shortTime = f.hours > s.hoursLeft;
      const chips = [{ t: '₩' + fmt(f.cost), cls: 'gold' }, { t: `⏱ -${f.hours}h`, cls: 'time' }, { t: `🍚+${f.hunger}` }, { t: `😊+${f.relax || 0}` }];
      if (f.buff && f.buff.cond) chips.push({ t: `💪 컨디션 +${f.buff.cond}`, cls: 'ok' });
      if (f.buff && f.buff.luck) chips.push({ t: `🍀 행운 +${f.buff.luck}`, cls: 'ok' });
      return { emoji: f.emoji, name: f.name, desc: f.desc, chips,
        btn: { label: shortTime ? '시간 부족' : shortCash ? '현금 부족' : '주문하기', disabled: shortCash || shortTime, fn: () => doEat(f) } };
    });
    return { cards, count: tab === 'all' ? `전체 ${FOODS.length}종` : `${list.length}종 / 전체 ${FOODS.length}종`, foot: '가격·시간·배고픔·행복·버프가 메뉴마다 다릅니다 · 식사 21종' };
  }
  if (bid === 'company' && tab === 'jobs') {
    const cards = [];
    for (let lvl = 1; lvl < JOBS.length; lvl++) {
      const j = JOBS[lvl], cur = j.level === s.career, next = j.level === s.career + 1;
      let btn, cls = '', badge = '';
      if (cur) {
        cls = 'current'; badge = '현직';
        const payAmt = Math.round(j.wage * SHIFT_HOURS * (1 + s.cond / 100));
        btn = s.hoursLeft < SHIFT_HOURS ? { label: '시간 부족', disabled: true, ghost: true, fn: () => {} } : { label: `출근 -${SHIFT_HOURS}h · +₩${fmt(payAmt)}`, fn: () => doWork() };
      } else if (next) {
        badge = 'NEXT'; const el = jobEligible(lvl);
        if (el.ok) btn = s.hoursLeft < 2 ? { label: '시간 부족', disabled: true, ghost: true, fn: () => {} } : { label: '지원하기 (-2h)', fn: () => doApply(lvl) };
        else { cls = 'locked'; btn = { label: el.reason, disabled: true, ghost: true, fn: () => {} }; }
      } else { cls = 'locked'; btn = { label: j.level < s.career ? '완료' : '잠금', disabled: true, ghost: true, fn: () => {} }; }
      const chips = [{ t: `시급 ₩${fmt(j.wage)}`, cls: 'gold' }];
      if (cur) chips.push({ t: `-${SHIFT_HOURS}h → ₩${fmt(Math.round(j.wage * SHIFT_HOURS * (1 + s.cond / 100)))}`, cls: 'time' }, { t: `포만감 -${WORK_HUNGER}`, cls: 'down' }, { t: `행복 -${WORK_RELAX}`, cls: 'down' }, { t: `스트레스 +${WORK_STRESS}`, cls: 'down' });
      else chips.push({ t: `-${SHIFT_HOURS}h → ₩${fmt(j.wage * SHIFT_HOURS)}`, cls: 'time' });
      if (next) {
        chips.push({ t: '-2h 지원', cls: 'time' });
        chips.push({ t: EDU_LEVELS[j.reqEdu].short, cls: s.edu >= j.reqEdu ? 'ok' : 'need' });
        chips.push({ t: CLOTHING[j.reqCloth].name, cls: s.clothing >= j.reqCloth ? 'ok' : 'need' });
        if (s.career > 0) chips.push({ t: `근무 ${s.workHours}/${PROMOTE_HOURS[s.career]}h`, cls: s.workHours >= PROMOTE_HOURS[s.career] ? 'ok' : 'need' });
      }
      cards.push({ emoji: j.emoji, name: j.name, desc: j.desc, chips, btn, cls, badge });
    }
    const curTxt = s.career ? `${JOBS[s.career].name} · 시급 ₩${fmt(JOBS[s.career].wage)}` : '무직 — 편의점 알바부터 시작!';
    return { cards, count: `직업 ${JOBS.length - 1}종`, foot: `현재: ${curTxt} · 8시간 근무마다 현금 즉시 입금 · 포만감 -${WORK_HUNGER} · 행복 -${WORK_RELAX} · 스트레스 +${WORK_STRESS}` };
  }
  if(bid==='company'&&tab==='gigs'){
    const cards=CITY_GIGS.map(j=>{const eligible=s.edu>=j.edu&&s.clothing>=j.cloth,available=s.hoursLeft>=j.hours;
      return {emoji:j.emoji,name:j.name,desc:'단기 근무 · 기존 직장과 병행 가능',chips:[{t:'급여 ₩'+fmt(j.pay),cls:'gold'},{t:'-'+j.hours+'h',cls:'time'},{t:EDU_LEVELS[j.edu].short,cls:s.edu>=j.edu?'ok':'need'},{t:CLOTHING[j.cloth].name,cls:s.clothing>=j.cloth?'ok':'need'}],btn:{label:!eligible?'지원 조건 부족':!available?'시간 부족':'지원하고 근무하기',disabled:!eligible||!available,fn:()=>doCityGig(j.id)}};});
    return {cards,count:'서울 구인 '+CITY_GIGS.length+'건',foot:'게임 속 가상 채용 공고 · 근무 후 현금 즉시 지급 · 정규 커리어와 별도'};
  }
  if (bid === 'company' && tab === 'side') {
    const cards = SIDE_PROJECTS.map((sp) => {
      const lv = s.side[sp.id] || 0, maxed = lv >= 3, reqOk = s.edu >= sp.reqEdu;
      const effort = maxed ? 0 : sp.effort[lv];
      const chips = [{ t: `Lv.${lv}/3`, cls: lv > 0 ? 'gold' : '' }, { t: `주 수입 ₩${fmt(lv > 0 ? sp.income[lv - 1] : 0)}` }];
      if (!maxed) chips.push({ t: `다음 +₩${fmt(sp.income[lv])} · -${effort}h`, cls: 'ok' });
      if (!reqOk) chips.push({ t: `${EDU_LEVELS[sp.reqEdu].short} 필요`, cls: 'need' });
      let btn;
      if (maxed) btn = { label: '완성됨', disabled: true, ghost: true, fn: () => {} };
      else if (!reqOk) btn = { label: '학력 부족', disabled: true, ghost: true, fn: () => {} };
      else btn = { label: effort > s.hoursLeft ? '시간 부족' : `작업하기 (-${effort}h)`, disabled: effort > s.hoursLeft, fn: () => doSide(sp.id) };
      return { emoji: sp.emoji, name: sp.name, desc: sp.desc, chips, btn, cls: lv > 0 ? 'current' : '' };
    });
    return { cards, count: '사이드 3종', foot: `이번 주 사이드 수입 ₩${fmt(sideIncomeOf(s))} — 매주 정산 때 입금!` };
  }
  if (bid === 'school') {
    const cards = DEGREES.map((d, i) => {
      const done = i < s.edu, cur = i === s.edu;
      const cost = cur && s.eduProg === 0 ? d.cost : 0;
      const plan = cur ? classPlan(s, d) : null;
      const chips = [];
      if (cur && plan.inProgress) {
        // 카드 좌측 시간 칩 — 이번에 실제 차감될 시간(-1h~-3h)과 남은 수강 시간
        const showStep = plan.step > 0 ? plan.step : Math.min(CLASS_HOURS, plan.remainCourse);
        chips.push({ t: plan.step > 0 ? `⏱ -${showStep}h` : `⏱ -${showStep}h (정산 후)`, cls: 'time' });
        chips.push({ t: `남음 ${plan.remainCourse}h`, cls: plan.remainCourse <= CLASS_HOURS ? 'gold' : 'ok' });
        chips.push({ t: EDU_LEVELS[i + 1].short, cls: 'ok' });
        chips.push({ t: `진행 ${s.eduProg}/${d.hours}h`, cls: 'ok' });
      } else {
        chips.push({ t: `⏱ -${d.hours}h`, cls: 'time' }, { t: `₩${fmt(d.cost)}` }, { t: EDU_LEVELS[i + 1].short, cls: 'ok' });
      }
      let btn, cls = '', badge = '';
      if (done) { cls = 'locked'; badge = '완료'; btn = { label: '수료 완료', disabled: true, ghost: true, fn: () => {} }; }
      else if (cur) {
        cls = 'current'; badge = plan.inProgress ? '수강 중' : '신규 강의';
        if (plan.inProgress) {
          if (plan.remainCourse === 0) btn = { label: '수료 확인 (+0h)', fn: () => doClass() };
          else if (s.hoursLeft < 1) btn = { label: '시간 부족 (정산 필요)', disabled: true, ghost: true, fn: () => {} };
          else btn = { label: `이어 듣기 (+${plan.step}h)`, fn: () => doClass() };
        } else {
          const noCash = d.cost > s.cash; const noTime = s.hoursLeft < d.hours;
          if (noTime) btn = { label: `시간 부족 (${d.hours}h 필요 · 현재 ${s.hoursLeft}h)`, disabled: true, ghost: true, fn: () => {} };
          else if (noCash) btn = { label: `현금 부족 (₩${fmt(d.cost)} 필요 · 현재 ₩${fmt(s.cash)})`, disabled: true, ghost: true, fn: () => {} };
          else btn = { label: `수강하기 (-${d.hours}h · ₩${fmt(d.cost)})`, fn: () => doClass() };
        }
      }
      else { cls = 'locked'; btn = { label: '이전 학위 필요', disabled: true, ghost: true, fn: () => {} }; }
      return { emoji: d.emoji, name: d.name, desc: `${d.school} — ${d.desc}`, chips, btn, cls, badge, bar: cur && s.eduProg > 0 ? s.eduProg / d.hours * 100 : null };
    });
    const now = s.edu < 5 ? ` · ${DEGREES[s.edu].name} ${s.eduProg}/${DEGREES[s.edu].hours}h (남음 ${Math.max(0, DEGREES[s.edu].hours - s.eduProg)}h)` : ' · 최종 학위 완료';
    return { cards, count: `학위 ${DEGREES.length}단계`, foot: `현재 학력: ${EDU_LEVELS[s.edu].name}${now}` };
  }
  if (bid === 'shop') {
    const clothing = [];
    for (let l = 1; l < CLOTHING.length; l++) {
      const c = CLOTHING[l], owned = s.clothing >= l, cur = s.clothing === l;
      clothing.push({ emoji: c.emoji, name: c.name, desc: c.desc, chips: [{ t: `₩${fmt(c.cost)}`, cls: 'gold' }, { t: `⏱ -${CLOTHING_HOURS}h`, cls: 'time' }, { t: `😊+${c.happy}` }],
        btn: cur ? { label: '착용 중', disabled: true, ghost: true, fn: () => {} } : owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: c.cost > s.cash ? '현금 부족' : `구매 (-${CLOTHING_HOURS}h) · 피팅룸`, disabled: c.cost > s.cash, fn: () => doBuyClothing(l) },
        cls: cur ? 'current' : '', badge: cur ? '착용 중' : (l === s.clothing + 1 ? 'NEXT' : '') });
    }
    const fashion = FASHION.map((f) => {
      const owned = !!s.owned['fashion:' + f.id];
      return { emoji: f.emoji, name: f.name, desc: f.desc, chips: [{ t: `₩${fmt(f.cost)}`, cls: 'gold' }, { t: `⏱ -${ITEM_HOURS}h`, cls: 'time' }, { t: `😊+${f.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: f.cost > s.cash ? '현금 부족' : `구매하기 (-${ITEM_HOURS}h)`, disabled: f.cost > s.cash, fn: () => doBuyItem('fashion', f) }, cls: owned ? 'current' : '' };
    });
    const appliance = APPLIANCES.map((a) => {
      const owned = !!s.appliances[a.id + ':app'];
      return { emoji: a.emoji, name: a.name, desc: a.desc, chips: [{ t: `₩${fmt(a.cost)}`, cls: 'gold' }, { t: `⏱ -${ITEM_HOURS}h`, cls: 'time' }, { t: `😊+${a.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: a.cost > s.cash ? '현금 부족' : `구매하기 (-${ITEM_HOURS}h)`, disabled: a.cost > s.cash, fn: () => doBuyItem('appliance', a) }, cls: owned ? 'current' : '' };
    });
    const car = CARS.map((c) => {
      const owned = !!s.owned['car:' + c.id];
      return { emoji: c.emoji, name: c.name, desc: c.desc, chips: [{ t: `₩${fmt(c.cost)}`, cls: 'gold' }, { t: `⏱ -${ITEM_HOURS}h`, cls: 'time' }, { t: `😊+${c.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: c.cost > s.cash ? '현금 부족' : `구매하기 (-${ITEM_HOURS}h)`, disabled: c.cost > s.cash, fn: () => doBuyItem('car', c) }, cls: owned ? 'current' : '' };
    });
    const travel = TRAVELS.map((t) => {
      const done = s.travelDone[t.id] || 0;
      const chips = [{ t: `₩${fmt(t.cost)}`, cls: 'gold' }, { t: `⏱ -${t.hours}h`, cls: 'time' }, { t: `😊+${t.relax}` }, { t: '📸 스페셜 컷', cls: 'ok' }];
      if (done) chips.push({ t: `${done}회 다녀옴`, cls: '' });
      return { emoji: t.emoji, name: t.name, desc: t.desc, chips,
        btn: { label: t.cost > s.cash ? '현금 부족' : t.hours > s.hoursLeft ? '시간 부족' : `예약하기 (-${t.hours}h)`, disabled: t.cost > s.cash || t.hours > s.hoursLeft, fn: () => doTravel(t) } };
    });
    const hobby = HOBBIES.map((h) => {
      const owned = !!s.appliances[h.id + ':hobby'];
      return { emoji: h.emoji, name: h.name, desc: h.desc, chips: [{ t: `₩${fmt(h.cost)}`, cls: 'gold' }, { t: `⏱ -${ITEM_HOURS}h`, cls: 'time' }, { t: `😊+${h.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: h.cost > s.cash ? '현금 부족' : `구매하기 (-${ITEM_HOURS}h)`, disabled: h.cost > s.cash, fn: () => doBuyItem('hobby', h) }, cls: owned ? 'current' : '' };
    });
    const total = clothing.length + fashion.length + appliance.length + car.length + travel.length + hobby.length;
    const map = { all: [...clothing, ...fashion, ...appliance, ...car, ...travel, ...hobby], clothing, fashion, appliance, car, travel, hobby };
    const names = { all: '전체', clothing: '패션·의상', fashion: '패션·의상', appliance: '가전·라이프', car: '자동차', travel: '해외여행', hobby: '취미' };
    const list = map[tab] || map.all;
    return { cards: list, count: tab === 'all' ? `전체 ${total}종` : `${list.length}종`, foot: `쇼핑 ${total}종 — 의상 구매 시 실사 피팅룸 입기 전 → 입은 후, 여행은 인생 필름 스페셜 컷!` };
  }
  if (bid === 'realty') {
    /* 부동산 자유 이사 — 단계 잠금 없음. 현재 보증금 + 현금 + 예금으로 어느 집이든 바로 계약!
       기존 집 보증금은 차액만 정산(이사할 때 자동 환급/정산). */
    const curIdx = s.housing, curDep = HOUSING[curIdx].deposit;
    const funds = s.cash + s.savings + curDep;
    const cards = HOUSING.map((h, i) => {
      const cur = i === curIdx;
      const delta = h.deposit - curDep; /* +면 추가 납부, −면 자동 환급 */
      const afford = funds >= h.deposit;
      const chips = [{ t: `보증금 ₩${fmt(h.deposit)}`, cls: 'gold' }, { t: `월세 ₩${fmt(h.rent)}` }, { t: `⏱ -${MOVE_HOURS}h`, cls: 'time' }, { t: `😊+${h.happy}` }];
      let btn, cls = '', badge = '';
      if (cur) {
        cls = 'current'; badge = '거주 중';
        btn = { label: '🏠 내 집 보기', fn: () => openMyHome() };
      } else {
        if (delta > 0) chips.push({ t: `차액 ₩${fmt(delta)}`, cls: afford ? 'ok' : 'need' });
        else if (delta < 0) chips.push({ t: `환급 ₩${fmt(-delta)}`, cls: 'ok' });
        if (afford) {
          btn = { label: `이사하기 (-${MOVE_HOURS}h) · 새 집 공개`, fn: () => doMoveHouse(i) };
        } else {
          const short = h.deposit - funds;
          chips.push({ t: `₩${fmt(short)} 부족`, cls: 'need' });
          btn = { label: `보증금 ₩${fmt(short)} 부족`, disabled: true, fn: () => {}, multi: true };
          cls = 'locked';
        }
      }
      return { emoji: h.emoji, name: h.name, desc: h.desc, chips, btn, cls, badge, photo: h.img };
    });
    return { cards, count: `매물 ${HOUSING.length}종 · 자유 이사`, foot: `현재: ${HOUSING[s.housing].name} · 보증금 ₩${fmt(curDep)}은 이사 정산에 자동 반영 · 어느 집이든 바로 이사 가능!` };
  }
  if (bid === 'bank' && tab === 'save') {
    const cards = [];
    [100000, 500000, 1000000].forEach((v) => cards.push({ emoji: '💰', name: `예금 ${fmt(v)}원`, desc: `주 ${pctTxt(SAVINGS_RATE)} 이자 — 1주 뒤 +₩${fmt(Math.round(v * SAVINGS_RATE))}`, chips: [{ t: `현금 ₩${fmt(s.cash)}`, cls: 'gold' }, { t: `예금 ₩${fmt(s.savings)}` }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: s.cash >= v ? `예금하기 (-${BANK_HOURS}h)` : '현금 부족', disabled: s.cash < v, fn: () => doDeposit(v) } }));
    cards.push({ emoji: '💎', name: '현금 전액 예금', desc: '가진 현금 전부를 예금으로 옮겨 이자를 받는다.', chips: [{ t: `현금 ₩${fmt(s.cash)}`, cls: 'gold' }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: s.cash > 0 ? `전액 예금 (-${BANK_HOURS}h)` : '현금 없음', disabled: s.cash <= 0, fn: () => doDeposit('all') } });
    [100000, 500000].forEach((v) => cards.push({ emoji: '🏧', name: `예금 ${fmt(v)}원 출금`, desc: '예금에서 현금으로 인출.', chips: [{ t: `예금 ₩${fmt(s.savings)}`, cls: 'gold' }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: s.savings >= v ? `출금하기 (-${BANK_HOURS}h)` : '예금 부족', disabled: s.savings < v, ghost: true, fn: () => doWithdraw(v) } }));
    cards.push({ emoji: '🏧', name: '예금 전액 출금', desc: '예금을 전부 현금으로.', chips: [{ t: `예금 ₩${fmt(s.savings)}`, cls: 'gold' }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: s.savings > 0 ? `전액 출금 (-${BANK_HOURS}h)` : '예금 없음', disabled: s.savings <= 0, ghost: true, fn: () => doWithdraw('all') } });
    return { cards, count: '예적금', foot: `예금 ₩${fmt(s.savings)} · 주 ${pctTxt(SAVINGS_RATE)} 이자 · 다음 정산에 +₩${fmt(Math.round(s.savings * SAVINGS_RATE))} · 거래마다 -${BANK_HOURS}h` };
  }
  if (bid === 'bank' && tab === 'loan') {
    const room = MAX_LOAN - s.loan, cards = [];
    [500000, 1000000].forEach((v) => cards.push({ emoji: '🏦', name: `소액 대출 ${fmt(v)}원`, desc: `주 ${pctTxt(LOAN_RATE)} 이자. 빌린 만큼 이자가 붙는다.`, chips: [{ t: `한도 ₩${fmt(room)}`, cls: 'gold' }, { t: `이자 주 ₩${fmt(Math.round(v * LOAN_RATE))}` }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: room >= v ? `대출받기 (-${BANK_HOURS}h)` : '한도 초과', disabled: room < v, fn: () => doLoan(v) } }));
    cards.push({ emoji: '💳', name: '최대 한도 대출', desc: `남은 한도 ₩${fmt(room)} 전액.`, chips: [{ t: `현재 대출 ₩${fmt(s.loan)}`, cls: s.loan > 0 ? 'need' : '' }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: room > 0 ? `한도까지 대출 (-${BANK_HOURS}h)` : '한도 소진', disabled: room <= 0, fn: () => doLoan('max') } });
    cards.push({ emoji: '🧾', name: '대출 전액 상환', desc: '현금으로 대출을 갚아 이자를 없앤다.', chips: [{ t: `대출 ₩${fmt(s.loan)}`, cls: s.loan > 0 ? 'need' : 'ok' }, { t: `현금 ₩${fmt(s.cash)}` }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }], btn: { label: s.loan > 0 ? `상환하기 (-${BANK_HOURS}h)` : '대출 없음', disabled: s.loan <= 0, ghost: true, fn: () => doRepay() } });
    return { cards, count: '대출', foot: `대출 잔액 ₩${fmt(s.loan)} · 주 이자 ₩${fmt(Math.round(s.loan * LOAN_RATE))} · 한도 ₩${fmt(MAX_LOAN)} · 거래마다 -${BANK_HOURS}h` };
  }
  if (bid === 'bank' && tab === 'invest') {
    const cards = ASSETS.map((a) => {
      const price = s.price[a.id], prev = s.prevPrice[a.id] || price, qty = s.holdings[a.id] || 0, val = qty * price;
      const chg = prev ? (price - prev) / prev * 100 : 0;
      const arrow = chg > 0 ? '▲' : chg < 0 ? '▼' : '–';
      const chips = [{ t: `₩${fmt(price)}`, cls: 'gold' }, { t: `${arrow} ${Math.abs(chg).toFixed(1)}%`, cls: chg > 0 ? 'ok' : chg < 0 ? 'need' : '' }, { t: `보유 ${qty}주` }, { t: `평가 ₩${fmt(val)}` }, { t: `⏱ -${BANK_HOURS}h`, cls: 'time' }];
      if (a.dividend) chips.push({ t: `배당 주 ${(a.dividend * 100).toFixed(2)}%`, cls: 'ok' });
      return { emoji: a.emoji, name: a.name, desc: a.desc, chips, cls: qty > 0 ? 'current' : '',
        acts: [{ label: `1주 매수 (-${BANK_HOURS}h)`, disabled: s.cash < price, fn: () => doBuyAsset(a.id) }, { label: `1주 매도 (-${BANK_HOURS}h)`, ghost: true, disabled: qty < 1 || s.hoursLeft < BANK_HOURS, fn: () => doSellAsset(a.id) }] };
    });
    return { cards, count: '투자 3종', foot: `총 평가액 ₩${fmt(holdingsValueOf(s))} · 매주 정산 때 시세 갱신 + 배당 지급 · 거래마다 -${BANK_HOURS}h` };
  }
  if (bid === 'park') {
    const cards = PARK_ACTIONS.map((pa) => {
      const needGym = pa.reqGym && !s.appliances['gym:hobby'];
      const free = pa.id === 'coffee' && s.appliances['cafePass:hobby'];
      const cost = free ? 0 : pa.cost;
      const chips = [{ t: `⏱ -${pa.hours}h`, cls: 'time' }, { t: cost ? `₩${fmt(cost)}` : '무료', cls: cost ? '' : 'ok' }, { t: `😊+${pa.relax}` }, { t: `😵-${pa.stressRelief}` }];
      if (pa.id === 'run') chips.push({ t: '💪 컨디션 +4', cls: 'ok' });
      if (pa.id === 'runcrew') chips.push({ t: '💪 컨디션 +5', cls: 'ok' });
      if (pa.id === 'spa') chips.push({ t: '🍀 행운 +5', cls: 'ok' });
      let btn;
      if (needGym) btn = { label: '헬스 멤버십 필요', disabled: true, ghost: true, fn: () => {} };
      else if (cost > s.cash) btn = { label: '현금 부족', disabled: true, fn: () => {} };
      else if (pa.hours > s.hoursLeft) btn = { label: '시간 부족', disabled: true, fn: () => {} };
      else btn = { label: free ? `무료 이용 (-${pa.hours}h)` : `이용하기 (-${pa.hours}h)`, fn: () => doPark(pa) };
      return { emoji: pa.emoji, name: pa.name, desc: pa.desc, chips, btn, cls: needGym ? 'locked' : '' };
    });
    return { cards, count: `액티비티 ${PARK_ACTIONS.length}종`, foot: `휴식 게이지 ${s.relax}/${RELAX_CAP} · 행복도 ${lifeHappiness(s)}/100 · 스트레스 ${Math.round(s.stress || 0)}/100` };
  }
  return { cards: [], count: '0', foot: '' };
}

/* ==========================================================================
   ACTIONS
   ========================================================================== */
function jobEligible(lvl) {
  const s = state, j = JOBS[lvl];
  if (!j || lvl !== s.career + 1) return { ok: false, reason: '잠금' };
  if (s.clothing < j.reqCloth) return { ok: false, reason: `복장: ${CLOTHING[j.reqCloth].name}` };
  if (s.edu < j.reqEdu) return { ok: false, reason: `학력: ${EDU_LEVELS[j.reqEdu].short}` };
  if (s.career > 0 && s.workHours < PROMOTE_HOURS[s.career]) return { ok: false, reason: `근무 ${s.workHours}/${PROMOTE_HOURS[s.career]}h` };
  return { ok: true };
}
function afterAction() {
  if (!state) return;
  const s = state;
  checkChapter();
  updateHUD(); renderDeck(); refreshNpc(); save();
  if (s.ended) return;
  const go = gameOverReason(s, { settle: false });
  if (go) { clearTimeout(_endingTimer); _endingTimer = setTimeout(() => { if (!state.ended) showEnding(null, { gameOver: go }); }, 500); return; }
  if (allGoalsMet(s)) { clearTimeout(_endingTimer); _endingTimer = setTimeout(() => { if (allGoalsMet(state) && !state.ended) showEnding(); }, 1100); return; }
  if (s.hoursLeft <= 0 && !_settling) { clearTimeout(_endingTimer); _endingTimer = setTimeout(() => { if (state.hoursLeft <= 0 && !_settling && !state.ended) doSettle(false); }, 900); }
}
function doEat(f) {
  if (!actGuard(f.hours, f.cost)) return;
  const s = state;
  pay(f.cost, 'living'); spendTime(f.hours);
  const h0 = s.hunger, r0 = s.relax;
  s.hunger = Math.min(100, s.hunger + f.hunger);
  s.relax = Math.min(RELAX_CAP, s.relax + (f.relax || 0));
  if (f.buff && f.buff.cond) s.cond = Math.min(30, s.cond + f.buff.cond);
  if (f.buff && f.buff.luck) s.luck = Math.min(20, s.luck + f.buff.luck);
  s.flags.ateOnce = true;
  const key = 'food_' + f.id;
  if (!s.flags[key] && (f.cat === 'fine' || f.id === 'hanwoo' || f.id === 'sushi' || f.id === 'afternoon')) { s.flags[key] = true; film('🍽️', f.name, f.desc, 'gold'); }
  showDeltas([dTime(f.hours), dStat('💸', '지출', -f.cost), dStat('🍚', '포만감', s.hunger - h0), dStat('😊', '행복', s.relax - r0), f.buff && f.buff.cond ? dStat('💪', '컨디션', f.buff.cond) : null, f.buff && f.buff.luck ? dStat('🍀', '행운', f.buff.luck) : null]);
  playPose('eat', `-${f.hours}h · 포만감 +${f.hunger}`, { particles: ['♨️', '❤️', '😋', '🍽️', '✨'], dur: 1900 });
  toast(`${f.emoji} ${f.name} (-${f.hours}h) — 포만감 +${f.hunger} · 행복 +${f.relax || 0}${f.buff && f.buff.cond ? ` · 컨디션 +${f.buff.cond}` : ''}${f.buff && f.buff.luck ? ` · 행운 +${f.buff.luck}` : ''}`, 'gold');
  sfx('eat'); refreshNpcAfterFlash('happy', `${f.name} **맛있게** 드세요! 한 입에 영혼 충전 완료 😋`); afterAction();
}
function doWork() {
  const s = state;
  if (!s.career) { deny('아직 직장이 없어요! 커리어 카드에서 먼저 지원하세요.'); return; }
  if (!actGuard(SHIFT_HOURS, 0)) return;
  spendTime(SHIFT_HOURS);
  const payAmt = Math.round(JOBS[s.career].wage * SHIFT_HOURS * (1 + s.cond / 100));
  earn(payAmt, 'salary'); s.workHours += SHIFT_HOURS; s.flags.workedOnce = true;
  const h0 = s.hunger, r0 = s.relax, st0 = s.stress || 0;
  s.hunger = Math.max(0, s.hunger - WORK_HUNGER);
  s.relax = Math.max(0, s.relax - WORK_RELAX);
  s.stress = Math.min(100, st0 + WORK_STRESS);
  const hd = s.hunger - h0, rd = s.relax - r0, sd = s.stress - st0;
  showDeltas([dTime(SHIFT_HOURS), { ico: '💰', t: `현금 +₩${fmt(payAmt)}`, cls: 'up' }, dStat('🍚', '포만감', hd), dStat('😊', '행복', rd), dStat('😵', '스트레스', sd)]);
  playPose('work', `+₩${fmt(payAmt)} · -${SHIFT_HOURS}h`, { particles: ['💼', '⌨️', '💰', '📄', '✨'], beam: 'up', dur: 1900 });
  toast(`💼 ${JOBS[s.career].name} ${SHIFT_HOURS}시간 근무 (-${SHIFT_HOURS}h) — 현금 +₩${fmt(payAmt)}`, 'gold');
  sfx('coin'); refreshNpcAfterFlash('happy', `수고하셨어요! 8시간 근무, 오늘 급여는 **즉시 입금**됐습니다 💰 배도 고프니 밥 챙겨 드세요!`); afterAction();
}
function doCityGig(id){
  const j=CITY_GIGS.find(x=>x.id===id),s=state;
  if(!j||!s||s.ended)return;
  if(s.edu<j.edu||s.clothing<j.cloth){deny('지원 조건이 부족해요.');return;}
  if(!actGuard(j.hours,0))return;
  spendTime(j.hours);earn(j.pay,'salary');s.flags.workedOnce=true;
  const h=s.hunger,st=s.stress||0;
  s.hunger=Math.max(0,h-j.hours*2);s.stress=Math.min(100,st+j.hours);
  showDeltas([dTime(j.hours),{ico:'💰',t:'현금 +₩'+fmt(j.pay),cls:'up'},dStat('🍚','포만감',s.hunger-h),dStat('😵','스트레스',s.stress-st)]);
  toast(j.emoji+' '+j.name+' 근무 완료 · +₩'+fmt(j.pay),'gold');sfx('coin');afterAction();
}
function doApply(lvl) {
  const s = state, el = jobEligible(lvl);
  if (!el.ok) { deny(`지원 조건 미달 — ${el.reason}`); refreshNpcAfterFlash('strict', `앗, 조건이 안 되시네요! **${el.reason}** — 다음에 또 오세요!`); return; }
  if (!actGuard(2, 0)) return;
  const wasFirst = s.career === 0;
  spendTime(2); s.career = lvl; s.workHours = 0;
  showDeltas([dTime(2), dStat('🚀', '커리어', 1)]);
  film(wasFirst ? '💼' : '🎉', wasFirst ? `첫 직장 — ${JOBS[lvl].name}` : `승진 — ${JOBS[lvl].name}`, `시급 ₩${fmt(JOBS[lvl].wage)} · 8시간 근무 시 ₩${fmt(JOBS[lvl].wage * 8)}`, 'gold');
  playPose('celebrate', wasFirst ? `💼 ${JOBS[lvl].name} 합격!` : `🎉 승진 · ${JOBS[lvl].name}!`, { particles: ['🎉', '💼', '✨', '🏆'], confetti: 24, dur: 2000 });
  toast(wasFirst ? `💼 ${JOBS[lvl].name}에 취업했습니다! (-2h)` : `🎉 ${JOBS[lvl].name}로 승진! (-2h)`, 'gold');
  sfx('win'); refreshNpcAfterFlash('happy', wasFirst ? '축하드립니다! **첫 출근**을 환영해요 🎉 오늘부터 월급쟁이!' : '승진 축하드립니다! **연봉 협상**은 이제부터죠 🎉'); afterAction();
}
function doSide(id) {
  const s = state, sp = SIDE_PROJECTS.find((x) => x.id === id); if (!sp) return;
  const lv = s.side[id] || 0;
  if (lv >= 3) { deny('이미 완성된 프로젝트예요!'); return; }
  if (s.edu < sp.reqEdu) { deny(`${EDU_LEVELS[sp.reqEdu].short} 학력이 필요해요.`); return; }
  const effort = sp.effort[lv];
  if (!actGuard(effort, 0)) return;
  spendTime(effort); s.side[id] = lv + 1;
  showDeltas([dTime(effort), { ico: '🚀', t: `주 수입 +₩${fmt(sp.income[lv])}`, cls: 'up' }]);
  film('🚀', `${sp.name} Lv.${lv + 1}`, `주 수입 ₩${fmt(sp.income[lv])} — 매주 정산 때 입금`, 'gold');
  playPose('work', `🚀 ${sp.name} Lv.${lv + 1}!`, { particles: ['🚀', '💻', '✨', '📈'], beam: 'up', dur: 1900 });
  toast(`🚀 ${sp.name} Lv.${lv + 1} (-${effort}h) — 주 수입 ₩${fmt(sp.income[lv])}`, 'gold');
  sfx('win'); afterAction();
}
function doClass() {
  const s = state, deg = DEGREES[s.edu];
  if (!deg) { deny('이미 박사 학위를 취득했습니다!'); return; }
  const plan = classPlan(s, deg);
  const finishDegree = (hoursUsed, cost) => {
    s.edu++; s.eduProg = 0;
    showDeltas([hoursUsed ? dTime(hoursUsed) : null, cost ? dStat('💸', '교육비', -cost) : null, dStat('🎓', '학력', 1)]);
    film('🎓', `학위 취득 — ${deg.name}`, `${deg.school} · ${EDU_LEVELS[s.edu].name}`, 'gold');
    playPose('celebrate', `🎓 ${deg.name} 수료!`, { particles: ['🎓', '💡', '📚', '✨'], confetti: 30, dur: 2100 });
    toast(`🎓 ${deg.name} 수료!!${hoursUsed ? ` (-${hoursUsed}h)` : ''} 학력이 ${EDU_LEVELS[s.edu].name}(으)로 올랐습니다!`, 'gold');
    sfx('win'); refreshNpcAfterFlash('happy', `축하합니다! **${deg.name}** 수료! 이력서가 반짝이네요 🎓`);
  };
  if (plan.inProgress) {
    if (plan.remainCourse === 0) { finishDegree(0, 0); afterAction(); return; }
    if (s.hoursLeft < 1) { deny('⏳ 이번 주 시간을 다 썼어요. 주간 정산 후 이어 들을 수 있어요!'); return; }
    const step = plan.step;
    if (!actGuard(step, 0)) return;
    spendTime(step); s.flags.classOnce = true; s.eduProg += step;
    if (s.eduProg >= deg.hours) {
      finishDegree(step, 0);
    } else {
      const remain = deg.hours - s.eduProg;
      showDeltas([dTime(step), { ico: '📚', t: `학업 ${s.eduProg}/${deg.hours}h · 남음 ${remain}h`, cls: 'up' }]);
      playPose('study', `📚 ${s.eduProg}/${deg.hours}h`, { particles: ['💡', '📖', '✏️', '✨'], dur: 1700 });
      toast(`📚 ${deg.name} ${s.eduProg}/${deg.hours}시간 수강 (-${step}h) · 남음 ${remain}h`, '');
      sfx('ok'); refreshNpcAfterFlash('neutral', `**${s.eduProg}/${deg.hours}시간** 들으셨네요. 남은 ${remain}시간 — 이어서 차근차근 들으면 금방 수료예요!`);
    }
    afterAction();
    return;
  }
  // 신규 강의 — 과정 전체 시간(d.hours)을 한 번에 수강
  const cost = deg.cost;
  if (s.hoursLeft < deg.hours) { deny(`⏳ 시간이 부족해요 (${deg.hours}h 필요 · 현재 ${s.hoursLeft}h)`); return; }
  if (cost > s.cash) { deny(`💸 현금이 부족해요 (₩${fmt(cost)} 필요 · 현재 ₩${fmt(s.cash)})`); return; }
  if (!actGuard(deg.hours, cost)) return;
  if (cost > 0) pay(cost, 'education');
  spendTime(deg.hours); s.flags.classOnce = true; s.eduProg = deg.hours;
  finishDegree(deg.hours, cost);
  afterAction();
}
function doBuyClothing(level) {
  const s = state, c = CLOTHING[level];
  if (level <= s.clothing) { deny('이미 보유한 의상이에요.'); return; }
  if (!actGuard(CLOTHING_HOURS, c.cost)) return;
  const old = s.clothing;
  pay(c.cost, 'purchase'); spendTime(CLOTHING_HOURS); s.clothing = level;
  showDeltas([dTime(CLOTHING_HOURS), dStat('💸', '지출', -c.cost), dStat('😊', '행복', c.happy - CLOTHING[old].happy)]);
  film('👔', `${c.name} 구매`, `행복 +${c.happy} · ₩${fmt(c.cost)} · 실사 피팅룸`, 'gold');
  sfx('win');
  openFitting(old, level, () => afterAction());
}
function doBuyItem(kind, item) {
  const s = state;
  const key = kind === 'fashion' ? 'fashion:' + item.id : kind === 'car' ? 'car:' + item.id : (kind === 'appliance' ? item.id + ':app' : item.id + ':hobby');
  const owned = kind === 'fashion' || kind === 'car' ? !!s.owned[key] : !!s.appliances[key];
  if (owned) { deny('이미 보유 중이에요.'); return; }
  if (!actGuard(ITEM_HOURS, item.cost)) return;
  pay(item.cost, 'purchase'); spendTime(ITEM_HOURS);
  if (kind === 'fashion' || kind === 'car') s.owned[key] = true; else s.appliances[key] = true;
  showDeltas([dTime(ITEM_HOURS), dStat('💸', '지출', -item.cost), dStat('😊', '행복', item.happy)]);
  const label = kind === 'car' ? '🚗' : kind === 'fashion' ? '🕶️' : kind === 'appliance' ? '🏠' : '🎯';
  film(label, `${item.name} 구매`, `${item.desc} · 행복 +${item.happy}`, 'gold');
  playPose(kind === 'car' ? 'celebrate' : 'shop', `${item.emoji} ${item.name}! (-${ITEM_HOURS}h)`, { particles: [item.emoji, '✨', '💛', '🛍️'], confetti: kind === 'car' ? 26 : 0, dur: 1900 });
  toast(`${item.emoji} ${item.name} 구매 완료 (-${ITEM_HOURS}h) — 행복 +${item.happy}`, 'gold');
  sfx(kind === 'car' ? 'win' : 'coin'); afterAction();
}
function doTravel(t) {
  const s = state;
  if (!actGuard(t.hours, t.cost)) return;
  pay(t.cost, 'travel'); spendTime(t.hours); s.relax = Math.min(RELAX_CAP, s.relax + t.relax); s.stress = Math.max(0, (s.stress || 0) - 20); s.travelDone[t.id] = (s.travelDone[t.id] || 0) + 1;
  showDeltas([dTime(t.hours), dStat('💸', '지출', -t.cost), dStat('😊', '행복', t.relax), dStat('😵', '스트레스', -20)]);
  film('✈️', `${t.name} 스페셜 컷`, `${t.desc} · 행복 +${t.relax}`, 'gold');
  playPose('celebrate', `✈️ ${t.name}!`, { particles: ['✈️', '🌴', '📸', '✨', '💛'], confetti: 30, dur: 2100 });
  toast(`✈️ ${t.name} 다녀왔습니다! (-${t.hours}h) 행복 +${t.relax} · 인생 필름 스페셜 컷 기록`, 'gold');
  sfx('win'); afterAction();
}
function doMoveHouse(level) {
  const s = state, h = HOUSING[level], old = s.housing;
  if (!h) return;
  if (level === old) { deny('이미 살고 있는 집이에요.'); return; }
  const curDep = HOUSING[old].deposit;
  const diff = h.deposit - curDep; /* +면 추가 납부, −면 기존 보증금 차액 자동 환급 */
  if (diff > 0 && s.cash + s.savings < diff) { deny(`보증금이 ₩${fmt(diff - s.cash - s.savings)} 부족해요.`); return; }
  if (!actGuard(MOVE_HOURS, 0)) return;
  let settle = '';
  if (diff > 0) {
    let need = diff;
    const useSav = Math.min(s.savings, need); s.savings -= useSav; need -= useSav;
    if (need > 0) pay(need, 'transfer');
    settle = `기존 보증금 ₩${fmt(curDep)} 환급 + 차액 ₩${fmt(diff)} 정산`;
  } else if (diff < 0) {
    const refund = -diff;
    s.cash += refund; /* 보증금 차액 즉시 환급(수입 아님) */
    settle = `기존 보증금 환급 ₩${fmt(refund)} 입금`;
  } else {
    settle = '보증금 차액 없음 — 맞교환 정산';
  }
  s.housing = level; spendTime(MOVE_HOURS);
  showDeltas([dTime(MOVE_HOURS), dStat('😊', '행복', h.happy - HOUSING[old].happy)]);
  film('🏠', `${h.name} 이사!`, `보증금 ₩${fmt(h.deposit)} · 월세 ₩${fmt(h.rent)} · 행복 +${h.happy} · ${settle}`, 'gold');
  toast(`🏠 ${h.name} 입주 완료! (-${MOVE_HOURS}h) ${settle}`, 'gold');
  sfx('win');
  openHouse(old, level, () => afterAction());
}
function doDeposit(amount) {
  const s = state; const v = amount === 'all' ? s.cash : amount;
  if (v <= 0 || s.cash < v) { deny('예금할 현금이 부족해요.'); return; }
  if (!actGuard(BANK_HOURS, 0)) return;
  s.cash -= v; s.savings += v; s.flags.bankOnce = true; spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), { ico: '🏦', t: `예금 +₩${fmt(v)}`, cls: 'up' }]);
  playPose('up', `💰 예금 +₩${fmt(v)}`, { particles: ['💰', '🏦', '✨'], beam: 'up', dur: 1500 });
  toast(`🏦 예금 +₩${fmt(v)} (-${BANK_HOURS}h) — 주 ${pctTxt(SAVINGS_RATE)} 이자!`, 'gold'); sfx('coin'); afterAction();
}
function doWithdraw(amount) {
  const s = state; const v = amount === 'all' ? s.savings : amount;
  if (v <= 0 || s.savings < v) { deny('출금할 예금이 부족해요.'); return; }
  if (!actGuard(BANK_HOURS, 0)) return;
  s.savings -= v; s.cash += v; spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), { ico: '🏧', t: `현금 +₩${fmt(v)}`, cls: 'up' }]);
  playPose('up', `🏧 출금 +₩${fmt(v)}`, { particles: ['💵', '🏧', '✨'], dur: 1500 });
  toast(`🏧 예금에서 ₩${fmt(v)} 출금 (-${BANK_HOURS}h)`, ''); sfx('coin'); afterAction();
}
function doLoan(amount) {
  const s = state; const room = MAX_LOAN - s.loan;
  const v = amount === 'max' ? room : amount;
  if (v <= 0 || v > room) { deny('대출 한도를 초과했어요.'); return; }
  if (!actGuard(BANK_HOURS, 0)) return;
  s.loan += v; s.cash += v; spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), { ico: '🏦', t: `대출 +₩${fmt(v)}`, cls: 'down' }, { ico: '💰', t: `현금 +₩${fmt(v)}`, cls: 'up' }]);
  playPose('up', `🏦 대출 +₩${fmt(v)}`, { particles: ['🏦', '💵', '💧'], dur: 1500 });
  toast(`🏦 대출 +₩${fmt(v)} (-${BANK_HOURS}h) — 주 ${pctTxt(LOAN_RATE)} 이자 주의!`, ''); sfx('coin'); afterAction();
}
function doRepay() {
  const s = state; if (s.loan <= 0) { deny('갚을 대출이 없어요.'); return; }
  const v = Math.min(s.loan, s.cash); if (v <= 0) { deny('상환할 현금이 없어요.'); return; }
  if (!actGuard(BANK_HOURS, 0)) return;
  s.cash -= v; s.loan -= v; spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), { ico: '🧾', t: `대출 상환 -₩${fmt(v)}`, cls: 'up' }]);
  playPose('up', `🧾 상환 -₩${fmt(v)}`, { particles: ['🧾', '✨', '💛'], dur: 1500 });
  toast(`🧾 대출 ₩${fmt(v)} 상환 완료 (-${BANK_HOURS}h)`, 'gold'); sfx('coin'); afterAction();
}
function doBuyAsset(id) {
  const s = state, a = ASSETS.find((x) => x.id === id), price = s.price[id];
  if (!actGuard(BANK_HOURS, price)) return;
  pay(price, 'transfer'); s.holdings[id] = (s.holdings[id] || 0) + 1; s.flags.bankOnce = true; spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), dStat('💰', '현금', -price), { ico: '📈', t: `${a.name} +1주`, cls: 'up' }]);
  playPose('up', `📈 ${a.name} 1주 매수`, { particles: ['📈', '🪙', '✨'], beam: 'up', dur: 1500 });
  toast(`📈 ${a.name} 1주 매수 (-${BANK_HOURS}h) — ₩${fmt(price)}`, 'gold'); sfx('coin'); afterAction();
}
function doSellAsset(id) {
  const s = state, a = ASSETS.find((x) => x.id === id), price = s.price[id];
  if ((s.holdings[id] || 0) < 1) { deny('보유 주식이 없어요.'); return; }
  if (!actGuard(BANK_HOURS, 0)) return;
  s.holdings[id]--; earn(price, 'transfer'); spendTime(BANK_HOURS);
  showDeltas([dTime(BANK_HOURS), dStat('💰', '현금', price), { ico: '📉', t: `${a.name} -1주`, cls: 'down' }]);
  playPose('up', `💵 ${a.name} 1주 매도`, { particles: ['💵', '📉', '✨'], dur: 1500 });
  toast(`💵 ${a.name} 1주 매도 (-${BANK_HOURS}h) — 현금 +₩${fmt(price)}`, ''); sfx('coin'); afterAction();
}
function doPark(pa) {
  const s = state;
  if (pa.reqGym && !s.appliances['gym:hobby']) { deny('러닝 크루·헬스 멤버십이 필요해요 (쇼핑몰 > 취미).'); return; }
  const free = pa.id === 'coffee' && s.appliances['cafePass:hobby'];
  const cost = free ? 0 : pa.cost;
  if (!actGuard(pa.hours, cost)) return;
  if (cost > 0) pay(cost, 'living');
  spendTime(pa.hours);
  const r0 = s.relax, st0 = s.stress || 0;
  s.relax = Math.min(RELAX_CAP, s.relax + pa.relax);
  s.stress = Math.max(0, st0 - (pa.stressRelief || 0));
  if (pa.id === 'run') s.cond = Math.min(30, s.cond + 4);
  if (pa.id === 'runcrew') s.cond = Math.min(30, s.cond + 5);
  if (pa.id === 'spa') s.luck = Math.min(20, s.luck + 5);
  showDeltas([dTime(pa.hours), cost ? dStat('💸', '지출', -cost) : null, dStat('😊', '행복', s.relax - r0), dStat('😵', '스트레스', s.stress - st0)]);
  playPose('rest', `😌 휴식 +${pa.relax} · -${pa.hours}h`, { particles: ['🍃', '☕', '🌿', '✨'], dur: 1800 });
  toast(`${pa.emoji} ${pa.name} (-${pa.hours}h) — 행복 +${pa.relax} · 스트레스 -${pa.stressRelief}`, 'gold'); sfx('ok'); refreshNpcAfterFlash('happy', '좋아요~ 그런 **재충전**이 필요해요 🌿 일도 인생도 페이스 조절!'); afterAction();
}
function checkChapter() {
  const s = state, want = chapterOf(s);
  if (want > s.chapter) {
    s.chapter = want; const ch = CHAPTERS[want - 1];
    film('🎬', `${ch.name} — ${ch.title}`, ch.sub, 'gold');
    cutin('CHAPTER ' + want, `${ch.name} · ${ch.title}`, ch.sub);
    sfx('win');
  }
}

/* ==========================================================================
   돌발 양자택일 이벤트 — 주 1회 자동 발생 · 주차/이벤트ID별 중복 수령 불가
   ========================================================================== */
function hasClaimedWeeklyEvent(s) {
  return !!s && !!s.weekEventClaimed && s.claimedEventWeek === s.week;
}
function eventIdClaimed(s, evId) {
  return !!(s && s.eventClaims && (s.eventClaims['id:' + evId] || s.eventClaims[s.week + ':' + evId]));
}
function pickWeeklyEvent(s) {
  s.eventClaims = s.eventClaims || {};
  let pool = EVENTS.filter((e) => !eventIdClaimed(s, e.id) && !(s.seenEvents || []).includes(e.id));
  if (!pool.length) pool = EVENTS.filter((e) => !eventIdClaimed(s, e.id));
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}
function pickEvent() { return pickWeeklyEvent(state); }
function openEvent(ev, source) {
  _pendingEventSource = source;
  _curEvent = ev;
  _eventChoiceBusy = false;
  state.eventCount = (state.eventCount || 0) + 1;
  renderEventCard();
  $('eventOverlay').classList.remove('hidden');
  sfx('dice');
}
/* 수동 소환 버튼은 제거됨 — 주차 전환 때 maybeAutoEvent()가 주 1회 자동으로 부릅니다.
   triggerEvent는 자동 발생/저장 복구용이며, 같은 주에 이미 발생·수령했으면 거부합니다. */
function triggerEvent(source = 'auto', opts = {}) {
  if (!state || state.ended) return false;
  const s = state;
  if (hasClaimedWeeklyEvent(s)) { toast('이번 주 돌발 이벤트는 이미 처리했어요', ''); return false; }
  if (s.lastAutoEventWeek === s.week && !opts.resume) { toast('이번 주 돌발 이벤트는 이미 발생했어요 (주 1회)', ''); return false; }
  let ev = opts.eventId ? EVENTS.find((e) => e.id === opts.eventId) : null;
  if (!ev && !opts.resume) ev = pickWeeklyEvent(s);
  if (!ev) ev = pickWeeklyEvent(s);
  if (!ev) { toast('이번 주에 열 수 있는 돌발 이벤트가 없어요', ''); return false; }
  if (!opts.resume && eventIdClaimed(s, ev.id)) return false;
  s.lastAutoEventWeek = s.week;
  s.claimedEventWeek = s.week;
  s.weekEventClaimed = false;
  s.pendingEvent = ev.id;
  save();
  openEvent(ev, source);
  return true;
}
function maybeAutoEvent(source = 'week') {
  if (!state || state.ended || _settling) return false;
  const s = state;
  if (s.lastAutoEventWeek === s.week) return false;
  if (hasClaimedWeeklyEvent(s)) return false;
  return triggerEvent(source || 'auto');
}
function commitEventClaim(ev) {
  const s = state; if (!s || !ev) return;
  s.eventClaims = s.eventClaims || {};
  s.eventClaims[s.week + ':' + ev.id] = true;
  s.eventClaims['id:' + ev.id] = true;
  s.weekEventClaimed = true;
  s.claimedEventWeek = s.week;
  s.pendingEvent = null;
  save();
}
function renderEventCard() {
  const ev = _curEvent;
  const choiceHtml = (key, c) => {
    const reqFail = c.req && !c.req(state);
    return `<button class="ev-choice ${key}" type="button" data-choice="${key}" ${reqFail ? 'disabled' : ''}>
      <span class="ev-key">${key.toUpperCase()}</span>
      <b>${c.label}</b>
      <small>${reqFail ? '⚠ ' + (c.reqTxt || '조건 미달') : c.sub}</small>
      ${c.prob != null ? `<span class="ev-prob ${c.prob >= 0.6 ? 'hot' : ''}">${c.prob >= 0.6 ? '🔥 ' : ''}성공 확률 ${Math.round(c.prob * 100)}%</span>` : ''}
    </button>`;
  };
  $('eventOverlay').innerHTML = `<div class="event-card" id="evCard">
    <div class="ev-kicker">⚡ 주간 돌발 양자택일 이벤트 · W${state.week} · 주 1회 자동 발생</div>
    <div class="ev-emoji">${ev.emoji}</div>
    <h2 class="ev-title">${ev.title}</h2>
    <p class="ev-text">${ev.text}</p>
    <div class="ev-choices" id="evChoices">${choiceHtml('a', ev.a)}${choiceHtml('b', ev.b)}</div>
    <div id="evStage"></div>
  </div>`;
  $('eventOverlay').querySelectorAll('.ev-choice').forEach((btn) => { btn.onclick = () => resolveEvent(btn.dataset.choice); });
}
function spawnEventFx(win) {
  const card = $('evCard'); if (!card) return;
  const fx = document.createElement('div'); fx.className = 'ev-fx';
  const items = win ? ['🪙', '💵', '✨', '💰'] : ['💧', '💦', '📉', '😱'];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('i'); s.textContent = items[i % items.length];
    s.style.left = (Math.random() * 100) + '%'; s.style.top = '-24px';
    s.style.setProperty('--d', (1.1 + Math.random() * 0.9) + 's');
    s.style.setProperty('--dl', (Math.random() * 0.4) + 's');
    s.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
    fx.appendChild(s);
  }
  card.appendChild(fx); setTimeout(() => fx.remove(), 2800);
}
/* 선택지의 보상 적용 — 중복 수령 가드 + 순자산 변동 측정(원장 기록) */
function applyEventChoice(c, ev) {
  const s = state;
  if (hasClaimedWeeklyEvent(s) || eventIdClaimed(s, ev.id)) return null;
  const before = statSnap(s);
  const nw0 = netWorthOf(s);
  const out = c.result ? c.result(s) : (Math.random() < clamp(c.prob + (s.luck || 0) * 0.005, 0.02, 0.95) ? c.win(s) : c.lose(s));
  const nw1 = netWorthOf(s);
  ledgerOf(s).event += (nw1 - nw0);
  commitEventClaim(ev);
  const after = statSnap(s);
  showDeltas(deltaChipsFrom(before, after));
  return { text: out, netDelta: nw1 - nw0 };
}
function resolveEvent(key) {
  if (_eventChoiceBusy || !_curEvent || !state) return;
  const ev = _curEvent, c = ev[key], s = state;
  if (!c || (c.req && !c.req(s))) return;
  _eventChoiceBusy = true;
  const stage = $('evStage'), choices = $('evChoices');
  if (hasClaimedWeeklyEvent(s) || eventIdClaimed(s, ev.id)) {
    /* 같은 주/같은 이벤트 중복 수령 원천 차단 — 상태·잔액 절대 변경 없음 */
    if (choices) choices.classList.add('hidden');
    s.pendingEvent = null; save();
    showEventResult('blocked', '이미 이번 주 돌발 이벤트 보상은 받았어요. 같은 주에는 다시 받을 수 없습니다.', 'blocked', ev, { noClaim: true });
    return;
  }
  if (choices) choices.classList.add('hidden');
  if (c.prob == null) {
    const r = applyEventChoice(c, ev);
    if (!r) return;
    showEventResult('plain', r.text, 'plain', ev);
    return;
  }
  const luck = s.luck || 0;
  const p = clamp(c.prob + luck * 0.005, 0.02, 0.95);
  stage.innerHTML = `<div class="ev-roll"><div class="ev-dice" id="evDice">🎲</div><div class="ev-meter"><i id="evMeter"></i></div><div class="ev-roll-txt">주사위를 굴리는 중… 성공 확률 ${Math.round(p * 100)}%</div></div>`;
  sfx('dice');
  const faces = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const spin = setInterval(() => { const d = $('evDice'); if (d) d.textContent = faces[Math.floor(Math.random() * faces.length)]; }, 85);
  requestAnimationFrame(() => { const m = $('evMeter'); if (m) m.style.width = Math.round(p * 100) + '%'; });
  setTimeout(() => {
    clearInterval(spin);
    const before = statSnap(s);
    const nw0 = netWorthOf(s);
    const win = Math.random() < p;
    const text = win ? c.win(s) : c.lose(s);
    ledgerOf(s).event += (netWorthOf(s) - nw0);
    commitEventClaim(ev);
    showDeltas(deltaChipsFrom(before, statSnap(s)));
    showEventResult(win ? 'win' : 'lose', text, win ? 'win' : 'lose', ev);
  }, 1150);
}
function showEventResult(kind, text, tone, ev, opts = {}) {
  const stage = $('evStage'), card = $('evCard');
  const outcomeTxt = kind === 'win' ? '🎉 성공!' : kind === 'lose' ? '💥 실패…' : kind === 'blocked' ? '🚫 중복 수령 차단' : '✨ 결과';
  if (!stage || !card) return;
  stage.innerHTML = `<div class="ev-result">
      <span class="ev-outcome ${tone}">${outcomeTxt}</span>
      <div class="ev-res-text">${esc(text)}</div>
      <button class="btn" type="button" id="evContinue" style="margin-top:6px">계속하기 →</button>
    </div>`;
  if (!opts.noClaim) {
    if (kind === 'win') {
      card.classList.add('fx-win'); confettiBurst(30); sfx('win'); beam('up'); spawnEventFx(true);
      playPose('celebrate', `🎉 ${ev.title}!`, { particles: ['🎉', '🪙', '✨', '💛'], dur: 1900 });
    } else if (kind === 'lose') {
      card.classList.add('fx-lose'); sfx('lose'); beam('down'); spawnEventFx(false);
      playPose('down', `💥 ${ev.title}`, { particles: ['💧', '📉', '💦'], dur: 1700 });
    } else {
      sfx('ok'); confettiBurst(12);
      playPose('celebrate', `✨ ${ev.title}`, { particles: ['✨', '💛'], dur: 1500 });
    }
  } else {
    sfx('bad');
  }
  if (state.seenEvents && !state.seenEvents.includes(ev.id)) state.seenEvents.push(ev.id);
  if (!opts.noClaim) film('🎲', `돌발 이벤트 — ${ev.title}`, text, tone === 'win' ? 'good' : tone === 'lose' ? 'bad' : 'gold');
  updateHUD(); save();
  $('evContinue').onclick = () => {
    $('eventOverlay').classList.add('hidden'); $('eventOverlay').innerHTML = '';
    _eventChoiceBusy = false; _curEvent = null; _pendingEventSource = null;
    updateAll();
    if (state.ended) return;
    const go = gameOverReason(state, { settle: false });
    if (go) { showEnding(null, { gameOver: go }); return; }
    if (allGoalsMet(state)) { showEnding(); return; }
    if (state.hoursLeft <= 0 && !_settling) { doSettle(false); }
  };
}

/* ==========================================================================
   주간 정산 & 라이벌 존 — 항목별 합계 = 순자산 변화(Δ) 불변식
   ========================================================================== */
function johnWeekly(s) {
  const J = s.jones; if (!J || !J.active) return [];
  const logs = [];
  J.netWorth = Math.round(J.netWorth * (1 + 0.035 + Math.random() * 0.055));
  J.happiness = clamp(Math.round(J.happiness + 2 + Math.random() * 6), 0, 100);
  if (Math.random() < 0.22 && J.career < 16) { J.career++; logs.push(`존: ${JOBS[J.career].name}${J.career === 1 ? '으로 취업!' : '로 승진!'}`); }
  if (Math.random() < 0.18 && J.edu < 5) { J.edu++; logs.push(`존: ${EDU_LEVELS[J.edu].short} 학위 취득!`); }
  if (Math.random() < 0.2 && J.housing < 5) { J.housing++; logs.push(`존: ${HOUSING[J.housing].name}(으)로 이사!`); }
  if (Math.random() < 0.24 && J.clothing < 4) { J.clothing++; logs.push(`존: ${CLOTHING[J.clothing].name} 구매!`); }
  if (!logs.length) logs.push('존: 이번 주도 조용히 실력을 쌓았다.');
  J.log = logs; return logs;
}
function gameOverReason(s, opts = {}) {
  if (!s) return null;
  const nw = netWorthOf(s);
  if (nw < 0) return 'bankrupt';
  if (opts.settle && nw <= 0) return 'bankrupt';
  if (lifeHappiness(s) <= 0) return 'burnout';
  return null;
}
function cmpOutcome(a, b) { return a > b ? 'win' : a < b ? 'lose' : 'draw'; }
function snapshotWeek(s) {
  const J = s.jones || {};
  return {
    week: s.week, overall: overallPct(s), netWorth: netWorthOf(s), happiness: lifeHappiness(s), edu: s.edu, career: s.career,
    john: { overall: johnProgressOf(s), netWorth: Math.round(J.netWorth || 0), happiness: J.happiness || 0, edu: J.edu || 0, career: J.career || 0 },
  };
}
function buildDuel(s) {
  if (!s.rival || !s.jones || !s.jones.active) return null;
  const J = s.jones;
  const rows = [
    { key: 'overall', label: '종합', me: overallPct(s), jo: johnProgressOf(s), unit: '%' },
    { key: 'netWorth', label: '순자산', me: netWorthOf(s), jo: Math.round(J.netWorth), unit: 'won' },
    { key: 'happiness', label: '행복', me: lifeHappiness(s), jo: J.happiness, unit: '' },
    { key: 'edu', label: '학력', me: s.edu, jo: J.edu, unit: 'lvl' },
    { key: 'career', label: '커리어', me: s.career, jo: J.career, unit: 'lvl' },
  ].map((r) => ({ ...r, outcome: cmpOutcome(r.me, r.jo) }));
  const wins = rows.filter((r) => r.outcome === 'win').length;
  const draws = rows.filter((r) => r.outcome === 'draw').length;
  const losses = rows.filter((r) => r.outcome === 'lose').length;
  let verdict = 'draw';
  if (wins > losses) verdict = 'win';
  else if (losses > wins) verdict = 'lose';
  else verdict = rows[0].outcome; /* 승패 동률이면 종합으로 판정 */
  return { rows, wins, draws, losses, verdict, verdictText: verdict === 'win' ? '승' : verdict === 'lose' ? '패' : '무' };
}
function buildWow(cur, prev) {
  if (!prev) return null;
  const rows = [
    { key: 'overall', label: '종합', prev: prev.overall, cur: cur.overall, unit: '%p' },
    { key: 'netWorth', label: '순자산', prev: prev.netWorth, cur: cur.netWorth, unit: 'won' },
    { key: 'happiness', label: '행복', prev: prev.happiness, cur: cur.happiness, unit: '' },
    { key: 'edu', label: '학력', prev: prev.edu, cur: cur.edu, unit: 'lvl' },
    { key: 'career', label: '커리어', prev: prev.career, cur: cur.career, unit: 'lvl' },
    { key: 'johnOverall', label: '존 종합', prev: prev.john ? prev.john.overall : 0, cur: cur.john ? cur.john.overall : 0, unit: '%p' },
  ].map((r) => ({ ...r, delta: r.cur - r.prev }));
  return { prevWeek: prev.week, rows };
}
function doSettle(fromRest = true) {
  if (_settling || !state || state.ended) return;
  _settling = true;
  const s = state;
  const L = ledgerOf(s);
  const finishedWeek = s.week;
  const beforeNet = (typeof s.wkStartNet === 'number') ? s.wkStartNet : netWorthOf(s);
  let restBonus = 0;
  if (s.hoursLeft > 0) { restBonus = Math.min(12, Math.floor(s.hoursLeft / 6)); if (restBonus > 0) s.relax = Math.min(RELAX_CAP, s.relax + restBonus); s.hoursLeft = 0; }
  /* 1) 부업 수입 — 정산에서 딱 1회만 입금 (중복 표시 금지) */
  const sideTotal = sideIncomeOf(s);
  if (sideTotal > 0) { s.cash += sideTotal; L.side += sideTotal; }
  /* 2) 배당금 */
  let divTotal = 0; for (const a of ASSETS) if (a.dividend) divTotal += Math.round((s.holdings[a.id] || 0) * s.price[a.id] * a.dividend);
  if (divTotal) { s.cash += divTotal; L.dividend += divTotal; }
  /* 3) 예금 이자 */
  const interest = Math.round(s.savings * SAVINGS_RATE);
  if (interest) { s.cash += interest; L.interest += interest; }
  /* 4) 대출 이자 */
  const loanInterest = Math.round(s.loan * LOAN_RATE);
  if (loanInterest > 0) { if (s.cash >= loanInterest) s.cash -= loanInterest; else s.loan += loanInterest; L.loanInterest += loanInterest; }
  /* 5) 월세 */
  const rent = HOUSING[s.housing].rent;
  let rentPaid = false, evicted = false;
  if (s.cash >= rent) { s.cash -= rent; L.rent += rent; rentPaid = true; s.rentMissed = 0; }
  else {
    s.rentMissed++; if (s.rentMissed >= 3) {
      evicted = true;
      const oldDep = HOUSING[s.housing].deposit;
      s.cash += oldDep; /* 보증금은 돌려받고 퇴거 — 순자산 변동 없음 */
      s.housing = 0; s.rentMissed = 0;
    }
  }
  /* 6) 식비·생활비 (주거 단계별) */
  const livingCost = livingCostOf(s);
  const livingPaid = Math.min(Math.max(0, s.cash), livingCost);
  if (livingPaid > 0) { s.cash -= livingPaid; L.living += livingPaid; }
  const livingShort = livingCost - livingPaid;
  if (livingShort > 0) s.stress = Math.min(100, (s.stress || 0) + Math.max(1, Math.round(livingShort / 20000)));
  /* 7) 투자 시세 갱신 + 평가손익 */
  const hvBefore = holdingsValueOf(s);
  const priceChanges = [];
  for (const a of ASSETS) {
    s.prevPrice[a.id] = s.price[a.id];
    const p0 = s.price[a.id];
    const p1 = Math.max(1000, Math.round(p0 * (1 + a.drift + randn() * a.vol) / 100) * 100);
    s.price[a.id] = p1;
    priceChanges.push({ id: a.id, emoji: a.emoji, name: a.name, pct: p1 ? (p1 - p0) / p0 * 100 : 0, price: p1 });
  }
  const hvAfter = holdingsValueOf(s);
  L.market += (hvAfter - hvBefore);
  /* 8) 주간 생체 리듬 */
  const hungerBefore = s.hunger;
  s.hunger = Math.max(0, s.hunger - 35);
  if (s.hunger < 20) s.relax = Math.max(0, s.relax - 8);
  s.stress = Math.max(0, Math.round((s.stress || 0) * 0.8)); /* 주간 수면으로 스트레스 20% 회복 */
  s.cond = Math.floor((s.cond || 0) / 2); s.luck = Math.floor((s.luck || 0) / 2);
  /* 9) 라이벌 존 */
  const johnMoves = johnWeekly(s);
  if (evicted) film('🏚️', '월세 3주 연체 — 반지하로 퇴거', '보증금은 돌려받았지만 다시 반지하 원룸에서 시작!', 'bad');
  else if (!rentPaid) film('🧾', '월세 연체!', `${s.rentMissed}주 연체 — 3주 연체 시 퇴거`, 'bad');
  const afterNet = netWorthOf(s);
  const deltaNetWorth = afterNet - beforeNet;
  /* 10) 항목별 정산 근거 — 합계 = Δ 불변식 */
  const items = [];
  const addItem = (key, icon, label, amount, always = true) => { const v = Math.round(amount); if (v !== 0 || always) items.push({ key, icon, label, amount: v }); };
  addItem('salary', '💼', '급여 (근무)', L.salary);
  addItem('side', '🚀', '부업 수입 (1회 반영)', L.side);
  addItem('event', '🎲', '돌발 이벤트', L.event);
  addItem('dividend', '💵', '배당금', L.dividend);
  addItem('interest', '🏦', `예금 이자 (주 ${pctTxt(SAVINGS_RATE)})`, L.interest);
  addItem('market', '📈', '투자 평가손익', L.market);
  addItem('loanInterest', '💳', `대출 이자 (주 ${pctTxt(LOAN_RATE)})`, -L.loanInterest);
  addItem('rent', '🏠', `월세 (${HOUSING[s.housing].name})`, -L.rent);
  addItem('living', '🍚', '식비·생활비 (음식·공원·생활)', -L.living);
  addItem('purchase', '🛍️', '쇼핑·구매', -L.purchase);
  addItem('travel', '✈️', '여행·문화', -L.travel);
  addItem('education', '🎓', '교육비', -L.education);
  addItem('other', '🧾', '기타 변동', L.other, false);
  let sum = items.reduce((n, it) => n + it.amount, 0);
  const residual = Math.round(deltaNetWorth - sum);
  if (residual !== 0) {
    const ex = items.find((it) => it.key === 'other');
    if (ex) ex.amount += residual; else items.push({ key: 'other', icon: '🧾', label: '기타 변동', amount: residual });
    sum += residual;
  }
  /* 11) 이번 주 스냅샷 · 존 대결 · 지난주 대비(WoW) */
  const snap = snapshotWeek(s);
  const duel = buildDuel(s);
  const wow = s.prevWeek ? buildWow(snap, s.prevWeek) : null;
  s.prevWeek = snap;
  const finalWeek = finishedWeek >= MAX_WEEKS;
  const res = {
    week: finishedWeek, fromRest, restBonus, beforeNet, afterNet, deltaNetWorth, items, sum,
    wkEarned: s.wkEarned, wkSpent: s.wkSpent, sideTotal, divTotal, interest, loanInterest, rent, rentPaid, evicted,
    livingCost, livingPaid, livingShort, priceChanges, johnMoves, hungerBefore, hungerAfter: s.hunger, stressAfter: s.stress,
    duel, wow, finalWeek, grade: gradeOf(s),
  };
  if (evicted) res.evicted = true;
  /* 12) 새 주 준비 */
  if (!finalWeek) s.week = finishedWeek + 1;
  s.hoursLeft = WEEKS_HOURS; s.wkEarned = 0; s.wkSpent = 0; s.wkStartNet = afterNet; s.ledger = emptyLedger();
  s.pendingEvent = null;
  res.gameOver = gameOverReason(s, { settle: true });
  _lastSettle = res;
  updateHUD(); refreshNpc(); save();
  renderSettle(res);
  $('settleOverlay').classList.remove('hidden');
  sfx('ok');
}
function fmtSigned(n) { const v = Math.round(n); return (v > 0 ? '+' : v < 0 ? '−' : '±') + won(Math.abs(v)).replace(/^−/, ''); }
function fmtDuelVal(r) {
  if (r.key === 'netWorth') return won(r.me) + ' vs ' + won(r.jo);
  if (r.key === 'overall') return r.me + '% vs ' + r.jo + '%';
  if (r.key === 'happiness') return r.me + ' vs ' + r.jo;
  if (r.key === 'edu') return EDU_LEVELS[Math.min(5, r.me)].short + ' vs ' + EDU_LEVELS[Math.min(5, r.jo)].short;
  if (r.key === 'career') return (r.me ? JOBS[r.me].name : '무직') + ' vs ' + (JOBS[r.jo] ? JOBS[r.jo].name : '무직');
  return r.me + ' vs ' + r.jo;
}
function fmtWowVal(row) {
  if (row.key === 'netWorth') return won(row.cur);
  if (row.key === 'overall' || row.key === 'johnOverall') return row.cur + '%';
  if (row.key === 'edu') return EDU_LEVELS[Math.min(5, row.cur)].short;
  if (row.key === 'career') return row.cur ? JOBS[row.cur].name : '무직';
  return String(row.cur);
}
function fmtWowDelta(row) {
  const d = row.delta;
  if (row.key === 'netWorth') return (d >= 0 ? '+' : '−') + won(Math.abs(d));
  if (row.key === 'overall' || row.key === 'johnOverall') return (d >= 0 ? '+' : '−') + Math.abs(d) + '%p';
  if (row.key === 'edu' || row.key === 'career') return d === 0 ? '변동 없음' : (d > 0 ? '+' : '−') + Math.abs(d) + (row.key === 'edu' ? '단계' : '단계');
  return (d >= 0 ? '+' : '−') + Math.abs(d);
}
function renderSettle(r) {
  const s = state;
  const itemsHtml = r.items.map((it) => `<div class="rep-item" data-key="${it.key}"><span class="ri-label">${it.icon} ${esc(it.label)}</span><b class="${it.amount > 0 ? 'plus' : it.amount < 0 ? 'minus' : ''}">${fmtSigned(it.amount)}</b></div>`).join('');
  const sumOk = r.sum === r.deltaNetWorth ? 'ok' : 'bad';
  const duelHtml = r.duel ? `<section class="rep-duel" data-verdict="${r.duel.verdict}">
      <div class="rd-head"><b>⚔ 이번 주 대결 — 나 vs 라이벌 존</b><span class="duel-verdict ${r.duel.verdict}">${r.duel.verdictText}</span></div>
      <div class="rd-score">${r.duel.wins}승 ${r.duel.draws}무 ${r.duel.losses}패 · ${r.duel.rows.map((x) => `<span class="rd-pill ${x.outcome}">${x.label} ${x.outcome === 'win' ? '승' : x.outcome === 'lose' ? '패' : '무'}</span>`).join('')}</div>
      <div class="rd-rows">${r.duel.rows.map((x) => `<div class="rd-row" data-key="${x.key}" data-outcome="${x.outcome}"><span>${x.label}</span><em class="me ${x.outcome}">${esc(fmtDuelVal({ ...x, me: x.me }).split(' vs ')[0])}</em><i class="rd-tag ${x.outcome}">${x.outcome === 'win' ? '승' : x.outcome === 'lose' ? '패' : '무'}</i><em class="jo">${esc(fmtDuelVal({ ...x, me: x.me }).split(' vs ')[1] || '')}</em></div>`).join('')}</div>
    </section>` : `<section class="rep-duel off"><div class="rd-head"><b>⚔ 라이벌 존</b><span class="rd-off">이번 게임 미참가</span></div></section>`;
  const wowHtml = r.wow ? `<section class="rep-wow">
      <div class="rw-head"><b>📈 지난주 대비 리포트 (W${r.wow.prevWeek} → W${r.week})</b></div>
      <div class="rw-rows">${r.wow.rows.map((x) => `<div class="rw-row" data-key="${x.key}"><span>${x.label}</span><small>${esc(fmtWowVal({ ...x, cur: x.prev }))} → ${esc(fmtWowVal(x))}</small><b class="${x.delta > 0 ? 'plus' : x.delta < 0 ? 'minus' : ''}">${esc(fmtWowDelta(x))}</b></div>`).join('')}</div>
    </section>` : `<section class="rep-wow first"><div class="rw-head"><b>📈 지난주 대비 리포트</b></div><div class="rw-first-note">첫 주 정산이에요 — 다음 주부터 지난주 대비 증감(Δ)이 여기에 표시됩니다.</div></section>`;
  const jimg = johnOutfitImg(s);
  $('settleOverlay').innerHTML = `<div class="glass-card settle-card" role="dialog" aria-label="주간 정산 리포트">
    <div class="gc-head"><span class="gc-emoji">🧾</span><div class="gc-titles"><div class="gc-title">W${r.week} 주간 정산 리포트</div><div class="gc-sub">한 주를 마무리하고 새 주를 시작합니다</div></div></div>
    <div class="gc-body">
      <div class="rep-hero"><div class="rep-grade">${r.grade.letter}</div><div><b>${r.grade.title} · 종합 ${overallPct(s)}%</b><small>순자산 ${won(r.afterNet)} (${fmtSigned(r.deltaNetWorth)}) · ${r.grade.note}</small></div></div>
      <div class="rep-equation"><span>지난주 순자산 <b>${won(r.beforeNet)}</b></span><i>→</i><span>항목별 합계 <b class="${r.deltaNetWorth >= 0 ? 'plus' : 'minus'}">${fmtSigned(r.sum)}</b></span><i>→</i><span>이번주 순자산 <b>${won(r.afterNet)}</b></span></div>
      <div class="rep-rows rep-items">${itemsHtml}
        <div class="rep-item rep-sum" data-key="sum"><span class="ri-label">🧮 항목별 합계 = Δ 순자산</span><b class="${r.sum >= 0 ? 'plus' : 'minus'}">${fmtSigned(r.sum)} <em class="sum-check ${sumOk}">${sumOk === 'ok' ? '일치 ✓' : '불일치!'}</em></b></div>
      </div>
      ${duelHtml}
      ${wowHtml}
      ${s.rival ? `<div class="rep-john"><img src="${jimg}" alt="존"><div><b>라이벌 존의 한 주</b><small>${r.johnMoves.map((m) => esc(m)).join('<br>')}</small></div></div>` : ''}
      <div class="rep-list">${r.priceChanges.map((p) => `<div>${p.emoji} ${p.name} — ₩${fmt(p.price)} <b style="color:${p.pct >= 0 ? 'var(--emerald-ink)' : 'var(--rose-ink)'}">${p.pct >= 0 ? '▲' : '▼'} ${Math.abs(p.pct).toFixed(1)}%</b></div>`).join('')}</div>
      <div class="rep-rows rep-info">
        <div class="rep-row"><span>😴 남은 시간 휴식 보너스</span><b class="plus">${r.restBonus > 0 ? '휴식 +' + r.restBonus : '없음'}</b></div>
        <div class="rep-row"><span>🍚 배고픔 (주간 소모 −35)</span><b>${Math.round(r.hungerBefore)} → ${Math.round(r.hungerAfter)}</b></div>
        <div class="rep-row"><span>😵 스트레스 (주간 수면 회복 -20%)</span><b>${Math.round(r.stressAfter)}</b></div>
        <div class="rep-row"><span>🏠 월세 — ${HOUSING[s.housing].name}</span><b class="${r.rentPaid ? 'minus' : 'minus'}">${r.rentPaid ? '−' + won(r.rent) + ' 납부 완료' : (r.evicted ? '3주 연체 · 퇴거!' : '연체 ' + s.rentMissed + '주')}</b></div>
        <div class="rep-row"><span>🍚 식비·생활비 (주거 ${s.housing + 1}단계)</span><b class="minus">−${won(r.livingPaid)}${r.livingShort > 0 ? ` (₩${fmt(r.livingShort)} 미납)` : ''}</b></div>
      </div>
      ${r.gameOver ? `<div class="rep-warn">${r.gameOver === 'bankrupt' ? '💀 파산 조건 달성 — 순자산이 0원 이하예요' : '🔥 번아웃 조건 달성 — 행복도가 0이에요'}</div>` : ''}
      ${r.finalWeek ? `<div class="rep-warn final">🏁 16주 레이스 최종 정산 — 이제 엔딩이 기다립니다</div>` : ''}
    </div>
    <div class="gc-foot"><button class="btn big" type="button" id="settleNext">${r.finalWeek || r.gameOver ? '결과 보기 →' : `W${s.week} 시작하기 →`}</button></div>
  </div>`;
  $('settleNext').onclick = () => {
    $('settleOverlay').classList.add('hidden'); _settling = false;
    updateAll();
    if (state.ended) return;
    if (r.gameOver) { showEnding(null, { gameOver: r.gameOver }); return; }
    if (allGoalsMet(state)) { showEnding(); return; }
    if (state.rival && johnProgressOf(state) >= 100) { showEnding(null, { johnWon: true }); return; }
    if (r.finalWeek) { showEnding(null, { finalWeek: true }); return; }
    checkChapter();
    showBoard();
    maybeAutoEvent('week');
  };
}

/* ==========================================================================
   오버레이: 인생 필름 · VS 존 · 피팅룸 · 새 집 쇼케이스
   ========================================================================== */
function openFilm() {
  const s = state; if (!s) return; sfx('click');
  $('filmOverlay').innerHTML = `<div class="glass-card" role="dialog" aria-label="인생 필름">
    <div class="gc-head"><span class="gc-emoji">🎞</span><div class="gc-titles"><div class="gc-title">인생 필름 — 나의 이야기</div><div class="gc-sub">W${s.week}주차 · 기록 ${s.film.length}컷 · ${(CHARACTERS[s.charId] || CHARACTERS.miki).name}의 2027년</div></div><button class="gc-close" type="button" id="filmClose">✕</button></div>
    <div class="gc-body">${s.film.length ? `<div class="film-list">${s.film.map((f) => `<div class="film-item ${f.tone || ''}"><span class="film-week">W${f.week}</span><span class="film-ico">${f.icon}</span><div class="film-txt"><b>${esc(f.title)}</b><small>${esc(f.text)}</small></div></div>`).join('')}</div>` : `<div class="empty-note">아직 기록된 장면이 없어요. 첫 식사·첫 출근·첫 이사 순간이 여기에 쌓입니다!</div>`}</div>
    <div class="gc-foot film-foot"><button class="btn small" type="button" id="filmCard">🖼 결과 카드</button><button class="btn small" type="button" id="filmSave">💾 이미지 저장</button><button class="btn small" type="button" id="filmShare">📤 공유</button><button class="btn small" type="button" id="filmCopy">📋 요약 복사</button><button class="btn small ghost" type="button" id="filmClose2">닫기</button></div>
    <div class="film-status" id="filmStatus" role="status"></div>
  </div>`;
  $('filmOverlay').classList.remove('hidden');
  $('filmClose').onclick = $('filmClose2').onclick = () => $('filmOverlay').classList.add('hidden');
  const runFilmCard = (mode) => runResultCardAction(mode, null);
  if ($('filmCard')) $('filmCard').onclick = () => { sfx('click'); openShareCard(null); };
  if ($('filmSave')) $('filmSave').onclick = () => { sfx('click'); runFilmCard('save'); };
  if ($('filmShare')) $('filmShare').onclick = () => { sfx('click'); runFilmCard('share'); };
  if ($('filmCopy')) $('filmCopy').onclick = () => { sfx('click'); runFilmCard('copy'); };
}
function openVs() {
  const s = state; if (!s) return; sfx('click');
  const j = s.jones || newJohn(false), g = s.goals;
  const himg = outfitImg(s), jimg = johnOutfitImg(s);
  const rows = [];
  const addRow = (mePct, joPct, meTxt, joTxt) => { rows.push(`<div class="vs-row"><div class="vr-me">${meTxt}</div><div class="vr-bars"><i class="me" style="--w:${clamp(mePct, 0, 100)}%"></i><i class="jo" style="--w:${clamp(joPct, 0, 100)}%"></i></div><div class="vr-jo">${joTxt}</div></div>`); };
  const maxNW = Math.max(g.wealth, j.netWorth, 1);
  addRow(netWorthOf(s) / maxNW * 100, j.netWorth / maxNW * 100, won(netWorthOf(s)), won(j.netWorth));
  addRow(lifeHappiness(s), j.happiness, lifeHappiness(s) + '', j.happiness + '');
  addRow(s.edu / 5 * 100, j.edu / 5 * 100, EDU_LEVELS[s.edu].short, EDU_LEVELS[Math.min(5, j.edu)].short);
  addRow(s.career / 16 * 100, j.career / 16 * 100, s.career ? JOBS[s.career].name : '무직', JOBS[j.career] ? JOBS[j.career].name : '무직');
  addRow(housingRank(s) / 5 * 100, j.housing / 5 * 100, HOUSING[s.housing].name, HOUSING[j.housing].name);
  addRow(s.clothing / 4 * 100, j.clothing / 4 * 100, CLOTHING[s.clothing].name, CLOTHING[j.clothing].name);
  $('vsOverlay').innerHTML = `<div class="glass-card" role="dialog" aria-label="나 vs 존">
    <div class="gc-head"><span class="gc-emoji">⚔️</span><div class="gc-titles"><div class="gc-title">나 vs 라이벌 존</div><div class="gc-sub">${s.rival ? '같은 목표를 향한 두 사람의 인생 레이스' : '라이벌 존이 이번 게임에서 빠졌습니다'}</div></div><button class="gc-close" type="button" id="vsClose">✕</button></div>
    <div class="gc-body">
      <div class="vs-grid">
        <div class="vs-side me"><img src="${himg}" alt="나"><b>나 · ${(CHARACTERS[s.charId] || CHARACTERS.miki).name}</b><small>${CLOTHING[s.clothing].name}</small></div>
        <div class="vs-mid">VS</div>
        <div class="vs-side john"><img src="${jimg}" alt="존"><b>존 (John)</b><small>${CLOTHING[j.clothing].name}</small></div>
      </div>
      <div class="vs-rows">${rows.join('')}</div>
      <div class="vs-total"><span>나 종합 ${overallPct(s)}%</span><span>·</span><span>존 종합 ${johnProgressOf(s)}%</span></div>
    </div>
    <div class="gc-foot"><button class="btn" type="button" id="vsClose2">닫기</button></div>
  </div>`;
  $('vsOverlay').classList.remove('hidden');
  $('vsClose').onclick = $('vsClose2').onclick = () => $('vsOverlay').classList.add('hidden');
}
function openFitting(oldLvl, newLvl, onClose) {
  const before = CLOTHING[oldLvl], after = CLOTHING[newLvl];
  const beforeImg = charOutfitImg((state && state.charId) || 'miki', oldLvl);
  const afterImg = charOutfitImg((state && state.charId) || 'miki', newLvl);
  const deltaHap = after.happy - before.happy;
  $('fittingOverlay').innerHTML = `<div class="fit-shell">
    <div class="fit-stage">
      <div class="fit-bg"></div>
      <div class="fit-head"><div class="fit-kicker">실사 피팅룸</div><div class="fit-title">입기 전 → 입은 후</div></div>
      <div class="fit-figures">
        <div class="fit-fig before"><span class="fit-tag before">이전 의상</span><img src="${beforeImg}" alt="이전 의상"></div>
        <div class="fit-arrow">➜</div>
        <div class="fit-fig after"><span class="fit-tag after">새 의상</span><img src="${afterImg}" alt="새 의상"></div>
      </div>
      <div class="fit-flash"></div>
      <div class="fit-sparks">${Array.from({ length: 12 }).map((_, i) => `<i style="--dx:${(Math.random() * 260 - 130).toFixed(0)}px;--rot:${(Math.random() * 360 - 180).toFixed(0)}deg;--dl:${(0.5 + Math.random() * 0.7).toFixed(2)}s;left:${(55 + Math.random() * 15).toFixed(0)}%;bottom:${(22 + Math.random() * 30).toFixed(0)}%">${['✨', '💛', '⭐', '🛍️'][i % 4]}</i>`).join('')}</div>
      <div class="fit-caption"><b>${after.emoji} ${after.name}</b><small>${(CHARACTERS[state.charId] || CHARACTERS.miki).name} · 행복 +${deltaHap} · −₩${fmt(after.cost)}</small></div>
    </div>
    <div class="fit-actions"><button class="btn big" type="button" id="fitDone">입고 나가기 ✓</button></div>
  </div>`;
  $('fittingOverlay').classList.remove('hidden');
  updateHUD(); renderDeck();
  playPose('shop', `✨ ${after.name}!`, { particles: ['🛍️', '✨', '💛'], dur: 1500, trail: false });
  confettiBurst(22);
  $('fitDone').onclick = () => { $('fittingOverlay').classList.add('hidden'); $('fittingOverlay').innerHTML = ''; sfx('ok'); if (onClose) onClose(); };
}
function openHouse(oldLvl, newLvl, onClose) {
  const h = HOUSING[newLvl], s = state, himg = outfitImg(s);
  $('houseOverlay').innerHTML = `<div class="house-shell">
    <div class="house-stage">
      <div class="house-bg ${h.cls}" style="background-image:url('${h.img}')"></div>
      <div class="house-hero"><img src="${himg}" alt="주인공"></div>
      <div class="house-sweep"></div>
      <div class="house-info">
        <div class="hi-kicker">새 집 · ${newLvl + 1} / ${HOUSING.length}</div>
        <h3>${h.emoji} ${h.name}</h3>
        <p>${h.desc}</p>
        <div class="hi-chips"><span class="hi-chip gold">보증금 ₩${fmt(h.deposit)}</span><span class="hi-chip">월세 ₩${fmt(h.rent)}</span><span class="hi-chip">😊 행복 +${h.happy}</span></div>
      </div>
    </div>
    <div class="fit-actions"><button class="btn big" type="button" id="houseDone">집들이 완료 ✓</button></div>
  </div>`;
  $('houseOverlay').classList.remove('hidden');
  updateHUD(); renderDeck();
  playPose('move', `🏠 ${h.name} 입주!`, { particles: ['🏠', '✨', '💛', '🔑'], dur: 1900, beam: 'welcome', trail: false });
  confettiBurst(24); sfx('win');
  $('houseDone').onclick = () => { $('houseOverlay').classList.add('hidden'); $('houseOverlay').innerHTML = ''; sfx('ok'); if (onClose) onClose(); };
}
/* ---------- 🏠 내 집 보기 — 내 집 구조(실사 배경) + 선택 캐릭터 + 구매 아이템 진열 ---------- */
function ownedHomeItems(s) {
  const cur = CLOTHING[s.clothing];
  const appliance = APPLIANCES.filter((a) => s.appliances[a.id + ':app']).map((a) => ({ emoji: a.emoji, name: a.name, cost: a.cost, sub: '거실·주방' }));
  const fashion = [];
  if (s.clothing > 0 && cur) fashion.push({ emoji: cur.emoji, name: cur.name, cost: cur.cost, sub: '지금 착용 중' });
  FASHION.filter((f) => s.owned['fashion:' + f.id]).forEach((f) => fashion.push({ emoji: f.emoji, name: f.name, cost: f.cost, sub: '드레스룸' }));
  const car = CARS.filter((c) => s.owned['car:' + c.id]).map((c) => ({ emoji: c.emoji, name: c.name, cost: c.cost, sub: '주차장' }));
  const travel = TRAVELS.filter((t) => s.travelDone[t.id] > 0).map((t) => ({ emoji: t.emoji, name: `${t.name}${s.travelDone[t.id] > 1 ? ` ×${s.travelDone[t.id]}` : ''}`, cost: t.cost, sub: '추억 액자' }));
  const hobby = HOBBIES.filter((h) => s.appliances[h.id + ':hobby']).map((h) => ({ emoji: h.emoji, name: h.name, cost: h.cost, sub: '취미 코너' }));
  const groups = [
    { key: 'appliance', label: '가전·전자제품', ico: '📺', items: appliance },
    { key: 'fashion', label: '패션·의상', ico: '👔', items: fashion },
    { key: 'car', label: '자동차', ico: '🚗', items: car },
    { key: 'travel', label: '해외여행', ico: '✈️', items: travel },
    { key: 'hobby', label: '취미', ico: '🎯', items: hobby },
  ];
  const all = groups.flatMap((g) => g.items.map((it) => ({ ...it, cat: g.label })));
  return { groups, all, count: all.length, total: all.reduce((n, it) => n + it.cost, 0) };
}
function openMyHome() {
  const s = state; if (!s) return;
  const H = HOUSING[s.housing], ch = CHARACTERS[s.charId] || CHARACTERS.miki;
  const owned = ownedHomeItems(s), himg = outfitImg(s);
  const chip = (t, cls = '') => `<span class="mh-chip ${cls}">${t}</span>`;
  let body;
  if (!owned.count) {
    body = `<div class="mh-empty"><div class="mh-empty-ico">🛋️</div><b>${esc(H.name)}는 아직 텅 비어 있어요</b><p>쇼핑몰에서 가전·가구를 채워 보세요!</p><button class="btn" type="button" id="mhShop">🛍️ 쇼핑몰 가기</button></div>`;
  } else {
    body = owned.groups.map((g) => {
      if (!g.items.length) return '';
      const cards = g.items.map((it) => `<div class="mh-item"><span class="mh-item-ico">${it.emoji}</span><div class="mh-item-tx"><b>${esc(it.name)}</b><small>${esc(g.label)} · ${esc(it.sub)} · ₩${fmt(it.cost)}</small></div><span class="mh-placed">배치됨</span></div>`).join('');
      return `<section class="mh-cat" data-cat="${g.key}"><div class="mh-cat-head"><span class="mh-cat-ico">${g.ico}</span><b>${g.label}</b><small>${g.items.length}개</small></div><div class="mh-items">${cards}</div></section>`;
    }).join('') + owned.groups.filter((g) => !g.items.length).map((g) => `<div class="mh-cat-none">${g.ico} ${g.label} — 아직 비어 있어요</div>`).join('');
  }
  const furnItems = owned.groups.flatMap((g) => g.items);
  const mood = owned.count ? Math.min(0.85, 0.16 + owned.count * 0.09).toFixed(2) : '0';
  const furnish = furnItems.length ? `<div class="mh-furnish" aria-label="방 구석에 배치된 아이템">${furnItems.slice(0, 5).map((it) => `<span class="mh-furn" title="${esc(it.name)}">${it.emoji}</span>`).join('')}${furnItems.length > 5 ? `<span class="mh-furn-more">+${furnItems.length - 5}</span>` : ''}</div>` : '';
  $('myHomeOverlay').innerHTML = `<div class="mh-wrap" role="dialog" aria-label="내 집 보기">
    <div class="mh-top">
      <div class="mh-stage" id="mhStage">
        <div class="mh-bg ${H.cls}" id="mhBg" style="background-image:url('${H.img}')"></div>
        <div class="mh-mood" style="--mood:${mood}"></div>
        <div class="mh-shade"></div>
        <div class="mh-floor"></div>
        <div class="mh-hero"><img src="${himg}" alt="${esc(ch.name)} 실사 전신"></div>
        ${furnish}
      </div>
      <div class="mh-info" id="mhInfo">
        <div class="mh-info-main">
          <div class="mh-info-head"><span class="mh-kicker">내 집 · ${s.housing + 1} / ${HOUSING.length}</span><h3>${H.emoji} ${esc(H.name)}</h3></div>
          <p>${esc(H.desc)}</p>
        </div>
        <div class="mh-chips">${chip(`보증금 ₩${fmt(H.deposit)}`, 'gold')}${chip(`월세 ₩${fmt(H.rent)}`)}${chip(`😊 행복 +${H.happy}`)}${chip(`🛋️ 보유 아이템 ${owned.count}개`, 'gold')}${chip(`💰 총 구매액 ₩${fmt(owned.total)}`)}</div>
      </div>
    </div>
    <div class="mh-panel">
      <div class="mh-panel-head"><b>🏠 우리 집 진열장</b><small>구매한 가전·패션·자동차·여행·취미가 집 안에 배치되어 있습니다</small></div>
      ${body}
    </div>
    <div class="mh-foot"><button class="btn ghost" type="button" id="mhShop2">🛍️ 쇼핑몰 가기</button><button class="btn big" type="button" id="mhClose">내 집 구경 완료 ✓</button></div>
  </div>`;
  const ov = $('myHomeOverlay');
  ov.classList.remove('hidden');
  const close = () => { ov.classList.add('hidden'); ov.innerHTML = ''; };
  const goShop = () => { close(); enterBuilding('shop'); };
  const shopBtn = $('mhShop'); if (shopBtn) shopBtn.onclick = () => { sfx('click'); goShop(); };
  const shop2 = $('mhShop2'); if (shop2) shop2.onclick = () => { sfx('click'); goShop(); };
  $('mhClose').onclick = () => { sfx('ok'); close(); };
  sfx('click');
}
function openHouseShowcase() {
  const s = state; if (!s) return; sfx('click');
  const h = HOUSING[s.housing], himg = outfitImg(s);
  $('houseOverlay').innerHTML = `<div class="house-shell">
    <div class="house-stage">
      <div class="house-bg ${h.cls}" style="background-image:url('${h.img}')"></div>
      <div class="house-hero"><img src="${himg}" alt="주인공"></div>
      <div class="house-guide"></div>
      <div class="house-info">
        <div class="hi-kicker">내 집 · ${s.housing + 1} / ${HOUSING.length}</div>
        <h3>${h.emoji} ${h.name}</h3>
        <p>${h.desc}</p>
        <div class="hi-chips"><span class="hi-chip gold">보증금 ₩${fmt(h.deposit)}</span><span class="hi-chip">월세 ₩${fmt(h.rent)}</span><span class="hi-chip">😊 행복 +${h.happy}</span></div>
      </div>
    </div>
    <div class="fit-actions"><button class="btn big" type="button" id="houseDone">닫기</button></div>
  </div>`;
  $('houseOverlay').classList.remove('hidden');
  playPose('move', `🏠 ${h.name}`, { particles: ['🏠', '✨', '💛'], dur: 1500, beam: 'welcome', trail: false });
  $('houseDone').onclick = () => { $('houseOverlay').classList.add('hidden'); $('houseOverlay').innerHTML = ''; sfx('ok'); };
}

/* ==========================================================================
   6개 코스 엔딩 (실사 주인공 × 실사 존 × 실사 배경 × 꽃가루 × 결과물 카드)
   ========================================================================== */
function endingCourseOf(s) {
  const nw = netWorthOf(s), sideTotal = (s.side.blog || 0) + (s.side.tube || 0) + (s.side.app || 0);
  if (s.career >= 16) return 'ceo';
  if (s.career >= 14 || (s.career >= 11 && s.edu >= 5)) return 'ai';
  if (holdingsValueOf(s) >= 6000000 || nw >= s.goals.wealth * 2.2) return 'wealth';
  if (sideTotal >= 6) return 'creator';
  if (s.edu >= 5) return 'scholar';
  if (lifeHappiness(s) >= Math.max(80, s.goals.happiness)) return 'happy';
  if (s.career >= 8) return 'ai';
  if (nw >= s.goals.wealth) return 'wealth';
  return 'happy';
}
let _endingCtx = null;
function endingSummaryOf(s, ctx = {}) {
  const grade = ctx.grade || gradeOf(s);
  let johnResult = '존 미참가';
  if (s.rival && s.jones && s.jones.active) {
    if (ctx.johnWon) johnResult = '패 (존 선착)';
    else { const o = cmpOutcome(overallPct(s), johnProgressOf(s)); johnResult = o === 'win' ? '승 (종합 우위)' : o === 'lose' ? '패 (종합 열세)' : '무 (동률)'; }
  }
  return {
    title: ctx.title || grade.title, course: ctx.courseTitle || '', week: s.week, netWorth: netWorthOf(s),
    job: s.career ? JOBS[s.career].name : '무직', edu: EDU_LEVELS[s.edu].short,
    grade: grade.letter, gradeTitle: grade.title, overall: overallPct(s), johnResult, gameOver: ctx.gameOver || null,
  };
}
function buildSummaryText(s, ctx = {}) {
  const m = endingSummaryOf(s, ctx);
  return `[Mickey Life] ${m.week}주차 · 순자산 ${won(m.netWorth)} · 최종 직업 ${m.job} · 엔딩 등급 ${m.grade}(${m.gradeTitle}) · 존 승패 ${m.johnResult} · 종합 목표 ${m.overall}%`;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
/* 결과 카드 팔레트 — ☀️ 밝은 테마(기본) / 🌙 밤 테마 */
function resultPalette() {
  if (theme === 'dark') return {
    g1: 'rgba(10,20,40,1)', g2: '#101b30', g3: '#050a14', grad: ['#0a1428', '#101b30', '#050a14'],
    glow: 'rgba(232,199,122,.24)', glow0: 'rgba(232,199,122,0)', line1: 'rgba(232,199,122,.6)', line2: 'rgba(232,199,122,.2)',
    kicker: '#e8c77a', title: '#f6ecd2', sub: 'rgba(232,199,122,.92)', med1: '#f6e6bd', med2: '#c9a24b', medInk: '#171105',
    gradeTitle: '#f6e6bd', dim: '#a7b3c8', rowBg: 'rgba(255,255,255,.055)', rowLine: 'rgba(232,199,122,.22)', val: '#f6ecd2', foot: 'rgba(167,179,200,.8)',
  };
  return {
    grad: ['#FFFFFF', '#F1F6FB', '#E3EFFA'],
    glow: 'rgba(14,165,233,.20)', glow0: 'rgba(14,165,233,0)', line1: 'rgba(14,165,233,.55)', line2: 'rgba(15,23,42,.10)',
    kicker: '#0369A1', title: '#0F172A', sub: '#B45309', med1: '#FDE68A', med2: '#F59E0B', medInk: '#451A03',
    gradeTitle: '#92400E', dim: '#475569', rowBg: '#FFFFFF', rowLine: '#DDE6F0', val: '#0F172A', foot: '#64748B',
  };
}
/* Canvas 기반 결과 카드 — 순자산 · 최종 직업 · 엔딩 등급 · 존 승패 · 플레이 주차 포함 */
function buildResultCard(ctxObj = {}) {
  const s = state; if (!s) return null;
  const m = endingSummaryOf(s, ctxObj);
  const pal = resultPalette();
  const W = 900, H = 1200;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, pal.grad[0]); g.addColorStop(.55, pal.grad[1]); g.addColorStop(1, pal.grad[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(450, 300, 20, 450, 300, 540); rg.addColorStop(0, pal.glow); rg.addColorStop(1, pal.glow0);
  c.fillStyle = rg; c.fillRect(0, 0, W, H);
  c.strokeStyle = pal.line1; c.lineWidth = 4; rr(c, 28, 28, W - 56, H - 56, 34); c.stroke();
  c.strokeStyle = pal.line2; c.lineWidth = 2; rr(c, 44, 44, W - 88, H - 88, 24); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = pal.kicker; c.font = '700 30px "Pretendard Variable", Pretendard, sans-serif'; c.fillText('MICKEY LIFE', 450, 118);
  c.fillStyle = pal.title; c.font = '700 68px "GmarketSans", "Pretendard Variable", sans-serif'; c.fillText('2027', 450, 198);
  c.fillStyle = pal.sub; c.font = '600 23px "Pretendard Variable", Pretendard, sans-serif';
  const sub = m.course || (m.gameOver === 'bankrupt' ? '파산 — 게임 오버' : m.gameOver === 'burnout' ? '번아웃 — 게임 오버' : '인생 레이스 결과 카드');
  c.fillText(sub, 450, 246);
  /* 등급 원 */
  const gx = 450, gy = 370, gr = 96;
  const gg = c.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr); gg.addColorStop(0, pal.med1); gg.addColorStop(1, pal.med2);
  c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2); c.fill();
  c.fillStyle = pal.medInk; c.font = '700 104px "GmarketSans", "Pretendard Variable", sans-serif'; c.fillText(m.grade, gx, gy + 38);
  c.fillStyle = pal.gradeTitle; c.font = '700 34px "Pretendard Variable", Pretendard, sans-serif'; c.fillText(m.gradeTitle, 450, 512);
  c.fillStyle = pal.dim; c.font = '600 22px "Pretendard Variable", Pretendard, sans-serif'; c.fillText(`종합 목표 달성률 ${m.overall}%`, 450, 548);
  /* 스탯 행 */
  const rows = [
    ['💰 최종 순자산', won(m.netWorth)],
    ['💼 최종 직업', m.job],
    ['🎓 학력', m.edu],
    ['🏆 엔딩 등급', `${m.grade} · ${m.gradeTitle}`],
    ['⚔ 존 승패', m.johnResult],
    ['📅 플레이 주차', `${m.week}주차`],
    ['🎯 종합 목표', `${m.overall}%`],
  ];
  let y = 600;
  for (const [k, v] of rows) {
    c.fillStyle = pal.rowBg; rr(c, 96, y, W - 192, 58, 16); c.fill();
    c.strokeStyle = pal.rowLine; c.lineWidth = 1.5; rr(c, 96, y, W - 192, 58, 16); c.stroke();
    c.textAlign = 'left'; c.fillStyle = pal.dim; c.font = '600 23px "Pretendard Variable", Pretendard, sans-serif'; c.fillText(k, 124, y + 37);
    c.textAlign = 'right'; c.fillStyle = pal.val; c.font = '700 25px "Pretendard Variable", Pretendard, sans-serif'; c.fillText(String(v), W - 124, y + 37);
    y += 70;
  }
  c.textAlign = 'center'; c.fillStyle = pal.foot; c.font = '600 20px "Pretendard Variable", Pretendard, sans-serif';
  c.fillText('1991년 《존의 사생활》 오마주 · 2027 서울 라이프 레이스', 450, H - 72);
  let dataUrl = ''; try { dataUrl = cv.toDataURL('image/png'); } catch (e) {}
  return { canvas: cv, dataUrl, summary: buildSummaryText(s, ctxObj), info: m };
}
function canvasToBlob(cv) { return new Promise((resolve) => { try { if (cv.toBlob) cv.toBlob((b) => resolve(b), 'image/png'); else resolve(null); } catch (e) { resolve(null); } }); }
async function copyTextToClipboard(text) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
  try { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
function downloadResultCard(dataUrl, week) {
  try {
    const a = document.createElement('a'); a.href = dataUrl; a.download = `seoul-rush-result-W${week}.png`;
    document.body.appendChild(a); a.click(); a.remove(); return true;
  } catch (e) { return false; }
}
function setCardStatus(text) {
  const el = $('shareStatus'); if (el) el.textContent = text;
  const e2 = $('endingStatus'); if (e2) e2.textContent = text;
  const e3 = $('filmStatus'); if (e3) e3.textContent = text;
  window.__ml.lastCardStatus = text;
}
function openShareCard(ctxObj = null) {
  const s = state; if (!s) return;
  const ctx = ctxObj || _endingCtx || {};
  const data = buildResultCard(ctx); if (!data) return;
  window.__ml.lastCard = { summary: data.summary, dataUrl: data.dataUrl, info: data.info };
  $('shareOverlay').innerHTML = `<div class="glass-card share-card" role="dialog" aria-label="결과 카드 공유">
    <div class="gc-head"><span class="gc-emoji">🖼</span><div class="gc-titles"><div class="gc-title">결과 카드 — 이미지 저장 · 공유</div><div class="gc-sub">순자산 · 최종 직업 · 엔딩 등급 · 존 승패 · 플레이 주차</div></div><button class="gc-close" type="button" id="shareClose">✕</button></div>
    <div class="gc-body share-body">
      <div class="share-canvas-host" id="shareCanvasHost"></div>
      <div class="share-summary" id="shareSummary">${esc(data.summary)}</div>
      <div class="share-status" id="shareStatus" role="status"></div>
    </div>
    <div class="gc-foot share-foot">
      <button class="btn small" type="button" id="shareSave">💾 이미지 저장 (PNG)</button>
      <button class="btn small" type="button" id="shareShare">📤 공유하기</button>
      <button class="btn small ghost" type="button" id="shareCopy">📋 요약 복사</button>
      <button class="btn small ghost" type="button" id="shareClose2">닫기</button>
    </div>
  </div>`;
  $('shareCanvasHost').appendChild(data.canvas);
  data.canvas.id = 'resultCardCanvas'; data.canvas.className = 'result-card-canvas';
  $('shareOverlay').classList.remove('hidden');
  const close = () => { $('shareOverlay').classList.add('hidden'); $('shareOverlay').innerHTML = ''; };
  $('shareClose').onclick = $('shareClose2').onclick = close;
  $('shareSave').onclick = async () => { sfx('click'); await runResultCardAction('save', ctx); };
  $('shareShare').onclick = async () => { sfx('click'); await runResultCardAction('share', ctx); };
  $('shareCopy').onclick = async () => { sfx('click'); await runResultCardAction('copy', ctx); };
  sfx('click');
}
async function runResultCardAction(mode, ctxObj = null) {
  const ctx = ctxObj || _endingCtx || {};
  const data = buildResultCard(ctx); if (!data) return null;
  window.__ml.lastCard = { summary: data.summary, dataUrl: data.dataUrl, info: data.info };
  window.__ml.lastCardAction = mode;
  if (mode === 'save') {
    const ok = downloadResultCard(data.dataUrl, state.week);
    const msg = ok ? '💾 결과 카드 PNG를 저장했어요' : '이미지 저장에 실패했어요';
    setCardStatus(msg); toast(msg, 'gold'); return data;
  }
  if (mode === 'copy') {
    const ok = await copyTextToClipboard(data.summary);
    const msg = ok ? '📋 결과 요약을 클립보드에 복사했어요' : '요약을 복사하지 못했어요';
    setCardStatus(msg); toast(msg, 'gold'); return data;
  }
  if (mode === 'share') {
    let shared = false, modeUsed = 'clipboard';
    try {
      const blob = await canvasToBlob(data.canvas);
      let file = null;
      try { if (blob && typeof File !== 'undefined') file = new File([blob], `seoul-rush-result-W${state.week}.png`, { type: 'image/png' }); } catch (e) {}
      if (navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'MICKEY LIFE 결과 카드', text: data.summary, files: [file] }); shared = true; modeUsed = 'web-share-file';
      } else if (navigator.share) {
        await navigator.share({ title: 'MICKEY LIFE 결과 카드', text: data.summary }); shared = true; modeUsed = 'web-share';
      }
    } catch (e) { if (e && e.name === 'AbortError') { modeUsed = 'cancelled'; shared = true; } }
    if (!shared) { const ok = await copyTextToClipboard(data.summary); modeUsed = ok ? 'clipboard' : 'failed'; }
    window.__ml.lastShare = { mode: modeUsed, at: Date.now() };
    const msg = modeUsed.indexOf('web-share') === 0 ? '📤 공유 창을 열었어요' : modeUsed === 'clipboard' ? '📋 공유 지원이 없어 요약을 클립보드에 복사했어요' : modeUsed === 'cancelled' ? '공유를 취소했어요' : '공유하지 못했어요';
    setCardStatus(msg); toast(msg, 'gold'); return data;
  }
  return data;
}
function showEnding(courseOverride = null, opts = {}) {
  if (!state) return;
  const s = state; s.ended = true;
  const cid = courseOverride || endingCourseOf(s); const C = COURSES[cid] || COURSES.happy;
  const heroImg = outfitImg(s), johnImg = johnOutfitImg(s);
  const r = goalRatios(s), johnWon = !!opts.johnWon, gameOver = opts.gameOver || null, finalWeek = !!opts.finalWeek;
  const grade = gameOver ? { letter: 'F', title: gameOver === 'bankrupt' ? '파산' : '번아웃', note: gameOver === 'bankrupt' ? '순자산 0원 이하 — 게임 오버' : '행복도 0 — 게임 오버' } : gradeOf(s);
  const goalRow = (label, ratio, txt) => `<div class="ec-goal"><span>${label}</span><div class="ec-bar"><i style="width:${clamp(ratio, 0, 1) * 100}%"></i></div><b>${txt}</b></div>`;
  const goalRows = [
    goalRow('💰 부', r.wealth, `${fmt(netWorthOf(s))} / ${fmt(s.goals.wealth)}`),
    goalRow('😊 행복', r.happiness, `${lifeHappiness(s)} / ${s.goals.happiness}`),
    goalRow('🎓 학력', r.edu, `${EDU_LEVELS[s.edu].short} / ${EDU_LEVELS[s.goals.edu].short}`),
    goalRow('🚀 커리어', r.career, `${s.career ? JOBS[s.career].name : '무직'} / ${JOBS[s.goals.career] ? JOBS[s.goals.career].name : ''}`),
  ].join('');
  let kicker, title, sub;
  if (gameOver === 'bankrupt') { kicker = '게임 오버 · 파산'; title = '파산 — 인생 레이스 종료'; sub = '순자산이 0원 이하로 떨어졌어요. 빚과 생활비를 감당하지 못했습니다.'; }
  else if (gameOver === 'burnout') { kicker = '게임 오버 · 번아웃'; title = '번아웃 — 인생 레이스 종료'; sub = '행복도가 0이 되었어요. 쉼 없이 달리다 몸과 마음이 지쳤습니다.'; }
  else if (johnWon) { kicker = '레이스 종료 · 존이 먼저 도착'; title = '존이 먼저 결승선을 통과했다'; sub = '이번 레이스는 라이벌 존의 승리. 다음 인생에서는 당신이 주인공이다.'; }
  else if (finalWeek) { kicker = '최종 정산 · 16주 레이스 완주'; title = C.title; sub = C.story; }
  else { kicker = '피날레 · 6개 코스 엔딩'; title = C.title; sub = C.story; }
  const J = s.jones;
  let johnResultTxt = '존 미참가';
  if (s.rival && J && J.active) { if (johnWon) johnResultTxt = '패 (존 선착)'; else { const o = cmpOutcome(overallPct(s), johnProgressOf(s)); johnResultTxt = o === 'win' ? '승 (종합 우위)' : o === 'lose' ? '패 (종합 열세)' : '무 (동률)'; } }
  _endingCtx = { grade, gameOver, courseTitle: (gameOver || johnWon) ? title : `${C.emoji} ${C.tag} · ${C.title}`, title, johnWon };
  $('endingOverlay').innerHTML = `
    <div class="ending-bg" style="background-image:url('${C.bg}')"></div>
    <div class="ending-shade"></div>
    <div class="ending-hero"><img src="${heroImg}" alt="주인공"><div class="ending-hero-tag">나 · ${(CHARACTERS[s.charId] || CHARACTERS.miki).name} · ${CLOTHING[s.clothing].name}</div></div>
    <div class="ending-john"><img src="${johnImg}" alt="라이벌 존"><div class="ending-john-tag">라이벌 존 · ${CLOTHING[J ? J.clothing : 1].name}</div></div>
    <div class="ending-center">
      <div class="ending-kicker">${kicker}</div>
      <div class="ending-course">${C.emoji} ${gameOver ? (gameOver === 'bankrupt' ? '파산 게임 오버' : '번아웃 게임 오버') : C.tag}</div>
      <h1 class="ending-title">${title}</h1>
      <p class="ending-sub">${sub}</p>
      <div class="ending-card">
        <div class="ec-top"><div class="ec-medal">${C.emoji}</div><div class="ec-t"><b>${C.cardTitle}</b><small>${C.cardText}</small></div></div>
        <div class="ec-stats">
          <div class="ec-stat"><small>걸린 주차</small><b>${s.week}주차</b></div>
          <div class="ec-stat"><small>최종 순자산</small><b>${won(netWorthOf(s))}</b></div>
          <div class="ec-stat"><small>직업</small><b>${s.career ? JOBS[s.career].name : '무직'}</b></div>
          <div class="ec-stat"><small>존 승패</small><b>${esc(johnResultTxt)}</b></div>
        </div>
        <div class="ec-goals">${goalRows}</div>
        <div class="ec-foot">
          <div class="ec-grade"><div class="g">${grade.letter}</div><small><b>${grade.title}</b><br>종합 ${overallPct(s)}% · ${grade.note}</small></div>
          <div class="end-btns"><button class="btn small" type="button" id="endAgain">🔄 다시 도전</button><button class="btn small ghost" type="button" id="endTitle">🏠 타이틀로</button></div>
        </div>
        <div class="end-share-row">
          <button class="btn small" type="button" id="endCard">🖼 결과 카드</button>
          <button class="btn small" type="button" id="endSave">💾 이미지 저장</button>
          <button class="btn small" type="button" id="endShare">📤 공유</button>
          <button class="btn small ghost" type="button" id="endCopy">📋 요약 복사</button>
        </div>
        <div class="ending-status" id="endingStatus" role="status"></div>
      </div>
      <div class="ending-note">실사 주인공 × 실사 라이벌 존 × 실사 배경 — 6개 코스 엔딩</div>
    </div>`;
  $('endingOverlay').classList.remove('hidden');
  startEndingConfetti(); sfx(gameOver ? 'lose' : 'win');
  if (!johnWon && !gameOver) film('🏆', `엔딩 — ${C.title}`, `${C.cardTitle} · ${grade.letter}등급`, 'gold');
  save();
  $('endAgain').onclick = () => { $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); restartNew(); };
  $('endTitle').onclick = () => { $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); toTitle(); };
  $('endCard').onclick = () => { sfx('click'); openShareCard(_endingCtx); };
  $('endSave').onclick = () => { sfx('click'); runResultCardAction('save', _endingCtx); };
  $('endShare').onclick = () => { sfx('click'); runResultCardAction('share', _endingCtx); };
  $('endCopy').onclick = () => { sfx('click'); runResultCardAction('copy', _endingCtx); };
}
/* 목표 달성률 산식 패널 — 숫자를 투명하게 공개 */
function openGoals() {
  const s = state; if (!s) return;
  const b = goalBreakdown(s);
  const row = (v, formula) => `<div class="goal-live-row" data-goal="${v.key}">
      <span class="glr-ico">${v.ico}</span>
      <div class="glr-tx"><b>${v.label}</b><small>${esc(v.curText)} ÷ 목표 ${esc(v.goalText)}</small><em class="glr-formula">${formula}</em></div>
      <strong class="glr-pct">${pct1(v.pct)}</strong>
    </div>`;
  $('goalOverlay').innerHTML = `<div class="glass-card goal-card" role="dialog" aria-label="목표 달성률 산식">
    <div class="gc-head"><span class="gc-emoji">🎯</span><div class="gc-titles"><div class="gc-title">목표 달성률 산식</div><div class="gc-sub">숫자가 어떻게 계산되는지 투명하게 공개합니다</div></div><button class="gc-close" type="button" id="goalClose">✕</button></div>
    <div class="gc-body">
      <div class="goal-formula">
        <div class="gf-line"><b>부 %</b> = min(순자산 ÷ 목표 부, 1) × 100</div>
        <div class="gf-line"><b>행복 %</b> = min(행복도 ÷ 목표 행복, 1) × 100</div>
        <div class="gf-line"><b>학력 %</b> = min(학력 단계 ÷ 목표 학력, 1) × 100</div>
        <div class="gf-line"><b>커리어 %</b> = min(직업 단계 ÷ 목표 커리어, 1) × 100</div>
        <div class="gf-line gold"><b>종합 %</b> = (부 % + 행복 % + 학력 % + 커리어 %) ÷ 4</div>
        <small>각 항목은 100%를 넘지 않게 상한 처리하며, 항목 %는 소수 첫째 자리까지·종합은 반올림한 정수로 표시합니다.</small>
      </div>
      <div class="goal-live">
        ${row(b.wealth, `min(${fmt(b.wealth.cur)} ÷ ${fmt(b.wealth.goal)}, 1) × 100 = ${(Math.round(b.wealth.pct * 100) / 100).toFixed(2)}% → 표시 ${pct1(b.wealth.pct)}`)}
        ${row(b.happiness, `min(${b.happiness.cur} ÷ ${b.happiness.goal}, 1) × 100 = ${(Math.round(b.happiness.pct * 100) / 100).toFixed(2)}% → 표시 ${pct1(b.happiness.pct)}`)}
        ${row(b.edu, `min(${b.edu.cur} ÷ ${b.edu.goal}, 1) × 100 = ${(Math.round(b.edu.pct * 100) / 100).toFixed(2)}% → 표시 ${pct1(b.edu.pct)}`)}
        ${row(b.career, `min(${b.career.cur} ÷ ${b.career.goal}, 1) × 100 = ${(Math.round(b.career.pct * 100) / 100).toFixed(2)}% → 표시 ${pct1(b.career.pct)}`)}
        <div class="goal-live-total" id="goalTotalLine">종합 = (${pct1(b.wealth.pct)} + ${pct1(b.happiness.pct)} + ${pct1(b.edu.pct)} + ${pct1(b.career.pct)}) ÷ 4 = ${b.overall.toFixed(2)}% → <b>종합 ${b.overallPct}%</b></div>
      </div>
    </div>
    <div class="gc-foot"><button class="btn" type="button" id="goalClose2">확인</button></div>
  </div>`;
  $('goalOverlay').classList.remove('hidden');
  $('goalClose').onclick = $('goalClose2').onclick = () => $('goalOverlay').classList.add('hidden');
  sfx('click');
}
function restartNew() {
  if (!state) return;
  _settling = false;
  const preset = state.preset || 'normal', charId = state.charId || 'miki', rival = state.rival !== false;
  state = newState(preset, charId, rival);
  showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true });
  showBoard();
  save();
}

/* ==========================================================================
   타이틀 포스터 · 오프닝 시트 · DEMO
   ========================================================================== */
/* ★★★ 영어 메인 타이틀 — 이 한 줄만 바꾸면 포스터·토스트·메타가 통째로 교체됩니다 ★★★ */
const GAME_EN_TITLE = 'MICKEY LIFE';
function defaultGoals(preset) { const p = GOAL_PRESETS[preset] || GOAL_PRESETS.normal; return { wealth: p.wealth, happiness: p.happiness, edu: p.edu, career: p.career }; }
function goalValText(k, v) {
  if (k === 'wealth') return won(v);
  if (k === 'happiness') return v + ' / 100';
  if (k === 'edu') return EDU_LEVELS[v].short;
  if (k === 'career') return JOBS[v] ? `${v}. ${JOBS[v].name}` : '';
  return String(v);
}
function showGame() { $('titleOverlay').classList.add('hidden'); $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); $('game').classList.remove('hidden', 'board-mode'); }
function toTitle() { window.dispatchEvent(new CustomEvent('seoul:leave-building')); stopDemo(); hideBoard(); $('game').classList.add('hidden'); $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); titleState.step = 'menu'; renderTitle(); $('titleOverlay').classList.remove('hidden'); Bgm.setTrack('title'); }
function renderTitle() {
  const saved = loadSave();
  const words = GAME_EN_TITLE.trim().split(/\s+/);
  const l1 = words[0] || 'SEOUL', l2 = words.slice(1).join(' ');
  const el = $('titleOverlay');
  el.innerHTML = `
    <div class="poster">
      <div class="poster-bg"></div>
      <div class="poster-glow"></div>
      <div class="poster-hero"><img src="assets/hero-ceo.webp" alt="미키 실사 포스터"></div>
      <div class="poster-content">
        <div class="poster-kicker">2027 서울 라이프 레이스</div>
        <h1 class="poster-title"><span>${esc(l1)}</span>${l2 ? `<span>${esc(l2)}</span>` : ''}</h1>
        <div class="poster-sub" style="display:flex;gap:8px;flex-wrap:wrap;pointer-events:auto"><a href="seoul-3d.html?ride=bus" style="color:#132a44;background:#ffda84;font:bold 15px system-ui;padding:11px 16px;border-radius:12px;text-decoration:none;letter-spacing:0">🚌 버스 타기</a><a href="seoul-3d.html?demo=bus" style="color:#fff;background:#14324f;font:bold 15px system-ui;padding:11px 16px;border-radius:12px;text-decoration:none;letter-spacing:0">▶ 버스 시연</a></div>
        <div class="poster-rules" id="posterRules" aria-label="게임 규칙과 종료 조건">
          <div class="pr-line"><b>🏁 진행</b><span>총 ${MAX_WEEKS}주(종료 주차 W${MAX_WEEKS}) · 매주 60시간 · 매주 월세·식비·생활비 정산</span></div>
          <div class="pr-line"><b>💀 파산</b><span>순자산 0원 미만, 또는 정산 시 0원 이하 → 게임 오버</span></div>
          <div class="pr-line"><b>🔥 번아웃</b><span>행복도 0 → 게임 오버 (스트레스 과다·휴식 부족)</span></div>
          <div class="pr-line"><b>⚔ 존</b><span>라이벌 존이 먼저 100% 달성하면 패배</span></div>
          <div class="pr-line"><b>🏆 엔딩</b><span>4대 목표 100% 조기 달성 또는 ${MAX_WEEKS}주 완주</span></div>
          <div class="pr-line"><b>🎲 돌발</b><span>주차 전환 때 주 1회 자동 발생 · 중복 수령 불가</span></div>
        </div>
        <div class="poster-btns">
          <button class="poster-btn play" type="button" id="btnPlay"><span><b>새 게임</b> <small style="margin-left:8px">처음부터</small></span><span class="pb-arrow">▶</span></button>
          <button class="poster-btn continue" type="button" id="btnContinue" ${saved ? '' : 'disabled'}><b>이어하기</b><small>${saved ? `W${saved.week}주차 · 현금 ₩${fmt(saved.cash)} · 순자산 ₩${fmt(netWorthOf(saved))}` : '저장 없음'}</small></button>
          <button class="poster-btn demo" type="button" id="btnDemo"><b>시연 관전</b><small>AI가 대신 사는 하루 구경</small></button>
        </div>
      </div>
      <div class="poster-foot">1991년 《존의 사생활》 오마주 · 2027 서울</div>
      <button class="poster-theme js-theme-toggle" id="btnTitleTheme" type="button" aria-pressed="false" title="☀️ 낮의 서울 / 🌙 밤의 서울 테마 바꾸기" aria-label="낮과 밤 테마 바꾸기"><span class="pt-ico">☀️</span><span class="pt-lb">낮</span></button>
      ${titleState.step !== 'menu' ? renderTitleSheet() : ''}
    </div>`;
  $('btnPlay').onclick = () => { sfx('click'); titleState.step = 'players'; titleState.goals = defaultGoals(titleState.preset); renderTitle(); };
  $('btnContinue').onclick = () => { sfx('click'); continueGame(); };
  $('btnDemo').onclick = () => { sfx('click'); startDemo(); };
  bindTitleSheet();
  applyTheme();
}
function renderTitleSheet() {
  const st = titleState;
  if (st.step === 'players') {
    return `<div class="title-sheet"><div class="sheet-card">
      <div class="sheet-head"><div><div class="sh-k">1단계 · 플레이 방식</div><div class="sh-t">혼자서, 아니면 라이벌과 함께</div></div></div>
      <div class="sheet-body">
        <div class="rival-row"><div><b>🤖 AI 라이벌 존 참가</b><small>같은 목표를 향해 먼저 달려가는 라이벌 — VS 존·주간 정산에 등장</small></div>
          <button class="switch" id="rivalToggle" type="button" role="switch" aria-checked="${st.rival}"><i></i><span>${st.rival ? '참가 ON' : '참가 OFF'}</span></button></div>
        <div class="onboard-rules" id="onboardRules" aria-label="인생 레이스 규칙과 종료 조건">
          <b>🎯 인생 레이스 규칙 · 종료와 패배 조건</b>
          <ul>
            <li>🏁 <b>종료 주차</b> — 총 ${MAX_WEEKS}주(W1~W${MAX_WEEKS}) · 매주 60시간 · ${MAX_WEEKS}주 정산 후 최종 엔딩</li>
            <li>🏆 <b>조기 엔딩</b> — 4대 목표(부·행복·학력·커리어) 100% 달성 즉시</li>
            <li>💀 <b>파산</b> — 순자산 0원 미만 또는 정산 시 0원 이하 → 게임 오버</li>
            <li>🔥 <b>번아웃</b> — 행복도 0 → 게임 오버 (8시간 근무: 포만감 -${WORK_HUNGER} · 행복 -${WORK_RELAX} · 스트레스 +${WORK_STRESS})</li>
            <li>⚔ <b>라이벌 존</b> — 존이 먼저 100% 달성하면 패배 엔딩</li>
            <li>💸 <b>생활 압박</b> — 매주 월세 + 식비·생활비(반지하 ₩${fmt(BASE_LIVING)}~) · 돌발 이벤트는 주 1회 자동</li>
            <li>⏱ <b>모든 행동에 시간 비용</b> — 근무 8h · 수업 3h · 쇼핑 1~2h · 이사 3h · 은행 1h</li>
          </ul>
        </div>
      </div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">라이벌과의 레이스가 더 짜릿합니다</div><button class="btn" type="button" id="tsNext">다음: 캐릭터 →</button></div>
    </div></div>`;
  }
  if (st.step === 'chars') {
    const cards = CHAR_IDS.map((id) => {
      const c = CHARACTERS[id];
      return `<button class="char-card ${c.theme} ${st.charId === id ? 'sel' : ''}" type="button" data-char="${id}" aria-pressed="${st.charId === id}">
        ${st.charId === id ? '<span class="sel-ribbon">✓ 선택됨</span>' : ''}
        <span class="char-photo"><img src="${c.img}" alt="${c.name} 실사 전신"></span>
        <span class="char-info"><b>${c.name} <small>${c.en}</small></b><em>${c.role}</em><span class="char-tag">${c.tag}</span><small>${c.desc}</small></span></button>`;
    }).join('');
    return `<div class="title-sheet"><div class="sheet-card char-sheet">
      <div class="sheet-head"><div><div class="sh-k">2단계 · 캐릭터 선택</div><div class="sh-t">나로 살아갈 캐릭터를 고르세요</div></div><span class="sh-badge">4인 전신 라인업</span></div>
      <div class="sheet-body"><div class="char-grid">${cards}</div></div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">선택한 캐릭터의 실사 의상이 스테이지에 등장합니다</div><button class="btn" type="button" id="tsNext">다음: 4대 목표 →</button></div>
    </div></div>`;
  }
  if (st.step === 'goals') {
    const c = CHARACTERS[st.charId] || CHARACTERS.miki;
    const presets = Object.values(GOAL_PRESETS).map((p) => `<button class="preset ${st.preset === p.key ? 'sel' : ''}" type="button" data-preset="${p.key}"><b>${p.emoji} ${p.name}</b><small>${p.desc}</small></button>`).join('');
    const rows = [
      { k: 'wealth', label: '💰 부 (순자산)' }, { k: 'happiness', label: '😊 행복도' }, { k: 'edu', label: '🎓 학력' }, { k: 'career', label: '🚀 커리어' },
    ].map((g) => `<div class="goal-row"><span class="gl-label">${g.label}</span><span class="gl-val" data-v="${g.k}">${goalValText(g.k, st.goals[g.k])}</span><div class="gl-ctrl"><button type="button" data-g="${g.k}" data-d="-1" aria-label="감소">−</button><button type="button" data-g="${g.k}" data-d="1" aria-label="증가">+</button></div></div>`).join('');
    return `<div class="title-sheet"><div class="sheet-card">
      <div class="sheet-head"><div><div class="sh-k">3단계 · 목표 설정</div><div class="sh-t">4대 목표를 정하고 시작!</div></div></div>
      <div class="sheet-body">
        <div class="roster-strip"><span class="roster-chip">🎭 ${c.name} (${c.en}) · ${c.role}</span><span class="roster-chip">${st.rival ? '🤖 라이벌 존 참가' : '🧘 솔로 레이스'}</span></div>
        <div class="preset-row">${presets}</div>
        <div class="goal-editor">${rows}</div>
        <div class="goal-formula-note">🎯 목표 달성률 산식: 부 % = min(순자산 ÷ 목표 부, 1) × 100 · 종합 % = (부 % + 행복 % + 학력 % + 커리어 %) ÷ 4</div>
      </div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">4대 목표 100% 조기 달성 · ${MAX_WEEKS}주 완주 · 파산·번아웃 주의!</div><button class="btn primary big" type="button" id="btnStart">🚀 시작하기</button></div>
    </div></div>`;
  }
  return '';
}
function bindTitleSheet() {
  const ov = $('titleOverlay');
  const rivalToggle = $('rivalToggle');
  if (rivalToggle) rivalToggle.onclick = () => { titleState.rival = !titleState.rival; sfx('click'); renderTitle(); };
  const back = $('tsBack');
  if (back) back.onclick = () => { sfx('click'); titleState.step = titleState.step === 'players' ? 'menu' : titleState.step === 'chars' ? 'players' : 'chars'; renderTitle(); };
  const next = $('tsNext');
  if (next) next.onclick = () => { sfx('click'); titleState.step = titleState.step === 'players' ? 'chars' : 'goals'; renderTitle(); };
  ov.querySelectorAll('.char-card').forEach((c) => { c.onclick = () => { titleState.charId = c.dataset.char; sfx('click'); renderTitle(); }; });
  ov.querySelectorAll('.preset').forEach((p) => { p.onclick = () => { titleState.preset = p.dataset.preset; titleState.goals = defaultGoals(titleState.preset); sfx('click'); renderTitle(); }; });
  ov.querySelectorAll('.gl-ctrl button').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.g, d = +b.dataset.d, lim = GOAL_LIMITS[k];
      titleState.goals[k] = clamp(titleState.goals[k] + d * lim.step, lim.min, lim.max);
      const valEl = ov.querySelector(`.gl-val[data-v="${k}"]`);
      if (valEl) valEl.textContent = goalValText(k, titleState.goals[k]);
      sfx('click');
    };
  });
  const start = $('btnStart'); if (start) start.onclick = () => { sfx('click'); startNewGame(); };
  const tt = $('btnTitleTheme'); if (tt) tt.onclick = () => { setTheme(theme === 'dark' ? 'light' : 'dark'); sfx('click'); };
}
function startNewGame() {
  const st = titleState;
  state = newState(st.preset, st.charId, st.rival, { ...st.goals });
  state.ended = false; titleState.step = 'menu';
  stopDemo(); showGame(); ui.building = 'burger'; ui.tab = 0;
  renderAll(); updateHUD({ instant: true });
  save(); sfx('win');
  showBoard({ animate: true });
  cutin('챕터 1', '제1막 · 반지하의 꿈', '월세 10만 원, 그러나 꿈은 크다');
}
function continueGame(opts = {}) {
  const s = loadSave(); if (!s) return false;
  stopDemo(); state = s; state.ended = false;
  showGame(); ui.building = 'burger'; ui.tab = 0;
  renderAll(); updateHUD({ instant: true }); sfx('ok');
  /* 3D 문으로 바로 들어올 때(opts.skipPending)는 보드판·대기 이벤트를 건너뛰고 목표 건물로 바로 입장 */
  if (opts.skipPending) {
    if (s.pendingEvent) { s.pendingEvent = null; save(); }
    return true;
  }
  showBoard();
  if (s.pendingEvent && !hasClaimedWeeklyEvent(s)) {
    const ev = EVENTS.find((e) => e.id === s.pendingEvent);
    if (ev) setTimeout(() => { if (state === s && !_curEvent && !s.ended) openEvent(ev, 'resume'); }, 420);
    else { s.pendingEvent = null; save(); }
  } else if (s.pendingEvent) { s.pendingEvent = null; save(); }
  return true;
}

/* DEMO — AI가 대신 살아보는 관전 모드
   모든 자막은 같은 state에서 계산된 demoCaption() 하나로만 렌더링합니다. */
const demo = { active: false, timer: null, i: 0, steps: [], last: null, lastPose: null };
function demoText(t) { const el = $('demoTxt'); if (el) el.textContent = t; }
function demoCaption() {
  if (!state) return 'AI가 대신 살아보는 중…';
  const s = state, b = BUILDINGS[ui.building] || BUILDINGS.burger;
  const act = demo.last ? demo.last.label : '준비 중';
  const hrs = demo.last && demo.last.hours ? `-${demo.last.hours}h` : '0h';
  return `미키: ${b.emoji} ${b.name} · ${act} (${hrs}) · 현금 ₩${fmt(s.cash)} · W${s.week} · 남은 ${Math.round(s.hoursLeft)}h · 🍚 ${Math.round(s.hunger)} · 😊 ${lifeHappiness(s)} · 😵 ${Math.round(s.stress || 0)}`;
}
function demoInfo() {
  if (!state) return null;
  const s = state;
  return {
    active: demo.active, caption: ($('demoTxt') || {}).textContent || '', building: ui.building,
    buildingName: (BUILDINGS[ui.building] || {}).name || '', cash: s.cash, week: s.week, hoursLeft: s.hoursLeft,
    hunger: Math.round(s.hunger), happy: lifeHappiness(s), stress: Math.round(s.stress || 0),
    hudMoney: ($('hudMoney') || {}).textContent || '', hudWeek: ($('hudWeek') || {}).textContent || '',
    hudHours: ($('hudHours') || {}).textContent || '', hungerVal: ($('hungerVal') || {}).textContent || '',
    happyVal: ($('happyVal') || {}).textContent || '', stressVal: ($('stressVal') || {}).textContent || '',
    stageName: ($('stageName') || {}).textContent || '',
    last: demo.last, index: demo.i,
  };
}
function startDemo() {
  stopDemo();
  state = newState('normal', 'miki', true); state.demo = true; state.ended = false;
  titleState.step = 'menu'; showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true });
  Bgm.setTrack('town');
  demo.active = true; demo.i = 0; demo.last = null;
  const deck = $('deck');
  const bar = document.createElement('div'); bar.id = 'demoBar'; bar.className = 'demo-bar';
  bar.innerHTML = `<b>🎬 시연</b><span id="demoTxt">AI가 대신 살아보는 중…</span><button type="button" id="demoExit">← 메뉴로</button>`;
  if (deck) deck.insertBefore(bar, deck.firstChild); else document.body.appendChild(bar);
  $('demoExit').onclick = () => { stopDemo(); toTitle(); };
  demo.steps = [
    { building: 'burger', hours: 1, pose: 'eat', particles: ['🍙', '♨️', '✨'], badge: '🍙 삼각김밥',
      run(s) { const c = 2500; pay(c, 'living'); s.hunger = Math.min(100, s.hunger + 22); return `삼각김밥 주문 (-₩${fmt(c)})`; } },
    { building: 'company', hours: SHIFT_HOURS, pose: 'work', particles: ['💼', '⌨️', '💰', '✨'], badge: '💼 알바 출근',
      run(s) { if (!s.career) s.career = 1; const wage = JOBS[s.career].wage; const amt = Math.round(wage * SHIFT_HOURS * (1 + s.cond / 100)); earn(amt, 'salary'); s.workHours += SHIFT_HOURS; s.hunger = Math.max(0, s.hunger - WORK_HUNGER); s.relax = Math.max(0, s.relax - WORK_RELAX); s.stress = Math.min(100, (s.stress || 0) + WORK_STRESS); return `${JOBS[s.career].name} ${SHIFT_HOURS}시간 출근 (+₩${fmt(amt)})`; } },
    { building: 'park', hours: 1, pose: 'rest', particles: ['🍃', '🌿', '✨'], badge: '🌿 한강 산책',
      run(s) { s.relax = Math.min(RELAX_CAP, s.relax + 8); s.stress = Math.max(0, (s.stress || 0) - 8); return '한강 공원 산책 · 스트레스 -8'; } },
    { building: 'school', hours: CLASS_HOURS, pose: 'study', particles: ['💡', '📖', '✏️', '✨'], badge: '📚 부트캠프 수강',
      run(s) { if (s.eduProg === 0 && s.cash >= DEGREES[s.edu].cost) pay(DEGREES[s.edu].cost, 'education'); s.eduProg += CLASS_HOURS; let done = false; if (s.eduProg >= DEGREES[s.edu].hours) { s.edu++; s.eduProg = 0; done = true; } return done ? `${DEGREES[Math.max(0, s.edu - 1)].name} 수료!` : `${DEGREES[s.edu].name} 수강 (${s.eduProg}/${DEGREES[s.edu].hours}h)`; } },
    { building: 'shop', hours: CLOTHING_HOURS, pose: 'shop', particles: ['🛍️', '✨', '💛'], badge: '🛍️ 데일리룩',
      run(s) { if (s.clothing < 1) { pay(CLOTHING[1].cost, 'purchase'); s.clothing = 1; return `편한복 데일리룩 구매 (-₩${fmt(CLOTHING[1].cost)})`; } return '편한복 데일리룩 피팅'; } },
    { building: 'bank', hours: BANK_HOURS, pose: 'up', particles: ['💰', '🏦', '✨'], badge: '🏦 예금 이체',
      run(s) { if (s.cash >= 100000) { s.cash -= 100000; s.savings += 100000; return `예금 10만 원 이체 (예금 ₩${fmt(s.savings)})`; } return `예금 잔액 확인 (₩${fmt(s.savings)})`; } },
    { building: 'realty', hours: 1, pose: 'walk', particles: ['🏠', '✨'], badge: '🏠 이사 상담',
      run(s) { return '공인중개사 이사 상담'; } },
  ];
  const tick = () => {
    if (!demo.active || !state) return;
    const s = state;
    const step = demo.steps[demo.i % demo.steps.length];
    if (s.hoursLeft < step.hours) {
      s.week += 1; s.hoursLeft = WEEKS_HOURS; s.wkStartNet = netWorthOf(s); s.ledger = emptyLedger();
      s.lastAutoEventWeek = 0; s.pendingEvent = null;
      s.hunger = Math.max(0, s.hunger - 35); s.stress = Math.max(0, Math.round((s.stress || 0) * 0.8));
    }
    enterBuilding(step.building, { silent: true });
    const label = step.run(s);
    s.hoursLeft = Math.max(0, s.hoursLeft - step.hours);
    demo.last = { label, hours: step.hours };
    demo.i++;
    updateHUD({ instant: true });
    updateBoard();
    const cap = demoCaption();
    demoText(cap);
    playPose(step.pose, step.badge, { particles: step.particles, trail: false, dur: 1600 });
    window.__ml.lastDemo = { caption: cap, building: ui.building, buildingName: BUILDINGS[ui.building].name, cash: s.cash, week: s.week, hoursLeft: s.hoursLeft, hunger: Math.round(s.hunger), happy: lifeHappiness(s), stress: Math.round(s.stress || 0), label, hours: step.hours };
  };
  tick();
  demo.timer = setInterval(tick, 2800);
}
function stopDemo() {
  demo.active = false; if (demo.timer) { clearInterval(demo.timer); demo.timer = null; }
  const b = $('demoBar'); if (b) b.remove();
}

/* ==========================================================================
   TOGGLES · BIND · BOOT
   ========================================================================== */
function applyMb() {
  document.body.classList.toggle('mb-on', mbOn);
  const b = $('btnBlur');
  if (b) {
    b.classList.toggle('on', mbOn);
    b.setAttribute('aria-pressed', mbOn ? 'true' : 'false');
    b.title = mbOn ? '잔상 효과(모션 블러) 켜짐 — 움직일 때 궤적이 남아요. 눌러서 끄기' : '잔상 효과(모션 블러) 꺼짐 — 눌러서 켜기';
    b.setAttribute('aria-label', b.title);
  }
}
function applySound() {
  const b = $('btnSound');
  if (b) {
    b.classList.toggle('on', soundOn);
    const ico = b.querySelector('.hi-ico'); if (ico) ico.textContent = soundOn ? '🔊' : '🔇';
    b.title = soundOn ? '소리 켜짐 — 눌러서 끄기' : '소리 꺼짐 — 눌러서 켜기';
    b.setAttribute('aria-label', b.title);
  }
  if (typeof Bgm !== 'undefined') {
    Bgm.enabled = !!soundOn;
    if (!soundOn) {
      Bgm._stopBgmScheduler();
      if (Bgm.bgmGain && audioCtx) { try { Bgm.bgmGain.gain.cancelScheduledValues(audioCtx.currentTime); Bgm.bgmGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04); } catch (e) {} }
    }
    Bgm._sync();
  }
}
function applyTheme() {
  const dark = theme === 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark';
  else document.documentElement.removeAttribute('data-theme');
  const icon = dark ? '🌙' : '☀️', label = dark ? '밤' : '낮';
  const tip = dark ? '🌙 밤의 서울 테마 — 눌러서 ☀️ 낮의 서울로' : '☀️ 낮의 서울 테마 — 눌러서 🌙 밤의 서울로';
  for (const id of ['btnTheme', 'btnTitleTheme']) {
    const b = $(id); if (!b) continue;
    const ico = b.querySelector('.hi-ico') || b.querySelector('.pt-ico'); const lb = b.querySelector('.hi-lb') || b.querySelector('.pt-lb');
    if (ico) ico.textContent = icon; if (lb) lb.textContent = label;
    b.classList.toggle('on', !dark);
    b.setAttribute('aria-pressed', dark ? 'true' : 'false');
    b.title = tip; b.setAttribute('aria-label', tip);
  }
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute('content', dark ? '#0b1220' : '#F6F9FC');
}
function setTheme(next) {
  theme = next === 'dark' ? 'dark' : 'light';
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  applyTheme();
}
function initToggles() {
  try { mbOn = localStorage.getItem(MB_KEY) !== '0'; soundOn = localStorage.getItem(SOUND_KEY) !== '0'; theme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) {}
  applyMb(); applySound(); applyTheme();
  $('btnBlur').onclick = () => { mbOn = !mbOn; try { localStorage.setItem(MB_KEY, mbOn ? '1' : '0'); } catch (e) {} applyMb(); toast(mbOn ? '🌀 잔상 효과 ON — 움직일 때 궤적이 남아요' : '잔상 효과 OFF', ''); sfx('click'); };
  $('btnSound').onclick = () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) {} applySound(); if (soundOn) { Bgm.unlock(); sfx('ok'); } else { Bgm.setEnabled(false); } };
  const unlockBgm = () => { if (soundOn) Bgm.unlock(); };
  document.addEventListener('pointerdown', unlockBgm, { capture: true, passive: true });
  document.addEventListener('keydown', unlockBgm, { capture: true, passive: true });
  const bt = $('btnTheme'); if (bt) bt.onclick = () => { setTheme(theme === 'dark' ? 'light' : 'dark'); sfx('click'); toast(theme === 'dark' ? '🌙 밤의 서울 테마' : '☀️ 낮의 서울 테마', 'gold'); };
}
let _resetArm = 0;
function renderAll() { if (!state) return; renderStage(false); renderDeck(); updateHUD({ instant: true }); refreshNpc(true); }
function updateAll() { if (!state) return; updateHUD(); renderDeck(); refreshNpc(); }
function bindUI() {
  $('btnFilm').onclick = () => openFilm();
  $('hudVs').onclick = () => openVs();
  $('hudHouse').onclick = () => window.__indoor3d ? window.__indoor3d.openHome() : openMyHome();
  const hubHome = $('btnHubMyHome'); if (hubHome) hubHome.onclick = () => { if (state) { if(window.__indoor3d)window.__indoor3d.openHome();else openMyHome(); } };
  const hubMeta = $('hubMeta'); if (hubMeta) hubMeta.addEventListener('click', (e) => { const t = e.target.closest ? e.target.closest('#btnGoalInfo') : null; if (t) openGoals(); });
  $('btnRest').onclick = () => { if (!state || state.ended || _settling) return; sfx('click'); doSettle(true); };
  const cd = $('centerDialogue');
  if (cd) {
    cd.addEventListener('click', () => { if (!_tw.done) { finishTypewriter(); sfx('click'); } });
    cd.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!_tw.done) finishTypewriter(); } });
  }
  $('btnReset').onclick = () => {
    const now = Date.now(); sfx('click');
    if (now - _resetArm < 3200) { _resetArm = 0; clearSave(); stopDemo(); state = null; toTitle(); toast('저장을 지우고 타이틀로 돌아왔습니다', ''); }
    else { _resetArm = now; toast('🔄 한 번 더 누르면 저장이 삭제되고 타이틀로 돌아갑니다', 'bad'); }
  };
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    ['filmOverlay', 'vsOverlay', 'settleOverlay', 'eventOverlay', 'fittingOverlay', 'houseOverlay', 'myHomeOverlay', 'goalOverlay', 'shareOverlay'].forEach((id) => {
      const el = $(id); if (el && !el.classList.contains('hidden') && id !== 'settleOverlay' && id !== 'eventOverlay') el.classList.add('hidden');
    });
  });
}
function boot() {
  document.title = `Mickey Life · 2027`;
  buildDock(); bindUI(); initToggles();
  Bgm.setTrack('title'); Bgm.start();
  renderTitle();
  $('titleOverlay').classList.remove('hidden');
  ASSET_LIST.forEach((src) => { const im = new Image(); im.src = src; });
  setTimeout(() => { const l = $('loader'); if (l) { l.classList.add('done'); setTimeout(() => l.remove(), 650); } }, 260);
}

/* QA·검증용 훅 (UI에는 노출되지 않음) */
window.__ml = {
  get state() { return state; }, set state(v) { state = v; },
  get ui() { return ui; },
  selectInteriorTab(key){if(!state)return false;const ix=tabsOf(ui.building).findIndex(t=>t.key===key);if(ix<0)return false;ui.tab=ix;renderDeck();return true;},
  get settling() { return _settling; },
  get curEvent() { return _curEvent; },
  get boardOpen() { return boardOpen; },
  get lastSettle() { return _lastSettle; },
  get demo() { return demo; },
  get theme() { return theme; },
  setTheme, applyTheme, resultPalette,
  get endingCtx() { return _endingCtx; },
  get dialogue() { const el = $('dlgText'); const txt = el ? el.textContent : ''; return { full: _tw.full, shown: txt.length, shownGraphemes: graphemesOf(txt).length, total: _tw.total || 0, done: _tw.done, typing: !_tw.done }; },
  get hub() { return { thought: ($('hubThoughtTxt') || {}).textContent || '', heroSrc: $('hubHeroImg') ? $('hubHeroImg').getAttribute('src') : '', john: state ? johnLocation(state) : null }; },
  DATA: { BUILDINGS, BUILDING_ORDER, FOODS, FOOD_TABS, JOBS, PROMOTE_HOURS, CLOTHING, FASHION, APPLIANCES, CARS, TRAVELS, HOBBIES, HOUSING, DEGREES, ASSETS, CITY_GIGS, SIDE_PROJECTS, PARK_ACTIONS, EVENTS, COURSES, CHARACTERS, CHAR_IDS, CHAR_OUTFITS, OUTFIT_KEYS, ASSET_LIST, GAME_EN_TITLE, MAX_WEEKS, SHIFT_HOURS, WORK_HUNGER, WORK_RELAX, WORK_STRESS, BASE_LIVING, SAVINGS_RATE, LOAN_RATE },
  countShop() { return (CLOTHING.length - 1) + FASHION.length + APPLIANCES.length + CARS.length + TRAVELS.length + HOBBIES.length; },
  newState, renderAll, renderDeck, renderStage, enterBuilding, updateHUD, updateAll, doSettle, triggerEvent, maybeAutoEvent, hasClaimedWeeklyEvent, pickWeeklyEvent, openEvent, openFilm, openVs, openFitting, openHouse, openHouseShowcase, openMyHome, openGoals, openShareCard, buildResultCard, runResultCardAction, ownedHomeItems, showEnding, endingCourseOf, startDemo, stopDemo, toTitle, restartNew, save, loadSave, clearSave, renderTitle, startNewGame, continueGame,
  doEat, doApply, doWork, doCityGig, doMoveHouse, doBuyClothing, doBuyItem, doTravel, doClass, doSide, doPark, doDeposit, doWithdraw, doLoan, doRepay, doBuyAsset, doSellAsset, jobEligible,
  bgm: Bgm, bgmDebug: () => Bgm.debugState(), classPlan,
  goalBreakdown, overallPct, pct1, gameOverReason, livingCostOf, snapshotWeek, buildDuel, buildWow, resultSummary: (ctx) => (state ? buildSummaryText(state, ctx || _endingCtx || {}) : ''), demoInfo, showDeltas, cutin, toast,
  showBoard, hideBoard, pickBuilding, updateBoard, recommendedTiles, goalTiles, johnLocation, hubThoughtLines, charOutfitImg, outfitImg, sayDialogue, finishTypewriter, graphemesOf, peekTile, clearPeek,
  gotoTitle() { toTitle(); },
  quickStart(preset = 'normal', charId = 'miki', rival = true, goals = null) { state = newState(preset, charId, rival, goals); state.ended = false; stopDemo(); showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true }); showBoard(); },
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
