'use strict';
/* ==========================================================================
   미키의 생활 — 옥상 라디오 Side B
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
const SAVE_KEY = 'mickey-life-side-b-v1';
const MB_KEY = 'mickey-life-mb';
const SOUND_KEY = 'mickey-life-sound';
const WEEKS_HOURS = 60;
const SHIFT_HOURS = 4;
const CLASS_HOURS = 3;
const RELAX_CAP = 60;
const MAX_LOAN = 5000000;
const SAVINGS_RATE = 0.025;
const LOAN_RATE = 0.04;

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

/* 4인 플레이어블 캐릭터 — 각자 전용 실사 세트(4벌: casual / street / suit / ceo) */
const CHAR_OUTFITS = {
  miki:   { casual: 'assets/hero-casual.jpg',        street: 'assets/hero-street.jpg',        suit: 'assets/hero-suit.jpg',        ceo: 'assets/hero-ceo.jpg' },
  sujin:  { casual: 'assets/char-sujin-casual.jpg',  street: 'assets/char-sujin-street.jpg',  suit: 'assets/char-sujin-suit.jpg',  ceo: 'assets/char-sujin-ceo.jpg' },
  gihong: { casual: 'assets/char-gihong-casual.jpg', street: 'assets/char-gihong-street.jpg', suit: 'assets/char-gihong-suit.jpg', ceo: 'assets/char-gihong-ceo.jpg' },
  jimin:  { casual: 'assets/char-jimin-casual.jpg',  street: 'assets/char-jimin-street.jpg',  suit: 'assets/char-jimin-suit.jpg',  ceo: 'assets/char-jimin-ceo.jpg' },
};
const OUTFIT_KEYS = ['casual', 'street', 'suit', 'ceo'];

/* 실사 에셋 목록 (검증용 — 캐릭터 4인×4벌 + 존 3종 + 배경·집·NPC) */
const HERO_IMGS = Object.keys(CHAR_OUTFITS).flatMap((c) => OUTFIT_KEYS.map((o) => CHAR_OUTFITS[c][o]));
const JOHN_IMGS = ['assets/john-casual.jpg', 'assets/john-street.jpg', 'assets/john-suit.jpg'];
const BG_IMGS = ['assets/bg-burger.jpg', 'assets/bg-company.jpg', 'assets/bg-school.jpg', 'assets/bg-shop.jpg', 'assets/bg-realty.jpg', 'assets/bg-bank.jpg', 'assets/bg-park.jpg'];
const HOUSE_IMGS = ['assets/house-1.jpg', 'assets/house-2.jpg', 'assets/house-3.jpg', 'assets/house-4.jpg'];
const ASSET_LIST = [...HERO_IMGS, ...JOHN_IMGS, ...BG_IMGS, ...HOUSE_IMGS, ...BUILDING_ORDER.map((b) => BUILDINGS[b].npc)];

const GOAL_PRESETS = {
  easy:   { key: 'easy',   name: '쉬움', emoji: '🌱', desc: '부담 없이 입문',     wealth: 2000000,  happiness: 50, edu: 1, career: 2 },
  normal: { key: 'normal', name: '보통', emoji: '🔥', desc: '표준 인생 레이스',   wealth: 5000000,  happiness: 65, edu: 3, career: 8 },
  hard:   { key: 'hard',   name: '하드', emoji: '💎', desc: '박사·CEO·한강뷰',    wealth: 15000000, happiness: 90, edu: 5, career: 16 },
};
const GOAL_LIMITS = {
  wealth: { min: 1000000, max: 50000000, step: 500000 },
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
  { level: 0, name: '낡은 트레이닝복', emoji: '🧦', happy: 0, cost: 0, img: 'assets/hero-casual.jpg', desc: '집에서 입던 옷. 면접에 가면… 아찔.' },
  { level: 1, name: '편한복 데일리룩', emoji: '👕', happy: 6, cost: 60000, img: 'assets/hero-casual.jpg', desc: '흰 티 + 그레이 재킷 + 데님. 알바 첫 출근룩!' },
  { level: 2, name: '캐주얼 OOTD', emoji: '🧥', happy: 10, cost: 150000, img: 'assets/hero-street.jpg', desc: '2027 서울 스트릿 무드. IT 회사 입구 통과!' },
  { level: 3, name: '비즈니스 정장', emoji: '👔', happy: 16, cost: 450000, img: 'assets/hero-suit.jpg', desc: '프로덕트 리드의 품격, 네이비 수트.' },
  { level: 4, name: '임원룩 테일러드 수트', emoji: '🕴️', happy: 28, cost: 1500000, img: 'assets/hero-ceo.jpg', desc: '회의실 문을 열면 모두가 일어난다.' },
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

const ASSETS = [
  { id: 'sp500', emoji: '📈', name: 'S&P500 ETF', price0: 100000, drift: 0.016, vol: 0.045, dividend: 0, desc: '미국 500대 기업에 한 번에 — 변동성 낮음' },
  { id: 'usa', emoji: '🚀', name: '미국 빅테크 주식', price0: 185000, drift: 0.022, vol: 0.085, dividend: 0, desc: 'AI·빅테크 집중 — 변동성 큼, 기대 수익도 큼' },
  { id: 'dividend', emoji: '💵', name: '고배당·리츠', price0: 52000, drift: 0.008, vol: 0.02, dividend: 0.005, desc: '매주 배당 0.5% — 든든한 현금흐름' },
];

const SIDE_PROJECTS = [
  { id: 'blog', emoji: '✍️', name: '블로그·뉴스레터 수익화', reqEdu: 0, effort: [4, 8, 12], income: [30000, 90000, 250000], desc: '경험을 글로 쓰면 광고·제휴 수익이 매주 들어온다.' },
  { id: 'tube', emoji: '🎬', name: '유튜브·숏폼 채널', reqEdu: 0, effort: [6, 10, 14], income: [25000, 80000, 220000], desc: '짧은 영상 한 편이 브랜드가 되는 시대.' },
  { id: 'app', emoji: '📱', name: 'AI 앱·마이크로 SaaS', reqEdu: 1, effort: [8, 12, 16], income: [60000, 200000, 550000], desc: 'AI를 얹은 작은 앱 하나로 매주 구독 수익을. (부트캠프 수료 필요)' },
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
  { id: 'walk', emoji: '🚶', name: '공원 한 바퀴 산책', hours: 1, cost: 0, relax: 8, desc: '10분만 걸어도 기분이 풀린다.' },
  { id: 'nightwalk', emoji: '🌙', name: '야간 산책', hours: 1, cost: 0, relax: 6, desc: '한강 바람 맞으며 생각 정리.' },
  { id: 'coffee', emoji: '☕', name: '카페에서 커피 한 잔', hours: 2, cost: 6000, relax: 12, desc: '카페 구독 패스 보유 시 무료!' },
  { id: 'run', emoji: '🏃', name: '한강 러닝', hours: 2, cost: 0, relax: 16, reqGym: true, desc: '러닝 크루·헬스 멤버십 보유 시 가능. 컨디션 +4.' },
  { id: 'runcrew', emoji: '👟', name: '러닝 크루 합류', hours: 2, cost: 0, relax: 14, reqGym: true, desc: '함께 뛰면 더 멀리 간다. 컨디션 +5.' },
  { id: 'picnic', emoji: '🧺', name: '피크닉·힐링 타임', hours: 4, cost: 15000, relax: 24, desc: '돗자리 펴고 아무것도 안 하기.' },
  { id: 'spa', emoji: '💆', name: '힐링 스파', hours: 4, cost: 90000, relax: 30, desc: '온몸이 녹는다. 행운 버프 +5.' },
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
    a: { label: '보증금 늘려 전세 계약', sub: '성공 시 주거 +1 & 지원금, 실패 시 보증금 위험', prob: 0.55, req: (s) => s.cash >= 2000000 && s.housing < 5, reqTxt: '현금 200만 원 & 이사 여유 필요',
      win: (s) => { s.cash += 2000000; s.wkEarned += 2000000; s.housing = Math.min(5, s.housing + 1); return '안전한 매물 확인! 지원금 +₩2,000,000 & 주거 한 단계 상승!'; },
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
  ai:      { id: 'ai',      emoji: '🧠', tag: 'AI ARCHITECT · TECH LEADER COURSE', title: 'AI 아키텍트 · 테크 리더', bg: 'assets/bg-company.jpg', hero: 'assets/hero-ceo.jpg', john: 'assets/john-suit.jpg',
             story: '데이터와 모델, 그리고 사람을 이해하는 기술 리더. 당신이 설계한 AI가 회사의 다음 10년을 바꿨다.',
             cardTitle: '🏆 AI 아키텍트 대상', cardText: '초거대 AI 플랫폼 설계 · 글로벌 컨퍼런스 기조연설 · AI 특허 12건' },
  ceo:     { id: 'ceo',     emoji: '👑', tag: 'FOUNDER · CEO COURSE', title: '스타트업 창업가 · 대표이사', bg: 'assets/bg-bank.jpg', hero: 'assets/hero-ceo.jpg', john: 'assets/john-suit.jpg',
             story: '아이디어 하나로 회사를 세우고, 사람을 모으고, 시장을 만들었다. 이제 모두가 당신의 이야기를 한다.',
             cardTitle: '🦄 유니콘 창업가 상', cardText: '기업가치 1조 돌파 · 직원 320명 · 해외 5개 법인 설립' },
  wealth:  { id: 'wealth',  emoji: '💎', tag: 'WEALTH · INVESTOR COURSE', title: '자산가 · 투자 달인', bg: 'assets/house-4.jpg', hero: 'assets/hero-ceo.jpg', john: 'assets/john-suit.jpg',
             story: '복리의 마법을 누구보다 일찍 이해했다. 한강뷰 창가에서 오늘의 포트폴리오를 바라본다.',
             cardTitle: '💎 한강뷰 자산가 상', cardText: '복리 수익률 연 34% · 한강뷰 펜트하우스 · 배당금으로 은퇴 준비 완료' },
  creator: { id: 'creator', emoji: '🎬', tag: 'CREATOR · INFLUENCER COURSE', title: '크리에이터 · 인플루언서', bg: 'assets/bg-park.jpg', hero: 'assets/hero-street.jpg', john: 'john-street.jpg',
             story: '일상의 순간을 콘텐츠로 만들었다. 구독자 100만이 당신의 다음 여행을 기다린다.',
             cardTitle: '🎥 밀리언 크리에이터 상', cardText: '구독자 128만 · 브랜드 콜라보 40건 · 자체 굿즈 완판' },
  scholar: { id: 'scholar', emoji: '🎓', tag: 'SCHOLAR · PHD COURSE', title: '학자 · AI 박사', bg: 'assets/bg-school.jpg', hero: 'assets/hero-suit.jpg', john: 'assets/john-suit.jpg',
             story: '끝없는 질문과 연구. 당신의 논문은 다음 세대가 AI를 이해하는 언어가 됐다.',
             cardTitle: '🎓 우수 AI 박사 학위', cardText: 'SCI 논문 18편 · 국제학회 최우수논문상 · 대학원 특임교수' },
  happy:   { id: 'happy',   emoji: '🌿', tag: 'LIFE DESIGNER COURSE', title: '행복한 라이프 디자이너', bg: 'assets/house-3.jpg', hero: 'assets/hero-casual.jpg', john: 'assets/john-casual.jpg',
             story: '돈과 성공 너머, 매일 아침이 기다려지는 삶을 설계했다. 이게 진짜 승리다.',
             cardTitle: '🌿 행복 지수 만렙 상', cardText: '행복도 100 · 가족과 6개국 여행 · 취미 6개 · 워라밸 밸런스 마스터' },
};

const CHARACTERS = {
  miki:   { id: 'miki',   name: '미키', en: 'MIKI',   role: '쿨한 올라운더',        theme: 'tone-sky',    img: 'assets/hero-casual.jpg',        tag: '스카이블루 · 올라운더', desc: '어디서든 통하는 쿨한 기본기 — 부·행복·학력·커리어 밸런스의 정석' },
  sujin:  { id: 'sujin',  name: '수진', en: 'SUJIN',  role: '시크 글램 커리어 러너', theme: 'tone-gold',   img: 'assets/char-sujin-casual.jpg',  tag: '블랙 · 시크 글램', desc: '블랙 수트 한 벌로 판을 뒤집는다 — 시크한 카리스마로 커리어를 치고 나가는 승부사' },
  gihong: { id: 'gihong', name: '기홍', en: 'GIHONG', role: '든든한 전략가',        theme: 'tone-lav',    img: 'assets/char-gihong-casual.jpg', tag: '라벤더 · 전략가', desc: '계획대로 이룬다 — 학력·투자·ETF를 탄탄하게 쌓는 전략가' },
  jimin:  { id: 'jimin',  name: '지민', en: 'JIMIN',  role: '우아한 프로페셔널 크리에이터', theme: 'tone-mint',   img: 'assets/char-jimin-casual.jpg',  tag: '아이보리 · 우아한 정중', desc: '단정한 트위드 한 벌, 말투는 정중하게 실력은 확실하게 — 감각과 품격의 크리에이터' },
};
const CHAR_IDS = ['miki', 'sujin', 'gihong', 'jimin'];

// 옥상 라디오 · 각 행은 직업, 특기, 사연, 첫 대사, 갈등, 두 선택, 후기
const castNotes = {
 miki:['골목 여행 작가','공원 휴식 +2','늘 떠나던 내가 이 골목의 마지막 가이드가 됐다.','“서울에서 제일 싼 야경이요? 우리 집 옥상. 입장료는 의자 하나.”','여행사에서 골목 투어를 사겠단다. 단, 단골 백반집은 빼고 제휴 식당을 넣으란다.','백반집 사장님을 해설사로 모신다','제휴 코스로 첫 계약을 따낸다','내 여행 지도 첫 장에는 아직도 된장찌개 자국이 있다.'],
 sujin:['새내기 광고 기획자','근무 수입 +8%','내 이름이 빠진 기획서가 또 상을 탔다.','“첫 방송부터 협찬 따 왔어. 엄마가 귤 한 박스 보내신대.”','팀장이 방송 아이디어를 회사에 넘기면 인센티브를 주겠단다. 내 이름은 이번에도 작은 글씨다.','우리 넷의 이름으로 직접 제안한다','회사 제작비로 더 큰 무대를 잡는다','이제 나는 기획서 첫 줄에 만든 사람들의 이름부터 쓴다.'],
 gihong:['야간 대학생','등록금 10% 할인','계획표엔 늘 빈칸이 없다. 친구 만날 시간도.','“청취율 목표는 400%야. 어제 한 명 들었으니 오늘 네 명.”','시험 전날, 동네 수리점에서 송신기를 고칠 수 있다고 연락이 왔다. 함께 배우려면 오늘 밤뿐이다.','공구함을 들고 막차를 탄다','공부한 노트를 팔아 수리비를 번다','내 달력엔 매주 금요일 밤, 누구도 예약할 수 없는 두 시간이 있다.'],
 jimin:['독립 영상 감독','매주 휴식 +3','남의 얼굴은 잘 찍는데 내 목소리는 늘 편집했다.','“녹음 중이야. 방금 라면 먹는 소리, 오프닝으로 쓸게.”','첫 유료 촬영이 생겼다. 하필 옥상에 모여 서로의 비밀을 녹음하기로 한 밤이다.','카메라를 내려놓고 내 이야기를 한다','촬영을 마치고 새벽에 혼자 녹음한다','내 첫 영화의 엔딩 크레딧엔 네 사람의 웃음소리가 흐른다.']
};
for (const [id,[role,tag,desc]] of Object.entries(castNotes)) Object.assign(CHARACTERS[id],{role,tag,desc});
const airWeeks=[1,2,4,6,8];
function radioEnd(s){
 const r=s.radio;
 if(!r?.picks.length)return '';
 return (r.last || '미완의 테이프')+' · '+(r.last?castNotes[s.charId][7]:'녹음은 중간에 멈췄다. 그래도 첫 방송을 듣던 그 밤은 남았다.');
}
function radioScene(){
 const s=state;
 if(!s || s.demo || s.ended)return false;
 const r=s.radio??={picks:[],bond:0}, i=r.picks.length;
 if(i>=5||s.week<airWeeks[i])return false;
 const c=castNotes[s.charId], name=CHARACTERS[s.charId].name;
 const friend=s.rival?'존':'옆집 선우';
 const close=r.bond>=3;
 const [title,line,a,b,hours,money]=[
 ['재생 버튼을 누르자','이사 첫날, 반지하 창틀에서 테이프가 나왔다. “8주 뒤 이 건물은 사라집니다. 그전에 옥상 라디오를 한 번만 더 켜 주세요.” '+c[3],'친구 셋을 불러 첫 방송을 켠다','중고 장터에서 여분의 장비를 판다',3,30000],
 ['첫 번째 신청곡',(r.picks[0]===0?'네 목소리가 뒤엉켰던 첫 방송.':'남은 마이크 하나로 시작한 첫 방송.')+' 첫 사연은 야간 버스 기사님이다. “막차 끝나는 새벽 두 시까지 방송해 줄 수 있어요?”','막차가 도착할 때까지 생방송한다','광고를 붙인 예약 방송을 보낸다',4,40000],
 [name+'의 금요일',c[4],c[5],c[6],5,60000],
 ['B면에 남은 목소리',friend+'이 낡은 테이프를 뒤집었다. “저게 우리 아버지 목소리야. 그땐 밤마다 아버지 얼굴 대신 라디오를 들었어.” '+(r.picks[1]===0?'막차 기사님도 옥상으로 올라온다.':'창밖으로 막차가 지나간다.'),'둘이 앉아 아버지의 방송을 복원한다','의뢰받은 광고를 녹음해 이사비를 번다',4,50000],
 ['마지막 주파수',close?'철거 전날 밤, 계단에 의자가 하나씩 놓인다. 동네 사람들이 다음 방송 장소를 구해 왔다. “우리 가게 옥상은 어때요?”':'철거 전날 밤, 빈 옥상에 마지막 전구가 켜진다. 휴대폰에 음성 메시지 한 통이 와 있다. “다음 주에도 들을 수 있죠?”',close?'동네를 돌며 매주 방송한다':'작은 방에서 1인 방송을 시작한다','마지막 녹음을 다큐멘터리로 판다',3,80000]
 ][i];
 const dialog=document.createElement('dialog');dialog.className='air';dialog.setAttribute('aria-labelledby','airTitle');
 dialog.oncancel=e=>e.preventDefault();
 dialog.innerHTML=`<header><img src="${outfitImg(s)}" alt=""><div>ON AIR　/　0${i+1} — 05<strong>${name} · ${c[0]}</strong></div><b>유대 ${r.bond}</b></header><section><h2 id="airTitle">${title}</h2><p>${line}</p><button ${s.hoursLeft<hours?'disabled':''}>${a}<small>시간 −${hours}h　${i===4?"":"유대 +1　"}휴식 +4</small></button><button>${b}<small>현금 +₩${fmt(money)}</small></button></section>`;
 document.body.append(dialog);dialog.showModal();
 dialog.querySelectorAll('button').forEach((el,k)=>el.onclick=()=>{
   if(r.picks.length!==i)return;
   r.picks.push(k);
   if(k)earn(money);else{spendTime(hours);if(i<4)r.bond++;s.relax=Math.min(RELAX_CAP,s.relax+4)}
   if(i===4)r.last=k?(close?'우리 넷의 시사회':'서울 독립영화제 초청작'):(close?'이동식 옥상 라디오':'한 평짜리 방송국');
   const reply=i===4?radioEnd(s):[
    ['네 사람이 동시에 “안녕하세요”를 외쳤다. 첫 방송부터 마이크가 찢어졌다.','구매자가 돌아가며 물었다. “그래서 몇 시에 틀면 돼요?”'],
    ['새벽 두 시, 버스가 옥상 아래서 비상등을 두 번 깜빡였다.','아침에 도착한 문자 한 통. “광고 멘트까지 다 외웠어요.”'],
    ['단체 대화방에 사진이 올라왔다. 오늘은 나도 사진 안에 있다.','통장에 돈이 찍혔다. 늦게 돌아온 내 몫의 김밥이 냉장고에 있었다.'],
    [friend+'이 처음으로 내 앞에서 울었다. 녹음 버튼은 미리 꺼 두었다.','녹음을 마치고 보니 테이프에 쪽지가 붙어 있었다. “다음에는 같이 듣자.”']
   ][i][k];
   film('📻',title,(k?b:a)+' · '+reply);save();updateAll();updateBoard();sfx('ok');
   dialog.querySelector('section').innerHTML=`<h2>${i===4?'방송을 마칩니다':'녹음 완료'}</h2><p>${reply}</p><button>서울로 돌아가기<small>${i===4?'이제 네 가지 인생 목표를 완성하세요':'다음 방송은 '+airWeeks[i+1]+'주차 · 유대 '+r.bond+' (3 이상이면 마지막 밤이 달라져요)'}</small></button>`;
   const done=dialog.querySelector('button');done.onclick=()=>{dialog.close();dialog.remove()};done.focus();
 });
 return true;
}

/* ---------- STATE ---------- */
let state = null;
let ui = { building: 'burger', tab: 0 };
let titleState = { step: 'menu', rival: true, charId: 'miki', preset: 'normal', goals: { wealth: 5000000, happiness: 65, edu: 3, career: 8 } };
let audioCtx = null;
let soundOn = true;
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
  return clamp(6 + s.relax + HOUSING[s.housing].happy + CLOTHING[s.clothing].happy + ownedHappyOf(s), 0, 100);
}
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
function overallPct(s) {
  const r = goalRatios(s);
  return Math.round(clamp((Math.min(1, r.wealth) + Math.min(1, r.happiness) + Math.min(1, r.edu) + Math.min(1, r.career)) / 4 * 100, 0, 100));
}
function allGoalsMet(s) {
  const r = goalRatios(s);
  return r.wealth >= 1 && r.happiness >= 1 && r.edu >= 1 && r.career >= 1;
}
function johnProgressOf(s) {
  const J = s.jones; if (!J || !J.active) return 0;
  const g = s.goals;
  const r = [clamp(J.netWorth / g.wealth, 0, 1), clamp(J.happiness / g.happiness, 0, 1), clamp(J.edu / g.edu, 0, 1), clamp(J.career / g.career, 0, 1)];
  return Math.round((r[0] + r[1] + r[2] + r[3]) / 4 * 100);
}
function outfitKeyOf(level) { return level >= 4 ? 'ceo' : level === 3 ? 'suit' : level === 2 ? 'street' : 'casual'; }
function charOutfitImg(charId, level) { const set = CHAR_OUTFITS[charId] || CHAR_OUTFITS.miki; return set[outfitKeyOf(clamp(level, 0, 4))]; }
function outfitImg(s) { return charOutfitImg(s.charId || 'miki', s.clothing); }
function johnOutfitImg(s) {
  const c = s.jones ? s.jones.clothing : 1;
  return c <= 1 ? 'assets/john-casual.jpg' : c === 2 ? 'assets/john-street.jpg' : 'assets/john-suit.jpg';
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
  if (nw >= 12000000 || s.career >= 13 || s.housing >= 5) return 5;
  if (s.housing >= 3 || nw >= 7000000 || s.career >= 10) return 4;
  if (nw >= 3000000 || s.career >= 6 || s.week >= 5) return 3;
  if (s.career >= 1 || s.week >= 3) return 2;
  return 1;
}
function newJohn(active) {
  return { active, netWorth: 620000, happiness: 18, edu: 1, career: 1, housing: 0, clothing: 1, log: [] };
}
function newState(presetKey = 'normal', charId = 'miki', rival = true, goalsOverride = null) {
  const p = GOAL_PRESETS[presetKey] || GOAL_PRESETS.normal;
  const goals = goalsOverride ? { ...goalsOverride } : { wealth: p.wealth, happiness: p.happiness, edu: p.edu, career: p.career };
  const s = {
    v: 4, week: 1, hoursLeft: WEEKS_HOURS, cash: 500000, savings: 0, loan: 0, hunger: 75, relax: 8,
    housing: 0, clothing: 0, edu: 0, eduProg: 0, career: 0, workHours: 0, cond: 0, luck: 0,
    appliances: {}, owned: {}, travelDone: {}, side: { blog: 0, tube: 0, app: 0 },
    holdings: { sp500: 0, usa: 0, dividend: 0 },
    price: { sp500: 100000, usa: 185000, dividend: 52000 },
    prevPrice: { sp500: 100000, usa: 185000, dividend: 52000 },
    flags: {}, film: [], seenEvents: [], chapter: 1, charId, preset: presetKey, rival,
    goals, jones: newJohn(rival), wkEarned: 0, wkSpent: 0, wkStartNet: 500000, rentMissed: 0, ended: false,
  };
  return s;
}
function save() { if(state?.demo)return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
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
    return s;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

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
function playPose(pose, badge, opts = {}) {
  const zone = $('heroZone'); if (!zone) return;
  zone.dataset.pose = 'idle'; void zone.offsetWidth; zone.dataset.pose = pose; _lastPose = pose;
  if (badge) { const b = $('poseBadge'); b.textContent = badge; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
  spawnParticles(opts.particles || POSE_PARTICLES[pose] || ['✨'], opts);
  if (opts.beam) beam(opts.beam);
  if (opts.confetti) confettiBurst(opts.confetti === true ? 28 : opts.confetti);
  if (opts.trail !== false) mbTrail();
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
function pay(v) { state.cash -= v; state.wkSpent += v; }
function earn(v) { state.cash += v; state.wkEarned += v; }
function spendTime(h) { state.hoursLeft = Math.max(0, state.hoursLeft - h); }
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
    if (s.workHours < PROMOTE_HOURS[s.career]) return { text: `근무 기록이 **${s.workHours}/${PROMOTE_HOURS[s.career]}시간**이에요. 4시간씩 좀 더 출근하시죠~ 월급은 거짓말 안 합니다`, mood: 'worried' };
    return { text: `서류 다 되셨어요! **${next.name}** 자리, 지금 지원하시면 바로 합격입니다 🎉`, mood: 'happy' };
  }
  if (id === 'school') {
    if (s.edu >= 5) return { text: '박사님이시군요! 이제 제가 가르칠 게 없습니다. **후배들** 좀 도와주세요 ㅎㅎ', mood: 'happy' };
    const deg = DEGREES[s.edu];
    if (s.eduProg === 0 && s.cash < tuition(s,deg)) return { text: `등록금이 먼저랍니다~ **${fmt(tuition(s,deg))}원**! 카드 결제는 안 된답니다.`, mood: 'worried' };
    if (s.eduProg > 0) return { text: `**${deg.name}** ${s.eduProg}/${deg.hours}시간 들으셨네요. 3시간씩 차근차근 들으면 금방 수료예요!`, mood: 'neutral' };
    return { text: `잠은 무덤에서 잔다고 했습니다! 오늘 **3시간**이면 AI 시대가 열립니다. **${deg.name}**부터 시작하죠!`, mood: 'happy' };
  }
  if (id === 'shop') {
    if (s.clothing >= 4) return { text: '임원룩 핏 미쳤어요! 대표님 냄새가 솔솔~ ✨ 오늘은 **명품 시계** 어때요?', mood: 'happy' };
    return { text: '신상 입고됐어요~ 옷은 **면접 복장**, 가전·자동차·여행은 **행복도**가 쑥쑥 올라갑니다!', mood: 'happy' };
  }
  if (id === 'realty') {
    if (s.housing >= 5) return { text: '한강뷰 펜트하우스! 여기 사시는 분들은 다들 성공하시더라고요~ 다음 목표는 **남산뷰**인가요? ㅋㅋ', mood: 'happy' };
    if (s.rentMissed > 0) return { text: `월세가 **${s.rentMissed}주 연체**됐네요… 3주 연체하면 반지하로 쫓겨납니다!`, mood: 'strict' };
    return { text: `로또 맞으셨죠? **한강뷰는 야경 값이 반**입니다, 고객님~ 지금 **${HOUSING[s.housing].name}**에서 어느 집이든 바로 이사 가능해요!`, mood: 'neutral' };
  }
  if (id === 'bank') {
    if (s.loan > 0) return { text: `대출 잔액 **${fmt(s.loan)}원**, 주 4% 이자가 붙고 있습니다. 상환하실 의향 있으신가요?`, mood: 'worried' };
    if (holdingsValueOf(s) > 0) return { text: 'ETF 잘 운용하고 계시군요. 배당주는 매주 **0.5% 현금**이 들어옵니다. 드립니다.', mood: 'happy' };
    if (s.cash < 50000 && (s.savings || 0) < 50000) return { text: '정말 죄송합니다만~ **잔고가 부족**하셔서… (원작의 그 대사)', mood: 'worried' };
    return { text: '예적금 **주 2.5%**, ETF는 매주 시세가 움직입니다. 분산 투자가 정답이죠.', mood: 'neutral' };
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
function parseDlgSegs(text) {
  const src = String(text == null ? '' : text), segs = []; let gold = false, buf = '';
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '*' && src[i + 1] === '*') { if (buf) { segs.push({ t: buf, g: gold }); buf = ''; } gold = !gold; i++; continue; }
    buf += src[i];
  }
  if (buf) segs.push({ t: buf, g: gold });
  return segs;
}
function renderDlg(el, segs, count) {
  let out = '', left = count;
  for (const sg of segs) {
    if (left <= 0) break;
    const part = sg.t.slice(0, left); left -= part.length;
    out += sg.g ? `<span class="dlg-hl">${esc(part)}</span>` : esc(part);
  }
  el.innerHTML = out;
}
function finishTypewriter() {
  if (_tw.timer) { clearInterval(_tw.timer); _tw.timer = null; }
  const el = $('dlgText'); if (el) renderDlg(el, _tw.segs && _tw.segs.length ? _tw.segs : parseDlgSegs(_tw.full), (_tw.full || '').length);
  _tw.done = true;
  const cd = $('centerDialogue'); if (cd) { cd.classList.remove('typing'); cd.classList.add('done'); }
  const f = $('npcFrame'); if (f) f.classList.remove('speaking');
}
function typeDialogue(text, opts = {}) {
  const el = $('dlgText'); if (!el) return;
  if (_tw.timer) { clearInterval(_tw.timer); _tw.timer = null; }
  _tw.segs = parseDlgSegs(text);
  _tw.full = _tw.segs.map((sg) => sg.t).join('');
  _tw.done = false;
  el.innerHTML = '';
  const cd = $('centerDialogue');
  if (cd) { cd.classList.remove('done'); cd.classList.add('typing'); }
  const f = $('npcFrame'); if (f) f.classList.add('speaking');
  if (!_tw.full.length) { finishTypewriter(); return; }
  const speed = opts.speed || _tw.speed;
  let i = 0;
  _tw.timer = setInterval(() => {
    i = Math.min(_tw.full.length, i + 1);
    renderDlg(el, _tw.segs, i);
    if (i >= _tw.full.length) finishTypewriter();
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
  d.innerHTML = `<button class="dock-btn board-btn" id="btnBoard" type="button" title="서울 라이프 보드판으로 돌아가기"><em>🗺</em><span>보드판</span></button>` +
    BUILDING_ORDER.map((id) => { const b = BUILDINGS[id]; return `<button class="dock-btn" type="button" data-b="${id}" title="${b.name}"><em>${b.emoji}</em><span>${b.short}</span></button>`; }).join('');
  $('btnBoard').addEventListener('click', () => { sfx('click'); showBoard(); });
  d.querySelectorAll('.dock-btn[data-b]').forEach((btn) => btn.addEventListener('click', () => { sfx('click'); enterBuilding(btn.dataset.b); }));
}
function enterBuilding(id, opts = {}) {
  if (!BUILDINGS[id]) return; const changed = ui.building !== id;
  hideBoard();
  clearDialogueHold();
  ui.building = id; ui.tab = 0;
  renderStage(changed); renderDeck(); updateHUD();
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
    board.insertBefore(el, center);
  });
  board.dataset.built = '1';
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
  if (s.housing < 2) out.push('realty');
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
// Side B. All actions share the base game's clock, cash and film.
const studios={miki:'골목 투어',sujin:'동네 광고사',gihong:'야간 공부방',jimin:'한 컷 사진관'};
const invites={
 miki:['종점까지 버스 타 볼래?','내릴 곳을 정하지 않은 여행은 처음이었다.'],
 sujin:['이번 금요일은 회의 말고 영화 어때?','엔딩 크레딧이 끝날 때까지 나란히 앉아 있었다.'],
 gihong:['오늘은 도서관 옥상에서 별 보자.','별자리는 틀렸지만 웃는 타이밍은 꼭 맞았다.'],
 jimin:['오늘은 내가 너를 찍어 줄게.','셔터가 울리기 직전, 둘 다 웃음이 터졌다.']
};
function lifeOf(s){
 return s.life??={who:'',stage:0,dates:0,met:0,crew:0,meet:0,shop:0,served:0,miss:0,closed:0,net:0,job:'',old:0,hours:0,letters:0};
}
function weeklyShop(s){
 const l=lifeOf(s);
 if(!l.shop)return null;
 const active=l.served===s.week, due=30000*l.shop;
 const sales=active?(90000*l.shop+10000*Math.min(l.crew,3)):0;
 const paid=Math.min(s.cash+sales,due), profit=sales-paid;
 s.cash+=profit;l.net+=profit;l.miss=active?0:l.miss+1;
 const shut=l.miss>=2||paid<due;
 if(shut){l.shop=0;l.closed++;film('🔑','마지막 영업일','불을 끄고 열쇠를 돌려줬다. 다음에는 단골들이 개업을 도와주기로 했다.')}
 return {sales,paid,profit,shut};
}
function lifeEnding(s){
 const l=lifeOf(s),n=CHARACTERS[l.who]?.name, a=[],pair=n+(n==='미키'?'와':'과');
 if(l.stage===3)a.push(pair+' 함께 쓰는 현관 비밀번호는 첫 방송 날짜다.');
 else if(l.stage===2)a.push(pair+'의 다음 약속은 방송이 없는 금요일이다.');
 else if(l.crew>=2)a.push('친구들이 모이는 식탁엔 늘 내 자리가 있다.');
 else if(l.who)a.push(pair+' 가끔 옥상에서 안부를 나눈다.');
 if(l.shop)a.push((l.closed?'다시 문을 연 ':'')+studios[s.charId]+'에 오늘도 예약이 들어왔다.');
 else if(l.closed)a.push('접어 둔 간판 뒷면에 새 가게 이름을 적었다.');
 if(l.job==='back')a.push('두 번째 사원증 옆에 첫 면접 때 받은 응원 쪽지를 넣었다.');
 if(l.job==='lost')a.push('내일은 새 이력서를 들고 집을 나선다.');
 return a.join(' ');
}
function crossroads(){
 const s=state,l=lifeOf(s);
 if(s.demo||s.ended||s.week<5||!s.career||l.job)return false;
 const d=document.createElement('dialog');d.className='air';d.setAttribute('aria-label','근무지 폐쇄');
 d.innerHTML=`<header>인사팀에서 온 메시지 · ${s.week}주차</header><section><h2>출입증이 멈춘 아침</h2><p>“다음 달부터 이 지점이 문을 닫습니다.” 동료가 종이컵 두 개를 들고 다가왔다. “다른 지점으로 같이 갈래?”</p><button>새 지점으로 옮긴다<small>직급과 경력 유지 · 인수인계 6시간 (부족하면 남은 시간만 사용)</small></button><button>계약 종료를 받아들인다<small>실직 · 위로금 12만 원 · 내 생활에서 경력 복구 가능</small></button></section>`;
 d.oncancel=e=>e.preventDefault();document.body.append(d);d.showModal();
 d.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  if(i){l.old=s.career;l.hours=s.workHours;l.job='lost';s.career=0;s.workHours=0;earn(120000);film('📦','퇴근길의 종이 상자','위로금 12만 원을 받았다. 내 생활 → 재기에서 면접을 준비할 수 있다.')}
  else{l.job='move';spendTime(6);film('🚇','낯선 출근길','새 지점 첫날, 동료가 커피 두 잔을 들고 기다렸다.')}
  d.close();d.remove();updateBoard();afterAction();
 });
 return true;
}
function openLife(tab=0){
 const s=state;if(!s||s.demo||s.ended||_settling||document.querySelector('dialog[open]'))return;
 const l=lifeOf(s),d=document.createElement('dialog');d.className='life';d.setAttribute('aria-label','내 생활');
 document.body.append(d);d.onclose=()=>d.remove();
 function draw(msg=''){
 const w=s.week,n=CHARACTERS[l.who]?.name, shop=studios[s.charId], tasks=[];
 const act=(label,detail,h,c,run,lock='')=>{
  const id=tasks.push({h,c,run,label})-1;
  const reason=lock||(s.hoursLeft<h?'시간 부족':s.cash<c?'현금 부족':'');
  return `<button class="todo" data-run="${id}" ${reason?'disabled':''}><strong>${label}</strong><span>${h}h${c?' · '+won(c):''}</span><small>${reason||detail}</small></button>`;
 };
 const rest=v=>s.relax=Math.min(RELAX_CAP,s.relax+v);
 let body='',head='',text='';
 if(tab===0){
 head=n?n+' · '+['이웃','친구','연인','배우자'][l.stage]:'옥상에서 만난 사람들';
 text=n?(l.met===w?'오늘의 사진을 단체 대화방에 올렸다. 다음 약속은 다음 주에.':l.stage===3?'“오늘 저녁은 내가 할게. 설거지는 가위바위보?”':invites[l.who][0]):'옥상에서 내려오자 메시지가 세 통 도착했다. 누구에게 답장할까?';
 if(!n)for(const id of CHAR_IDS.filter(id=>id!==s.charId)){
 const person=CHARACTERS[id];
 body+=`<button class="contact" data-person="${id}"><img src="${person.img}" alt=""><span><b>${person.name}</b> · ${person.role}<small>${invites[id][0]}</small></span>›</button>`;
 }
 else{
 const busy=l.met===w?'이번 주 약속 완료':'';
 body+=act(l.stage===3?'둘만의 저녁':l.stage===2?'데이트하기':'함께 산책하기','주 1회 · 휴식 +6 · 함께한 날 '+l.dates+'회',3,l.stage>=2?15000:0,()=>{l.dates++;l.met=w;l.stage=Math.max(1,l.stage);rest(6);return l.stage===3?'설거지 내기에 졌지만, 내일 아침 도시락은 두 개가 됐다.':invites[l.who][1]},busy);
 if(l.stage===1)body+=act('마음을 전하기','“나도 친구 이상으로 생각하고 있었어.”',2,0,()=>{l.stage=2;l.met=w;l.dates=0;return '“우리 첫 데이트는 내가 정해도 돼?” 오늘부터 연인이다.'},l.dates<2?'산책 2회 필요':busy);
 if(l.stage===2)body+=act('작은 결혼식 열기','둘이 함께 결정한 옥상 결혼식 · 휴식 +12',6,150000,()=>{l.stage=3;l.met=w;rest(12);return '마이크를 켜자 막차 기사님의 축하 메시지가 흘러나왔다. “두 분, 종점까지 함께 가세요.”'},l.dates<2?'데이트 2회 필요':busy);
 if(l.stage<3)body+=act(l.stage===2?'이별하고 친구로 남기':'다른 친구에게 연락하기','현재 만남 진도 초기화 · 친구 모임 유지',1,0,()=>{l.stage=0;l.who='';l.dates=0;return '서로의 다음 이야기를 응원하기로 했다.'});
 }
 body+=act('친구들과 야식 모임 · '+l.crew+'/3','휴식 +4 · 단골 수입과 재취업에 도움',2,10000,()=>{l.meet=w;l.crew=Math.min(3,l.crew+1);rest(4);return '“네가 가게 차리면 내가 첫 손님이다.” 빈 피자 상자에 친구들이 사인했다.'},l.meet===w?'이번 주 모임 완료':'');
 }else if(tab===1){
 head=shop+(l.shop?' · '+l.shop+'호점 운영':'');
 text=l.shop?'주 고정비 '+won(30000*l.shop)+' · 미영업 '+l.miss+'/2주. 두 주 연속 쉬거나 고정비를 못 내면 폐업합니다.':l.closed?'“간판은 내가 맡아 뒀어.” 친구들이 재개업 비용을 보태 준다.':'비어 있는 1층에 임대 안내문이 붙었다. 주마다 한 번 영업해야 매출이 생긴다. 개업한 주부터 고정비 3만 원.';
 if(!l.shop)body=act(l.closed?'다시 문 열기':'첫 가게 계약하기','개업 후 별도로 4시간 영업 필요',5,l.closed?50000:120000,()=>{l.shop=1;l.miss=0;return '문 앞에 화분 하나가 도착했다. 리본에는 “월세보다 많이 벌어라!”'});
 else{
 body+=act('이번 주 예약 받기','정산 시 매출 '+won(90000*l.shop+10000*l.crew)+' · 고정비 별도',4,0,()=>{l.served=w;return '마지막 예약까지 받았다. 매출은 주간 정산 때 들어온다.'},l.served===w?'영업 완료 · 주간 정산 대기':'');
 if(l.shop===1)body+=act('2호점 열기','기본 매출 18만 원 · 주 고정비 6만 원',6,200000,()=>{l.shop=2;return '같은 간판 두 개를 나란히 찍어 친구들에게 보냈다.'},l.served===w?'다음 주 영업 전에 확장 가능':'');
 }
 body+='<footer>누적 영업손익 '+won(l.net)+' · 개업비 별도</footer>';
 }else{
 head=l.job==='lost'?'다시 쓰는 이력서':s.career?JOBS[s.career].name:'첫 출근을 기다리며';
 text=l.job==='lost'?'이전 직무는 '+JOBS[l.old].name+'. 준비도 2점을 모으면 경력과 근무 시간을 인정받는다.':l.job==='back'?'책상 위에 새 명함이 놓였다. 이번엔 신입 동료에게 먼저 말을 걸었다.':l.job==='move'?'달라진 건 지하철 노선뿐. 새 지점에서도 경력이 이어진다.':'회사·취업센터에서 지원할 수 있어요. 5주차부터 재직 중이면 근무지 폐쇄 소식이 한 번 찾아옵니다.';
 if(l.job==='lost'){
 const ref=l.crew>=2||l.stage>=2;
 body+=act('모의 면접 · '+l.letters+'/2','준비도 +1',3,0,()=>{l.letters++;return '실패한 프로젝트 이야기를 끝까지 해냈다. 이번에는 목소리가 떨리지 않았다.'},l.letters>=2?'준비 완료':'');
 body+=act('경력직 면접 보기','이전 직급과 누적 근무 시간 복구',3,0,()=>{s.career=Math.max(s.career,l.old);s.workHours=l.hours;l.job='back';rest(5);return '“다음 주부터 가능하시죠?” 전화를 끊고 한참 웃었다.'},l.letters+(ref?1:0)<2?'준비도 2점 필요':'');
 body+='<footer>'+(ref?'지인 추천 +1점 적용':'친구 모임 2회 또는 연인 추천으로 +1점')+'</footer>';
 }else body+=act('취업센터로 이동','지원 조건과 근무 메뉴 보기',0,0,()=>{d.close();enterBuilding('company');return null});
 }
 d.innerHTML=`<header><div>W${w}　·　${s.hoursLeft}h　·　${won(s.cash)}</div><button aria-label="닫기">×</button></header><nav>${['만남','창업','재기'].map((x,i)=>`<button aria-pressed="${tab===i}">${x}</button>`).join('')}</nav><article><h2>${head}</h2><p>${text}</p>${msg?`<aside role="status">${msg}</aside>`:''}${body}</article>`;
 d.querySelector('header button').onclick=()=>d.close();
 d.querySelectorAll('nav button').forEach((btn,i)=>btn.onclick=()=>{tab=i;draw()});
 d.querySelectorAll('[data-person]').forEach(btn=>btn.onclick=()=>{l.who=btn.dataset.person;save();draw()});
 d.querySelectorAll('[data-run]').forEach(btn=>btn.onclick=()=>{
 const t=tasks[btn.dataset.run];if(btn.disabled||!btn.isConnected||!actGuard(t.h,t.c))return;
 spendTime(t.h);pay(t.c);const line=t.run();if(line===null)return;
 film(['💌','🔑','💼'][tab],t.label,line);updateBoard();afterAction();sfx('ok');
 if(!s.hoursLeft||allGoalsMet(s)){d.close();return}
 draw(line);
 });
 d.scrollTop=0;
 }
 draw();d.showModal();
}

function updateBoard() {
  if (!state) return;
  buildBoard();
  const s = state;
  let phone=$('myLife');
  if(!phone){phone=document.createElement('button');phone.id='myLife';$('board').append(phone)}
  const life=lifeOf(s);
  phone.hidden=!!s.demo;
  phone.onclick=()=>openLife(life.job==='lost'?2:life.shop&&life.served!==s.week?1:0);
  phone.innerHTML=`<small>SIDE B</small><b>내 생활 ›</b><span>${life.job==='lost'?'면접 준비':life.shop&&life.served!==s.week?'영업 필요':'만남 · 창업 · 재기'}</span>`;
  let tape=$('radioLog');
  if(!tape){tape=document.createElement('button');tape.id='radioLog';tape.onclick=openFilm;$('board').append(tape)}
  const n=s.radio?.picks.length||0;
  tape.innerHTML=`<small>● ON AIR　${n}/5</small><b>${s.radio?.last||('다음 방송 '+airWeeks[n]+'주차')}</b><span>유대 ${s.radio?.bond||0} · 기록 보기 ›</span>`;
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
  $('hubHeroTag').textContent = `${ch.name} · ${s.radio?.last || ('📻 '+(s.radio?.picks.length||0)+'/5 · 유대 '+(s.radio?.bond||0))}`;
  const meta = [`<span class="hub-chip">⏱ <b>${s.hoursLeft}h</b> / 60h</span>`, `<span class="hub-chip">🎯 <b>${overallPct(s)}%</b></span>`];
  if (s.rival) meta.push(`<span class="hub-chip">⚔ 존 <b>${johnProgressOf(s)}%</b></span>`);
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
}
function pickBuilding(id) {
  if (!state || _hubBusy || !BUILDINGS[id]) return;
  sfx('click');
  const tile = document.querySelector(`#board .tile[data-b="${id}"]`);
  const hero = $('hubHero'), board = $('board');
  if (tile && hero && board) {
    const tr = tile.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const dx = (tr.left + tr.width / 2) - (hr.left + hr.width / 2);
    const dy = (tr.top + tr.height * 0.6) - (hr.bottom - Math.min(70, hr.height * 0.28));
    hero.style.setProperty('--dx', Math.round(dx) + 'px');
    hero.style.setProperty('--dy', Math.round(dy) + 'px');
    hero.classList.add('dash');
    tile.classList.add('picked');
    board.classList.add('zooming');
  }
  _hubBusy = true;
  clearTimeout(_hubDelay);
  _hubDelay = setTimeout(() => {
    _hubBusy = false;
    if (hero) { hero.classList.remove('dash'); hero.style.removeProperty('--dx'); hero.style.removeProperty('--dy'); }
    if (tile) tile.classList.remove('picked');
    if (board) board.classList.remove('zooming');
    enterBuilding(id, { fromBoard: true });
  }, 620);
}

/* ==========================================================================
   DECK — 카테고리 탭 + 컴팩트 액션 카드 그리드
   ========================================================================== */
function tabsOf(bid) {
  if (bid === 'burger') return FOOD_TABS.map((t) => ({ key: t.key, label: t.key === 'all' ? `전체 ${FOODS.length}` : t.label }));
  if (bid === 'company') return [{ key: 'jobs', label: `커리어 ${JOBS.length - 1}` }, { key: 'side', label: '사이드 프로젝트 3' }];
  if (bid === 'school') return [{ key: 'deg', label: '학위 과정 5' }];
  if (bid === 'shop') return [{ key: 'all', label: '전체 33' }, { key: 'clothing', label: '패션·의상' }, { key: 'appliance', label: '가전·라이프' }, { key: 'car', label: '자동차' }, { key: 'travel', label: '해외여행' }, { key: 'hobby', label: '취미' }];
  if (bid === 'realty') return [{ key: 'house', label: '주거 6단계' }];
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
      const chips = [{ t: '₩' + fmt(f.cost), cls: 'gold' }, { t: `⏱${f.hours}h` }, { t: `🍚+${f.hunger}` }, { t: `😊+${f.relax || 0}` }];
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
        const payAmt = Math.round(j.wage * SHIFT_HOURS * (1 + s.cond / 100) * (s.charId==='sujin'?1.08:1));
        btn = s.hoursLeft < SHIFT_HOURS ? { label: '시간 부족', disabled: true, ghost: true, fn: () => {} } : { label: `출근 4h · +₩${fmt(payAmt)}`, fn: () => doWork() };
      } else if (next) {
        badge = 'NEXT'; const el = jobEligible(lvl);
        if (el.ok) btn = s.hoursLeft < 2 ? { label: '시간 부족', disabled: true, ghost: true, fn: () => {} } : { label: '지원하기 (2h)', fn: () => doApply(lvl) };
        else { cls = 'locked'; btn = { label: el.reason, disabled: true, ghost: true, fn: () => {} }; }
      } else { cls = 'locked'; btn = { label: j.level < s.career ? '완료' : '잠금', disabled: true, ghost: true, fn: () => {} }; }
      const chips = [{ t: `시급 ₩${fmt(j.wage)}`, cls: 'gold' }, { t: `4h → ₩${fmt(j.wage * 4)}` }];
      if (next) {
        chips.push({ t: EDU_LEVELS[j.reqEdu].short, cls: s.edu >= j.reqEdu ? 'ok' : 'need' });
        chips.push({ t: CLOTHING[j.reqCloth].name, cls: s.clothing >= j.reqCloth ? 'ok' : 'need' });
        if (s.career > 0) chips.push({ t: `근무 ${s.workHours}/${PROMOTE_HOURS[s.career]}h`, cls: s.workHours >= PROMOTE_HOURS[s.career] ? 'ok' : 'need' });
      }
      cards.push({ emoji: j.emoji, name: j.name, desc: j.desc, chips, btn, cls, badge });
    }
    const curTxt = s.career ? `${JOBS[s.career].name} · 시급 ₩${fmt(JOBS[s.career].wage)}` : '무직 — 편의점 알바부터 시작!';
    return { cards, count: `직업 ${JOBS.length - 1}종`, foot: `현재: ${curTxt} · 근무 ${s.workHours}h · 정산 때 급여가 아니라 출근할 때 즉시 입금!` };
  }
  if (bid === 'company' && tab === 'side') {
    const cards = SIDE_PROJECTS.map((sp) => {
      const lv = s.side[sp.id] || 0, maxed = lv >= 3, reqOk = s.edu >= sp.reqEdu;
      const effort = maxed ? 0 : sp.effort[lv];
      const chips = [{ t: `Lv.${lv}/3`, cls: lv > 0 ? 'gold' : '' }, { t: `주 수입 ₩${fmt(lv > 0 ? sp.income[lv - 1] : 0)}` }];
      if (!maxed) chips.push({ t: `다음 +₩${fmt(sp.income[lv])} · ⏱${effort}h`, cls: 'ok' });
      if (!reqOk) chips.push({ t: `${EDU_LEVELS[sp.reqEdu].short} 필요`, cls: 'need' });
      let btn;
      if (maxed) btn = { label: '완성됨', disabled: true, ghost: true, fn: () => {} };
      else if (!reqOk) btn = { label: '학력 부족', disabled: true, ghost: true, fn: () => {} };
      else btn = { label: effort > s.hoursLeft ? '시간 부족' : `작업하기 (⏱${effort}h)`, disabled: effort > s.hoursLeft, fn: () => doSide(sp.id) };
      return { emoji: sp.emoji, name: sp.name, desc: sp.desc, chips, btn, cls: lv > 0 ? 'current' : '' };
    });
    return { cards, count: '사이드 3종', foot: `이번 주 사이드 수입 ₩${fmt(sideIncomeOf(s))} — 매주 정산 때 입금!` };
  }
  if (bid === 'school') {
    const cards = DEGREES.map((d, i) => {
      const done = i < s.edu, cur = i === s.edu;
      const cost = cur && s.eduProg === 0 ? tuition(s,d) : 0;
      const chips = [{ t: `⏱${d.hours}h`, cls: 'gold' }, { t: `₩${fmt(tuition(s,d))}` }, { t: EDU_LEVELS[i + 1].short, cls: 'ok' }];
      if (cur && s.eduProg > 0) chips.push({ t: `진행 ${s.eduProg}/${d.hours}h`, cls: 'ok' });
      let btn, cls = '', badge = '';
      if (done) { cls = 'locked'; badge = '완료'; btn = { label: '수료 완료', disabled: true, ghost: true, fn: () => {} }; }
      else if (cur) { cls = 'current'; badge = '수강 중'; const noCash = cost > s.cash; const noTime = s.hoursLeft < CLASS_HOURS; btn = { label: noCash ? '현금 부족' : noTime ? '시간 부족' : `수강하기 (3h${cost ? ` · ₩${fmt(cost)}` : ''})`, disabled: noCash || noTime, fn: () => doClass() }; }
      else { cls = 'locked'; btn = { label: '이전 학위 필요', disabled: true, ghost: true, fn: () => {} }; }
      return { emoji: d.emoji, name: d.name, desc: `${d.school} — ${d.desc}`, chips, btn, cls, badge, bar: cur && s.eduProg > 0 ? s.eduProg / d.hours * 100 : null };
    });
    const now = s.edu < 5 ? ` · ${DEGREES[s.edu].name} ${s.eduProg}/${DEGREES[s.edu].hours}h` : ' · 최종 학위 완료';
    return { cards, count: `학위 ${DEGREES.length}단계`, foot: `현재 학력: ${EDU_LEVELS[s.edu].name}${now}` };
  }
  if (bid === 'shop') {
    const clothing = [];
    for (let l = 1; l < CLOTHING.length; l++) {
      const c = CLOTHING[l], owned = s.clothing >= l, cur = s.clothing === l;
      clothing.push({ emoji: c.emoji, name: c.name, desc: c.desc, chips: [{ t: `₩${fmt(c.cost)}`, cls: 'gold' }, { t: `😊+${c.happy}` }],
        btn: cur ? { label: '착용 중', disabled: true, ghost: true, fn: () => {} } : owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: c.cost > s.cash ? '현금 부족' : '구매 · 피팅룸', disabled: c.cost > s.cash, fn: () => doBuyClothing(l) },
        cls: cur ? 'current' : '', badge: cur ? '착용 중' : (l === s.clothing + 1 ? 'NEXT' : '') });
    }
    const fashion = FASHION.map((f) => {
      const owned = !!s.owned['fashion:' + f.id];
      return { emoji: f.emoji, name: f.name, desc: f.desc, chips: [{ t: `₩${fmt(f.cost)}`, cls: 'gold' }, { t: `😊+${f.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: f.cost > s.cash ? '현금 부족' : '구매하기', disabled: f.cost > s.cash, fn: () => doBuyItem('fashion', f) }, cls: owned ? 'current' : '' };
    });
    const appliance = APPLIANCES.map((a) => {
      const owned = !!s.appliances[a.id + ':app'];
      return { emoji: a.emoji, name: a.name, desc: a.desc, chips: [{ t: `₩${fmt(a.cost)}`, cls: 'gold' }, { t: `😊+${a.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: a.cost > s.cash ? '현금 부족' : '구매하기', disabled: a.cost > s.cash, fn: () => doBuyItem('appliance', a) }, cls: owned ? 'current' : '' };
    });
    const car = CARS.map((c) => {
      const owned = !!s.owned['car:' + c.id];
      return { emoji: c.emoji, name: c.name, desc: c.desc, chips: [{ t: `₩${fmt(c.cost)}`, cls: 'gold' }, { t: `😊+${c.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: c.cost > s.cash ? '현금 부족' : '구매하기', disabled: c.cost > s.cash, fn: () => doBuyItem('car', c) }, cls: owned ? 'current' : '' };
    });
    const travel = TRAVELS.map((t) => {
      const done = s.travelDone[t.id] || 0;
      const chips = [{ t: `₩${fmt(t.cost)}`, cls: 'gold' }, { t: `⏱${t.hours}h` }, { t: `😊+${t.relax}` }, { t: '📸 스페셜 컷', cls: 'ok' }];
      if (done) chips.push({ t: `${done}회 다녀옴`, cls: '' });
      return { emoji: t.emoji, name: t.name, desc: t.desc, chips,
        btn: { label: t.cost > s.cash ? '현금 부족' : t.hours > s.hoursLeft ? '시간 부족' : '예약하기', disabled: t.cost > s.cash || t.hours > s.hoursLeft, fn: () => doTravel(t) } };
    });
    const hobby = HOBBIES.map((h) => {
      const owned = !!s.appliances[h.id + ':hobby'];
      return { emoji: h.emoji, name: h.name, desc: h.desc, chips: [{ t: `₩${fmt(h.cost)}`, cls: 'gold' }, { t: `😊+${h.happy}` }],
        btn: owned ? { label: '보유 중', disabled: true, ghost: true, fn: () => {} } : { label: h.cost > s.cash ? '현금 부족' : '구매하기', disabled: h.cost > s.cash, fn: () => doBuyItem('hobby', h) }, cls: owned ? 'current' : '' };
    });
    const total = clothing.length + fashion.length + appliance.length + car.length + travel.length + hobby.length;
    const map = { all: [...clothing, ...fashion, ...appliance, ...car, ...travel, ...hobby], clothing, fashion, appliance, car, travel, hobby };
    const names = { all: '전체', clothing: '패션·의상', fashion: '패션·의상', appliance: '가전·라이프', car: '자동차', travel: '해외여행', hobby: '취미' };
    const list = map[tab] || map.all;
    return { cards: list, count: tab === 'all' ? `전체 ${total}종` : `${list.length}종`, foot: `쇼핑 ${total}종 — 의상 구매 시 실사 피팅룸 BEFORE → AFTER, 여행은 인생 필름 스페셜 컷!` };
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
      const chips = [{ t: `보증금 ₩${fmt(h.deposit)}`, cls: 'gold' }, { t: `월세 ₩${fmt(h.rent)}` }, { t: `😊+${h.happy}` }];
      let btn, cls = '', badge = '';
      if (cur) {
        cls = 'current'; badge = '거주 중';
        btn = { label: '🏠 내 집 보기', fn: () => openMyHome() };
      } else {
        if (delta > 0) chips.push({ t: `차액 ₩${fmt(delta)}`, cls: afford ? 'ok' : 'need' });
        else if (delta < 0) chips.push({ t: `환급 ₩${fmt(-delta)}`, cls: 'ok' });
        if (afford) {
          btn = { label: '이사하기 · 새 집 공개', fn: () => doMoveHouse(i) };
        } else {
          const short = h.deposit - funds;
          chips.push({ t: `₩${fmt(short)} 부족`, cls: 'need' });
          btn = { label: `보증금 ₩${fmt(short)} 부족`, disabled: true, fn: () => {}, multi: true };
          cls = 'locked';
        }
      }
      return { emoji: h.emoji, name: h.name, desc: h.desc, chips, btn, cls, badge, photo: h.img };
    });
    return { cards, count: `주거 ${HOUSING.length}단계 · 자유 이사`, foot: `현재: ${HOUSING[s.housing].name} · 보증금 ₩${fmt(curDep)}은 이사 정산에 자동 반영 · 어느 집이든 바로 이사 가능!` };
  }
  if (bid === 'bank' && tab === 'save') {
    const cards = [];
    [100000, 500000, 1000000].forEach((v) => cards.push({ emoji: '💰', name: `예금 ${fmt(v)}원`, desc: `주 2.5% 이자 — 1주 뒤 +₩${fmt(Math.round(v * SAVINGS_RATE))}`, chips: [{ t: `현금 ₩${fmt(s.cash)}`, cls: 'gold' }, { t: `예금 ₩${fmt(s.savings)}` }], btn: { label: s.cash >= v ? '예금하기' : '현금 부족', disabled: s.cash < v, fn: () => doDeposit(v) } }));
    cards.push({ emoji: '💎', name: '현금 전액 예금', desc: '가진 현금 전부를 예금으로 옮겨 이자를 받는다.', chips: [{ t: `현금 ₩${fmt(s.cash)}`, cls: 'gold' }], btn: { label: s.cash > 0 ? '전액 예금' : '현금 없음', disabled: s.cash <= 0, fn: () => doDeposit('all') } });
    [100000, 500000].forEach((v) => cards.push({ emoji: '🏧', name: `예금 ${fmt(v)}원 출금`, desc: '예금에서 현금으로 인출.', chips: [{ t: `예금 ₩${fmt(s.savings)}`, cls: 'gold' }], btn: { label: s.savings >= v ? '출금하기' : '예금 부족', disabled: s.savings < v, ghost: true, fn: () => doWithdraw(v) } }));
    cards.push({ emoji: '🏧', name: '예금 전액 출금', desc: '예금을 전부 현금으로.', chips: [{ t: `예금 ₩${fmt(s.savings)}`, cls: 'gold' }], btn: { label: s.savings > 0 ? '전액 출금' : '예금 없음', disabled: s.savings <= 0, ghost: true, fn: () => doWithdraw('all') } });
    return { cards, count: '예적금', foot: `예금 ₩${fmt(s.savings)} · 주 2.5% 이자 · 다음 정산에 +₩${fmt(Math.round(s.savings * SAVINGS_RATE))}` };
  }
  if (bid === 'bank' && tab === 'loan') {
    const room = MAX_LOAN - s.loan, cards = [];
    [500000, 1000000].forEach((v) => cards.push({ emoji: '🏦', name: `소액 대출 ${fmt(v)}원`, desc: '주 4% 이자. 빌린 만큼 이자가 붙는다.', chips: [{ t: `한도 ₩${fmt(room)}`, cls: 'gold' }, { t: `이자 주 ₩${fmt(Math.round(v * LOAN_RATE))}` }], btn: { label: room >= v ? '대출받기' : '한도 초과', disabled: room < v, fn: () => doLoan(v) } }));
    cards.push({ emoji: '💳', name: '최대 한도 대출', desc: `남은 한도 ₩${fmt(room)} 전액.`, chips: [{ t: `현재 대출 ₩${fmt(s.loan)}`, cls: s.loan > 0 ? 'need' : '' }], btn: { label: room > 0 ? '한도까지 대출' : '한도 소진', disabled: room <= 0, fn: () => doLoan('max') } });
    cards.push({ emoji: '🧾', name: '대출 전액 상환', desc: '현금으로 대출을 갚아 이자를 없앤다.', chips: [{ t: `대출 ₩${fmt(s.loan)}`, cls: s.loan > 0 ? 'need' : 'ok' }, { t: `현금 ₩${fmt(s.cash)}` }], btn: { label: s.loan > 0 ? '상환하기' : '대출 없음', disabled: s.loan <= 0, ghost: true, fn: () => doRepay() } });
    return { cards, count: '대출', foot: `대출 잔액 ₩${fmt(s.loan)} · 주 이자 ₩${fmt(Math.round(s.loan * LOAN_RATE))} · 한도 ₩${fmt(MAX_LOAN)}` };
  }
  if (bid === 'bank' && tab === 'invest') {
    const cards = ASSETS.map((a) => {
      const price = s.price[a.id], prev = s.prevPrice[a.id] || price, qty = s.holdings[a.id] || 0, val = qty * price;
      const chg = prev ? (price - prev) / prev * 100 : 0;
      const arrow = chg > 0 ? '▲' : chg < 0 ? '▼' : '–';
      const chips = [{ t: `₩${fmt(price)}`, cls: 'gold' }, { t: `${arrow} ${Math.abs(chg).toFixed(1)}%`, cls: chg > 0 ? 'ok' : chg < 0 ? 'need' : '' }, { t: `보유 ${qty}주` }, { t: `평가 ₩${fmt(val)}` }];
      if (a.dividend) chips.push({ t: `배당 주 ${(a.dividend * 100).toFixed(1)}%`, cls: 'ok' });
      return { emoji: a.emoji, name: a.name, desc: a.desc, chips, cls: qty > 0 ? 'current' : '',
        acts: [{ label: '1주 매수', disabled: s.cash < price, fn: () => doBuyAsset(a.id) }, { label: '1주 매도', ghost: true, disabled: qty < 1, fn: () => doSellAsset(a.id) }] };
    });
    return { cards, count: '투자 3종', foot: `총 평가액 ₩${fmt(holdingsValueOf(s))} · 매주 정산 때 시세 갱신 + 배당 지급` };
  }
  if (bid === 'park') {
    const cards = PARK_ACTIONS.map((pa) => {
      const needGym = pa.reqGym && !s.appliances['gym:hobby'];
      const free = pa.id === 'coffee' && s.appliances['cafePass:hobby'];
      const cost = free ? 0 : pa.cost;
      const chips = [{ t: `⏱${pa.hours}h`, cls: 'gold' }, { t: cost ? `₩${fmt(cost)}` : '무료', cls: cost ? '' : 'ok' }, { t: `😊+${(pa.relax+(s.charId==='miki'?2:0))}` }];
      if (pa.id === 'run') chips.push({ t: '💪 컨디션 +4', cls: 'ok' });
      if (pa.id === 'runcrew') chips.push({ t: '💪 컨디션 +5', cls: 'ok' });
      if (pa.id === 'spa') chips.push({ t: '🍀 행운 +5', cls: 'ok' });
      let btn;
      if (needGym) btn = { label: '헬스 멤버십 필요', disabled: true, ghost: true, fn: () => {} };
      else if (cost > s.cash) btn = { label: '현금 부족', disabled: true, fn: () => {} };
      else if (pa.hours > s.hoursLeft) btn = { label: '시간 부족', disabled: true, fn: () => {} };
      else btn = { label: free ? '무료 이용' : '이용하기', fn: () => doPark(pa) };
      return { emoji: pa.emoji, name: pa.name, desc: pa.desc, chips, btn, cls: needGym ? 'locked' : '' };
    });
    return { cards, count: `액티비티 ${PARK_ACTIONS.length}종`, foot: `휴식 게이지 ${s.relax}/${RELAX_CAP} · 행복도 ${lifeHappiness(s)}/100` };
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
  if (allGoalsMet(s)) { clearTimeout(_endingTimer); _endingTimer = setTimeout(() => { if (allGoalsMet(state) && !state.ended) showEnding(); }, 1100); return; }
  if (s.hoursLeft <= 0 && !_settling) { clearTimeout(_endingTimer); _endingTimer = setTimeout(() => { if (state.hoursLeft <= 0 && !_settling && !state.ended) doSettle(false); }, 900); }
}
function doEat(f) {
  if (!actGuard(f.hours, f.cost)) return;
  const s = state;
  pay(f.cost); spendTime(f.hours);
  s.hunger = Math.min(100, s.hunger + f.hunger);
  s.relax = Math.min(RELAX_CAP, s.relax + (f.relax || 0));
  if (f.buff && f.buff.cond) s.cond = Math.min(30, s.cond + f.buff.cond);
  if (f.buff && f.buff.luck) s.luck = Math.min(20, s.luck + f.buff.luck);
  s.flags.ateOnce = true;
  const key = 'food_' + f.id;
  if (!s.flags[key] && (f.cat === 'fine' || f.id === 'hanwoo' || f.id === 'sushi' || f.id === 'afternoon')) { s.flags[key] = true; film('🍽️', f.name, f.desc, 'gold'); }
  playPose('eat', `+${f.hunger} 배부름!`, { particles: ['♨️', '❤️', '😋', '🍽️', '✨'], dur: 1900 });
  toast(`${f.emoji} ${f.name} — 배고픔 +${f.hunger} · 행복 +${f.relax || 0}${f.buff && f.buff.cond ? ` · 컨디션 +${f.buff.cond}` : ''}${f.buff && f.buff.luck ? ` · 행운 +${f.buff.luck}` : ''}`, 'gold');
  sfx('eat'); refreshNpcAfterFlash('happy', `${f.name} **맛있게** 드세요! 한 입에 영혼 충전 완료 😋`); afterAction();
}
function doWork() {
  const s = state;
  if (!s.career) { deny('아직 직장이 없어요! 커리어 카드에서 먼저 지원하세요.'); return; }
  if (!actGuard(SHIFT_HOURS, 0)) return;
  spendTime(SHIFT_HOURS);
  const payAmt = Math.round(JOBS[s.career].wage * SHIFT_HOURS * (1 + s.cond / 100) * (s.charId==='sujin'?1.08:1));
  earn(payAmt); s.workHours += SHIFT_HOURS; s.flags.workedOnce = true;
  playPose('work', `+₩${fmt(payAmt)} · 출근!`, { particles: ['💼', '⌨️', '💰', '📄', '✨'], beam: 'up', dur: 1900 });
  toast(`💼 ${JOBS[s.career].name} 4시간 근무 — 현금 +₩${fmt(payAmt)}`, 'gold');
  sfx('coin'); refreshNpcAfterFlash('happy', '수고하셨어요! 오늘 급여는 **즉시 입금**됐습니다 💰 월급날이 제일 신나죠!'); afterAction();
}
function doApply(lvl) {
  const s = state, el = jobEligible(lvl);
  if (!el.ok) { deny(`지원 조건 미달 — ${el.reason}`); refreshNpcAfterFlash('strict', `앗, 조건이 안 되시네요! **${el.reason}** — 다음에 또 오세요!`); return; }
  if (!actGuard(2, 0)) return;
  const wasFirst = s.career === 0;
  if(lifeOf(s).job==='lost' && lvl>=s.life.old)s.life.job='back';
  spendTime(2); s.career = lvl; s.workHours = 0;
  film(wasFirst ? '💼' : '🎉', wasFirst ? `첫 직장 — ${JOBS[lvl].name}` : `승진 — ${JOBS[lvl].name}`, `시급 ₩${fmt(JOBS[lvl].wage)} · 4시간 근무 시 ₩${fmt(JOBS[lvl].wage * 4)}`, 'gold');
  playPose('celebrate', wasFirst ? `💼 ${JOBS[lvl].name} 합격!` : `🎉 승진 · ${JOBS[lvl].name}!`, { particles: ['🎉', '💼', '✨', '🏆'], confetti: 24, dur: 2000 });
  toast(wasFirst ? `💼 ${JOBS[lvl].name}에 취업했습니다!` : `🎉 ${JOBS[lvl].name}로 승진!`, 'gold');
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
  film('🚀', `${sp.name} Lv.${lv + 1}`, `주 수입 ₩${fmt(sp.income[lv])} — 매주 정산 때 입금`, 'gold');
  playPose('work', `🚀 ${sp.name} Lv.${lv + 1}!`, { particles: ['🚀', '💻', '✨', '📈'], beam: 'up', dur: 1900 });
  toast(`🚀 ${sp.name} Lv.${lv + 1} — 주 수입 ₩${fmt(sp.income[lv])}`, 'gold');
  sfx('win'); afterAction();
}
function tuition(s,d){return Math.round(d.cost*(s.charId==='gihong'?0.9:1))}
function doClass() {
  const s = state, deg = DEGREES[s.edu];
  if (!deg) { deny('이미 박사 학위를 취득했습니다!'); return; }
  const cost = s.eduProg === 0 ? tuition(s,deg) : 0;
  if (!actGuard(CLASS_HOURS, cost)) return;
  if (cost > 0) pay(cost);
  spendTime(CLASS_HOURS); s.flags.classOnce = true; s.eduProg += CLASS_HOURS;
  if (s.eduProg >= deg.hours) {
    s.edu++; s.eduProg = 0;
    film('🎓', `학위 취득 — ${deg.name}`, `${deg.school} · ${EDU_LEVELS[s.edu].name}`, 'gold');
    playPose('celebrate', `🎓 ${deg.name} 수료!`, { particles: ['🎓', '💡', '📚', '✨'], confetti: 30, dur: 2100 });
    toast(`🎓 ${deg.name} 수료!! 학력이 ${EDU_LEVELS[s.edu].name}(으)로 올랐습니다!`, 'gold');
    sfx('win'); refreshNpcAfterFlash('happy', `축하합니다! **${deg.name}** 수료! 이력서가 반짝이네요 🎓`);
  } else {
    playPose('study', `📚 ${s.eduProg}/${deg.hours}h`, { particles: ['💡', '📖', '✏️', '✨'], dur: 1700 });
    toast(`📚 ${deg.name} ${s.eduProg}/${deg.hours}시간 수강${cost ? ` · 등록금 −₩${fmt(cost)}` : ''}`, '');
    sfx('ok'); refreshNpcAfterFlash('neutral', `**${s.eduProg}/${deg.hours}시간** 들으셨네요. 3시간씩 차근차근, 졸지 마세요 ㅋㅋ`);
  }
  afterAction();
}
function doBuyClothing(level) {
  const s = state, c = CLOTHING[level];
  if (level <= s.clothing) { deny('이미 보유한 의상이에요.'); return; }
  if (!actGuard(0, c.cost)) return;
  const old = s.clothing;
  pay(c.cost); s.clothing = level;
  film('👔', `${c.name} 구매`, `행복 +${c.happy} · ₩${fmt(c.cost)} · 실사 피팅룸`, 'gold');
  sfx('win');
  openFitting(old, level, () => afterAction());
}
function doBuyItem(kind, item) {
  const s = state;
  const key = kind === 'fashion' ? 'fashion:' + item.id : kind === 'car' ? 'car:' + item.id : (kind === 'appliance' ? item.id + ':app' : item.id + ':hobby');
  const owned = kind === 'fashion' || kind === 'car' ? !!s.owned[key] : !!s.appliances[key];
  if (owned) { deny('이미 보유 중이에요.'); return; }
  if (!actGuard(0, item.cost)) return;
  pay(item.cost);
  if (kind === 'fashion' || kind === 'car') s.owned[key] = true; else s.appliances[key] = true;
  const label = kind === 'car' ? '🚗' : kind === 'fashion' ? '🕶️' : kind === 'appliance' ? '🏠' : '🎯';
  film(label, `${item.name} 구매`, `${item.desc} · 행복 +${item.happy}`, 'gold');
  playPose(kind === 'car' ? 'celebrate' : 'shop', `${item.emoji} ${item.name}!`, { particles: [item.emoji, '✨', '💛', '🛍️'], confetti: kind === 'car' ? 26 : 0, dur: 1900 });
  toast(`${item.emoji} ${item.name} 구매 완료 — 행복 +${item.happy}`, 'gold');
  sfx(kind === 'car' ? 'win' : 'coin'); afterAction();
}
function doTravel(t) {
  const s = state;
  if (!actGuard(t.hours, t.cost)) return;
  pay(t.cost); spendTime(t.hours); s.relax = Math.min(RELAX_CAP, s.relax + t.relax); s.travelDone[t.id] = (s.travelDone[t.id] || 0) + 1;
  film('✈️', `${t.name} 스페셜 컷`, `${t.desc} · 행복 +${t.relax}`, 'gold');
  playPose('celebrate', `✈️ ${t.name}!`, { particles: ['✈️', '🌴', '📸', '✨', '💛'], confetti: 30, dur: 2100 });
  toast(`✈️ ${t.name} 다녀왔습니다! 행복 +${t.relax} · 인생 필름 스페셜 컷 기록`, 'gold');
  sfx('win'); afterAction();
}
function doMoveHouse(level) {
  const s = state, h = HOUSING[level], old = s.housing;
  if (!h) return;
  if (level === old) { deny('이미 살고 있는 집이에요.'); return; }
  const curDep = HOUSING[old].deposit;
  const diff = h.deposit - curDep; /* +면 추가 납부, −면 기존 보증금 차액 자동 환급 */
  let settle = '';
  if (diff > 0) {
    if (s.cash + s.savings < diff) { deny(`보증금이 ₩${fmt(diff - s.cash - s.savings)} 부족해요.`); return; }
    let need = diff;
    const useSav = Math.min(s.savings, need); s.savings -= useSav; need -= useSav;
    if (need > 0) pay(need);
    settle = `기존 보증금 ₩${fmt(curDep)} 환급 + 차액 ₩${fmt(diff)} 정산`;
  } else if (diff < 0) {
    const refund = -diff;
    s.cash += refund; /* 보증금 차액 즉시 환급(수입 아님) */
    settle = `기존 보증금 환급 ₩${fmt(refund)} 입금`;
  } else {
    settle = '보증금 차액 없음 — 맞교환 정산';
  }
  s.housing = level;
  film('🏠', `${h.name} 이사!`, `보증금 ₩${fmt(h.deposit)} · 월세 ₩${fmt(h.rent)} · 행복 +${h.happy} · ${settle}`, 'gold');
  toast(`🏠 ${h.name} 입주 완료! ${settle}`, 'gold');
  sfx('win');
  openHouse(old, level, () => afterAction());
}
function doDeposit(amount) {
  const s = state; const v = amount === 'all' ? s.cash : amount;
  if (v <= 0 || s.cash < v) { deny('예금할 현금이 부족해요.'); return; }
  s.cash -= v; s.savings += v; s.flags.bankOnce = true;
  playPose('up', `💰 예금 +₩${fmt(v)}`, { particles: ['💰', '🏦', '✨'], beam: 'up', dur: 1500 });
  toast(`🏦 예금 +₩${fmt(v)} — 주 2.5% 이자!`, 'gold'); sfx('coin'); afterAction();
}
function doWithdraw(amount) {
  const s = state; const v = amount === 'all' ? s.savings : amount;
  if (v <= 0 || s.savings < v) { deny('출금할 예금이 부족해요.'); return; }
  s.savings -= v; s.cash += v;
  playPose('up', `🏧 출금 +₩${fmt(v)}`, { particles: ['💵', '🏧', '✨'], dur: 1500 });
  toast(`🏧 예금에서 ₩${fmt(v)} 출금`, ''); sfx('coin'); afterAction();
}
function doLoan(amount) {
  const s = state; const room = MAX_LOAN - s.loan;
  const v = amount === 'max' ? room : amount;
  if (v <= 0 || v > room) { deny('대출 한도를 초과했어요.'); return; }
  s.loan += v; s.cash += v;
  playPose('up', `🏦 대출 +₩${fmt(v)}`, { particles: ['🏦', '💵', '💧'], dur: 1500 });
  toast(`🏦 대출 +₩${fmt(v)} — 주 4% 이자 주의!`, ''); sfx('coin'); afterAction();
}
function doRepay() {
  const s = state; if (s.loan <= 0) { deny('갚을 대출이 없어요.'); return; }
  const v = Math.min(s.loan, s.cash); if (v <= 0) { deny('상환할 현금이 없어요.'); return; }
  s.cash -= v; s.loan -= v;
  playPose('up', `🧾 상환 −₩${fmt(v)}`, { particles: ['🧾', '✨', '💛'], dur: 1500 });
  toast(`🧾 대출 ₩${fmt(v)} 상환 완료`, 'gold'); sfx('coin'); afterAction();
}
function doBuyAsset(id) {
  const s = state, a = ASSETS.find((x) => x.id === id), price = s.price[id];
  if (!actGuard(0, price)) return;
  pay(price); s.holdings[id] = (s.holdings[id] || 0) + 1; s.flags.bankOnce = true;
  playPose('up', `📈 ${a.name} 1주 매수`, { particles: ['📈', '🪙', '✨'], beam: 'up', dur: 1500 });
  toast(`📈 ${a.name} 1주 매수 — ₩${fmt(price)}`, 'gold'); sfx('coin'); afterAction();
}
function doSellAsset(id) {
  const s = state, a = ASSETS.find((x) => x.id === id), price = s.price[id];
  if ((s.holdings[id] || 0) < 1) { deny('보유 주식이 없어요.'); return; }
  s.holdings[id]--; earn(price);
  playPose('up', `💵 ${a.name} 1주 매도`, { particles: ['💵', '📉', '✨'], dur: 1500 });
  toast(`💵 ${a.name} 1주 매도 — 현금 +₩${fmt(price)}`, ''); sfx('coin'); afterAction();
}
function doPark(pa) {
  const s = state;
  if (pa.reqGym && !s.appliances['gym:hobby']) { deny('러닝 크루·헬스 멤버십이 필요해요 (쇼핑몰 > 취미).'); return; }
  const free = pa.id === 'coffee' && s.appliances['cafePass:hobby'];
  const cost = free ? 0 : pa.cost;
  if (!actGuard(pa.hours, cost)) return;
  if (cost > 0) pay(cost);
  spendTime(pa.hours); s.relax = Math.min(RELAX_CAP, s.relax + (pa.relax+(s.charId==='miki'?2:0)));
  if (pa.id === 'run') s.cond = Math.min(30, s.cond + 4);
  if (pa.id === 'runcrew') s.cond = Math.min(30, s.cond + 5);
  if (pa.id === 'spa') s.luck = Math.min(20, s.luck + 5);
  playPose('rest', `😌 휴식 +${(pa.relax+(s.charId==='miki'?2:0))}`, { particles: ['🍃', '☕', '🌿', '✨'], dur: 1800 });
  toast(`${pa.emoji} ${pa.name} — 행복 +${(pa.relax+(s.charId==='miki'?2:0))}`, 'gold'); sfx('ok'); refreshNpcAfterFlash('happy', '좋아요~ 그런 **재충전**이 필요해요 🌿 일도 인생도 페이스 조절!'); afterAction();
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
   돌발 양자택일 이벤트
   ========================================================================== */
function pickEvent() {
  const s = state;
  let pool = EVENTS.filter((e) => !s.seenEvents.includes(e.id));
  if (!pool.length) { s.seenEvents = []; pool = EVENTS.slice(); }
  return pool[Math.floor(Math.random() * pool.length)];
}
function triggerEvent(source = 'manual') {
  if (!state || state.ended) return;
  _pendingEventSource = source; _curEvent = pickEvent(); _eventChoiceBusy = false;
  state.eventCount = (state.eventCount || 0) + 1;
  renderEventCard();
  $('eventOverlay').classList.remove('hidden');
  sfx('dice');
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
    <div class="ev-kicker">⚡ WEEKLY PLOT TWIST · 돌발 양자택일 이벤트</div>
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
function resolveEvent(key) {
  if (_eventChoiceBusy || !_curEvent) return;
  const ev = _curEvent, c = ev[key];
  if (!c || (c.req && !c.req(state))) return;
  _eventChoiceBusy = true;
  const stage = $('evStage'), choices = $('evChoices');
  choices.classList.add('hidden');
  if (c.prob == null) {
    const text = c.result(state);
    showEventResult('plain', text, 'plain', ev);
    return;
  }
  const luck = state.luck || 0;
  const p = clamp(c.prob + luck * 0.005, 0.02, 0.95);
  stage.innerHTML = `<div class="ev-roll"><div class="ev-dice" id="evDice">🎲</div><div class="ev-meter"><i id="evMeter"></i></div><div class="ev-roll-txt">주사위를 굴리는 중… 성공 확률 ${Math.round(p * 100)}%</div></div>`;
  sfx('dice');
  const faces = ['🎲', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const spin = setInterval(() => { const d = $('evDice'); if (d) d.textContent = faces[Math.floor(Math.random() * faces.length)]; }, 85);
  requestAnimationFrame(() => { const m = $('evMeter'); if (m) m.style.width = Math.round(p * 100) + '%'; });
  setTimeout(() => {
    clearInterval(spin);
    const win = Math.random() < p;
    const text = win ? c.win(state) : c.lose(state);
    showEventResult(win ? 'win' : 'lose', text, win ? 'win' : 'lose', ev);
  }, 1150);
}
function showEventResult(kind, text, tone, ev) {
  const stage = $('evStage'), card = $('evCard');
  stage.innerHTML = `<div class="ev-result">
      <span class="ev-outcome ${tone}">${kind === 'win' ? '🎉 성공!' : kind === 'lose' ? '💥 실패…' : '✨ 결과'}</span>
      <div class="ev-res-text">${esc(text)}</div>
      <button class="btn" type="button" id="evContinue" style="margin-top:6px">계속하기 →</button>
    </div>`;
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
  if (state.seenEvents && !state.seenEvents.includes(ev.id)) state.seenEvents.push(ev.id);
  film('🎲', `돌발 이벤트 — ${ev.title}`, text, tone === 'win' ? 'good' : tone === 'lose' ? 'bad' : 'gold');
  updateHUD(); save();
  $('evContinue').onclick = () => {
    $('eventOverlay').classList.add('hidden'); $('eventOverlay').innerHTML = '';
    _eventChoiceBusy = false; _curEvent = null;
    updateAll();
    if (state.ended) return;
    if (allGoalsMet(state)) { showEnding(); return; }
    if (state.hoursLeft <= 0 && !_settling) { doSettle(false); }
  };
}

/* ==========================================================================
   주간 정산 & 라이벌 존
   ========================================================================== */
function johnWeekly(s) {
  const J = s.jones; if (!J || !J.active) return [];
  const logs = [];
  J.netWorth = Math.round(J.netWorth * (1 + 0.055 + Math.random() * 0.07));
  J.happiness = clamp(Math.round(J.happiness + 2 + Math.random() * 6), 0, 100);
  if (Math.random() < 0.22 && J.career < 16) { J.career++; logs.push(`존: ${JOBS[J.career].name}${J.career === 1 ? '으로 취업!' : '로 승진!'}`); }
  if (Math.random() < 0.18 && J.edu < 5) { J.edu++; logs.push(`존: ${EDU_LEVELS[J.edu].short} 학위 취득!`); }
  if (Math.random() < 0.2 && J.housing < 5) { J.housing++; logs.push(`존: ${HOUSING[J.housing].name}(으)로 이사!`); }
  if (Math.random() < 0.24 && J.clothing < 4) { J.clothing++; logs.push(`존: ${CLOTHING[J.clothing].name} 구매!`); }
  if (!logs.length) logs.push('존: 이번 주도 조용히 실력을 쌓았다.');
  J.log = logs; return logs;
}
function doSettle(fromRest = true) {
  if (_settling || !state || state.ended) return;
  _settling = true;
  const s = state;
  let restBonus = 0;
  if (s.hoursLeft > 0) { restBonus = Math.min(12, Math.floor(s.hoursLeft / 6)); if (restBonus > 0) s.relax = Math.min(RELAX_CAP, s.relax + restBonus); s.hoursLeft = 0; }
  const beforeNet = netWorthOf(s);
  const wkEarned = s.wkEarned, wkSpent = s.wkSpent;
  const shopReport=weeklyShop(s);
  const sideTotal = sideIncomeOf(s); if (sideTotal > 0) s.cash += sideTotal;
  let divTotal = 0; for (const a of ASSETS) if (a.dividend) divTotal += Math.round((s.holdings[a.id] || 0) * s.price[a.id] * a.dividend);
  const interest = Math.round(s.savings * SAVINGS_RATE);
  const loanInterest = Math.round(s.loan * LOAN_RATE);
  const rent = HOUSING[s.housing].rent;
  s.cash += divTotal + interest;
  if (s.loan > 0) { if (s.cash >= loanInterest) s.cash -= loanInterest; else s.loan += loanInterest; }
  let rentPaid = false, evicted = false;
  if (s.cash >= rent) { s.cash -= rent; rentPaid = true; s.rentMissed = 0; }
  else { s.rentMissed++; s.cash = 0; if (s.rentMissed >= 3) { evicted = true; s.housing = 0; s.rentMissed = 0; } }
  const priceChanges = [];
  for (const a of ASSETS) {
    s.prevPrice[a.id] = s.price[a.id];
    const p0 = s.price[a.id];
    const p1 = Math.max(1000, Math.round(p0 * (1 + a.drift + randn() * a.vol) / 100) * 100);
    s.price[a.id] = p1;
    priceChanges.push({ id: a.id, emoji: a.emoji, name: a.name, pct: p1 ? (p1 - p0) / p0 * 100 : 0, price: p1 });
  }
  const hungerBefore = s.hunger;
  s.hunger = Math.max(0, s.hunger - 35);
  if (s.hunger < 20) s.relax = Math.max(0, s.relax - 8);
  s.cond = Math.floor((s.cond || 0) / 2); s.luck = Math.floor((s.luck || 0) / 2);
  const johnMoves = johnWeekly(s);
  if (evicted) film('🏚️', '월세 3주 연체 — 반지하로 퇴거', '다음 주부터 다시 반지하 원룸에서 시작!', 'bad');
  else if (!rentPaid) film('🧾', '월세 연체!', `${s.rentMissed}주 연체 — 3주 연체 시 퇴거`, 'bad');
  const afterNet = netWorthOf(s);
  const res = { week: s.week, shopReport, restBonus, wkEarned, wkSpent, sideTotal, divTotal, interest, loanInterest, rent, rentPaid, evicted, priceChanges, johnMoves, beforeNet, afterNet, hungerBefore, hungerAfter: s.hunger, grade: gradeOf(s) };
  if(s.charId==='jimin')s.relax=Math.min(RELAX_CAP,s.relax+3);
  s.week += 1; s.hoursLeft = WEEKS_HOURS; s.wkEarned = 0; s.wkSpent = 0; s.wkStartNet = afterNet;
  updateHUD(); refreshNpc(); save();
  renderSettle(res);
  $('settleOverlay').classList.remove('hidden');
  sfx('ok');
}
function renderSettle(r) {
  const s = state;
  const netDelta = r.afterNet - r.beforeNet;
  const jimg = johnOutfitImg(s);
  $('settleOverlay').innerHTML = `<div class="glass-card" role="dialog" aria-label="주간 정산 리포트">
    <div class="gc-head"><span class="gc-emoji">🧾</span><div class="gc-titles"><div class="gc-title">W${r.week} 주간 정산 리포트</div><div class="gc-sub">한 주를 마무리하고 새 주를 시작합니다</div></div></div>
    <div class="gc-body">
      <div class="rep-hero"><div class="rep-grade">${r.grade.letter}</div><div><b>${r.grade.title} · 종합 ${overallPct(s)}%</b><small>순자산 ${won(r.afterNet)} (${netDelta >= 0 ? '+' : '−'}${won(Math.abs(netDelta))}) · ${r.grade.note}</small></div></div>
      <div class="rep-rows">
        ${r.shopReport?`<div class="rep-row"><span>가게 매출 ${won(r.shopReport.sales)} · 고정비 ${won(r.shopReport.paid)}${r.shopReport.shut?' · 폐업':''}</span><b>${won(r.shopReport.profit)}</b></div>`:''}
        <div class="rep-row"><span>💼 이번 주 수입 (급여·기타)</span><b class="plus">+${won(r.wkEarned)}</b></div>
        <div class="rep-row"><span>🛍️ 이번 주 지출</span><b class="minus">−${won(r.wkSpent)}</b></div>
        <div class="rep-row"><span>🚀 사이드 프로젝트 수입</span><b class="plus">+${won(r.sideTotal)}</b></div>
        <div class="rep-row"><span>💵 배당금</span><b class="plus">+${won(r.divTotal)}</b></div>
        <div class="rep-row"><span>🏦 예금 이자 (주 2.5%)</span><b class="plus">+${won(r.interest)}</b></div>
        <div class="rep-row"><span>💳 대출 이자 (주 4%)</span><b class="minus">−${won(r.loanInterest)}</b></div>
        <div class="rep-row"><span>🏠 월세 — ${HOUSING[s.housing].name}</span><b class="minus">${r.rentPaid ? '−' + won(r.rent) + ' 납부 완료' : (r.evicted ? '3주 연체 · 퇴거!' : '연체 ' + s.rentMissed + '주')}</b></div>
        <div class="rep-row"><span>😴 남은 시간 휴식 보너스</span><b class="plus">${r.restBonus > 0 ? '휴식 +' + r.restBonus : '없음'}</b></div>
        <div class="rep-row"><span>🍚 배고픔 (주간 소모 −35)</span><b>${Math.round(r.hungerBefore)} → ${Math.round(r.hungerAfter)}</b></div>
      </div>
      <div class="rep-list">${r.priceChanges.map((p) => `<div>${p.emoji} ${p.name} — ₩${fmt(p.price)} <b style="color:${p.pct >= 0 ? '#8ff0c9' : '#ff9ca6'}">${p.pct >= 0 ? '▲' : '▼'} ${Math.abs(p.pct).toFixed(1)}%</b></div>`).join('')}</div>
      ${s.rival ? `<div class="rep-john"><img src="${jimg}" alt="존"><div><b>라이벌 존의 한 주</b><small>${r.johnMoves.map((m) => esc(m)).join('<br>')}</small></div></div>` : ''}
    </div>
    <div class="gc-foot"><button class="btn big" type="button" id="settleNext">W${s.week} 시작하기 →</button></div>
  </div>`;
  $('settleNext').onclick = () => {
    $('settleOverlay').classList.add('hidden'); _settling = false;
    updateAll();
    if (state.ended) return;
    if (allGoalsMet(state)) { showEnding(); return; }
    if (state.rival && johnProgressOf(state) >= 100) { showEnding(null, { johnWon: true }); return; }
    showBoard();
    if (!radioScene() && !crossroads() && state.week >= 2) triggerEvent('week');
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
    <div class="gc-foot"><button class="btn" type="button" id="filmClose2">닫기</button></div>
  </div>`;
  $('filmOverlay').classList.remove('hidden');
  $('filmClose').onclick = $('filmClose2').onclick = () => $('filmOverlay').classList.add('hidden');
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
  addRow(s.housing / 5 * 100, j.housing / 5 * 100, HOUSING[s.housing].name, HOUSING[j.housing].name);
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
      <div class="fit-head"><div class="fit-kicker">FITTING ROOM · 실사 피팅룸</div><div class="fit-title">BEFORE → AFTER</div></div>
      <div class="fit-figures">
        <div class="fit-fig before"><span class="fit-tag before">BEFORE · 이전 의상</span><img src="${beforeImg}" alt="이전 의상"></div>
        <div class="fit-arrow">➜</div>
        <div class="fit-fig after"><span class="fit-tag after">AFTER · NEW</span><img src="${afterImg}" alt="새 의상"></div>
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
        <div class="hi-kicker">NEW HOME · ${newLvl + 1} / ${HOUSING.length}</div>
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
  $('myHomeOverlay').innerHTML = `<div class="mh-wrap" role="dialog" aria-label="내 집 보기">
    <div class="mh-stage">
      <div class="mh-bg ${H.cls}" style="background-image:url('${H.img}')"></div>
      <div class="mh-shade"></div>
      <div class="mh-hero"><img src="${himg}" alt="${esc(ch.name)} 실사 전신"></div>
      <div class="mh-info">
        <div class="mh-kicker">MY HOME · ${s.housing + 1} / ${HOUSING.length}</div>
        <h3>${H.emoji} ${esc(H.name)}</h3>
        <p>${esc(H.desc)}</p>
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
        <div class="hi-kicker">MY HOME · ${s.housing + 1} / ${HOUSING.length}</div>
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
function showEnding(courseOverride = null, opts = {}) {
  if (!state) return;
  const s = state; s.ended = true;
  const cid = courseOverride || endingCourseOf(s); const C = COURSES[cid] || COURSES.happy;
  const heroImg = outfitImg(s), johnImg = johnOutfitImg(s);
  const r = goalRatios(s), grade = gradeOf(s), johnWon = !!opts.johnWon;
  const goalRow = (label, ratio, txt) => `<div class="ec-goal"><span>${label}</span><div class="ec-bar"><i style="width:${clamp(ratio, 0, 1) * 100}%"></i></div><b>${txt}</b></div>`;
  const goalRows = [
    goalRow('💰 부', r.wealth, `${fmt(netWorthOf(s))} / ${fmt(s.goals.wealth)}`),
    goalRow('😊 행복', r.happiness, `${lifeHappiness(s)} / ${s.goals.happiness}`),
    goalRow('🎓 학력', r.edu, `${EDU_LEVELS[s.edu].short} / ${EDU_LEVELS[s.goals.edu].short}`),
    goalRow('🚀 커리어', r.career, `${s.career ? JOBS[s.career].name : '무직'} / ${JOBS[s.goals.career] ? JOBS[s.goals.career].name : ''}`),
  ].join('');
  $('endingOverlay').innerHTML = `
    <div class="ending-bg" style="background-image:url('${C.bg}')"></div>
    <div class="ending-shade"></div>
    <div class="ending-hero"><img src="${heroImg}" alt="주인공"><div class="ending-hero-tag">나 · ${(CHARACTERS[s.charId] || CHARACTERS.miki).name} · ${CLOTHING[s.clothing].name}</div></div>
    <div class="ending-john"><img src="${johnImg}" alt="라이벌 존"><div class="ending-john-tag">라이벌 존 (John)</div></div>
    <div class="ending-center">
      <div class="ending-kicker">${johnWon ? 'JOHN REACHED THE FINISH LINE FIRST' : 'FINALE · 6 COURSES · MICKEY IN THE FAST LANE'}</div>
      <div class="ending-course">${C.emoji} ${C.tag}</div>
      <h1 class="ending-title">${johnWon ? '존이 먼저 결승선을 통과했다' : C.title}</h1>
      <p class="ending-sub">${johnWon ? '이번 레이스는 라이벌 존의 승리. 다음 인생에서는 당신이 주인공이다.' : C.story}<br><strong>📻 ${radioEnd(s)}</strong><br>${lifeEnding(s)}</p>
      <div class="ending-card">
        <div class="ec-top"><div class="ec-medal">${C.emoji}</div><div class="ec-t"><b>${C.cardTitle}</b><small>${C.cardText}</small></div></div>
        <div class="ec-stats">
          <div class="ec-stat"><small>걸린 주차</small><b>${s.week}주차</b></div>
          <div class="ec-stat"><small>최종 순자산</small><b>${won(netWorthOf(s))}</b></div>
          <div class="ec-stat"><small>직업</small><b>${s.career ? JOBS[s.career].name : '무직'}</b></div>
          <div class="ec-stat"><small>학력</small><b>${EDU_LEVELS[s.edu].short}</b></div>
        </div>
        <div class="ec-goals">${goalRows}</div>
        <div class="ec-foot">
          <div class="ec-grade"><div class="g">${grade.letter}</div><small><b>${grade.title}</b><br>종합 ${overallPct(s)}% · ${grade.note}</small></div>
          <div class="end-btns"><button class="btn small" type="button" id="endAgain">🔄 다시 도전</button><button class="btn small ghost" type="button" id="endTitle">🏠 타이틀로</button></div>
        </div>
      </div>
      <div class="ending-note">실사 주인공 × 실사 라이벌 존 × 실사 배경 — 6개 코스 엔딩</div>
    </div>`;
  $('endingOverlay').classList.remove('hidden');
  startEndingConfetti(); sfx('win');
  if (!johnWon) film('🏆', `엔딩 — ${C.title}`, `${C.cardTitle} · ${grade.letter}등급`, 'gold');
  save();
  $('endAgain').onclick = () => { $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); restartNew(); };
  $('endTitle').onclick = () => { $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); toTitle(); };
}
function restartNew() {
  if (!state) return;
  _settling = false;
  const preset = state.preset || 'normal', charId = state.charId || 'miki', rival = state.rival !== false;
  state = newState(preset, charId, rival);
  showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true });
  showBoard();
  save(); radioScene();
}

/* ==========================================================================
   타이틀 포스터 · 오프닝 시트 · DEMO
   ========================================================================== */
/* ★★★ 영어 메인 타이틀 — 이 한 줄만 바꾸면 포스터·토스트·메타가 통째로 교체됩니다 ★★★ */
const GAME_EN_TITLE = 'SEOUL RUSH';
function defaultGoals(preset) { const p = GOAL_PRESETS[preset] || GOAL_PRESETS.normal; return { wealth: p.wealth, happiness: p.happiness, edu: p.edu, career: p.career }; }
function goalValText(k, v) {
  if (k === 'wealth') return won(v);
  if (k === 'happiness') return v + ' / 100';
  if (k === 'edu') return EDU_LEVELS[v].short;
  if (k === 'career') return JOBS[v] ? `${v}. ${JOBS[v].name}` : '';
  return String(v);
}
function showGame() { $('titleOverlay').classList.add('hidden'); $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); $('game').classList.remove('hidden', 'board-mode'); }
function toTitle() { stopDemo(); hideBoard(); $('game').classList.add('hidden'); $('endingOverlay').classList.add('hidden'); stopEndingConfetti(); titleState.step = 'menu'; renderTitle(); $('titleOverlay').classList.remove('hidden'); }
function renderTitle() {
  const saved = loadSave();
  const words = GAME_EN_TITLE.trim().split(/\s+/);
  const l1 = words[0] || 'SEOUL', l2 = words.slice(1).join(' ');
  const el = $('titleOverlay');
  el.innerHTML = `
    <div class="poster">
      <div class="poster-bg"></div>
      <div class="poster-glow"></div>
      <div class="poster-hero"><img src="assets/hero-ceo.jpg" alt="미키 실사 포스터"></div>
      <div class="poster-content">
        <div class="poster-kicker">SEOUL RUSH　 /　 SIDE B</div>
        <h1 class="poster-title">미키의 생활<span>옥상 라디오</span></h1>
        <div class="poster-sub">옥상에서 만난 우리, 그다음 이야기는?</div>
        <div class="poster-btns">
          <button class="poster-btn play" type="button" id="btnPlay"><span><b>PLAY</b> <small style="margin-left:8px">새 게임</small></span><span class="pb-arrow">▶</span></button>
          <button class="poster-btn continue" type="button" id="btnContinue" ${saved ? '' : 'disabled'}><b>CONTINUE</b><small>${saved ? `W${saved.week}주차 · ${fmt(saved.cash)}원` : '저장 없음'}</small></button>
          <button class="poster-btn demo" type="button" id="btnDemo"><b>DEMO</b><small>관전 모드</small></button>
        </div>
      </div>
      <div class="poster-foot">SIDE B　 /　 SEOUL 2027　　 ● REC</div>
      ${titleState.step !== 'menu' ? renderTitleSheet() : ''}
    </div>`;
  $('btnPlay').onclick = () => { sfx('click'); titleState.step = 'players'; titleState.goals = defaultGoals(titleState.preset); renderTitle(); };
  $('btnContinue').onclick = () => { sfx('click'); continueGame(); };
  $('btnDemo').onclick = () => { sfx('click'); startDemo(); };
  bindTitleSheet();
}
function renderTitleSheet() {
  const st = titleState;
  if (st.step === 'players') {
    return `<div class="title-sheet"><div class="sheet-card">
      <div class="sheet-head"><div><div class="sh-k">STEP 1 · PLAY STYLE</div><div class="sh-t">혼자서, 아니면 라이벌과 함께</div></div></div>
      <div class="sheet-body">
        <div class="rival-row"><div><b>🤖 AI 라이벌 존 참가</b><small>같은 목표를 향해 먼저 달려가는 라이벌 — VS 존·주간 정산에 등장</small></div>
          <button class="switch" id="rivalToggle" type="button" role="switch" aria-checked="${st.rival}"><i></i><span>${st.rival ? '참가 ON' : '참가 OFF'}</span></button></div>
        <div class="rival-row"><div><b>🎯 인생 레이스 규칙</b><small>매주 60시간으로 생활비를 벌고 공부하세요. 보드의 내 생활에서 친구를 만나고 가게를 열어요. 방송이 끝나도 도전은 계속됩니다.</small></div><span class="hud-chip">1인 플레이</span></div>
      </div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">라이벌과의 레이스가 더 짜릿합니다</div><button class="btn" type="button" id="tsNext">다음: 캐릭터 →</button></div>
    </div></div>`;
  }
  if (st.step === 'chars') {
    const cards = CHAR_IDS.map((id) => {
      const c = CHARACTERS[id];
      return `<button class="char-card ${c.theme} ${st.charId === id ? 'sel' : ''}" type="button" data-char="${id}" aria-pressed="${st.charId === id}">
        ${st.charId === id ? '<span class="sel-ribbon">SELECTED</span>' : ''}
        <span class="char-photo"><img src="${c.img}" alt="${c.name} 실사 전신"></span>
        <span class="char-info"><b>${c.name} <small>${c.en}</small></b><em>${c.role}</em><span class="char-tag">${c.tag}</span><small>${c.desc}</small></span></button>`;
    }).join('');
    return `<div class="title-sheet"><div class="sheet-card char-sheet">
      <div class="sheet-head"><div><div class="sh-k">STEP 2 · SELECT YOUR CHARACTER</div><div class="sh-t">누구의 목소리로 시작할까요?</div></div><span class="sh-badge">4개의 사연</span></div>
      <div class="sheet-body"><div class="char-grid">${cards}</div></div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">캐릭터마다 특기와 4주차 사연이 달라져요</div><button class="btn" type="button" id="tsNext">다음: 4대 목표 →</button></div>
    </div></div>`;
  }
  if (st.step === 'goals') {
    const c = CHARACTERS[st.charId] || CHARACTERS.miki;
    const presets = Object.values(GOAL_PRESETS).map((p) => `<button class="preset ${st.preset === p.key ? 'sel' : ''}" type="button" data-preset="${p.key}"><b>${p.emoji} ${p.name}</b><small>${p.desc}</small></button>`).join('');
    const rows = [
      { k: 'wealth', label: '💰 부 (순자산)' }, { k: 'happiness', label: '😊 행복도' }, { k: 'edu', label: '🎓 학력' }, { k: 'career', label: '🚀 커리어' },
    ].map((g) => `<div class="goal-row"><span class="gl-label">${g.label}</span><span class="gl-val" data-v="${g.k}">${goalValText(g.k, st.goals[g.k])}</span><div class="gl-ctrl"><button type="button" data-g="${g.k}" data-d="-1" aria-label="감소">−</button><button type="button" data-g="${g.k}" data-d="1" aria-label="증가">+</button></div></div>`).join('');
    return `<div class="title-sheet"><div class="sheet-card">
      <div class="sheet-head"><div><div class="sh-k">STEP 3 · GOAL SETTING</div><div class="sh-t">4대 목표를 정하고 PLAY!</div></div></div>
      <div class="sheet-body">
        <div class="roster-strip"><span class="roster-chip">🎭 ${c.name} (${c.en}) · ${c.role}</span><span class="roster-chip">${st.rival ? '🤖 라이벌 존 참가' : '🧘 솔로 레이스'}</span></div>
        <div class="preset-row">${presets}</div>
        <div class="goal-editor">${rows}</div>
      </div>
      <div class="sheet-nav"><button class="btn ghost small" type="button" id="tsBack">← 뒤로</button><div class="tp-hint">4대 목표를 모두 이루면 엔딩!</div><button class="btn primary big" type="button" id="btnStart">🚀 PLAY</button></div>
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
}
function startNewGame() {
  const st = titleState;
  state = newState(st.preset, st.charId, st.rival, { ...st.goals });
  state.ended = false; titleState.step = 'menu';
  stopDemo(); showGame(); ui.building = 'burger'; ui.tab = 0;
  renderAll(); updateHUD({ instant: true });
  save(); sfx('win');
  showBoard({ animate: true });
  radioScene();
}
function continueGame() {
  const s = loadSave(); if (!s) return;
  stopDemo(); state = s; state.ended = false;
  showGame(); ui.building = 'burger'; ui.tab = 0;
  renderAll(); updateHUD({ instant: true }); sfx('ok');
  showBoard(); if(!radioScene())crossroads();
}

/* DEMO — AI가 대신 살아보는 관전 모드 */
const demo = { active: false, timer: null, i: 0, acts: [] };
function demoText(t) { const el = $('demoTxt'); if (el) el.textContent = t; }
function startDemo() {
  stopDemo();
  state = newState('normal', 'miki', true); state.demo = true; state.ended = false;
  titleState.step = 'menu'; showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true });
  demo.active = true; demo.i = 0;
  const bar = document.createElement('div'); bar.id = 'demoBar'; bar.className = 'demo-bar';
  bar.innerHTML = `<b>🎬 DEMO</b><span id="demoTxt">AI가 대신 살아보는 중…</span><button type="button" id="demoExit">← 메뉴로</button>`;
  document.body.appendChild(bar);
  $('demoExit').onclick = () => { stopDemo(); toTitle(); };
  demo.acts = [
    () => { enterBuilding('burger'); state.cash += 44000; state.hunger = Math.min(100, state.hunger + 22); playPose('eat', '🍙 삼각김밥 냠냠!', { particles: ['🍙', '♨️', '✨'] }); demoText('미키: 출근 전 삼각김밥으로 든든하게!'); },
    () => { enterBuilding('company'); if (!state.clothing) state.clothing = 1; state.career = Math.max(1, state.career); state.cash += 44000; state.workHours += 4; playPose('work', '💼 +₩44,000 출근!', { particles: ['💼', '⌨️', '💰', '✨'], beam: 'up' }); demoText('미키: 첫 알바 출근! 시급 10,500원'); },
    () => { enterBuilding('school'); state.eduProg = Math.min(5, state.eduProg + 3); state.hoursLeft = Math.max(1, state.hoursLeft - 3); playPose('study', '📚 부트캠프 3/6h', { particles: ['💡', '📖', '✨'] }); demoText('미키: 온라인 부트캠프 수강 중'); },
    () => { enterBuilding('shop'); state.relax = Math.min(RELAX_CAP, state.relax + 4); playPose('shop', '🛍️ 새 OOTD 피팅!', { particles: ['🛍️', '✨', '💛'] }); demoText('미키: 쇼핑몰에서 새 룩 피팅!'); },
    () => { enterBuilding('bank'); state.savings += 300000; state.cash = Math.max(0, state.cash - 300000); state.holdings.sp500 += 1; playPose('up', '📈 ETF 매수!', { particles: ['📈', '🪙', '✨'], beam: 'up' }); demoText('미키: ETF와 예금으로 자산을 키운다'); },
    () => { enterBuilding('realty'); playPose('move', '🏠 새 집 구경!', { particles: ['🏠', '✨', '💛'] }); demoText('미키: 다음 집은 오피스텔!'); },
    () => { enterBuilding('park'); state.relax = Math.min(RELAX_CAP, state.relax + 8); playPose('rest', '🌿 한강 산책', { particles: ['🍃', '🌿', '✨'] }); demoText('미키: 한강 공원에서 재충전'); },
  ];
  const tick = () => {
    if (!demo.active) return;
    demo.acts[demo.i % demo.acts.length]();
    demo.i++; state.week = 1 + Math.floor(demo.i / 3); state.hoursLeft = Math.max(1, 60 - ((demo.i * 7) % 55));
    updateHUD();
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
  const b = $('btnBlur'); if (b) { b.classList.toggle('on', mbOn); b.setAttribute('aria-pressed', mbOn ? 'true' : 'false'); b.textContent = 'MB'; b.title = mbOn ? '모션 블러 ON — 잔상·궤적 연출' : '모션 블러 OFF'; }
}
function applySound() { const b = $('btnSound'); if (b) { b.classList.toggle('on', soundOn); b.textContent = soundOn ? '🔊' : '🔇'; } }
function initToggles() {
  try { mbOn = localStorage.getItem(MB_KEY) !== '0'; soundOn = localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) {}
  applyMb(); applySound();
  $('btnBlur').onclick = () => { mbOn = !mbOn; try { localStorage.setItem(MB_KEY, mbOn ? '1' : '0'); } catch (e) {} applyMb(); toast(mbOn ? '🎞 모션 블러 ON — 잔상·궤적 연출' : '모션 블러 OFF', ''); sfx('click'); };
  $('btnSound').onclick = () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) {} applySound(); if (soundOn) sfx('ok'); };
}
let _resetArm = 0;
function renderAll() { if (!state) return; renderStage(false); renderDeck(); updateHUD({ instant: true }); refreshNpc(true); }
function updateAll() { if (!state) return; updateHUD(); renderDeck(); refreshNpc(); }
function bindUI() {
  $('btnFilm').onclick = () => openFilm();
  $('hudVs').onclick = () => openVs();
  $('hudHouse').onclick = () => openMyHome();
  const hubHome = $('btnHubMyHome'); if (hubHome) hubHome.onclick = () => { if (state) openMyHome(); };
  $('btnRest').onclick = () => { if (!state || state.ended || _settling) return; sfx('click'); doSettle(true); };
  $('btnEvent').onclick = () => { if (!state || state.ended || _settling) return; sfx('click'); triggerEvent('manual'); };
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
    ['filmOverlay', 'vsOverlay', 'settleOverlay', 'eventOverlay', 'fittingOverlay', 'houseOverlay', 'myHomeOverlay'].forEach((id) => {
      const el = $(id); if (el && !el.classList.contains('hidden') && id !== 'settleOverlay' && id !== 'eventOverlay') el.classList.add('hidden');
    });
  });
}
function boot() {
  document.title = `${GAME_EN_TITLE} — 미키의 생활 · 2027 | 옥상 라디오 Side B`;
  buildDock(); bindUI(); initToggles();
  renderTitle();
  $('titleOverlay').classList.remove('hidden');
  ASSET_LIST.forEach((src) => { const im = new Image(); im.src = src; });
  setTimeout(() => { const l = $('loader'); if (l) { l.classList.add('done'); setTimeout(() => l.remove(), 650); } }, 260);
}

/* QA·검증용 훅 (UI에는 노출되지 않음) */
window.__ml = {
  get state() { return state; }, set state(v) { state = v; },
  get ui() { return ui; },
  get settling() { return _settling; },
  get curEvent() { return _curEvent; },
  get boardOpen() { return boardOpen; },
  get dialogue() { const el = $('dlgText'); return { full: _tw.full, shown: el ? el.textContent.length : 0, done: _tw.done, typing: !_tw.done }; },
  get hub() { return { thought: ($('hubThoughtTxt') || {}).textContent || '', heroSrc: $('hubHeroImg') ? $('hubHeroImg').getAttribute('src') : '', john: state ? johnLocation(state) : null }; },
  DATA: { BUILDINGS, BUILDING_ORDER, FOODS, FOOD_TABS, JOBS, PROMOTE_HOURS, CLOTHING, FASHION, APPLIANCES, CARS, TRAVELS, HOBBIES, HOUSING, DEGREES, ASSETS, SIDE_PROJECTS, PARK_ACTIONS, EVENTS, COURSES, CHARACTERS, CHAR_IDS, CHAR_OUTFITS, OUTFIT_KEYS, ASSET_LIST, GAME_EN_TITLE },
  countShop() { return (CLOTHING.length - 1) + FASHION.length + APPLIANCES.length + CARS.length + TRAVELS.length + HOBBIES.length; },
  newState, renderAll, renderDeck, renderStage, enterBuilding, updateHUD, updateAll, doSettle, triggerEvent, openFilm, openVs, openFitting, openHouse, openHouseShowcase, openMyHome, ownedHomeItems, showEnding, endingCourseOf, startDemo, stopDemo, toTitle, restartNew, save, loadSave, clearSave, renderTitle, startNewGame, continueGame,
  doEat, doApply, doWork, doMoveHouse, doBuyClothing, doBuyItem, doTravel, doClass, doSide, doPark, doDeposit, doBuyAsset, jobEligible,
  showBoard, hideBoard, pickBuilding, updateBoard, recommendedTiles, goalTiles, johnLocation, hubThoughtLines, charOutfitImg, outfitImg, sayDialogue, finishTypewriter,
  gotoTitle() { toTitle(); },
  quickStart(preset = 'normal', charId = 'miki', rival = true, goals = null) { state = newState(preset, charId, rival, goals); state.ended = false; stopDemo(); showGame(); ui.building = 'burger'; ui.tab = 0; renderAll(); updateHUD({ instant: true }); showBoard(); },
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
