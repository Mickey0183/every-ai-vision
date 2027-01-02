/* ==========================================================================
   MICKEY LIFE 3D — 서울 오픈월드 (mickey-life/seoul-3d.html)
   5종 3D 기술 스택: Massive Maps · Procedural Geometry · PBR Materials ·
                    Rigged Character · Cloth Simulation (Verlet)
   엔진: Three.js r160 (로컬 vendor/three.module.min.js → CDN 폴백)
   ========================================================================== */
(function () {
'use strict';
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const CLOCK_KEY='mickey-life-world-clock-v1';

function startCompat(){
  if(document.getElementById('compatWorld'))return;
  const ui=document.createElement('div');ui.className='compat-ui';ui.id='compatWorld';
  ui.innerHTML='<header><div><b>MICKEY LIFE · 호환 모드</b><small>WebGL 없이 이동 가능한 2D 도시 지도</small></div><a href="seoul-3d.html?v=human50">3D 다시 열기</a></header><canvas id="compatMap" aria-label="서울 호환 지도"></canvas><div class="compat-controls"><div class="compat-pad"><button data-dir="up">▲</button><button data-dir="left">◀</button><button data-dir="down">▼</button><button data-dir="right">▶</button></div><div class="compat-actions"><button id="compatBus">🚌 버스 타기</button><select id="compatMode" aria-label="이동수단"><option value="walk">🚶 걷기</option><option value="run">🏃 달리기</option><option value="bike">🚲 자전거</option><option value="car">🚘 자동차</option><option value="subway">🚇 지하철</option><option value="bus">🚌 버스</option><option value="taxi">🚕 택시</option></select><select id="compatStation" aria-label="도착역" hidden><option value="0">한강공원역</option><option value="1">테헤란로역</option><option value="2">강남역</option><option value="3">명동역</option></select><button id="compatRide" hidden>탑승하기</button><span class="compat-info" id="compatInfo">방향키 또는 지도를 누르세요.</span></div></div>';document.body.appendChild(ui);
  const cv=document.getElementById('compatMap'),ctx=cv.getContext('2d'),mode=document.getElementById('compatMode'),station=document.getElementById('compatStation'),ride=document.getElementById('compatRide'),info=document.getElementById('compatInfo');
  const points=[{n:'한강공원역',x:36,z:56},{n:'테헤란로역',x:25,z:112},{n:'강남역',x:91,z:170},{n:'명동역',x:172,z:-81}];
  const loc={x:36,z:59},keys={},pulse={},vel={x:0,z:0};let target=null,trip=null,last=performance.now(),scale=1,ox=0,oy=0,mapZoom=1;
  const speeds={walk:2.4,run:5,bike:9,car:22};const surface=[{n:'아파트 단지',x:-190,z:108},{n:'쇼핑거리',x:-70,z:108},{n:'테헤란로',x:55,z:108},{n:'강남대로',x:150,z:108},{n:'한강공원',x:14,z:67},{n:'명동',x:172,z:-84},{n:'강남 마천루',x:150,z:181}];const passenger=()=>['subway','bus','taxi'].includes(mode.value),pickups=()=>mode.value==='subway'?points:surface;
  const color=['#b8c8c9','#c6c8b8','#9caeaf','#d0c3aa'];const blocks=[];
  for(let k=0;k<110;k++){const x=-260+((k*67)%520),z=(k%2?-1:1)*(100+(k*41)%175);blocks.push({x,z,w:12+k%12,h:12+(k*7)%20,c:color[k%4]});}
  mode.onchange=()=>{if(trip){mode.value=trip.mode;return;}const s=passenger();station.hidden=ride.hidden=!s;if(s){station.innerHTML=pickups().map((p,i)=>'<option value="'+i+'">'+p.n+'</option>').join('');info.textContent='가까운 승차 위치에서 목적지를 선택하세요.';target=null;}};
  ride.onclick=()=>{if(trip)return;const list=pickups(),b=list[Number(station.value)],near=list.reduce((a,p)=>Math.hypot(p.x-loc.x,p.z-loc.z)<Math.hypot(a.x-loc.x,a.z-loc.z)?p:a);if(Math.hypot(near.x-loc.x,near.z-loc.z)>12){info.textContent='걷기 모드로 정류장 가까이 이동하세요.';return;}if(near===b){info.textContent='다른 목적지를 선택하세요.';return;}trip={x:loc.x,z:loc.z,b,t:0,mode:mode.value};if(trip.mode==='bus')window.mlBus?.start(near.n,b.n,()=>{if(trip)trip.t=14},()=>simpleBus(false));};
  ui.querySelectorAll('[data-dir]').forEach(b=>{const d=b.dataset.dir;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[d]=true;pulse[d]=performance.now()+250;try{b.setPointerCapture(e.pointerId)}catch(_){}});const off=()=>keys[d]=false;b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);});
  function simpleBus(demo){
    if(trip)return;
    const stop=demo?surface[4]:surface.reduce((a,p)=>Math.hypot(p.x-loc.x,p.z-loc.z)<Math.hypot(a.x-loc.x,a.z-loc.z)?p:a);
    loc.x=stop.x;loc.z=stop.z;mode.value='bus';mode.onchange();
    station.options[surface.indexOf(stop)].disabled=true;station.value=stop===surface[5]?'4':'5';
    info.textContent=stop.n+' 정류장 · 목적지 선택 후 탑승하기';
    if(demo)ride.click();else window.mlBus?.choose(surface.map(p=>p.n),surface.indexOf(stop),j=>{station.value=String(j);ride.click();});
  }
  document.getElementById('compatBus').onclick=()=>simpleBus(false);
  const params=new URLSearchParams(location.search);if(params.get('demo')==='bus'||params.get('ride')==='bus')simpleBus(params.get('demo')==='bus');
  const kd={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
  window.addEventListener('keydown',e=>{if(kd[e.code]){e.preventDefault();keys[kd[e.code]]=true;}});window.addEventListener('keyup',e=>{if(kd[e.code])keys[kd[e.code]]=false;});
  const mapTouches=new Map();let span=0,multi=false;
  const mapSpan=()=>{const [a,b]=Array.from(mapTouches.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  cv.addEventListener('pointerdown',e=>{mapTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(mapTouches.size===1)multi=false;else{multi=true;span=mapSpan();}try{cv.setPointerCapture(e.pointerId)}catch(_){}});
  cv.addEventListener('pointermove',e=>{if(!mapTouches.has(e.pointerId))return;mapTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(mapTouches.size>=2){const n=mapSpan();if(n>12&&span>12)mapZoom=clamp(mapZoom*n/span,.65,3.8);span=n;}});
  function mapRelease(e){if(!mapTouches.has(e.pointerId))return;if(e.type==='pointerup'&&!multi&&!trip&&!passenger()){const b=cv.getBoundingClientRect();target={x:(e.clientX-b.left-ox)/scale,z:(e.clientY-b.top-oy)/scale};}mapTouches.delete(e.pointerId);span=mapSpan();if(!mapTouches.size)multi=false;}
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,mapRelease);
  cv.addEventListener('wheel',e=>{e.preventDefault();mapZoom=clamp(mapZoom*Math.exp(-e.deltaY*.002),.65,3.8);},{passive:false});
  const draw=(now)=>{const dt=Math.min(.15,(now-last)/1000||.016);last=now;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h){requestAnimationFrame(draw);return;}const dpr=Math.min(devicePixelRatio||1,1.5);if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
    const on=k=>keys[k]||pulse[k]>now;let dx=(on('right')?1:0)-(on('left')?1:0),dz=(on('down')?1:0)-(on('up')?1:0);if(dx||dz)target=null;
    if(trip){trip.t+=dt;const duration=trip.mode==='bus'?14:8,f=Math.min(1,trip.t/duration);if(trip.mode==='bus')window.mlBus?.tick(f,trip.t);
      if(trip.mode==='bus'&&trip.z*trip.b.z<0){const k=f*3;loc.x=k<1?trip.x*(1-k):k<2?0:trip.b.x*(k-2);loc.z=k<1?trip.z:k<2?trip.z+(trip.b.z-trip.z)*(k-1):trip.b.z;}
      else{loc.x=trip.x+(trip.b.x-trip.x)*f;loc.z=trip.z+(trip.b.z-trip.z)*f;}info.textContent=trip.b.n+' · '+Math.max(0,Math.ceil(duration-trip.t))+'초';if(f>=1){if(trip.mode==='bus')window.mlBus?.end(trip.b.n);trip=null;mode.value='walk';mode.onchange();info.textContent='도착했습니다.';}}
    else if(!passenger()){if(target){dx=target.x-loc.x;dz=target.z-loc.z;if(Math.hypot(dx,dz)<1.6){target=null;dx=dz=0;}}const len=Math.hypot(dx,dz)||1;const v=speeds[mode.value];vel.x=dx/len*v;vel.z=dz/len*v;loc.x=Math.max(-295,Math.min(295,loc.x+vel.x*dt));loc.z=Math.max(-295,Math.min(295,loc.z+vel.z*dt));info.textContent=Math.round(Math.hypot(vel.x,vel.z)*3.6)+' km/h · 지도 터치 이동';}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#c1ccc1';ctx.fillRect(0,0,w,h);scale=Math.max(.9,Math.min(w,h)/440)*mapZoom;ox=w/2-loc.x*scale;oy=h/2-loc.z*scale;
    const rect=(x,z,ww,hh,col)=>{ctx.fillStyle=col;ctx.fillRect(ox+x*scale,oy+z*scale,ww*scale,hh*scale);};
    rect(-500,-42,1000,84,'#5795b7');for(const z of [-78,66,94,168,238,-96])rect(-320,z,640,11,'#78858d');for(const x of [-130,0,130])rect(x-5,-50,10,100,'#a3aab0');
    for(const b of blocks){rect(b.x+3,b.z+4,b.w,b.h,'#83958d');rect(b.x,b.z,b.w,b.h,b.c);}
    ctx.font='11px system-ui';ctx.textAlign='center';for(const p of [...points,...surface]){rect(p.x-4,p.z-4,8,8,points.includes(p)?'#14677a':'#2866b6');ctx.fillStyle='#173640';ctx.fillText(p.n,ox+p.x*scale,oy+p.z*scale-8);}
    for(const [n,x,z] of [['성수',240,-252],['홍대',-248,-252],['익선동',-55,-252]]){ctx.fillStyle='#684d30';ctx.fillText(n,ox+x*scale,oy+z*scale);}
    ctx.fillStyle='#142d44';ctx.beginPath();ctx.arc(w/2,h/2,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(({walk:'🚶',run:'🏃',bike:'🚲',car:'🚘',subway:'🚇',bus:'🚌',taxi:'🚕'})[mode.value],w/2,h/2+6);requestAnimationFrame(draw);
  };requestAnimationFrame(draw);
}
function showFallback(msg, reason) {
  if(/[?&](ride|demo)=bus(?:&|$)/.test(location.search)){startCompat();return;}
  const fb = $('fallback3d'), ld = $('loading3d'), hud = $('hud3d');
  if (ld) ld.classList.add('done');
  if (hud) hud.classList.add('hidden');
  if (msg && $('fbMsg')) $('fbMsg').textContent = msg;
  if(fb)fb.classList.remove('hidden');const dest=new URLSearchParams(location.search).get('destination');if(/^(burger|company|school|shop|realty|bank|park|home)$/.test(dest||'')){const link=document.createElement('a');link.className='fb-btn';link.textContent='목적지로 이동 (2D 호환)';link.href='./index.html?enter='+encodeURIComponent(dest)+'&view=2d&v=journey90';fb?.querySelector('.fb-card')?.append(link);}const compat=$('compatStart');if(compat)compat.onclick=startCompat;
  document.body.dataset.fallback = reason || '1';
  if (window.__sr3d && typeof window.__sr3d === 'object' && typeof window.__sr3d.info === 'function') { window.__sr3d.fallback = reason || '1'; window.__sr3d.ready = false; }
  else window.__sr3d = { ready: false, fallback: reason || '1' };
}

function webglOK() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return false;
    return true;
  } catch (e) { return false; }
}

if(new URLSearchParams(location.search).get('lite')==='1'){startCompat();return;}
if (!webglOK()) {
  startCompat();return;

}

(async function boot() {
  let THREE;
  try { THREE = await import('./vendor/three.module.min.js'); }
  catch (e1) {
    try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'); }
    catch (e2) { showFallback('3D 엔진(Three.js)을 불러오지 못했어요. 네트워크를 확인한 뒤 다시 열어 주세요.', 'no-engine'); return; }
  }
  let humanModel=null;
  try{const {GLTFLoader}=await import('./vendor/GLTFLoader.js?v=human50');const model=await Promise.race([new GLTFLoader().loadAsync('./seoul-human.glb?v=human50'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('human load timeout')),15000))]);humanModel=model.scene;document.body.dataset.humanRig='ready';}catch(e){document.body.dataset.humanRig='fallback';console.warn('Human model fallback',e);}
  let wardrobe=null;try{wardrobe=await import('./wardrobe.js?v=cloth71');}catch(e){console.warn('Wardrobe fallback',e);}
  let motion=null;try{motion=await import('./journey-motion.js?v=journey90');}catch(e){console.warn('Motion fallback',e);}
  try { init(THREE,humanModel,wardrobe,motion); }
  catch (err) {
    document.body.dataset.fallbackMsg = String((err && err.message) || err).slice(0, 240);
    showFallback('3D 서울을 준비하는 중 문제가 생겼어요. 2D 보드판은 그대로 즐길 수 있습니다.', 'init-error');
  }
})();

function init(THREE,humanModel,wardrobe,motion) {
  /* ======================================================================
     0. 상수 · 상태
     ====================================================================== */
  const WORLD = 300;                 // 도시 반경(±300 → 600×600 오픈월드)
  const RIVER_HALF = 42;             // 한강水面半幅 (z ∈ [-42, 42])
  const DECK_Y = 6.5;                // 대교 상판 높이
  const BRIDGES = [
    { id: 'seogang', name: '서강대교', x: -130, style: 'arch' },
    { id: 'hangang', name: '한강대교', x: 0, style: 'cable' },
    { id: 'jamsil', name: '잠실대교', x: 130, style: 'truss' },
  ];
  const BUILDING_META = {
    burger:  { emoji: '🍔', name: '버거·카페',        short: '버거',  blurb: '수제버거 · 카페 · 21가지 메뉴',            npc: '알바 매니저 김햇살',   entry: [-70, 118],  tags: ['수제버거', '카페', '21가지 메뉴'] },
    company: { emoji: '🏢', name: '회사·취업센터',     short: '회사',  blurb: '커리어 16단계 · 서울 단기 구인 8종',      npc: 'HR 팀장 박까칠',       entry: [48, 126],   tags: ['커리어 16단계', '사이드 프로젝트', '취업센터'] },
    school:  { emoji: '🎓', name: '대학교·평생교육원', short: '대학',  blurb: '부트캠프 → AI 자격증 → 학·석·박사',        npc: '열정 교수님 정연구',   entry: [-150, -116], tags: ['부트캠프', 'AI 자격증', '학·석·박사'] },
    shop:    { emoji: '👔', name: '쇼핑몰·백화점',     short: '쇼핑',  blurb: '패션·가전·자동차·여행·취미 33종',          npc: '스타일리스트 윤센스', entry: [-62, 140],  tags: ['패션', '가전', '자동차', '여행', '취미'] },
    realty:  { emoji: '🏠', name: '부동산·분양라운지', short: '부동산', blurb: '원룸·한옥·로프트·아파트 등 13종',        npc: '공인중개사 오능글',    entry: [-150, 109], tags: ['반지하', '오피스텔', '한강뷰', '펜트하우스'] },
    bank:    { emoji: '🏦', name: '프라이빗 뱅크',     short: '은행',  blurb: '예적금 · 대출 · ETF·주식 투자',            npc: '지점장 최냉철',       entry: [120, 110],  tags: ['예적금', '대출', 'ETF·주식'] },
    park:    { emoji: '🌳', name: '한강 공원·카페',    short: '공원',  blurb: '산책 · 러닝 · 피크닉 · 힐링 스파',          npc: '바리스타 겸 코치 한활력', entry: [-110, 65], tags: ['산책', '러닝', '피크닉', '힐링'] },
  };
  const BUILDING_ORDER = ['burger', 'company', 'school', 'shop', 'realty', 'bank', 'park'];
  const LANDMARKS = [
    { id: 'gangnam', emoji: '🏙️', name: '강남 마천루', pos: [150, 200] },
    { id: 'namsan',  emoji: '🗼', name: '남산타워',    pos: [75, -185] },
    { id: 'bridge',  emoji: '🌉', name: '한강대교',    pos: [0, 0] },
    { id: 'myeongdong', emoji: '🛍️', name: '명동 쇼핑거리', pos: [172, -130] },
    { id: 'apt',     emoji: '🏘️', name: '아파트 단지', pos: [-195, 205] },
    {id:'seongsu',emoji:'☕',name:'성수 연무장길',pos:[240,-252]},
    {id:'hongdae',emoji:'🎸',name:'홍대 걷고싶은거리',pos:[-248,-252]},
    {id:'ikseon',emoji:'🏮',name:'익선동 한옥골목',pos:[-55,-252]},
    { id: 'campus',  emoji: '🏫', name: '대학 캠퍼스',  pos: [-150, -150] },
  ];
  const HERO_PALETTES = {
    miki:   { name: '미키', skin: '#f0c4a0', hair: '#2b2119', coat: '#3f7fc1', accent: '#eaf2fb', shirt: '#f5f8fc', pants: '#26364b', shoes: '#e8edf3', scarf: '#ffcf6b', trim: '#cfe2f6', hairStyle: 'short', glasses: false, coatLen: 0.88 },
    sujin:  { name: '수진', skin: '#f4cdb0', hair: '#191318', coat: '#1a1c23', accent: '#d9b86a', shirt: '#efe6d2', pants: '#15171d', shoes: '#0e0f13', scarf: '#d4af37', trim: '#d4af37', hairStyle: 'long',  glasses: false, coatLen: 1.04 },
    gihong: { name: '기홍', skin: '#edc39f', hair: '#231c17', coat: '#7466b3', accent: '#e9e6f6', shirt: '#f2f0fb', pants: '#2a2f45', shoes: '#5b5147', scarf: '#9fe0c5', trim: '#b9aef0', hairStyle: 'short', glasses: true,  coatLen: 0.94 },
    jimin:  { name: '지민', skin: '#f5d1b7', hair: '#3a2a20', coat: '#f0e7d6', accent: '#8fd6c2', shirt: '#1f2937', pants: '#22252e', shoes: '#3b302a', scarf: '#86d3bf', trim: '#c8b893', hairStyle: 'long',  glasses: false, coatLen: 1.02 },
  };
  const CHAR_IDS = ['miki', 'sujin', 'gihong', 'jimin'];
  const OUTFIT_NAMES = ['낡은 트레이닝복', '데일리룩', '스트릿 OOTD', '네이비 정장', 'CEO 테일러드'];

  /* 저장된 2D 게임 상태(캐릭터·의상)와 테마를 이어받는다 */
  function readSave() { try { const raw = localStorage.getItem('mickey-life-save-v4'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
  const save = readSave();
  let charId = qs.get('char') && HERO_PALETTES[qs.get('char')] ? qs.get('char') : ((save && HERO_PALETTES[save.charId]) ? save.charId : 'miki');
  let outfitLv = qs.get('outfit') !== null ? clamp(parseInt(qs.get('outfit'), 10) || 0, 0, 4) : (save && typeof save.clothing === 'number' ? clamp(save.clothing, 0, 4) : 1);
  let isNight = qs.get('night') === '1' ? true : (qs.get('night') === '0' ? false : (function () { try { return localStorage.getItem('mickey-life-theme') === 'dark'; } catch (e) { return false; } })());
  let nightMix = isNight ? 1 : 0;     // 0 = 낮, 1 = 밤 (부드럽게 보간)
  let windLevel = 0.4;                // 0..1
  let camMode = 'follow';             // follow | drone | first
  let camYaw=-Math.PI/2,camPitch=.22,camDist=4.4,droneDist=34;
  let showGuides = qs.get('guides') === '1';
  let fpPitch=0,firstZoom=64,vehicleZoom=1,trainZoom=70,vehicleLook=0;
  const lookStick={id:null,x:0,y:0};
  let gameClock=Date.UTC(2027,0,2,isNight?21:10,0),clockPaused=false,clockAuto=true,clockLastShown=-1,clockSaveAt=0;
  try{const raw=JSON.parse(localStorage.getItem(CLOCK_KEY)||'null');if(raw&&Number.isFinite(raw.ms)&&raw.ms>=Date.UTC(2027,0,1)&&raw.ms<Date.UTC(2100,0,1)){gameClock=raw.ms;clockPaused=!!raw.paused;clockAuto=raw.auto!==false;}}catch(_){}
  function clockStore(){try{localStorage.setItem(CLOCK_KEY,JSON.stringify({ms:gameClock,paused:clockPaused,auto:clockAuto}));}catch(_){}}
  function clockFields(){const d=new Date(gameClock);$('worldDate').value=d.toISOString().slice(0,10);$('worldTime').value=d.toISOString().slice(11,16);$('clockPause').checked=clockPaused;$('clockAuto').checked=clockAuto;}
  function clockTick(dt,force=false){if(!clockPaused)gameClock+=dt*60000;gameClock=Math.min(gameClock,Date.UTC(2099,11,31,23,59));const min=Math.floor(gameClock/60000);if(force||min!==clockLastShown){clockLastShown=min;const d=new Date(gameClock),date=d.toISOString().slice(0,10).replaceAll('-','.'),time=d.toISOString().slice(11,16);$('worldClock').textContent='📅 '+date+' · '+time;const dark=d.getUTCHours()<6||d.getUTCHours()>=19;if(clockAuto&&dark!==isNight)setNight(dark);}clockSaveAt+=dt;if(clockSaveAt>=5||force){clockSaveAt=0;clockStore();}}
  window.addEventListener('pagehide',clockStore);
  const state = { ready: false, fps: 0, quality: 'high', fpsLowT: 0, degradeStep: 0, t: 0 };

  /* ======================================================================
     1. 유틸 — 시드 RNG · Value Noise
     ====================================================================== */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function fbm(x, y, oct) {
    let s = 0, amp = 0.5, f = 1, norm = 0;
    for (let i = 0; i < oct; i++) { s += vnoise(x * f, y * f) * amp; norm += amp; f *= 2.03; amp *= 0.5; }
    return s / norm;
  }
  function hexColor(h) { return new THREE.Color(h); }

  /* ======================================================================
     2. 캔버스 텍스처 팩토리 (PBR 맵을 코드로 합성)
     ====================================================================== */
  const TEX = { count: 0 };
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function canvasTexture(w, h, draw, opts = {}) {
    const c = makeCanvas(w, h); const ctx = c.getContext('2d'); draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = opts.clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    t.anisotropy = opts.aniso !== undefined ? opts.aniso : 4;
    if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    t.needsUpdate = true; TEX.count++;
    return t;
  }

  /* --- 2.1 아스팔트 (알베도·러프니스·범프) --- */
  const asphaltMap = canvasTexture(256, 256, (ctx, w, h) => {
    const R = mulberry32(101);
    ctx.fillStyle = '#343941'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) { const g = 90 + (R() * 90 | 0); ctx.fillStyle = `rgba(${g},${g},${g + 5},${0.05 + R() * 0.13})`; ctx.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgba(18,20,24,${0.1 + R() * 0.12})`; ctx.beginPath(); ctx.ellipse(R() * w, R() * h, 22 + R() * 46, 10 + R() * 24, R() * 3, 0, TAU); ctx.fill(); }
  });
  const asphaltRough = canvasTexture(256, 256, (ctx, w, h) => {
    const im = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = clamp(0.78 + (fbm((i % w) / 26, ((i / w) | 0) / 26, 3) - 0.5) * 0.34 + (Math.random() - 0.5) * 0.06, 0, 1) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  }, { linear: true });
  const asphaltBump = canvasTexture(256, 256, (ctx, w, h) => {
    const im = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = clamp(0.45 + (hash2((i % w) * 0.7, ((i / w) | 0) * 0.7) - 0.5) * 0.7 + (fbm((i % w) / 40, ((i / w) | 0) / 40, 3) - 0.5) * 0.3, 0, 1) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  }, { linear: true });

  /* --- 2.2 도로(차선 포함) — U: 도로 폭, V: 진행 방향 --- */
  const roadMap = canvasTexture(256, 512, (ctx, w, h) => {
    const R = mulberry32(202);
    ctx.fillStyle = '#2f343b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) { const g = 96 + (R() * 74 | 0); ctx.fillStyle = `rgba(${g},${g},${g + 4},${0.05 + R() * 0.11})`; ctx.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    ctx.fillStyle = 'rgba(240,238,226,.88)'; ctx.fillRect(7, 0, 5, h); ctx.fillRect(w - 12, 0, 5, h);
    ctx.fillStyle = 'rgba(240,190,66,.92)'; ctx.fillRect(w / 2 - 8, 0, 4, h); ctx.fillRect(w / 2 + 4, 0, 4, h);
    ctx.fillStyle = 'rgba(238,241,246,.78)';
    for (const u of [0.27, 0.73]) for (let y = 0; y < h; y += 128) ctx.fillRect(u * w - 2.5, y + 14, 5, 68);
  });

  /* --- 2.3 보도블록 (알베도·범프) --- */
  const sidewalkMap = canvasTexture(256, 256, (ctx, w, h) => {
    const R = mulberry32(303); const n = 4, s = w / n;
    ctx.fillStyle = '#a7adb4'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const l = 178 + (R() * 30 | 0); ctx.fillStyle = `rgb(${l},${l - 2},${l - 7})`; ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      for (let k = 0; k < 18; k++) { const g = 150 + (R() * 60 | 0); ctx.fillStyle = `rgba(${g},${g},${g},.25)`; ctx.fillRect(x * s + 2 + R() * (s - 6), y * s + 2 + R() * (s - 6), 2, 2); }
    }
    ctx.strokeStyle = 'rgba(88,94,102,.7)'; ctx.lineWidth = 3;
    for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
  });
  const sidewalkBump = canvasTexture(256, 256, (ctx, w, h) => {
    const n = 4, s = w / n; ctx.fillStyle = '#b8b8b8'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#303030'; ctx.lineWidth = 4;
    for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
    const R = mulberry32(304); for (let i = 0; i < 1600; i++) { const g = 150 + R() * 80 | 0; ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(R() * w, R() * h, 2, 2); }
  }, { linear: true });

  /* --- 2.4 잔디 --- */
  const grassMap = canvasTexture(256, 256, (ctx, w, h) => {
    const R = mulberry32(404);
    ctx.fillStyle = '#4f7a3c'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = R() * w, y = R() * h; const hue = 92 + R() * 34, li = 24 + R() * 26;
      ctx.strokeStyle = `hsla(${hue},${34 + R() * 22}%,${li}%,${0.35 + R() * 0.4})`; ctx.lineWidth = 1 + R();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 3, y - 2 - R() * 4); ctx.stroke();
    }
    for (let i = 0; i < 10; i++) { ctx.fillStyle = `rgba(70,110,50,${0.12 + R() * 0.12})`; ctx.beginPath(); ctx.ellipse(R() * w, R() * h, 20 + R() * 40, 14 + R() * 26, R() * 3, 0, TAU); ctx.fill(); }
  });
  const grassRough = canvasTexture(128, 128, (ctx, w, h) => {
    const im = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = clamp(0.86 + (hash2((i % w) * 0.9, ((i / w) | 0) * 0.9) - 0.5) * 0.22, 0, 1) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  }, { linear: true });

  /* --- 2.5 콘크리트 루프 · 벽 --- */
  const roofMap = canvasTexture(128, 128, (ctx, w, h) => {
    const R = mulberry32(505); ctx.fillStyle = '#8f939a'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const g = 120 + R() * 60 | 0; ctx.fillStyle = `rgba(${g},${g},${g + 4},.25)`; ctx.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
    ctx.fillStyle = 'rgba(60,64,70,.35)'; for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 2);
  });

  /* --- 2.6 한강 물결 노멀맵 (코드 생성 height→normal) --- */
  const waterNormalMap = (function () {
    const S = 256; const height = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S, v = y / S;
      let hgt = 0;
      hgt += Math.sin((u * 3 + v * 2) * TAU) * 0.24;
      hgt += Math.sin((u * 5 - v * 4) * TAU + 1.3) * 0.16;
      hgt += Math.sin((u * 9 + v * 7) * TAU + 0.4) * 0.09;
      hgt += (vnoise(u * 22, v * 22) - 0.5) * 0.28;
      hgt += (vnoise(u * 46, v * 46) - 0.5) * 0.12;
      height[y * S + x] = hgt;
    }
    return canvasTexture(S, S, (ctx, w, h) => {
      const im = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const l = height[y * S + ((x + S - 1) % S)], r = height[y * S + ((x + 1) % S)];
        const u = height[((y + S - 1) % S) * S + x], d = height[((y + 1) % S) * S + x];
        const nx = (l - r) * 2.6, ny = (u - d) * 2.6, nz = 1;
        const len = Math.hypot(nx, ny, nz) || 1;
        const i = (y * w + x) * 4;
        im.data[i] = (nx / len * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / len * 0.5 + 0.5) * 255; im.data[i + 2] = (nz / len * 0.5 + 0.5) * 255; im.data[i + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
    }, { linear: true });
  })();
  waterNormalMap.repeat.set(20, 4.5);

  /* --- 2.7 원단(패브릭) 텍스처 — 클로스 시뮬레이션용 --- */
  const fabricMap = canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#ededed'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(105,105,105,.62)'; ctx.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(60,60,60,.3)';
    for (let i = -h; i < w; i += 8) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke(); }
  });
  fabricMap.repeat.set(3, 5);
  const fabricBump = canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) { ctx.fillStyle = 'rgba(40,40,40,.8)'; ctx.fillRect(i, 0, 1.5, h); ctx.fillRect(0, i, w, 1.5); }
    ctx.fillStyle = 'rgba(210,210,210,.4)'; for (let i = 2; i < w; i += 4) { ctx.fillRect(i, 0, 1, h); ctx.fillRect(0, i, w, 1); }
  }, { linear: true });
  fabricBump.repeat.set(3, 5);
  const fabricRough = canvasTexture(64, 64, (ctx, w, h) => {
    const im = ctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = clamp(0.82 + (hash2((i % w) * 0.8, ((i / w) | 0) * 0.8) - 0.5) * 0.24, 0, 1) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  }, { linear: true });
  fabricRough.repeat.set(3, 5);

  /* --- 2.8 파사드(건물 외벽) PBR 세트 — 스타일별 5맵 --- */
  const FACADE_TILE = { bays: 8, floors: 4, W: 512, H: 256 };
  const FACADE_STYLES = {
    glassBlue: { kind: 'glass',   physical: true,  frame: '#c4cdd8', spandrel: '#3d546b', glassA: '#94c4e8', glassB: '#2c5a86', lit: 0.40, warm: '#ffd89b', cool: '#cfe6ff', env: 1.45 },
    glassDark: { kind: 'glass',   physical: true,  frame: '#c9a34a', spandrel: '#18222f', glassA: '#35587d', glassB: '#0d1a2b', lit: 0.36, warm: '#ffcf8a', cool: '#bcd8ff', env: 1.55 },
    concrete:  { kind: 'punched', physical: false, wall: '#c8c1b2', wall2: '#b0a897', glassA: '#6484a1', glassB: '#22324a', lit: 0.34, warm: '#ffd9a0', cool: '#d6e8ff', env: 0.65 },
    apartment: { kind: 'apt',     physical: false, wall: '#dbd6c9', wall2: '#c1baa8', glassA: '#7290ab', glassB: '#26384e', lit: 0.44, warm: '#ffdcaa', cool: '#d9eaff', env: 0.65 },
    brick:     { kind: 'brick',   physical: false, wall: '#9d6049', wall2: '#7d4935', glassA: '#5f7d99', glassB: '#1f2f42', lit: 0.5,  warm: '#ffd596', cool: '#d5e6ff', env: 0.5 },
    wood:      { kind: 'wood',    physical: false, wall: '#a97548', wall2: '#7f5430', glassA: '#9ec6e0', glassB: '#2d5474', lit: 0.72, warm: '#ffd89b', cool: '#ffe9c4', env: 0.6 },
  };
  function buildFacadeSet(name) {
    const cfg = FACADE_STYLES[name];
    const { bays, floors, W, H } = FACADE_TILE; const cw = W / bays, ch = H / floors;
    const seed = name.split('').reduce((s, c) => s + c.charCodeAt(0), 7);
    function eachCell(fn) { for (let fy = 0; fy < floors; fy++) for (let bx = 0; bx < bays; bx++) fn(bx * cw, fy * ch, cw, ch, bx, fy, hash2(bx * 7.3 + seed, fy * 5.1 + seed * 0.3)); }

    /* 알베도 */
    const map = canvasTexture(W, H, (ctx, w, h) => {
      const R = mulberry32(seed);
      if (cfg.kind === 'glass') {
        ctx.fillStyle = cfg.frame; ctx.fillRect(0, 0, w, h);
        eachCell((x, y, cw2, ch2, bx, fy, hsh) => {
          const g = ctx.createLinearGradient(x, y, x + cw2 * 0.4, y + ch2);
          const t = 0.82 + hsh * 0.36;
          g.addColorStop(0, shade(cfg.glassA, t + 0.12)); g.addColorStop(0.55, shade(cfg.glassB, t + 0.1)); g.addColorStop(1, shade(cfg.glassB, t * 0.86));
          ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, cw2 - 6, ch2 - 12);
          ctx.fillStyle = 'rgba(40,52,66,.9)'; ctx.fillRect(x, y + ch2 - 11, cw2, 11);
          ctx.fillStyle = 'rgba(255,255,255,.16)';
          ctx.beginPath(); ctx.moveTo(x + 6, y + ch2 - 14); ctx.lineTo(x + cw2 * 0.52, y + 3); ctx.lineTo(x + cw2 * 0.72, y + 3); ctx.lineTo(x + 6 + cw2 * 0.2, y + ch2 - 14); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(20,28,38,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 3.5, y + 3.5, cw2 - 7, ch2 - 13);
        });
      } else if (cfg.kind === 'punched' || cfg.kind === 'apt') {
        ctx.fillStyle = cfg.wall; ctx.fillRect(0, 0, w, h);
        eachCell((x, y, cw2, ch2, bx, fy, hsh) => {
          ctx.fillStyle = hsh > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(70,64,52,.06)'; ctx.fillRect(x, y, cw2, ch2);
          const winW = cfg.kind === 'apt' ? cw2 - 12 : cw2 - 26, winH = cfg.kind === 'apt' ? ch2 - 24 : ch2 - 26;
          const wx = x + (cw2 - winW) / 2, wy = y + 10;
          const g = ctx.createLinearGradient(wx, wy, wx, wy + winH);
          g.addColorStop(0, shade(cfg.glassA, 0.85 + hsh * 0.3)); g.addColorStop(1, shade(cfg.glassB, 0.9 + hsh * 0.2));
          ctx.fillStyle = g; ctx.fillRect(wx, wy, winW, winH);
          ctx.strokeStyle = 'rgba(38,44,54,.85)'; ctx.lineWidth = 2.5; ctx.strokeRect(wx, wy, winW, winH);
          ctx.fillStyle = 'rgba(30,36,46,.55)'; ctx.fillRect(wx + winW / 2 - 1, wy, 2, winH);
          if (cfg.kind === 'apt') { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(wx - 2, wy + winH + 2, winW + 4, 3); ctx.fillStyle = 'rgba(60,62,66,.5)'; ctx.fillRect(wx - 2, wy + winH + 5, winW + 4, 1.5); }
          else { ctx.fillStyle = 'rgba(70,64,52,.35)'; ctx.fillRect(wx - 4, wy + winH + 2, winW + 8, 3); }
        });
      } else if (cfg.kind === 'brick') {
        ctx.fillStyle = cfg.wall; ctx.fillRect(0, 0, w, h);
        const R2 = mulberry32(seed + 3);
        for (let row = 0; row < h; row += 8) for (let col = -8; col < w; col += 16) { const off = (row / 8) % 2 ? 8 : 0; ctx.fillStyle = `rgba(${R2() > 0.5 ? '255,236,214' : '50,26,18'},${0.05 + R2() * 0.1})`; ctx.fillRect(col + off, row, 15, 7); }
        ctx.strokeStyle = 'rgba(60,34,24,.4)'; ctx.lineWidth = 1; for (let row = 0; row < h; row += 8) { ctx.beginPath(); ctx.moveTo(0, row); ctx.lineTo(w, row); ctx.stroke(); }
        eachCell((x, y, cw2, ch2, bx, fy, hsh) => {
          const winW = cw2 - 24, winH = ch2 - 22, wx = x + 12, wy = y + 14;
          ctx.fillStyle = '#d9cfb8'; ctx.fillRect(wx - 4, wy - 6, winW + 8, 6);
          const g = ctx.createLinearGradient(wx, wy, wx, wy + winH);
          g.addColorStop(0, shade(cfg.glassA, 0.8 + hsh * 0.25)); g.addColorStop(1, shade(cfg.glassB, 0.9));
          ctx.fillStyle = g; ctx.fillRect(wx, wy, winW, winH);
          ctx.beginPath(); ctx.arc(wx + winW / 2, wy, winW / 2, Math.PI, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(30,24,20,.7)'; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, winW, winH);
          ctx.fillStyle = 'rgba(230,222,200,.55)'; ctx.fillRect(wx - 6, wy + winH + 2, winW + 12, 4);
        });
      } else { /* wood */
        ctx.fillStyle = cfg.wall; ctx.fillRect(0, 0, w, h);
        const R3 = mulberry32(seed + 5);
        for (let x = 0; x < w; x += 8) { ctx.fillStyle = `rgba(${R3() > 0.5 ? '255,224,186' : '48,28,12'},${0.08 + R3() * 0.14})`; ctx.fillRect(x, 0, 6, h); }
        eachCell((x, y, cw2, ch2, bx, fy, hsh) => {
          const winW = cw2 - 10, winH = ch2 - 16, wx = x + 5, wy = y + 8;
          const g = ctx.createLinearGradient(wx, wy, wx, wy + winH);
          g.addColorStop(0, shade(cfg.glassA, 0.86 + hsh * 0.2)); g.addColorStop(1, shade(cfg.glassB, 0.92));
          ctx.fillStyle = g; ctx.fillRect(wx, wy, winW, winH);
          ctx.strokeStyle = 'rgba(36,26,16,.8)'; ctx.lineWidth = 3; ctx.strokeRect(wx, wy, winW, winH);
          ctx.fillStyle = 'rgba(30,24,18,.5)'; ctx.fillRect(wx + winW / 2 - 1.5, wy, 3, winH);
        });
      }
    });

    /* 야간 발광(켜진 창) 맵 */
    const emissiveMap = canvasTexture(W, H, (ctx, w, h) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      const Rs = mulberry32(seed + 17);
      eachCell((x, y, cw2, ch2, bx, fy, hsh) => {
        const on = Rs() < cfg.lit; if (!on) return;
        const warm = Rs() < 0.72; const base = warm ? cfg.warm : cfg.cool;
        const inset = cfg.kind === 'glass' ? [4, 4, cw2 - 8, ch2 - 14] : cfg.kind === 'apt' ? [8, 12, cw2 - 16, ch2 - 28] : cfg.kind === 'wood' ? [7, 10, cw2 - 14, ch2 - 20] : [14, 14, cw2 - 28, ch2 - 28];
        const bright = 0.55 + Rs() * 0.45;
        const g = ctx.createLinearGradient(x, y + inset[1], x, y + inset[1] + inset[3]);
        g.addColorStop(0, colorWithAlpha(base, bright)); g.addColorStop(1, colorWithAlpha(base, bright * 0.55));
        ctx.fillStyle = g; ctx.fillRect(x + inset[0], y + inset[1], inset[2], inset[3]);
      });
    });

    /* 러프니스 · 메탈릭 · 범프 */
    const roughMap = canvasTexture(W, H, (ctx, w, h) => {
      const glassR = cfg.kind === 'glass' ? 0.07 : 0.12, frameR = cfg.kind === 'glass' ? 0.52 : 0.86;
      ctx.fillStyle = gray(frameR); ctx.fillRect(0, 0, w, h);
      eachCell((x, y, cw2, ch2) => {
        ctx.fillStyle = gray(glassR);
        if (cfg.kind === 'glass') ctx.fillRect(x + 3, y + 3, cw2 - 6, ch2 - 14);
        else if (cfg.kind === 'apt') ctx.fillRect(x + 6, y + 10, cw2 - 12, ch2 - 24);
        else if (cfg.kind === 'wood') ctx.fillRect(x + 5, y + 8, cw2 - 10, ch2 - 16);
        else ctx.fillRect(x + 13, y + 10, cw2 - 26, ch2 - 26);
      });
    }, { linear: true });
    const metalMap = canvasTexture(W, H, (ctx, w, h) => {
      const glassM = cfg.kind === 'glass' ? 0.86 : 0.72, frameM = cfg.kind === 'glass' ? 0.55 : 0.04;
      ctx.fillStyle = gray(frameM); ctx.fillRect(0, 0, w, h);
      eachCell((x, y, cw2, ch2) => {
        ctx.fillStyle = gray(glassM);
        if (cfg.kind === 'glass') ctx.fillRect(x + 3, y + 3, cw2 - 6, ch2 - 14);
        else if (cfg.kind === 'apt') ctx.fillRect(x + 6, y + 10, cw2 - 12, ch2 - 24);
        else if (cfg.kind === 'wood') ctx.fillRect(x + 5, y + 8, cw2 - 10, ch2 - 16);
        else ctx.fillRect(x + 13, y + 10, cw2 - 26, ch2 - 26);
      });
    }, { linear: true });
    const bumpMap = canvasTexture(W, H, (ctx, w, h) => {
      ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, w, h);
      eachCell((x, y, cw2, ch2) => {
        ctx.fillStyle = '#3a3a3a';
        if (cfg.kind === 'glass') ctx.fillRect(x + 3, y + 3, cw2 - 6, ch2 - 14);
        else if (cfg.kind === 'apt') ctx.fillRect(x + 6, y + 10, cw2 - 12, ch2 - 24);
        else if (cfg.kind === 'wood') ctx.fillRect(x + 5, y + 8, cw2 - 10, ch2 - 16);
        else ctx.fillRect(x + 13, y + 10, cw2 - 26, ch2 - 26);
        ctx.fillStyle = '#e6e6e6'; ctx.fillRect(x, y, cw2, 2.5);
      });
    }, { linear: true });

    const params = {
      map, emissiveMap, roughnessMap: roughMap, metalnessMap: metalMap, bumpMap,
      bumpScale: cfg.kind === 'glass' ? 0.035 : 0.06,
      roughness: 1.0, metalness: 1.0,
      emissive: new THREE.Color(0xffffff), emissiveIntensity: 0,
      envMapIntensity: cfg.env,
    };
    const mat = cfg.physical
      ? new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: 0.55, clearcoatRoughness: 0.18 }, params))
      : new THREE.MeshStandardMaterial(params);
    mat.name = 'facade_' + name;
    mat.userData.pbr = true;
    return mat;
  }
  function shade(hex, f) {
    const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
    c.setHSL(hsl.h, clamp(hsl.s * (0.9 + (f - 1) * 0.4), 0, 1), clamp(hsl.l * f, 0, 1)); return '#' + c.getHexString();
  }
  function gray(v) { const b = Math.round(clamp(v, 0, 1) * 255); return `rgb(${b},${b},${b})`; }
  function colorWithAlpha(hex, a) { const c = new THREE.Color(hex); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${clamp(a, 0, 1)})`; }

  const facadeMats = {}; Object.keys(FACADE_STYLES).forEach((k) => { facadeMats[k] = buildFacadeSet(k); });
  const facadeList = Object.values(facadeMats);
  TEX.facadeSets = Object.keys(facadeMats).length;

  /* 공용 PBR 머티리얼 */
  const roofMat = new THREE.MeshStandardMaterial({ map: roofMap, bumpMap: roofMap, bumpScale: 0.04, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.5 });
  roofMat.userData.pbr = true;
  const groundAsphaltMat = new THREE.MeshStandardMaterial({ map: asphaltMap, roughnessMap: asphaltRough, bumpMap: asphaltBump, bumpScale: 0.05, roughness: 1.0, metalness: 0.02, envMapIntensity: 0.5 });
  groundAsphaltMat.userData.pbr = true;
  const roadMat = new THREE.MeshStandardMaterial({ map: roadMap, roughnessMap: asphaltRough, bumpMap: asphaltBump, bumpScale: 0.04, roughness: 1.0, metalness: 0.02, envMapIntensity: 0.55 });
  roadMat.userData.pbr = true;
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkMap, bumpMap: sidewalkBump, bumpScale: 0.07, roughnessMap: asphaltRough, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.45, color: 0xbfc2c4 });
  sidewalkMat.userData.pbr = true;
  const grassMat = new THREE.MeshStandardMaterial({ map: grassMap, roughnessMap: grassRough, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.35, color: 0xbccbb1 });
  grassMat.userData.pbr = true;
  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x2f86c2, roughness: 0.14, metalness: 0.02, clearcoat: 0.55, clearcoatRoughness: 0.08, normalMap: waterNormalMap, normalScale: new THREE.Vector2(1.2, 1.2), envMapIntensity: 0.85 });
  waterMat.userData.pbr = true;
  const concreteMat = new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.9, metalness: 0.04, envMapIntensity: 0.5 });
  concreteMat.userData.pbr = true;
  const steelRedMat = new THREE.MeshStandardMaterial({ color: 0xb6402f, roughness: 0.42, metalness: 0.65, envMapIntensity: 1.0 });
  const steelWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf2, roughness: 0.36, metalness: 0.6, envMapIntensity: 1.0 });
  const steelBlueMat = new THREE.MeshStandardMaterial({ color: 0x6f8aa6, roughness: 0.45, metalness: 0.62, envMapIntensity: 1.0 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xdfe7f0, roughness: 0.4, metalness: 0.55, envMapIntensity: 1.0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a6a42, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.4 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x8a5a34, roughness: 0.8, metalness: 0.03, envMapIntensity: 0.4 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.5, metalness: 0.7, envMapIntensity: 0.8 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e4, emissive: new THREE.Color(0xffc879), emissiveIntensity: 0, roughness: 0.4, metalness: 0.2 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff5a4a, emissive: new THREE.Color(0xff3b2e), emissiveIntensity: 1.4, roughness: 0.4 });
  const windowWarmMat = new THREE.MeshStandardMaterial({ color: 0x7c8b98, emissive: new THREE.Color(0xffbe6a), emissiveIntensity: 0, roughness: 0.3, metalness: 0.25, envMapIntensity: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.3 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0.0, flatShading: false, envMapIntensity: 0.35 });
  const leafCardTexture=canvasTexture(256,256,(ctx,w,h)=>{
    const rr=mulberry32(844);ctx.clearRect(0,0,w,h);
    for(let i=0;i<90;i++){const a=rr()*TAU,r=Math.sqrt(rr())*w*.43,x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r,ang=rr()*TAU,l=7+rr()*14;
      ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.fillStyle=['#547f38','#6a9145','#8da654','#3e672e','#799a4c'][Math.floor(rr()*5)];ctx.beginPath();ctx.moveTo(-l,0);ctx.quadraticCurveTo(0,l*.62,l,0);ctx.quadraticCurveTo(0,-l*.62,-l,0);ctx.fill();ctx.strokeStyle='#aec47a65';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-l*.8,0);ctx.lineTo(l*.8,0);ctx.stroke();ctx.restore();
    }
  },{clampEdge:true});
  leafMat.map=leafCardTexture;leafMat.alphaTest=.49;leafMat.side=THREE.DoubleSide;leafMat.roughness=1;
  const carGlassMat = new THREE.MeshStandardMaterial({ color: 0x14202e, roughness: 0.12, metalness: 0.7, envMapIntensity: 1.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9, metalness: 0.0 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xd8c08c, roughness: 0.98, metalness: 0.0, envMapIntensity: 0.3 });
  const hillMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0, envMapIntensity: 0.35 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b8d90, roughness: 0.9, metalness: 0.05, envMapIntensity: 0.4 });
  const towerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.45, metalness: 0.25, envMapIntensity: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af5e, roughness: 0.28, metalness: 0.9, envMapIntensity: 1.3 });

  /* Photographic-style atlas, asynchronously applied to existing PBR materials. */
  const photoAtlas = new Image();
  photoAtlas.onload = () => {
    const half=photoAtlas.naturalWidth/2,vh=photoAtlas.naturalHeight/2;
    function paint(tex,col,row,repeatX,overlay){
      const c=tex.image,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
      for(let x=0;x<repeatX;x++)ctx.drawImage(photoAtlas,col*half+2,row*vh+2,half-4,vh-4,x*c.width/repeatX,0,c.width/repeatX,c.height);
      if(overlay)overlay(ctx,c.width,c.height);tex.needsUpdate=true;
    }
    for(const k of ['glassBlue','glassDark','apartment','concrete']){
      const m=facadeMats[k];paint(m.map,k.startsWith('glass')?0:1,0,2);
      m.color.setHex(k==='glassDark'?0xc0c8d0:k==='concrete'?0xe5e1db:0xffffff);
      m.envMapIntensity=k.startsWith('glass')?.85:.48;m.bumpScale=.018;m.needsUpdate=true;
    }
    paint(asphaltMap,0,1,1);
    paint(roadMap,0,1,1,(ctx,w,h)=>{
      ctx.fillStyle='rgba(225,221,211,.86)';ctx.fillRect(7,0,4,h);ctx.fillRect(w-11,0,4,h);
      ctx.fillStyle='rgba(234,181,65,.90)';ctx.fillRect(w/2-7,0,3,h);ctx.fillRect(w/2+4,0,3,h);
      ctx.fillStyle='rgba(235,231,220,.78)';
      for(const u of [.27,.73])for(let y=0;y<h;y+=128)ctx.fillRect(u*w-2,y+14,4,66);
    });
    paint(sidewalkMap,1,1,1);sidewalkMat.color.setHex(0xffffff);
    document.body.dataset.photoAtlas='ready';
  };
  photoAtlas.onerror=()=>{document.body.dataset.photoAtlas='fallback';};
  photoAtlas.src='./seoul-realistic-atlas.webp';

  /* ======================================================================
     3. 렌더러 · 씬 · 카메라 · 하늘 · 환경맵 · 조명
     ====================================================================== */
  const canvas = $('gl3d');
  function detectSoftwareGL() {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const nm = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
      return /swiftshader|llvmpipe|software|basic render/i.test(nm);
    } catch (e) { return false; }
  }
  const isSoftGPU=detectSoftwareGL(),mobileGPU=window.matchMedia('(pointer: coarse)').matches||window.innerWidth<900;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!isSoftGPU,powerPreference:'high-performance',alpha:false});
  const baseDPR=Math.min(window.devicePixelRatio||1,isSoftGPU?.85:mobileGPU?1.25:1.75);
  let visualMode='auto';
  renderer.setPixelRatio(baseDPR);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled=!(mobileGPU||isSoftGPU);
  renderer.shadowMap.type = isSoftGPU ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 1500);
  camera.position.set(30, 9, 78);
  const fog = new THREE.FogExp2(0xcfe2f2, 0.0017);
  scene.fog = fog;

  /* --- 하늘 셰이더 (낮 ☀️ / 밤 🌙 · 별 · 도시 야경 글로우) --- */
  const SUN_DIR = new THREE.Vector3(0.60, 0.39, 0.45).normalize();
  const MOON_DIR = new THREE.Vector3(-0.42, 0.5, -0.44).normalize();
  const SKY_VS = `
    varying vec3 vDir;
    void main(){
      vDir = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  const SKY_FS = `
    precision highp float;
    varying vec3 vDir;
    uniform vec3 uTopDay, uTopNight, uHorDay, uHorNight, uBotDay, uBotNight, uSunColDay, uMoonCol, uSunDirDay, uMoonDir;
    uniform float uNight, uTime;
    float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float noise3(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
      return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    float cloudNoise(vec3 p){return noise3(p)*.52+noise3(p*2.05)*.26+noise3(p*4.12)*.13+noise3(p*8.25)*.065;}
    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 top = mix(uTopDay, uTopNight, uNight);
      vec3 hor = mix(uHorDay, uHorNight, uNight);
      vec3 bot = mix(uBotDay, uBotNight, uNight);
      float k = pow(clamp(h, 0.0, 1.0), 0.52);
      vec3 col = mix(hor, top, k);
      col = mix(col, bot, smoothstep(0.0, -0.28, h));
      float sd = max(dot(d, normalize(uSunDirDay)), 0.0);
      float sunDisc = smoothstep(0.9990, 0.9996, sd);
      float glow = pow(sd, 180.0) * 0.9 + pow(sd, 14.0) * 0.2;
      col += uSunColDay * (sunDisc * 4.0 + glow) * (1.0 - uNight * 0.93);
      float md = max(dot(d, normalize(uMoonDir)), 0.0);
      col += uMoonCol * (smoothstep(0.9992, 0.99965, md) * 2.3 + pow(md, 70.0) * 0.24) * uNight;
      if (uNight > 0.01 && h > 0.0) {
        vec3 g = floor(d * 260.0);
        float n = hash13(g);
        float tw = 0.55 + 0.45 * sin(uTime * 2.2 + n * 120.0);
        float star = step(0.9972, n) * tw;
        col += vec3(0.9, 0.94, 1.0) * star * uNight * smoothstep(0.02, 0.3, h) * 1.15;
      }
      col += vec3(0.72, 0.42, 0.18) * uNight * exp(-abs(h) * 13.0) * 0.42;
      vec3 cloudP=vec3(d.x/(max(.12,h)+.25),d.z/(max(.12,h)+.25),.7)*5.0;
      cloudP.x+=uTime*.008;
      float density=cloudNoise(cloudP), cloud=smoothstep(.46,.65,density)*smoothstep(.02,.16,h);
      vec3 cloudCol=mix(vec3(.40,.47,.53),vec3(.96,.95,.91),smoothstep(.43,.68,density));
      cloudCol=mix(cloudCol,vec3(.055,.065,.085),uNight);
      col=mix(col,cloudCol,cloud*.84);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`;
  function makeSkyMaterial(nightVal) {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
      uniforms: {
        uTopDay: { value: new THREE.Color(0x79a5c4) }, uTopNight: { value: new THREE.Color(0x040817) },
        uHorDay: { value: new THREE.Color(0xe1e3de) }, uHorNight: { value: new THREE.Color(0x16203c) },
        uBotDay: { value: new THREE.Color(0xbcd3e6) }, uBotNight: { value: new THREE.Color(0x080d1a) },
        uSunColDay: { value: new THREE.Color(0xfff3d6) }, uMoonCol: { value: new THREE.Color(0xdfe9ff) },
        uSunDirDay: { value: SUN_DIR.clone() }, uMoonDir: { value: MOON_DIR.clone() },
        uNight: { value: nightVal }, uTime: { value: 0 },
      },
      vertexShader: SKY_VS, fragmentShader: SKY_FS,
    });
  }
  const skyUniforms = makeSkyMaterial(nightMix).uniforms;
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: skyUniforms, vertexShader: SKY_VS, fragmentShader: SKY_FS,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 20), skyMat);
  skyMesh.renderOrder = -10; skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  /* --- PMREM 환경맵 (낮/밤) — PBR 반사광의 근원 --- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  function buildEnv(nightVal) {
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), makeSkyMaterial(nightVal)));
    const dir = nightVal ? MOON_DIR : SUN_DIR;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(nightVal ? 1.5 : 2.6, 12, 10), new THREE.MeshBasicMaterial({ color: nightVal ? 0xa9c4ff : 0xfff2c8, toneMapped: false }));
    orb.position.copy(dir).multiplyScalar(40); es.add(orb);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: nightVal ? 0x0a111f : 0x8b9086, toneMapped: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2; es.add(floor);
    const tex = pmrem.fromScene(es, 0.03).texture;
    es.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return tex;
  }
  const envDay = buildEnv(0), envNight = buildEnv(1);
  scene.environment = envDay;

  /* --- 조명 (낮 ☀️ ↔ 밤 🌙 동기화) --- */
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x8a8272, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 3.0);
  sun.position.set(70, 95, 52);
  sun.castShadow=renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(isSoftGPU ? 1024 : 2048, isSoftGPU ? 1024 : 2048);
  if (isSoftGPU) renderer.shadowMap.autoUpdate = false;
  sun.shadow.camera.left = -78; sun.shadow.camera.right = 78; sun.shadow.camera.top = 78; sun.shadow.camera.bottom = -78;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 340;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.055;
  scene.add(sun); scene.add(sun.target);
  const moon = new THREE.DirectionalLight(0x9db4ff, 0.0);
  moon.position.set(-80, 90, -85);
  scene.add(moon);
  const heroLight = new THREE.PointLight(0xffd9a0, 0, 18, 2);
  scene.add(heroLight);

  /* 색 보간용 임시 */
  const _c1 = new THREE.Color(), _c2 = new THREE.Color();
  function mixCol(hexA, hexB, t) { _c1.set(hexA); _c2.set(hexB); return _c1.lerp(_c2, t); }

  /* ======================================================================
     4. 월드 기초 — 지면 · 도로 · 한강 · 남산 지형 · 대교
     ====================================================================== */
  const world = new THREE.Group(); scene.add(world);
  const counts = { buildings: 0, towers: 0, landmarks: 0, trees: 0, leaves: 0, streetlights: 0, benches: 0, cables: 0, beams: 0, signs: 0, sprites: 0, meshes: 0, pbrMats: 0, instanced: 0 };
  const INST = { ac: [], antenna: [], beacon: [], bulbs: [], trunks: [], leaves: [], poles: [], arms: [], lamps: [], benchSeat: [], benchBack: [], benchLeg: [], railPost: [], cloud: [] };
  const BEAMS = { cable: [], red: [], white: [], blue: [], dark: [] };
  const _YAXIS = new THREE.Vector3(0, 1, 0);
  function beamMatrix(a, b, r) {
    const dir = new THREE.Vector3().subVectors(b, a); const len = Math.max(0.001, dir.length()); dir.multiplyScalar(1 / len);
    const q = new THREE.Quaternion().setFromUnitVectors(_YAXIS, dir);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    return new THREE.Matrix4().compose(mid, q, new THREE.Vector3(r, len, r));
  }
  function TRS(x, y, z, rotY, sx, sy, sz) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_YAXIS, rotY || 0), new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz));
  }

  /* 메시 카운트/그림자 헬퍼 */
  function addMesh(mesh, cast, recv) {
    if (cast) mesh.castShadow = true;
    if (recv !== false) mesh.receiveShadow = true;
    world.add(mesh); counts.meshes++;
    return mesh;
  }

  /* --- 4.1 지면 헬퍼 (UV 반복을 지오메트리에 직접 베이크) --- */
  function groundRect(x, z, w, d, mat, tile, y, rotY) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; const t = tile || 4;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w / t), uv.getY(i) * (d / t));
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y === undefined ? 0.02 : y, z);
    if (rotY) m.rotation.y = rotY;
    m.receiveShadow = true; world.add(m); counts.meshes++;
    return m;
  }
  function roadStrip(x, z, width, length, alongX, y) {
    const g = new THREE.PlaneGeometry(width, length);
    g.rotateX(-Math.PI / 2);
    if (alongX) g.rotateY(Math.PI / 2);
    const uv = g.attributes.uv; const vRep = length / 22;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * vRep);
    const m = new THREE.Mesh(g, roadMat);
    m.position.set(x, y === undefined ? 0.035 : y, z);
    m.receiveShadow = true; world.add(m); counts.meshes++;
    return m;
  }

  /* --- 4.2 기본 지면 (한강 자리를 비워 둔 남/북 두 조각) --- */
  (function () {
    for (const half of [-1, 1]) {
      const g = new THREE.PlaneGeometry(640, 257); g.rotateX(-Math.PI / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 64, uv.getY(i) * 25.7);
      const m = new THREE.Mesh(g, groundAsphaltMat); m.position.set(0, -0.02, half * 171.5); m.receiveShadow = true; world.add(m); counts.meshes++;
    }
  })();

  /* --- 4.3 한강 수면 + 제방 --- */
  const boats = [];
  (function () {
    const g = new THREE.PlaneGeometry(640, 86);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * 1);
    const water = new THREE.Mesh(g, waterMat);
    water.position.set(0, -1.15, 0); water.receiveShadow = false; world.add(water); counts.meshes++;
    // 제방 벽면(강 양안) + 난간
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(620, 2.4, 2.4), concreteMat);
      wall.position.set(0, 0.1, s * 43.2); wall.receiveShadow = true; wall.castShadow = true; world.add(wall); counts.meshes++;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(620, 0.12, 0.12), darkMetalMat);
      rail.position.set(0, 1.55, s * 43.2); world.add(rail); counts.meshes++;
      // 난간 기둥 (instanced)
      for (let x = -300; x <= 300; x += 6) INST.railPost.push(TRS(x, 1.1, s * 43.2, 0, 1, 1, 1));
    }
    // 강물 위 유람선 2척
    for (let i = 0; i < 2; i++) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(14, 2.0, 4.4), steelWhiteMat); hull.position.y = 0.4; boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.2, 3.4), facadeMats.glassBlue); cabin.position.set(-0.6, 2.3, 0); boat.add(cabin);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.25, 4.8), woodMat); deck.position.y = 1.5; boat.add(deck);
      boat.position.set(i ? 70 : -60, -1.05, i ? 16 : -18);
      world.add(boat); counts.meshes += 3;
      boat.userData.phase = i ? 1.7 : 0; boat.userData.vx = i ? -2.4 : 1.8;
      boats.push(boat);
    }
  })();

  /* --- 4.4 공원 잔디 · 광장 · 도로망 · 주차/광장 타일 --- */
  groundRect(0, 55, 600, 22, grassMat, 5, 0.028);         // 남측 한강공원 잔디
  groundRect(0, -55, 600, 22, grassMat, 5, 0.028);        // 북측 한강공원 잔디

  /* 도로 */
  roadStrip(-24, 100, 14, 520, true);         // 테헤란로 (동서)
  roadStrip(14, 186, 14, 226, false);         // 강남대로 (남북)
  roadStrip(0, 72, 8, 600, true);             // 남측 강변북로
  roadStrip(0, -72, 8, 600, true);            // 북측 강변북로
  roadStrip(-4, -90, 10, 480, true);          // 북측 대학로·명동로
  roadStrip(122, 176, 8, 206, true);          // 강남 클러스터 1
  roadStrip(122, 244, 8, 206, true);          // 강남 클러스터 2
  roadStrip(92, 200, 8, 180, false);          // 강남 클러스터 3
  roadStrip(150, 200, 8, 180, false);         // 강남 클러스터 4
  roadStrip(-122, 198, 8, 186, false);        // 아파트 단지 진입로

  /* 보도 · 광장 · 상점가 */
  groundRect(-6, 110.5, 520, 7, sidewalkMat, 3.5, 0.045);   // 테헤란로 남측 보도
  groundRect(-6, 89.5, 520, 7, sidewalkMat, 3.5, 0.045);    // 테헤란로 북측 보도
  groundRect(48, 122, 46, 18, sidewalkMat, 4, 0.05, 0);     // 회사·은행 광장
  groundRect(120, 111.5, 40, 9, sidewalkMat, 4, 0.052, 0);  // 은행 앞 광장
  groundRect(-66, 163, 12, 106, sidewalkMat, 3, 0.05);      // 쇼핑 거리 (보행자)
  groundRect(172, -131, 12, 98, sidewalkMat, 3, 0.05);      // 명동 쇼핑거리 (보행자)
  groundRect(172, -182, 28, 12, sidewalkMat, 3, 0.05);      // 명동 북측 광장
  groundRect(-150, -106, 58, 20, grassMat, 4, 0.045);       // 대학 캠퍼스 잔디 광장
  groundRect(-150, -103, 30, 4, sidewalkMat, 3, 0.052);     // 캠퍼스 중앙 산책로
  groundRect(-195, 177, 120, 36, grassMat, 5, 0.04);        // 아파트 중앙 정원
  groundRect(-122, 198, 3, 186, sidewalkMat, 3, 0.05);      // 단지 보도
  groundRect(0, 66.5, 600, 2.4, sidewalkMat, 2.4, 0.046);   // 강변 산책로(남)
  groundRect(0, -66.5, 600, 2.4, sidewalkMat, 2.4, 0.046);  // 강변 산책로(북)
  groundRect(36, 51.5, 20, 15, sidewalkMat, 4, 0.052);        // 한강 전망 광장 (시작 지점)

  /* 횡단보도 (흰 줄무늬) */
  const zebraTex = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(242,242,236,.92)'; ctx.fillRect(i * 16 + 3, 0, 9, h); }
  }, { clampEdge: false });
  const zebraMat = new THREE.MeshStandardMaterial({ map: zebraTex, transparent: true, roughness: 0.8, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function addZebra(x, z, w, d) {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, zebraMat); m.position.set(x, 0.06, z); m.receiveShadow = true; world.add(m); counts.meshes++;
  }
  addZebra(-66, 100, 11, 13);     // 쇼핑 거리 ↔ 테헤란로
  addZebra(14, 100, 13, 11);      // 강남대로 ↔ 테헤란로
  addZebra(-122, 100, 8, 12);     // 단지 진입로 ↔ 테헤란로
  addZebra(172, -90, 10, 10);     // 명동 ↔ 북측 대로
  addZebra(-150, -90, 10, 10);    // 캠퍼스 ↔ 북측 대로

  /* --- 4.5 남산 지형 (Value Noise 변위 지형) --- */
  const NAMSAN = { x: 75, z: -185, r: 78, h: 34 };
  function hillHeight(x, z) {
    const lx = x - NAMSAN.x, lz = z - NAMSAN.z; const r = Math.hypot(lx, lz);
    if (r >= NAMSAN.r) return 0;
    const base = NAMSAN.h * Math.pow(1 - r / NAMSAN.r, 1.5);
    const nf = 0.8 + 0.42 * fbm(lx * 0.05 + 3.1, lz * 0.05 + 8.7, 3);
    return Math.max(0, base * nf);
  }
  (function buildNamsan() {
    const SEG = 56, SIZE = 180;
    const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position; const colors = new Float32Array(pos.count * 3);
    const cA = new THREE.Color(0x47763a), cB = new THREE.Color(0x6f9550), cC = new THREE.Color(0x8f9a6a), cRock = new THREE.Color(0x7d8286);
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i), lz = pos.getZ(i);
      const h = hillHeight(NAMSAN.x + lx, NAMSAN.z + lz);
      pos.setY(i, h > 0.05 ? h : -0.1);
      const n1 = fbm(lx * 0.07 + 1.3, lz * 0.07 + 4.2, 3), n2 = fbm(lx * 0.15 + 9, lz * 0.15 + 2, 2);
      const c = cA.clone().lerp(cB, clamp(n1 * 1.3 - 0.15, 0, 1));
      if (h > 20) c.lerp(cC, clamp((h - 20) / 16, 0, 0.6));
      if (n2 > 0.66) c.lerp(cRock, clamp((n2 - 0.66) * 3.2, 0, 0.75));
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, hillMat); m.position.set(NAMSAN.x, 0, NAMSAN.z); m.receiveShadow = true; m.castShadow = true; world.add(m); counts.meshes++;
  })();

  /* --- 4.6 대교 3종 (아치교 · 사장교 · 트러스교) --- */
  function buildBridge(b) {
    const x = b.x, deckLen = 100;
    // 상판 + 도로 + 보도 + 난간
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.9, deckLen), concreteMat);
    deck.position.set(x, DECK_Y - 0.45, 0); deck.castShadow = true; deck.receiveShadow = true; world.add(deck); counts.meshes++;
    roadStrip(x, 0, 7.6, deckLen, false, DECK_Y + 0.02);
    groundRect(x - 5.0, 0, 2.2, deckLen, sidewalkMat, 2.2, DECK_Y + 0.015);
    groundRect(x + 5.0, 0, 2.2, deckLen, sidewalkMat, 2.2, DECK_Y + 0.015);
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, deckLen), steelWhiteMat);
      rail.position.set(x + s * 5.95, DECK_Y + 0.45, 0); rail.castShadow = true; world.add(rail); counts.meshes++;
      // 램프 (남/북 진입로)
      const rampLen = 26, ang = Math.atan2(DECK_Y, rampLen);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, Math.hypot(rampLen, DECK_Y)), concreteMat);
      ramp.position.set(x, DECK_Y / 2 - 0.3, s * (50 + rampLen / 2));
      ramp.rotation.x = s > 0 ? ang : -ang; ramp.castShadow = true; ramp.receiveShadow = true; world.add(ramp); counts.meshes++;
      // 교각
      for (const pz of [s * 30, s * 48.5]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(9.5, 8.2, 3.0), concreteMat);
        pier.position.set(x, 2.2, pz); pier.castShadow = true; pier.receiveShadow = true; world.add(pier); counts.meshes++;
      }
    }
    // 가로등
    for (let z = -40; z <= 40; z += 16) {
      for (const s of [-1, 1]) {
        INST.poles.push(TRS(x + s * 5.4, DECK_Y, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 1, 0.86, 1));
        INST.arms.push(TRS(x + s * 5.4, DECK_Y, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 1, 0.86, 1));
        INST.lamps.push(TRS(x + s * 5.4, DECK_Y, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, 1, 0.86, 1));
      }
    }
    if (b.style === 'arch') {
      // 서강대교 — 2개의 아치 리브 + 행어 케이블
      for (const s of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 12; i++) { const z = -50 + i * (100 / 12); pts.push(new THREE.Vector3(x + s * 5.6, DECK_Y + 20 * (1 - Math.pow(z / 50, 2)), z)); }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, 0.5, 8, false), steelRedMat);
        tube.castShadow = true; world.add(tube); counts.meshes++;
        for (let z = -45; z <= 45; z += 5) {
          const ay = DECK_Y + 20 * (1 - Math.pow(z / 50, 2));
          BEAMS.cable.push(beamMatrix(new THREE.Vector3(x + s * 5.6, ay, z), new THREE.Vector3(x + s * 5.6, DECK_Y + 0.95, z), 0.06)); counts.cables++;
        }
      }
      for (let z = -40; z <= 40; z += 10) {
        const ay = DECK_Y + 20 * (1 - Math.pow(z / 50, 2));
        BEAMS.red.push(beamMatrix(new THREE.Vector3(x - 5.6, ay, z), new THREE.Vector3(x + 5.6, ay, z), 0.16));
      }
    } else if (b.style === 'cable') {
      // 한강대교 — 2개의 H형 주탑 + 부챗살 사장 케이블
      for (const tz of [-18, 18]) {
        for (const s of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(1.9, 33, 2.6), steelWhiteMat);
          leg.position.set(x + s * 4.3, DECK_Y + 16.5, tz); leg.castShadow = true; world.add(leg); counts.meshes++;
        }
        for (const ty of [DECK_Y + 19, DECK_Y + 31.5]) {
          const cb = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.5, 2.0), steelWhiteMat);
          cb.position.set(x, ty, tz); cb.castShadow = true; world.add(cb); counts.meshes++;
        }
        for (const s of [-1, 1]) {
          for (let k = 2; k <= 6; k++) {
            for (const dir of [-1, 1]) {
              const az = tz + dir * k * 5;
              if (Math.abs(az) > 49) continue;
              BEAMS.cable.push(beamMatrix(new THREE.Vector3(x + s * 4.3, DECK_Y + 31.0, tz), new THREE.Vector3(x + s * 5.8, DECK_Y + 1.0, az), 0.075)); counts.cables++;
            }
          }
        }
      }
    } else {
      // 잠실대교 — 강철 트러스
      for (const s of [-1, 1]) {
        const bx = x + s * 5.6;
        BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + 1.0, -50), new THREE.Vector3(bx, DECK_Y + 1.0, 50), 0.38)); counts.cables++;
        BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + 11.5, -44), new THREE.Vector3(bx, DECK_Y + 11.5, 44), 0.38)); counts.cables++;
        BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + 1.0, -50), new THREE.Vector3(bx, DECK_Y + 11.5, -44), 0.3)); counts.cables++;
        BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + 1.0, 50), new THREE.Vector3(bx, DECK_Y + 11.5, 44), 0.3)); counts.cables++;
        for (let z = -44; z <= 44; z += 8.8) {
          BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + 1.0, z), new THREE.Vector3(bx, DECK_Y + 11.5, z), 0.18)); counts.cables++;
        }
        for (let z = -44; z < 44; z += 8.8) {
          const up = ((z + 44) / 8.8) % 2 < 1;
          BEAMS.blue.push(beamMatrix(new THREE.Vector3(bx, DECK_Y + (up ? 1.0 : 11.5), z), new THREE.Vector3(bx, DECK_Y + (up ? 11.5 : 1.0), z + 8.8), 0.15)); counts.cables++;
        }
      }
      for (let z = -35.2; z <= 35.2; z += 17.6) {
        BEAMS.blue.push(beamMatrix(new THREE.Vector3(x - 5.6, DECK_Y + 11.5, z), new THREE.Vector3(x + 5.6, DECK_Y + 11.5, z), 0.14));
      }
    }
  }
  BRIDGES.forEach(buildBridge);

  /* 대교 위 보행 높이 · 강물 진입 방어 */
  function bridgeAt(x, z) {
    for (const b of BRIDGES) if (Math.abs(x - b.x) <= 6.8) return b;
    return null;
  }
  function groundHeightAt(x, z) {
    const az = Math.abs(z);
    if (az > 76) return 0;
    for (const b of BRIDGES) {
      if (Math.abs(x - b.x) <= 6.8) {
        if (az <= 50) return DECK_Y;
        return DECK_Y * (76 - az) / 26;
      }
    }
    return 0;
  }

  /* ======================================================================
     5. 간판 · 마커 · PBR 건축물 (7동 + 랜드마크 + 절차적 마천루)
     ====================================================================== */
  const signMats = [];
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function signTexture(text, opts) {
    opts = opts || {};
    const w = opts.w || 512, h = opts.h || 128;
    return canvasTexture(w, h, (ctx) => {
      ctx.clearRect(0, 0, w, h);
      if (opts.round !== false) { roundRect(ctx, 5, 5, w - 10, h - 10, 22); ctx.fillStyle = opts.bg || '#0e1726'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = opts.border || opts.fg || '#ffd76a'; ctx.stroke(); }
      else { ctx.fillStyle = opts.bg || '#0e1726'; ctx.fillRect(0, 0, w, h); }
      ctx.fillStyle = opts.fg || '#ffd76a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const fs = opts.fs || Math.round(h * 0.52);
      ctx.font = `${opts.weight || 800} ${fs}px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif`;
      ctx.fillText(text, w / 2, h / 2 + 2);
    }, { clampEdge: true });
  }
  function addSign(text, opts, w, h, x, y, z, rotY) {
    const tex = signTexture(text, opts || {});
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    mat.userData.sign = true; signMats.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); if (rotY) m.rotation.y = rotY;
    m.renderOrder = 2; world.add(m); counts.signs++; counts.meshes++;
    return m;
  }
  function addGlowBox(w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.86, d * 0.82), mat || windowWarmMat);
    m.position.set(x, y, z); world.add(m); counts.meshes++;
    return m;
  }
  function addRoofDecor(x, z, w, d, topY, seed) {
    const R = mulberry32(seed || 1);
    const n = 1 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) INST.ac.push(TRS(x + (R() - 0.5) * (w - 4), topY + 0.55, z + (R() - 0.5) * (d - 4), R() * 0.4, 1.8 + R() * 1.6, 1.0 + R() * 0.7, 1.4 + R() * 1.2));
    const ah = 5 + R() * 9;
    INST.antenna.push(TRS(x + (R() - 0.5) * (w * 0.4), topY, z + (R() - 0.5) * (d * 0.4), 0, 1, ah, 1));
    INST.beacon.push(TRS(x + (R() - 0.5) * (w * 0.4), topY + ah + 0.1, z + (R() - 0.5) * (d * 0.4), 0, 1, 1, 1));
    counts.beacons = (counts.beacons || 0) + 1;
  }

  /* 건물 외벽(4면) 지오메트리 — UV를 타일 단위로 직접 스케일 */
  function towerSidesGeometry(w, h, d) {
    const pos = [], nor = [], uv = [], idx = [];
    function quad(p0, p1, p2, p3, n, uRep, vRep) {
      const b = pos.length / 3;
      pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]);
      for (let i = 0; i < 4; i++) nor.push(n[0], n[1], n[2]);
      uv.push(0, 0, uRep, 0, uRep, vRep, 0, vRep);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const { bays, floors } = FACADE_TILE; const bayW = 3.3, floorH = 3.3;
    const uW = w / (bayW * bays), uD = d / (bayW * bays), vRep = h / (floorH * floors);
    quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2], [0, 0, 1], uW, vRep);
    quad([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, h, -d / 2], [w / 2, h, -d / 2], [0, 0, -1], uW, vRep);
    quad([w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [1, 0, 0], uD, vRep);
    quad([-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, h, d / 2], [-w / 2, h, -d / 2], [-1, 0, 0], uD, vRep);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  const roofGeo = new THREE.PlaneGeometry(1, 1); roofGeo.rotateX(-Math.PI / 2);
  const rooftopMats = {};

  const solidBuildings=[];
  function addTowerBox(x, z, w, d, h, style, opts) {
    opts = opts || {};
    const baseY = opts.baseY || 0;
    if(baseY<.35&&h>2&&w>2&&d>2)solidBuildings.push({x,z,w,d,rot:opts.rotY||0});
    const mesh = new THREE.Mesh(towerSidesGeometry(w, h, d), facadeMats[style]);
    mesh.position.set(x, baseY, z); if (opts.rotY) mesh.rotation.y = opts.rotY;
    mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
    counts.buildings++; if (!opts.tier) counts.towers++; counts.meshes++;
    if (opts.roof !== false) {
      const rm = new THREE.Mesh(roofGeo, roofMat);
      rm.scale.set(w, 1, d); rm.position.set(x, baseY + h + 0.02, z); if (opts.rotY) rm.rotation.y = opts.rotY;
      rm.receiveShadow = true; world.add(rm); counts.meshes++;
    }
    return mesh;
  }
  function addBox(w, h, d, x, y, z, mat, cast) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || concreteMat);
    m.position.set(x, y, z); if (cast !== false) m.castShadow = true; m.receiveShadow = true; world.add(m); counts.meshes++;
    return m;
  }
  function addCyl(rt, rb, h, seg, x, y, z, mat, cast) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat || concreteMat);
    m.position.set(x, y, z); if (cast !== false) m.castShadow = true; m.receiveShadow = true; world.add(m); counts.meshes++;
    return m;
  }

  /* --- 5.1 회사·취업센터 (강남 테헤란로 3단 글래스 타워) --- */
  (function () {
    addTowerBox(48, 142, 30, 28, 12, 'glassBlue', { roof: false });
    addTowerBox(48, 142, 22, 20, 34, 'glassBlue', { baseY: 12, roof: false, tier: true });
    addTowerBox(48, 142, 14, 13, 16, 'glassBlue', { baseY: 46, tier: true });
    // 크라운 프레임 + 첨탑
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(0.6, 6, 0.6, 48 + sx * 6.2, 65, 142 + sz * 5.7, goldMat);
    addBox(13.6, 0.8, 12.6, 48, 68.2, 142, goldMat);
    addCyl(0.15, 0.45, 12, 8, 48, 74.5, 142, steelWhiteMat);
    INST.beacon.push(TRS(48, 80.8, 142, 0, 1.3, 1.3, 1.3));
    // 1층 로비 캐노피 + 유리 도어
    addBox(11.5, 0.35, 3.8, 48, 4.4, 126.4, darkMetalMat);
    addGlowBox(6.4, 3.5, 0.35, 48, 1.95, 127.6);
    addBox(7.2, 0.35, 0.6, 48, 3.8, 127.6, goldMat);
    // 간판
    addSign('회사·취업센터', { bg: '#0d1a2c', fg: '#ffe1a0', border: '#c9a34a' }, 10.5, 1.6, 48, 4.35, 124.3, Math.PI);
    addSign('회사·취업센터', { bg: '#0d1a2c', fg: '#ffe1a0', border: '#c9a34a' }, 15, 2.8, 48, 44, 131.85, Math.PI);
    addSign('MICKEY LIFE', { bg: '#10233a', fg: '#8fd6ff', border: '#5ea8e0' }, 11, 2.0, 48, 56.5, 135.35, Math.PI);
    addRoofDecor(48, 142, 14, 13, 62, 31);
    BUILDING_META.company.marker = [48, 86, 142];
    BUILDING_META.company.topY = 80;
  })();

  /* --- 5.2 프라이빗 뱅크 (골드 뮬리언 글래스 타워) --- */
  (function () {
    addTowerBox(120, 124, 22, 24, 10, 'glassDark', { roof: false });
    addTowerBox(120, 124, 16, 18, 44, 'glassDark', { baseY: 10, tier: true });
    addBox(17.2, 0.9, 19.2, 120, 54.4, 124, goldMat);
    addBox(15.4, 0.7, 17.4, 120, 55.8, 124, goldMat);
    addCyl(0.12, 0.55, 11, 8, 120, 61.6, 124, goldMat);
    INST.beacon.push(TRS(120, 67.4, 124, 0, 1.2, 1.2, 1.2));
    // 골드 코너 필라스터
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addBox(0.45, 42, 0.45, 120 + sx * 7.9, 32, 124 + sz * 8.9, goldMat);
    addBox(12.5, 0.35, 4.2, 120, 4.3, 111.2, goldMat);
    addGlowBox(7.0, 3.5, 0.35, 120, 1.95, 112.4);
    addSign('프라이빗 뱅크', { bg: '#0b1420', fg: '#f2d38a', border: '#d4af5e' }, 10.5, 1.55, 120, 4.3, 109.05, Math.PI);
    addSign('PRIVATE BANK', { bg: '#0b1420', fg: '#f2d38a', border: '#d4af5e' }, 13, 2.8, 120, 47.5, 114.85, Math.PI);
    addRoofDecor(120, 124, 16, 18, 56.4, 52);
    BUILDING_META.bank.marker = [120, 73, 124];
    BUILDING_META.bank.topY = 67;
  })();

  /* --- 5.3 쇼핑몰·백화점 (아트리움 돔 대형 몰) --- */
  (function () {
    addTowerBox(-45, 140, 25, 34, 20, 'glassBlue', { roof: false });
    addTowerBox(-45, 140, 19, 26, 8, 'glassBlue', { baseY: 20, tier: true });
    // 유리 아트리움 돔 (서쪽 정면)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 20, 12, 0, TAU, 0, Math.PI / 2), facadeMats.glassBlue);
    dome.position.set(-52.5, 17.5, 140); dome.scale.set(1.05, 0.95, 1.5); dome.castShadow = true; world.add(dome); counts.meshes++;
    // 서쪽 정면 캐노피 + 진열 쇼윈도
    addBox(4.2, 0.4, 15, -60.0, 4.4, 140, goldMat);
    addGlowBox(0.35, 3.6, 8.6, -57.7, 2.0, 140);
    for (let i = 0; i < 5; i++) addGlowBox(0.24, 2.4, 2.8, -57.62, 1.55, 122.5 + i * 7.5 + (i === 2 ? 7.5 : 0));
    addSign('쇼핑몰·백화점', { bg: '#1a1226', fg: '#ffe1a0', border: '#e08ab0' }, 20, 3.2, -57.85, 14.5, 140, -Math.PI / 2);
    addSign('SHOPPING', { bg: '#1a1226', fg: '#ffd0e2', border: '#e08ab0' }, 9.5, 1.8, -60.05, 4.35, 140, -Math.PI / 2);
    addRoofDecor(-45, 140, 19, 26, 28, 73);
    BUILDING_META.shop.marker = [-45, 35, 140];
    BUILDING_META.shop.topY = 28;
  })();

  /* --- 5.4 버거·카페 (우드 슬랫 코너 카페 + 야외 테라스) --- */
  (function () {
    addTowerBox(-84, 118, 15, 12, 6.4, 'wood', { roof: false });
    addBox(15.8, 0.55, 12.8, -84, 6.65, 118, woodMat);
    addBox(13.6, 1.5, 11.2, -84, 7.6, 118, woodMat);      // 2층 다락
    addTowerBox(-84, 118, 10, 7, 1.6, 'wood', { baseY: 8.3, tier: true });
    // 줄무늬 어닝 (동쪽 정면)
    const awnTex = canvasTexture(128, 64, (ctx, w, h) => { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f7ead2' : '#c9452f'; ctx.fillRect(i * 16, 0, 16, h); } });
    const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 11.4), awnMat);
    awn.position.set(-75.2, 3.9, 118); awn.rotation.z = 0.32; awn.castShadow = true; world.add(awn); counts.meshes++;
    addGlowBox(0.3, 2.8, 7.2, -76.35, 1.6, 118);
    addSign('버거·카페', { bg: '#2a1508', fg: '#ffe4a8', border: '#f0a94a' }, 10.5, 2.0, -76.28, 5.5, 118, Math.PI / 2);
    addSign('BURGER & CAFE', { bg: '#f6e6c8', fg: '#7a3a12', border: '#c9452f' }, 8.6, 1.2, -78.9, 8.95, 118, Math.PI / 2);
    // 야외 테이블 + 파라솔
    for (const tz of [114.6, 118, 121.4]) {
      addCyl(0.62, 0.62, 0.06, 14, -74.2, 0.78, tz, benchWoodMat);
      addCyl(0.08, 0.1, 0.76, 8, -74.2, 0.4, tz, darkMetalMat);
      addCyl(0.04, 0.04, 2.1, 6, -74.2, 1.8, tz, darkMetalMat);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 10), awnMat);
      um.position.set(-74.2, 2.95, tz); um.castShadow = true; world.add(um); counts.meshes++;
    }
    addRoofDecor(-84, 118, 10, 7, 9.9, 94);
    BUILDING_META.burger.marker = [-84, 13.2, 118];
    BUILDING_META.burger.topY = 9.9;
  })();

  /* --- 5.5 부동산·분양라운지 (아파트 단지 입구 라운지) --- */
  (function () {
    addTowerBox(-150, 118, 16, 12, 8, 'glassBlue', { roof: false });
    addBox(17, 0.7, 13, -150, 8.35, 118, concreteMat);
    addBox(10.5, 0.35, 2.6, -150, 4.1, 110.6, goldMat);
    addGlowBox(6.6, 3.4, 0.35, -150, 1.9, 111.8);
    addSign('부동산·분양라운지', { bg: '#102a1c', fg: '#ffe9b4', border: '#66c08a' }, 14, 1.9, -150, 6.8, 111.85, Math.PI);
    addSign('REALTY', { bg: '#0f2a1d', fg: '#b9f2cd', border: '#66c08a' }, 7, 1.3, -150, 4.1, 109.2, Math.PI);
    addRoofDecor(-150, 118, 16, 12, 8.7, 115);
    BUILDING_META.realty.marker = [-150, 13.4, 118];
    BUILDING_META.realty.topY = 8.7;
  })();

  /* --- 5.6 한강 공원·카페 (강변 유리 파빌리온 + 데크) --- */
  (function () {
    addTowerBox(-110, 57, 12, 8, 4.6, 'wood', { roof: false });
    addBox(15.5, 0.32, 11.5, -110, 4.78, 57, woodMat);
    addBox(15.5, 0.16, 11.5, -110, 0.08, 57, benchWoodMat);
    addGlowBox(5.6, 2.9, 0.3, -110, 1.65, 61.25);
    addSign('한강 공원·카페', { bg: '#0c1f26', fg: '#ffe6b0', border: '#7cc7d6' }, 9.5, 1.5, -110, 5.05, 62.95, 0);
    // 파라솔 2개 + 벤치
    for (const px of [-119.5, -100.5]) {
      addCyl(0.05, 0.05, 2.3, 6, px, 1.15, 64.4, darkMetalMat);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xf3ead4, roughness: 0.85, side: THREE.DoubleSide }));
      um.position.set(px, 2.45, 64.4); um.castShadow = true; world.add(um); counts.meshes++;
      addCyl(0.58, 0.58, 0.06, 12, px, 0.76, 64.4, benchWoodMat);
    }
    addRoofDecor(-110, 57, 12, 8, 4.95, 135);
    BUILDING_META.park.marker = [-110, 10.5, 57];
    BUILDING_META.park.topY = 4.95;
  })();

  /* --- 5.7 대학교·평생교육원 (고전 캠퍼스 본관 + 시계탑 + 잔디 광장) --- */
  const clockFaceMat = (function () {
    const tex = canvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f6efdc'; ctx.beginPath(); ctx.arc(64, 64, 58, 0, TAU); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#3a3226'; ctx.stroke();
      ctx.fillStyle = '#3a3226'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.arc(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46, i % 3 === 0 ? 4.5 : 2.5, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = '#2b2418'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(-1.1) * 30, 64 + Math.sin(-1.1) * 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64 + Math.cos(0.9) * 42, 64 + Math.sin(0.9) * 42); ctx.stroke();
      ctx.beginPath(); ctx.arc(64, 64, 5, 0, TAU); ctx.fillStyle = '#8a6a2a'; ctx.fill();
    }, { clampEdge: true });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.05, emissive: new THREE.Color(0xffe6b0), emissiveMap: tex, emissiveIntensity: 0 });
  })();
  (function () {
    addTowerBox(-150, -128, 30, 16, 15, 'brick', { roof: false });
    addBox(32, 1.0, 18, -150, 15.5, -128, concreteMat);
    // 시계탑
    addTowerBox(-150, -128, 7, 7, 15, 'brick', { baseY: 15, roof: false, tier: true });
    addBox(8.2, 0.8, 8.2, -150, 30.2, -128, concreteMat);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(5.2, 6.5, 4), new THREE.MeshStandardMaterial({ color: 0x3f6572, roughness: 0.5, metalness: 0.4 }));
    spire.position.set(-150, 33.8, -128); spire.rotation.y = Math.PI / 4; spire.castShadow = true; world.add(spire); counts.meshes++;
    addCyl(0.06, 0.1, 3.2, 6, -150, 38.6, -128, goldMat);
    for (const [fx, fz, ry] of [[-150, -124.44, 0], [-150, -131.56, Math.PI], [-146.44, -128, Math.PI / 2], [-153.56, -128, -Math.PI / 2]]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(2.1, 26), clockFaceMat);
      c.position.set(fx, 25.0, fz); c.rotation.y = ry; world.add(c); counts.meshes++;
    }
    // 신고전주의 열주 6개 + 포르티코
    for (let i = 0; i < 6; i++) {
      const cx = -163 + i * 5.2;
      addCyl(0.62, 0.72, 12, 12, cx, 6, -118.4, new THREE.MeshStandardMaterial({ color: 0xe6ddc8, roughness: 0.8, metalness: 0.02 }));
      addBox(1.7, 0.5, 1.7, cx, 12.25, -118.4, concreteMat);
      addBox(1.8, 0.45, 1.8, cx, 0.22, -118.4, concreteMat);
    }
    for (const s of [-1, 1]) { const rb = addBox(16.5, 0.75, 3.4, -150 + s * 7.8, 14.2, -118.3, new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.8 })); rb.rotation.z = s * 0.5; }
    addBox(31, 1.2, 3.0, -150, 12.9, -118.5, new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.8 }));
    addSign('대학교·평생교육원', { bg: '#1d2f24', fg: '#ffe8b0', border: '#c9a34a' }, 19, 2.0, -150, 14.05, -116.9, 0);
    // 캠퍼스 부속 건물 3동
    addTowerBox(-205, -135, 22, 14, 13, 'brick', { roof: false }); addBox(23, 0.7, 15, -205, 13.4, -135, concreteMat); addSign('도서관', { bg: '#241a12', fg: '#ffe2a4' }, 8, 1.5, -205, 9.5, -127.9, 0); addRoofDecor(-205, -135, 22, 14, 13.75, 151);
    addTowerBox(-98, -142, 18, 14, 15, 'concrete', { roof: false }); addBox(19, 0.7, 15, -98, 15.4, -142, concreteMat); addSign('과학관', { bg: '#10202e', fg: '#cfe9ff' }, 8, 1.5, -98, 11.5, -134.9, 0); addRoofDecor(-98, -142, 18, 14, 15.75, 152);
    addTowerBox(-150, -178, 28, 12, 21, 'apartment', { roof: false }); addBox(29, 0.7, 13, -150, 21.4, -178, concreteMat); addSign('기숙사', { bg: '#1a1a22', fg: '#e9e6f6' }, 8, 1.5, -150, 17.5, -171.9, 0); addRoofDecor(-150, -178, 28, 12, 21.75, 153);
    // 분수대
    addCyl(3.4, 3.7, 0.8, 22, -150, 0.4, -104, new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.8 }));
    const fw = new THREE.Mesh(new THREE.CircleGeometry(2.95, 26), waterMat); fw.rotation.x = -Math.PI / 2; fw.position.set(-150, 0.84, -104); world.add(fw); counts.meshes++;
    addCyl(0.35, 0.5, 1.5, 10, -150, 1.5, -104, concreteMat);
    addCyl(1.15, 0.5, 0.35, 14, -150, 2.3, -104, concreteMat);
    BUILDING_META.school.marker = [-150, 44, -128];
    BUILDING_META.school.topY = 41;
  })();

  /* --- 5.8 남산타워 (남산 정상 · 힐 지형 위) --- */
  const NAMSAN_TOP = hillHeight(NAMSAN.x, NAMSAN.z);
  (function () {
    const bx = NAMSAN.x, bz = NAMSAN.z, by = NAMSAN_TOP - 0.4;
    addCyl(1.9, 3.4, 30, 14, bx, by + 15, bz, towerWhiteMat);
    addCyl(6.2, 6.2, 3.2, 18, bx, by + 30.6, bz, towerWhiteMat);
    const deckWin = new THREE.Mesh(new THREE.CylinderGeometry(6.26, 6.26, 1.25, 18), windowWarmMat);
    deckWin.position.set(bx, by + 30.6, bz); world.add(deckWin); counts.meshes++;
    addCyl(6.5, 6.5, 0.5, 18, bx, by + 32.4, bz, towerWhiteMat);
    addCyl(1.4, 1.7, 9, 12, bx, by + 36.6, bz, towerWhiteMat);
    addCyl(0.18, 0.62, 14, 8, bx, by + 47.9, bz, steelWhiteMat);
    INST.beacon.push(TRS(bx, by + 55.2, bz, 0, 2.2, 2.2, 2.2));
    // 전망대 난간
    const rail = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.11, 6, 28), darkMetalMat); rail.rotation.x = Math.PI / 2; rail.position.set(bx, by + 32.0, bz); world.add(rail); counts.meshes++;
    // 산책 파빌리온
    addBox(4.4, 2.6, 4.4, bx - 10, by + 1.3, bz + 3, facadeMats.wood);
    addBox(5.4, 0.35, 5.4, bx - 10, by + 2.75, bz + 3, woodMat);
    counts.landmarks++;
  })();

  /* --- 5.9 강남·테헤란로 마천루 클러스터 (절차적 지오메트리) --- */
  const towerRng = mulberry32(20270101);
  const occupiedRects = [
    { x: 48, z: 142, hw: 17, hd: 16 }, { x: 120, z: 124, hw: 13, hd: 14 }, { x: -45, z: 140, hw: 15, hd: 19 },
    { x: -84, z: 118, hw: 10, hd: 8 }, { x: -150, z: 118, hw: 10, hd: 8 }, { x: -110, z: 57, hw: 9, hd: 7 },
    { x: -150, z: -128, hw: 18, hd: 11 }, { x: -205, z: -135, hw: 13, hd: 9 }, { x: -98, z: -142, hw: 11, hd: 9 }, { x: -150, z: -178, hw: 16, hd: 8 },
  ];
  const roadX = [14, 92, 150, -122], roadZ = [100, 176, 244];
  function spotFree(x, z, hw, hd) {
    for (const o of occupiedRects) if (Math.abs(x - o.x) < hw + o.hw + 2.5 && Math.abs(z - o.z) < hd + o.hd + 2.5) return false;
    for (const rx of roadX) if (Math.abs(x - rx) < hw + 5.5) return false;
    for (const rz of roadZ) if (Math.abs(z - rz) < hd + 5.5) return false;
    if (Math.abs(z) < 82 || Math.abs(x) > 262 || Math.abs(z) > 292) return false;
    return true;
  }
  const towerStyles = ['glassBlue', 'glassBlue', 'glassDark', 'concrete', 'glassBlue', 'apartment', 'concrete'];
  const towerSigns = ['테헤란로', 'SEOUL', 'AI TOWER', 'FINANCE', 'TECH', 'GLOBAL', '강남'];
  let signIdx = 0;
  (function buildGangnamTowers() {
    const spots = [];
    for (let gx = 34; gx <= 226; gx += 23) for (let gz = 120; gz <= 286; gz += 25) {
      if (towerRng() < 0.14) continue;
      const x = gx + (towerRng() - 0.5) * 7, z = gz + (towerRng() - 0.5) * 7;
      const w = 13 + towerRng() * 7, d = 13 + towerRng() * 7;
      if (!spotFree(x, z, w / 2, d / 2)) continue;
      if (spots.some((s) => Math.abs(x - s.x) < (w + s.w) / 2 + 4 && Math.abs(z - s.z) < (d + s.d) / 2 + 4)) continue;
      spots.push({ x, z, w, d });
    }
    spots.forEach((s, i) => {
      const centerBias = 1 - clamp(Math.hypot(s.x - 100, s.z - 185) / 150, 0, 1);
      const h = Math.round((22 + towerRng() * 42 + centerBias * 34) / 2) * 2;
      const style = towerStyles[Math.floor(towerRng() * towerStyles.length)];
      addTowerBox(s.x, s.z, s.w, s.d, h, style);
      // 계단식 상부 + 루프탑
      if (towerRng() < 0.45) {
        const w2 = s.w * 0.62, d2 = s.d * 0.62, h2 = 5 + towerRng() * 9;
        addTowerBox(s.x, s.z, w2, d2, h2, style, { baseY: h, tier: true });
        addRoofDecor(s.x, s.z, w2, d2, h + h2, 900 + i);
      } else {
        addBox(s.w + 0.7, 0.7, s.d + 0.7, s.x, h + 0.3, s.z, concreteMat);
        addRoofDecor(s.x, s.z, s.w, s.d, h + 0.65, 900 + i);
      }
      if (i % 4 === 1) {
        const txt = towerSigns[signIdx % towerSigns.length]; signIdx++;
        addSign(txt, { bg: '#0d1a2c', fg: '#ffe1a0', border: '#c9a34a' }, Math.min(s.w * 0.8, 12), 2.0, s.x, h + 1.6, s.z + s.d / 2 + 0.06, 0);
      }
    });
    // 외곽 고층 3동(동쪽 스카이라인)
    addTowerBox(246, 132, 16, 16, 44, 'glassBlue'); addRoofDecor(246, 132, 16, 16, 44.65, 971);
    addTowerBox(246, 208, 18, 16, 58, 'glassDark'); addRoofDecor(246, 208, 18, 16, 58.65, 972);
    addTowerBox(244, 276, 16, 16, 36, 'concrete'); addRoofDecor(244, 276, 16, 16, 36.65, 973);
    // 서쪽 숍가 뒤편·북측 외곽
    addTowerBox(-262, 118, 16, 16, 26, 'concrete'); addRoofDecor(-262, 118, 16, 16, 26.65, 974);
    addTowerBox(34, -112, 16, 14, 22, 'glassBlue'); addRoofDecor(34, -112, 16, 14, 22.65, 975);
    addTowerBox(222, -112, 16, 14, 26, 'concrete'); addRoofDecor(222, -112, 16, 14, 26.65, 976);
    addTowerBox(226, -168, 18, 16, 34, 'glassBlue'); addRoofDecor(226, -168, 18, 16, 34.65, 977);
    addTowerBox(-236, -112, 16, 12, 16, 'concrete'); addRoofDecor(-236, -112, 16, 12, 16.65, 978);
  })();

  /* --- 5.10 아파트 단지 (8개 슬랩 + 정원 + 놀이터) --- */
  (function buildApartments() {
    const accentCols = [0xe07a5f, 0x5d8fd6, 0x7fb069, 0xd9a441];
    const accentMats = accentCols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.1 }));
    const slabs = [
      [-250, 152, 44, 0], [-200, 152, 48, 1], [-150, 152, 41, 2],
      [-250, 206, 52, 3], [-200, 206, 46, 0], [-150, 206, 50, 1],
      [-225, 262, 46, 2], [-165, 262, 54, 3],
    ];
    slabs.forEach((s, i) => {
      const [x, z, h, ci] = s; const w = 30, d = 12;
      addTowerBox(x, z, w, d, h, 'apartment', { roof: false });
      addBox(w + 1.2, 0.8, d + 1.2, x, h + 0.35, z, concreteMat);
      addBox(w + 0.4, 1.7, d + 0.4, x, h - 3.2, z, accentMats[ci]);
      addBox(4.6, 2.8, 3.6, x + 5, h + 2.0, z, concreteMat);            // 옥탑 승강기실
      addRoofDecor(x - 6, z, 10, 5, h + 1.0, 1200 + i);
      addSign(`${101 + i}동`, { bg: 'rgba(247,246,240,.96)', fg: '#22314a', border: '#c9a34a' }, 5.6, 2.6, x, h - 5.4, z + d / 2 + 0.08, 0);
      addSign(`${101 + i}동`, { bg: 'rgba(247,246,240,.96)', fg: '#22314a', border: '#c9a34a' }, 5.6, 2.6, x, h - 5.4, z - d / 2 - 0.08, Math.PI);
    });
    // 놀이터 (모래놀이터 · 미끄럼틀 · 그네)
    addBox(9.5, 0.32, 7.2, -195, 0.18, 177, sandMat);
    addBox(2.0, 0.22, 2.0, -196.5, 2.5, 177, woodMat);
    for (const [px, pz] of [[-197.4, 176.1], [-195.6, 176.1], [-197.4, 177.9], [-195.6, 177.9]]) addCyl(0.08, 0.08, 2.4, 6, px, 1.25, pz, darkMetalMat);
    const slide = addBox(1.15, 0.14, 4.6, -193.2, 1.55, 177, new THREE.MeshStandardMaterial({ color: 0xe6b23c, roughness: 0.5, metalness: 0.2 })); slide.rotation.x = -0.52; slide.rotation.y = Math.PI / 2;
    BEAMS.dark.push(beamMatrix(new THREE.Vector3(-190.2, 2.35, 174.6), new THREE.Vector3(-190.2, 2.35, 179.4), 0.1));
    for (const s of [-1, 1]) {
      BEAMS.dark.push(beamMatrix(new THREE.Vector3(-190.2, 0, 175.2), new THREE.Vector3(-190.2, 2.35, 176.1), 0.08));
      BEAMS.dark.push(beamMatrix(new THREE.Vector3(-190.2, 0, 178.8), new THREE.Vector3(-190.2, 2.35, 177.9), 0.08));
    }
    for (const sx of [-0.6, 0.6]) { BEAMS.dark.push(beamMatrix(new THREE.Vector3(-190.2, 2.3, 177 + sx), new THREE.Vector3(-190.2, 1.05, 177 + sx), 0.03)); }
    addBox(0.8, 0.08, 0.36, -190.2, 1.0, 176.4, darkMetalMat); addBox(0.8, 0.08, 0.36, -190.2, 1.0, 177.6, darkMetalMat);
    // 정자(정원 파빌리온)
    addBox(5.5, 0.3, 5.5, -175, 3.0, 182, woodMat);
    for (const [px, pz] of [[-177.4, 179.6], [-172.6, 179.6], [-177.4, 184.4], [-172.6, 184.4]]) addCyl(0.16, 0.16, 3.0, 8, px, 1.5, pz, woodMat);
    counts.landmarks++;
  })();

  /* --- 5.11 명동 쇼핑거리 · 쇼핑 거리 상점가 (간판 거리) --- */
  function vSignMesh(text, bg, fg, x, y, z, rotY, unit) {
    const w = 96, h = 96 * [...text].length + 26;
    const tex = canvasTexture(w, h, (ctx) => {
      roundRect(ctx, 5, 5, w - 10, h - 10, 14); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = fg; ctx.stroke();
      ctx.fillStyle = fg; ctx.font = '800 60px Pretendard, "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [...text].forEach((ch, i) => ctx.fillText(ch, w / 2, 62 + i * 92));
    }, { clampEdge: true });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
    mat.userData.sign = true; signMats.push(mat);
    const u = unit || 1.0; const m = new THREE.Mesh(new THREE.PlaneGeometry(u, u * h / w), mat);
    m.position.set(x, y, z); m.rotation.y = rotY; m.renderOrder = 3; world.add(m); counts.signs++; counts.meshes++;
    return m;
  }
  (function buildMyeongdong() {
    const west = [['명동 화장품', '#3a1030', '#ffd3ec'], ['카페', '#2a1508', '#ffe4a8'], ['약국', '#0f3320', '#b9f2cd'], ['노래방', '#2c1238', '#ffb0f0'], ['치킨', '#331410', '#ffd58a']];
    const east = [['SEOUL', '#101826', '#9fe2ff'], ['COFFEE', '#2a1c10', '#ffe2b4'], ['PC방', '#111a33', '#a9c4ff'], ['분식', '#33120f', '#ffc08a'], ['HOTEL', '#231a10', '#f2d38a']];
    const zs = [-100, -116, -132, -148, -164];
    zs.forEach((z, i) => {
      const hW = 12 + ((i * 7) % 9), dW = 13 + ((i * 5) % 3);
      addTowerBox(156, z, 16, dW, hW, i % 2 ? 'concrete' : 'glassBlue');
      addSign(west[i][0], { bg: west[i][1], fg: west[i][2], border: west[i][2] }, 12.5, 2.4, 164.08, hW * 0.62, z, Math.PI / 2);
      addGlowBox(0.25, 2.3, 9, 163.92, 1.5, z);
      addRoofDecor(156, z, 16, dW, hW + 0.02, 1500 + i);
      const hE = 14 + ((i * 5) % 10), dE = 13 + ((i * 3) % 3);
      addTowerBox(188, z, 16, dE, hE, i % 2 ? 'glassBlue' : 'concrete');
      addSign(east[i][0], { bg: east[i][1], fg: east[i][2], border: '#ffd76a' }, 12.5, 2.4, 179.92, hE * 0.62, z, -Math.PI / 2);
      addGlowBox(0.25, 2.3, 9, 180.08, 1.5, z);
      addRoofDecor(188, z, 16, dE, hE + 0.02, 1540 + i);
    });
    // 세로 간판
    vSignMesh('노래방', '#2c1238', '#ffb0f0', 164.2, 10.5, -125.2, Math.PI / 2, 1.15);
    vSignMesh('약국', '#0f3320', '#b9f2cd', 164.2, 9.5, -141.2, Math.PI / 2, 1.15);
    vSignMesh('화장품', '#3a1030', '#ffd3ec', 179.8, 10.5, -109.2, -Math.PI / 2, 1.15);
    vSignMesh('PC방', '#111a33', '#a9c4ff', 179.8, 10.5, -157.2, -Math.PI / 2, 1.15);
    // 전구 스트링
    for (let z = -170; z <= -92; z += 10) {
      BEAMS.cable.push(beamMatrix(new THREE.Vector3(166, 6.0, z), new THREE.Vector3(178, 6.0, z), 0.025));
      for (let x = 166; x <= 178; x += 2) INST.bulbs.push(TRS(x, 5.78, z, 0, 0.5, 0.5, 0.5));
    }
    // 명동 광장 미니 무대
    addBox(9, 0.7, 5, 172, 0.35, -180.5, woodMat);
    addBox(11, 0.2, 0.3, 172, 3.1, -178.2, darkMetalMat);
    for (const sx of [-1, 1]) addCyl(0.09, 0.09, 3.1, 6, 172 + sx * 5.4, 1.55, -178.2, darkMetalMat);
    addSign('명동 쇼핑거리', { bg: '#231a10', fg: '#ffe2a4', border: '#ff9ecb' }, 13, 2.2, 172, 7.4, -176.2, 0);
    for (const sx of [-1, 1]) addCyl(0.1, 0.12, 7.4, 6, 172 + sx * 6.2, 3.7, -176.6, darkMetalMat);
    counts.landmarks++;
  })();
  (function buildLocalStreets(){
    const districts=[["seongsu","☕","성수 연무장길",240,-252,["로스터리","디자인 스튜디오","편집숍","팝업 갤러리","베이커리","채용 라운지"],9592390],["hongdae","🎸","홍대 걷고싶은거리",-248,-252,["레코드 숍","버스킹 카페","독립 서점","빈티지 숍","라이브 카페","크리에이터 스튜디오"],4798032],["ikseon","🏮","익선동 한옥골목",-55,-252,["한옥 찻집","공방","한식 다이닝","꽃집","디저트","한옥 스테이"],7823692]];
    const glass=new THREE.MeshStandardMaterial({color:0x5c7781,roughness:.27,metalness:.55,envMapIntensity:.9});
    const roof=new THREE.MeshStandardMaterial({color:0x343837,roughness:.84});
    for(const [id,emoji,name,cx,cz,names,color] of districts){
      const brick=new THREE.MeshStandardMaterial({color,roughness:.91,bumpMap:roofMap,bumpScale:.045});
      groundRect(cx,cz,43,38,sidewalkMat,3,.075);
      for(const side of [-1,1])for(let k=0;k<3;k++){
        const x=cx+(k-1)*13,z=cz+side*12,h=id==='ikseon'?3.8:5.6+k*1.1,w=11,depth=9;
        addTowerBox(x,z,w,depth,h,id==='seongsu'?'concrete':'apartment');
        const fz=z-side*(depth/2+.07);
        addBox(w,2.65,.16,x,1.65,fz,brick);
        addBox(w*.66,1.9,.18,x,1.45,fz-side*.13,glass);
        for(let j=-2;j<=2;j++)addBox(.09,1.98,.22,x+j*1.45,1.45,fz-side*.21,darkMetalMat);
        addSign(names[(side===-1?0:3)+k],{bg:id==='hongdae'?'#291b39':'#362a23',fg:'#ffe3b0',border:'#ffe3b0'},8.6,.9,x,3.02,fz-side*.13,side===-1?0:Math.PI);
        addBox(9,.13,1.45,x,2.74,fz-side*.75,roof);
        if(id==='ikseon'){
          const r1=addBox(w+1,.18,5.5,x,h+.8,z-2.25,roof);r1.rotation.x=-.31;
          const r2=addBox(w+1,.18,5.5,x,h+.8,z+2.25,roof);r2.rotation.x=.31;
          addBox(w+1.2,.26,.35,x,h+1.52,z,roof);
          for(let j=-4;j<=4;j++)addBox(.14,2.8,.25,x+j*1.05,1.55,fz-side*.24,woodMat);
        }
        addBox(1.1,.6,.8,x+4,.33,cz+side*5.5,brick);
      }
      for(let j=-18;j<=18;j+=12){
        addCyl(.055,.1,3.5,8,cx+j,1.75,cz+4.6,darkMetalMat);
        addBox(.7,.19,.38,cx+j,3.5,cz+4.6,lampMat);
        addBox(2.4,.14,.62,cx+j,.6,cz-4.7,woodMat);
      }
      counts.landmarks++;
    }
  })();
  (function buildShoppingRows() {
    const west = [['카페', '#2a1508', '#ffe4a8'], ['베이커리', '#3a2410', '#ffe9c4'], ['꽃집', '#2c1030', '#ffc6e2'], ['서점', '#0f2233', '#cfe9ff'], ['안경', '#122a26', '#bff2df']];
    [136, 152, 170, 188, 204].forEach((z, i) => {
      const h = 9 + ((i * 4) % 8), d = 13;
      addTowerBox(-84, z, 16, d, h, i % 2 ? 'concrete' : 'wood');
      addSign(west[i][0], { bg: west[i][1], fg: west[i][2], border: west[i][2] }, 12, 2.1, -75.94, h * 0.66, z, Math.PI / 2);
      addGlowBox(0.24, 2.2, 9, -76.08, 1.45, z);
      addRoofDecor(-84, z, 16, d, h + 0.02, 1600 + i);
    });
    const east = [['패션', '#1a1030', '#ffd3f0'], ['신발', '#10222e', '#a9e2ff'], ['디저트', '#301a10', '#ffdca8']];
    [172, 188, 204].forEach((z, i) => {
      const h = 11 + ((i * 5) % 7), d = 13;
      addTowerBox(-44, z, 17, d, h, i % 2 ? 'glassBlue' : 'concrete');
      addSign(east[i][0], { bg: east[i][1], fg: east[i][2], border: '#ffd76a' }, 12.5, 2.2, -52.56, h * 0.64, z, -Math.PI / 2);
      addGlowBox(0.24, 2.2, 9, -52.4, 1.45, z);
      addRoofDecor(-44, z, 17, d, h + 0.02, 1640 + i);
    });
    // 쇼핑 거리 전구 스트링 + 가로등
    for (let z = 114; z <= 212; z += 10) {
      BEAMS.cable.push(beamMatrix(new THREE.Vector3(-72, 5.6, z), new THREE.Vector3(-60, 5.6, z), 0.025));
      for (let x = -72; x <= -60; x += 2) INST.bulbs.push(TRS(x, 5.38, z, 0, 0.5, 0.5, 0.5));
    }
    for (let z = 118; z <= 210; z += 24) {
      addLamp(-73.4, z, Math.PI / 2, 0, 0.8); addLamp(-58.6, z, -Math.PI / 2, 0, 0.8);
    }
    // 남측 광장 분수 + 벤치
    addCyl(3.0, 3.3, 0.7, 20, -66, 0.35, 218, new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.8 }));
    const fw2 = new THREE.Mesh(new THREE.CircleGeometry(2.6, 22), waterMat); fw2.rotation.x = -Math.PI / 2; fw2.position.set(-66, 0.74, 218); world.add(fw2); counts.meshes++;
    addCyl(0.3, 0.45, 1.3, 8, -66, 1.3, 218, concreteMat);
    addSign('쇼핑 거리', { bg: '#1a1226', fg: '#ffe1a0', border: '#e08ab0' }, 11, 1.9, -66, 6.6, 219.5, Math.PI);
    for (const sx of [-1, 1]) addCyl(0.1, 0.12, 6.6, 6, -66 + sx * 5.2, 3.3, 219.9, darkMetalMat);
    counts.landmarks++;
  })();

  /* ======================================================================
     6. 절차적 지오메트리 — L-시스템 가로수 · 가로등 · 벤치 · 난간 · 구름 · 차량
     ====================================================================== */
  function addLamp(x, z, rotY, baseY, scale) {
    const m = TRS(x, baseY || 0, z, rotY || 0, 1, scale || 1, 1);
    INST.poles.push(m); INST.arms.push(m); INST.lamps.push(m);
    counts.streetlights++;
  }
  function addBench(x, z, rotY, baseY) {
    const m = TRS(x, baseY || 0, z, rotY || 0, 1, 1, 1);
    INST.benchSeat.push(m); INST.benchBack.push(m); INST.benchLeg.push(m);
    counts.benches++;
  }

  /* --- 6.1 가로등 배치 --- */
  (function placeLamps() {
    for (let x = -270; x <= 222; x += 24) addLamp(x, 112.2, Math.PI, 0, 1.0);
    for (let x = -258; x <= 222; x += 24) addLamp(x, 88.2, 0, 0, 1.0);
    for (let z = 112; z <= 292; z += 26) { addLamp(6.4, z, Math.PI / 2, 0, 1.0); addLamp(21.6, z, -Math.PI / 2, 0, 1.0); }
    for (let x = -280; x <= 280; x += 40) { addLamp(x, 77.0, Math.PI, 0, 1.0); addLamp(x, -77.0, 0, 0, 1.0); }
    for (let x = -228; x <= 222; x += 40) { addLamp(x, -96.6, 0, 0, 1.0); addLamp(x, -83.4, Math.PI, 0, 1.0); }
    for (let z = -170; z <= -94; z += 19) { addLamp(164.4, z, Math.PI / 2, 0, 0.86); addLamp(179.6, z, -Math.PI / 2, 0, 0.86); }
  })();

  /* --- 6.2 벤치 배치 --- */
  (function placeBenches() {
    for (const bx of [29.5, 42.5]) addBench(bx, 59.7, Math.PI, 0);   // 한강 전망 광장
    for (let x = -260; x <= 260; x += 42) { if (Math.abs(x + 110) < 12 || Math.abs(x - 36) < 20) continue; addBench(x, 64.4, Math.PI, 0); }
    for (let x = -240; x <= 260; x += 48) { addBench(x, -64.4, 0, 0); }
    for (let z = 122; z <= 208; z += 24) { addBench(-74.2, z, Math.PI / 2, 0); addBench(-57.8, z, -Math.PI / 2, 0); }
    for (const [bx, bz, ry] of [[-168, -115.2, 0], [-132, -115.2, 0], [-182, -99.5, Math.PI / 2], [-118, -99.5, -Math.PI / 2], [-168, -96.8, Math.PI], [-132, -96.8, Math.PI]]) addBench(bx, bz, ry, 0);
    for (const [bx, bz, ry] of [[-240, 166, 0], [-210, 166, 0], [-180, 166, 0], [-150, 166, 0], [-230, 190, Math.PI], [-170, 190, Math.PI]]) addBench(bx, bz, ry, 0);
    for (const [bx, bz, ry] of [[166.4, -110, Math.PI / 2], [177.6, -140, -Math.PI / 2], [166.4, -158, Math.PI / 2]]) addBench(bx, bz, ry, 0);
  })();

  /* --- 6.3 가로수 (L-시스템 재귀 분기 + 잎 클러스터) --- */
  const treePts = [];
  function addTree(x, z, s, y) { treePts.push({ x, z, s: s || 1, y: y || 0 }); }
  (function placeTrees() {
    const bridgeXs = BRIDGES.map((b) => b.x);
    for (let x = -290; x <= 290; x += 15) {
      if (bridgeXs.some((bx) => Math.abs(x - bx) < 10)) continue;
      if (Math.abs(x + 110) < 12) continue;
      if (Math.abs(x - 36) < 15) continue;
      addTree(x + ((x * 7) % 5) - 2, 48.6 + ((x * 3) % 4) * 0.5, 1.0 + ((x * 13) % 5) * 0.04, 0);
      addTree(x + 4 + ((x * 5) % 5) - 2, 62.2 + ((x * 11) % 3) * 0.5, 0.92 + ((x * 7) % 5) * 0.05, 0);
    }
    for (let x = -286; x <= 286; x += 16) {
      if (bridgeXs.some((bx) => Math.abs(x - bx) < 10)) continue;
      addTree(x + ((x * 9) % 5) - 2, -48.6 - ((x * 3) % 4) * 0.5, 1.0 + ((x * 11) % 5) * 0.04, 0);
      addTree(x + 3, -62.4 - ((x * 7) % 3) * 0.5, 0.92 + ((x * 3) % 5) * 0.05, 0);
    }
    for (let x = -266; x <= 220; x += 17) {
      if (Math.abs(x - 48) < 17 || Math.abs(x - 120) < 12 || Math.abs(x + 150) < 10 || Math.abs(x + 66) < 8 || Math.abs(x + 122) < 7) continue;
      addTree(x, 111.7, 0.95, 0);
      addTree(x + 8, 88.3, 0.95, 0);
    }
    for (const [tx, tz, ts] of [[-178, -99.5, 1.05], [-164, -99.5, 0.95], [-128, -99.5, 1.0], [-114, -99.5, 1.05], [-178, -113.5, 1.0], [-164, -113.5, 0.92], [-128, -113.5, 0.95], [-114, -113.5, 1.0], [-176, -122, 1.1], [-124, -122, 1.05], [-190, -113, 0.95], [-110, -113, 1.0], [-192, -136, 1.1], [-108, -137, 1.0]]) addTree(tx, tz, ts, 0);
    for (let x = -262; x <= -130; x += 15) {
      if (Math.abs(x + 122) < 6) continue;
      addTree(x, 164.5, 0.95, 0); addTree(x + 7, 190.5, 0.9, 0);
    }
    for (const [tx, tz] of [[-73.2, 132], [-58.8, 144], [-73.2, 162], [-58.8, 176], [-73.2, 196], [-58.8, 208]]) addTree(tx, tz, 0.68, 0);
    for (let x = -228; x <= 228; x += 26) { if (Math.abs(x + 150) < 10 || Math.abs(x - 172) < 10) continue; addTree(x, -98.6, 0.95, 0); }
    // 남산 산림 (노이즈 지형 위)
    const rn = mulberry32(555);
    for (let i = 0; i < 48; i++) {
      const a = rn() * TAU, r = 15 + rn() * 56;
      const x = NAMSAN.x + Math.cos(a) * r, z = NAMSAN.z + Math.sin(a) * r;
      if (Math.abs(x - NAMSAN.x) < 8 && Math.abs(z - NAMSAN.z) < 8) continue;
      addTree(x, z, 1.2 + rn() * 0.55, hillHeight(x, z) - 0.15);
    }
  })();
  const LEAF_COLORS = [];
  (function growTrees() {
    treePts.forEach((t, idx) => {
      const R = mulberry32(idx * 97 + 11);
      const segs = [], leaves = [];
      function branch(pos, dir, len, rad, depth) {
        const end = pos.clone().addScaledVector(dir, len);
        segs.push({ a: pos.clone(), b: end.clone(), r: rad });
        if (depth <= 0) {
          for (let i = 0; i < 2; i++) leaves.push({ p: end.clone().add(new THREE.Vector3((R() - 0.5) * 1.5 * t.s, (0.2 + R() * 0.8) * t.s, (R() - 0.5) * 1.5 * t.s)), s: (1.22 + R() * 0.55) * t.s, c: R() });
          return;
        }
        const kids = depth >= 2 ? (R() < 0.5 ? 3 : 2) : 2;
        for (let i = 0; i < kids; i++) {
          const ang = (i - (kids - 1) / 2) * (0.6 + R() * 0.24) + (R() - 0.5) * 0.25;
          const axis = new THREE.Vector3(Math.cos(R() * TAU), 0, Math.sin(R() * TAU)).cross(dir);
          if (axis.lengthSq() < 1e-4) axis.set(1, 0, 0); axis.normalize();
          const nd = dir.clone().applyAxisAngle(axis, ang + 0.24);
          if (nd.y < 0.08) { nd.y = 0.08 + R() * 0.16; nd.normalize(); }
          branch(end, nd, len * (0.66 + R() * 0.14), rad * 0.62, depth - 1);
        }
        if (depth === 1) leaves.push({ p: end.clone(), s: (1.38 + R() * 0.5) * t.s, c: R() });
      }
      const trunkDir = new THREE.Vector3((R() - 0.5) * 0.14, 1, (R() - 0.5) * 0.14).normalize();
      branch(new THREE.Vector3(t.x, t.y, t.z), trunkDir, (2.5 + R() * 0.9) * t.s, 0.22 * t.s, 2);
      for (const s of segs) INST.trunks.push(beamMatrix(s.a, s.b, s.r));
      for (const l of leaves) { INST.leaves.push(TRS(l.p.x, l.p.y, l.p.z, R() * TAU, l.s, l.s * 0.82, l.s)); LEAF_COLORS.push(l.c); }
      counts.trees++; counts.leaves += leaves.length;
    });
  })();

  /* --- 6.4 구름 · 차량 --- */
  const cloudTex = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const blobs = [[70, 78, 52, 30], [118, 62, 58, 36], [168, 78, 52, 28], [128, 88, 70, 24], [96, 92, 46, 20], [156, 92, 42, 18]];
    for (const [x, y, rx, ry] of blobs) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.6, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
  }, { clampEdge: true });
  const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.88, depthWrite: false, fog: false, toneMapped: false });
  const cloudSprites = [];
  (function makeClouds() {
    const R = mulberry32(808);
    for (let i = 0; i < 9; i++) {
      const sp = new THREE.Sprite(cloudMat);
      const sc = 46 + R() * 68;
      sp.scale.set(sc, sc * 0.42, 1);
      const zc = i < 7 ? (-300 + R() * 205) : (-70 + R() * 300);
      sp.position.set(-270 + R() * 540, 42 + R() * 40, zc);
      sp.userData.speed = 1.2 + R() * 1.8;
      sp.visible=false; world.add(sp); cloudSprites.push(sp); // clouds are now part of atmospheric sky shader
    }
  })();

  const carBodies = [0x3b6fb5, 0xd8dde3, 0x2b3038, 0xc94f3a, 0x4f9a7a, 0xe0b44a, 0x8a6fb8, 0xf0f0ea];
  const cars = [];let makePlayerCar;
  (function makeCars() {
    function carLoft(sections){
      const p=[],ix=[],n=12;
      for(const [z,w,low,high] of sections)for(let j=0;j<n;j++){
        const a=j*Math.PI*2/n,xx=Math.cos(a),yy=Math.sin(a);
        p.push(Math.sign(xx)*Math.pow(Math.abs(xx),.55)*w,(high+low)/2+yy*(high-low)/2,z);
      }
      for(let k=0;k<sections.length-1;k++)for(let j=0;j<n;j++){
        const a=k*n+j,b=k*n+(j+1)%n,c=b+n,d=a+n;
        ix.push(a,b,d,b,c,d);
      }
      for(let j=1;j<n-1;j++){ix.push(0,j+1,j);const a=(sections.length-1)*n;ix.push(a,a+j,a+j+1);}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(ix);
      geo.computeVertexNormals();return geo;
    }
    function buildCar(color) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.58, clearcoat: .9, clearcoatRoughness: .15, envMapIntensity: 1.1, side: THREE.DoubleSide });
      const body=new THREE.Mesh(carLoft([[-2.15,.68,.38,.86],[-1.95,.91,.32,1.01],[-1.1,.96,.30,1.05],[0,.96,.3,1.03],[1.3,.94,.33,.93],[1.95,.86,.39,.83],[2.15,.67,.45,.75]]),bodyMat);body.castShadow=true;g.add(body);
      const cabin=new THREE.Mesh(carLoft([[-1.32,.78,.87,1.04],[-.83,.77,.93,1.43],[-.35,.72,.95,1.57],[.34,.72,.95,1.55],[1.05,.75,.88,1.02]]),carGlassMat);cabin.castShadow=true;g.add(cabin);
      const roof=new THREE.Mesh(carLoft([[-.86,.45,1.37,1.43],[-.42,.62,1.48,1.58],[.30,.62,1.48,1.58],[.52,.43,1.40,1.47]]),bodyMat);g.add(roof);
      const wheels=[];
      for(const sx of [-1,1])for(const sz of [-1.35,1.35]){
        const swivel=new THREE.Group();swivel.position.set(sx*.92,.34,sz);g.add(swivel);
        const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.24,24),tireMat);w.rotation.z=Math.PI/2;swivel.add(w);
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.25,24),steelWhiteMat);rim.rotation.z=Math.PI/2;swivel.add(rim);
        for(let j=0;j<5;j++){const spoke=new THREE.Mesh(new THREE.BoxGeometry(.014,.31,.028),darkMetalMat);spoke.position.x=sx*.13;spoke.rotation.x=j*Math.PI/5;swivel.add(spoke);}
        wheels.push({swivel,w,rim,front:sz>0});
      }
      g.userData.wheels=wheels;
      const grille=new THREE.Mesh(new THREE.BoxGeometry(.88,.14,.05),darkMetalMat);grille.position.set(0,.61,2.15);g.add(grille);
      for(const sx of [-1,1]){const mirror=new THREE.Mesh(new THREE.SphereGeometry(.10,12,8),bodyMat);mirror.scale.set(1,.54,.7);mirror.position.set(sx*.93,1.13,.59);g.add(mirror);}
      const headMat = new THREE.MeshStandardMaterial({ color: 0xfff6da, emissive: new THREE.Color(0xffe9a8), emissiveIntensity: 0.3, roughness: 0.3 });
      const tailMat = new THREE.MeshStandardMaterial({ color: 0xff4a3a, emissive: new THREE.Color(0xff2a1a), emissiveIntensity: 0.6, roughness: 0.4 });
      for (const sx of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.1), headMat); hl.position.set(sx * 0.58, 0.7, 2.16); g.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.1), tailMat); tl.position.set(sx * 0.58, 0.72, -2.16); g.add(tl);
      }
      g.userData.headMat = headMat; g.userData.tailMat = tailMat;
      return g;
    }
    makePlayerCar=(color=0x293e50)=>buildCar(color);
    const routes = [
      { axis: 'x', lane: 96.6, dir: -1, min: -270, max: 230, speed: 9.5 },
      { axis: 'x', lane: 103.4, dir: 1, min: -270, max: 230, speed: 11.0 },
      { axis: 'z', lane: 11.0, dir: -1, min: 80, max: 292, speed: 8.5 },
      { axis: 'z', lane: 17.2, dir: 1, min: 80, max: 292, speed: 10.0 },
      { axis: 'x', lane: -86.6, dir: 1, min: -230, max: 226, speed: 9.0 },
      { axis: 'x', lane: -93.4, dir: -1, min: -230, max: 226, speed: 10.5 },
      { axis: 'x', lane: 70.2, dir: 1, min: -290, max: 290, speed: 12.5 },
      { axis: 'z', lane: 122, dir: 1, min: 110, max: 288, speed: 7.0 },
    ];
    routes.forEach((r, i) => {
      const g = buildCar(carBodies[i % carBodies.length]);
      g.rotation.y = r.axis === 'x' ? (r.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (r.dir > 0 ? 0 : Math.PI);
      const pos = r.min + ((i * 73) % (r.max - r.min));
      world.add(g); counts.meshes += 10;
      cars.push({ g, axis: r.axis, lane: r.lane, dir: r.dir, min: r.min, max: r.max, speed: r.speed, pos, headMat: g.userData.headMat, tailMat: g.userData.tailMat });
    });
  })();

  /* Beyond the playable 600m square: a layered Seoul skyline and hazy mountain ridge.
     Noninteractive scenery is deliberately outside the movement boundary. */
  (function cityHorizon(){
    const rnd=mulberry32(927);const distant=new THREE.Group();distant.name='distant-skyline';world.add(distant);
    const surfaces=['glassBlue','glassDark','apartment','concrete'];
    for(const side of [-1,1]){
      const ground=new THREE.Mesh(new THREE.PlaneGeometry(1050,280),groundAsphaltMat);
      ground.rotation.x=-Math.PI/2;ground.position.set(0,-.05,side*460);distant.add(ground);
      for(let i=0;i<44;i++){
        const x=-500+i*23+(rnd()-.5)*14,z=side*(345+rnd()*170);
        const w=12+rnd()*12,d=12+rnd()*16,h=13+rnd()*35+(rnd()>.86?45:0);
        const b=new THREE.Mesh(towerSidesGeometry(w,h,d),facadeMats[surfaces[i%4]]);
        b.position.set(x,0,z);distant.add(b);
        const roof=new THREE.Mesh(roofGeo,roofMat);roof.scale.set(w,1,d);roof.position.set(x,h+.03,z);distant.add(roof);
      }
      const ridgeGeo=new THREE.PlaneGeometry(1300,240,96,16);ridgeGeo.rotateX(-Math.PI/2);
      const p=ridgeGeo.attributes.position;
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j);
        const y=Math.max(0,Math.sin(Math.PI*(z+120)/240))*(35+55*fbm(x*.009+side*5,z*.01,4));
        p.setY(j,y);
      }
      ridgeGeo.computeVertexNormals();
      const ridge=new THREE.Mesh(ridgeGeo,new THREE.MeshStandardMaterial({color:0x64756f,roughness:1}));
      ridge.position.set(0,-2,side*665);distant.add(ridge);
    }
  })();

  /* --- 6.5 인스턴스 지오메트리 일괄 빌드 (절차적 생성 결과) --- */
  function buildInstanced(geo, mat, matrices, opts) {
    opts = opts || {};
    if (!matrices.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) im.setMatrixAt(i, matrices[i]);
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = !!opts.cast; im.receiveShadow = !!opts.receive;
    im.frustumCulled = false;
    world.add(im); counts.meshes++; counts.instanced++;
    return im;
  }
  (function buildAllInstanced() {
    // 빔(케이블 · 아치 · 트러스 · 난간 프레임)
    const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
    const beamMats = { cable: cableMat, red: steelRedMat, white: steelWhiteMat, blue: steelBlueMat, dark: darkMetalMat };
    Object.keys(BEAMS).forEach((k) => { if (BEAMS[k].length) { buildInstanced(beamGeo, beamMats[k], BEAMS[k], { cast: k !== 'cable' }); counts.beams += BEAMS[k].length; } });
    // 나무
    const trunkGeo = new THREE.CylinderGeometry(0.62, 1, 1, 8, 1, true);
    buildInstanced(trunkGeo, trunkMat, INST.trunks, { cast: true });
    const leafGeo=new THREE.BufferGeometry(),lp=[],lu=[],ln=[],li=[],rand=mulberry32(17);
    for(let i=0;i<36;i++){
      const a=rand()*TAU,b=rand()*2-1,r=Math.cbrt(rand())*.64,center=new THREE.Vector3(Math.cos(a)*Math.sqrt(1-b*b)*r,b*r,Math.sin(a)*Math.sqrt(1-b*b)*r);
      const normal=new THREE.Vector3(rand()-.5,rand()-.3,rand()-.5).normalize(),u=new THREE.Vector3(0,1,0).cross(normal).normalize().multiplyScalar(.25+rand()*.12),v=normal.clone().cross(u).normalize().multiplyScalar(.23+rand()*.14),base=lp.length/3;
      for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=center.clone().addScaledVector(u,sx).addScaledVector(v,sy);lp.push(p.x,p.y,p.z);ln.push(normal.x,normal.y,normal.z);lu.push((sx+1)/2,(sy+1)/2);}
      li.push(base,base+1,base+2,base,base+2,base+3);
    }
    leafGeo.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));leafGeo.setAttribute('normal',new THREE.Float32BufferAttribute(ln,3));leafGeo.setAttribute('uv',new THREE.Float32BufferAttribute(lu,2));leafGeo.setIndex(li);
    const leafIM = buildInstanced(leafGeo, leafMat, INST.leaves, { cast: true });
    if (leafIM) { const c = new THREE.Color(); for (let i = 0; i < LEAF_COLORS.length; i++) { const k = LEAF_COLORS[i]; c.setHSL(0.27 + k * 0.06, 0.44 + k * 0.16, 0.19 + k * 0.1); leafIM.setColorAt(i, c); } leafIM.instanceColor.needsUpdate = true; }
    // 가로등
    buildInstanced(new THREE.CylinderGeometry(0.085, 0.14, 7.4, 6).translate(0, 3.7, 0), darkMetalMat, INST.poles, { cast: true });
    buildInstanced(new THREE.BoxGeometry(0.1, 0.1, 2.3).translate(0, 7.32, 1.05), darkMetalMat, INST.arms, { cast: true });
    buildInstanced(new THREE.BoxGeometry(0.46, 0.14, 0.85).translate(0, 7.2, 2.0), lampMat, INST.lamps, {});
    // 전구
    buildInstanced(new THREE.SphereGeometry(0.16, 8, 6), windowWarmMat, INST.bulbs, {});
    // 루프탑 AC · 안테나 · 비콘
    const roofAcMat = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.72, metalness: 0.3, envMapIntensity: 0.6 });
    buildInstanced(new THREE.BoxGeometry(1, 1, 1), roofAcMat, INST.ac, { cast: true });
    buildInstanced(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), darkMetalMat, INST.antenna, { cast: true });
    buildInstanced(new THREE.SphereGeometry(0.32, 8, 6), beaconMat, INST.beacon, {});
    // 벤치
    buildInstanced(new THREE.BoxGeometry(1.7, 0.09, 0.48).translate(0, 0.46, 0), benchWoodMat, INST.benchSeat, { cast: true });
    buildInstanced(new THREE.BoxGeometry(1.7, 0.42, 0.08).translate(0, 0.76, -0.22), benchWoodMat, INST.benchBack, { cast: true });
    buildInstanced(new THREE.BoxGeometry(0.08, 0.44, 0.44).translate(-0.72, 0.22, 0.02), darkMetalMat, INST.benchLeg, { cast: true });
    buildInstanced(new THREE.BoxGeometry(0.08, 0.44, 0.44).translate(0.72, 0.22, 0.02), darkMetalMat, INST.benchLeg, { cast: true });
    // 제방 난간 기둥
    buildInstanced(new THREE.BoxGeometry(0.1, 0.9, 0.1).translate(0, 0.45, 0), darkMetalMat, INST.railPost, {});
  })();

  /* ======================================================================
     7. 구역 마커 · 건물 입구 아치 · 존 목록 (Massive Maps)
     — PR #27: 노란 원뿔 빔 제거, 얇은 발자국 링 + 골드/스카이 아치 + 이름표 + 반짝이는 바닥 마커
     ====================================================================== */
  function makeMarkerSprite(emoji, label, big) {
    const c = makeCanvas(512, 256); const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    ctx.beginPath(); ctx.arc(256, 92, 72, 0, TAU); ctx.fillStyle = 'rgba(255,249,234,.95)'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#c9a34a'; ctx.stroke();
    ctx.font = '88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#111'; ctx.fillText(emoji, 256, 100);
    ctx.beginPath(); ctx.moveTo(230, 164); ctx.lineTo(282, 164); ctx.lineTo(256, 200); ctx.closePath(); ctx.fillStyle = 'rgba(255,249,234,.95)'; ctx.fill(); ctx.strokeStyle = '#c9a34a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.font = '800 34px Pretendard, "Noto Sans KR", sans-serif';
    const tw = Math.max(150, ctx.measureText(label).width + 60);
    roundRect(ctx, 256 - tw / 2, 204, tw, 48, 24); ctx.fillStyle = 'rgba(12,20,34,.9)'; ctx.fill(); ctx.strokeStyle = '#e7c67a'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffe9b4'; ctx.fillText(label, 256, 232);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true; TEX.count++;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const sp = new THREE.Sprite(mat); sp.scale.set(big ? 7.6 : 5.0, big ? 3.8 : 2.5, 1);
    return sp;
  }
  const ZONES = [];
  const markers = [];
  const zoneRings = [];
  const ringGeo = new THREE.RingGeometry(0.86, 0.98, 48);
  const ringDiscGeo = new THREE.CircleGeometry(1.35, 36); ringDiscGeo.rotateX(-Math.PI / 2);
  const sparkGeo = new THREE.CircleGeometry(0.05, 8); sparkGeo.rotateX(-Math.PI / 2);
  const ringDiscMat = new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const archGoldMat = new THREE.MeshStandardMaterial({ color: 0xe3bd66, roughness: 0.26, metalness: 0.86, envMapIntensity: 1.3 });
  const archSkyMat = new THREE.MeshStandardMaterial({ color: 0x9fe0ff, emissive: new THREE.Color(0x49b6f2), emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.35, envMapIntensity: 1.0 });
  let archCount = 0;
  function buildEntranceArch(id, meta, entry, gy) {
    const g = new THREE.Group();
    const dx = meta.marker[0] - entry[0], dz = meta.marker[2] - entry[1];
    g.position.set(entry[0], gy, entry[1]); g.rotation.y = Math.atan2(dx, dz);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); counts.meshes++; return m; };
    // 골드 기둥 2개 + 받침
    const pillarGeo = new THREE.CylinderGeometry(0.048, 0.056, 2.45, 14);
    const baseGeo = new THREE.CylinderGeometry(0.085, 0.1, 0.13, 16);
    for (const s of [-1, 1]) {
      add(pillarGeo, archGoldMat, s * 0.92, 1.225, 0);
      add(baseGeo, archGoldMat, s * 0.92, 0.065, 0);
    }
    // 골드 아치 + 스카이 네온 라인
    const archGeo = new THREE.TorusGeometry(0.92, 0.05, 10, 30, Math.PI);
    const neonGeo = new THREE.TorusGeometry(0.965, 0.017, 8, 30, Math.PI);
    add(archGeo, archGoldMat, 0, 2.45, 0);
    add(neonGeo, archSkyMat, 0, 2.45, 0);
    // 이름표 (앞·뒤 양면 판 — 다가오는 쪽에서 글자가 바로 읽히게)
    const tex = signTexture(`${meta.emoji} ${meta.short}`, { bg: '#0c1a2c', fg: '#ffe4a0', border: '#7fd4f7', w: 512, h: 128, fs: 66 });
    for (const s of [-1, 1]) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
      mat.userData.sign = true; signMats.push(mat);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.43), mat);
      plate.position.set(0, 2.64, s * 0.035); plate.rotation.y = s > 0 ? Math.PI : 0; plate.renderOrder = 2; g.add(plate); counts.signs++; counts.meshes++;
    }
    // 작은 랜턴 오브 2개 (아치 기둥 위)
    for (const s of [-1, 1]) {
      const orb = add(new THREE.SphereGeometry(0.055, 12, 10), archSkyMat, s * 0.92, 3.44, 0); orb.castShadow = false;
    }
    world.add(g);
    archCount++;
    return g;
  }
  function addEntryMarker(id, emoji, label, entry, markerPos, big, buildingId) {
    const gy = groundHeightAt(entry[0], entry[1]);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(entry[0], gy + 0.07, entry[1]); world.add(ring); counts.meshes++;
    const disc = new THREE.Mesh(ringDiscGeo, ringDiscMat); disc.position.set(entry[0], gy + 0.035, entry[1]); world.add(disc); counts.meshes++;
    // 반짝이는 바닥 마커 — 작은 스파클 7개가 은은하게 깜빡인다
    const sparks = [];
    const seed = mulberry32(9173 + id.length * 131 + (entry[0] | 0) * 7 + (entry[1] | 0));
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + seed() * 0.7, rad = 0.35 + seed() * 0.5;
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe9a8 : 0xbdeaff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
      const sp = new THREE.Mesh(sparkGeo, mat); sp.position.set(entry[0] + Math.cos(ang) * rad, gy + 0.075, entry[1] + Math.sin(ang) * rad);
      world.add(sp); counts.meshes++;
      sparks.push({ mesh: sp, mat, phase: seed() * TAU, base: 0.65 + seed() * 0.6 });
    }
    if (buildingId) buildEntranceArch(id, BUILDING_META[buildingId], entry, gy);
    const sp = makeMarkerSprite(emoji, label, big); sp.position.set(markerPos[0], markerPos[1], markerPos[2]); world.add(sp); counts.sprites++;
    markers.push({ sprite: sp, baseY: markerPos[1], phase: zoneRings.length * 1.37, entry, id });
    zoneRings.push({ id, ring, disc, sparks, entry, gy, building: !!buildingId });
  }
  BUILDING_ORDER.forEach((id) => {
    const b = BUILDING_META[id];
    addEntryMarker(id, b.emoji, b.short, b.entry, b.marker, false, id);
    ZONES.push({ id, type: 'building', emoji: b.emoji, name: b.name, entry: b.entry, pos: [b.marker[0], b.marker[2]], short: b.short });
  });
  const LANDMARK_MARKERS = {
    gangnam: { marker: [104, 110, 200], teleport: [88, 117], label: '강남 마천루' },
    namsan: { marker: [NAMSAN.x, NAMSAN_TOP + 63, NAMSAN.z], teleport: [NAMSAN.x, -101], label: '남산타워' },
    bridge: { marker: [0, 51, 0], teleport: [0, 68], label: '한강대교' },
    myeongdong: { marker: [172, 36, -132], teleport: [172, -84], label: '명동 쇼핑거리' },
    apt: { marker: [-195, 66, 205], teleport: [-195, 168], label: '아파트 단지' },
    seongsu:{marker:[240,19,-252],teleport:[240,-252],label:'성수 연무장길'},
    hongdae:{marker:[-248,19,-252],teleport:[-248,-252],label:'홍대 걷고싶은거리'},
    ikseon:{marker:[-55,19,-252],teleport:[-55,-252],label:'익선동 한옥골목'},
    campus: { marker: [-205, 26, -135], teleport: [-150, -98.8], label: '대학 캠퍼스' },
  };
  LANDMARKS.forEach((l) => {
    const m = LANDMARK_MARKERS[l.id];
    addEntryMarker(l.id, l.emoji, m.label, m.teleport, m.marker, true, null);
    ZONES.push({ id: l.id, type: 'landmark', emoji: l.emoji, name: m.label, entry: m.teleport, pos: [l.pos[0], l.pos[1]], short: m.label });
  });

  /* ======================================================================
     8. Rigged Character — THREE.Group 계층 전신 스켈레탈 리깅 + 실시간 블렌딩
     ====================================================================== */
  const hero = {
    root: new THREE.Group(), yaw: Math.PI/2, pos: new THREE.Vector3(36, 0, 59), vel: new THREE.Vector3(),
    vy: 0, grounded: true, speed: 0, phase: 0, moving: false, running: false, clip: 'idle',
    override: null, airT: 0, waveT: 0, charId: charId, outfitLv: outfitLv, palette: null, joints: {}, bones: [],
  };
  scene.add(hero.root);
  // 부드러운 원형 접지 그림자 (방사형 그라디언트) + 은은한 발밑 링 — 거대한 원뿔 빔 없음
  const blobTex = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
    g.addColorStop(0, 'rgba(6,10,18,0.78)'); g.addColorStop(0.5, 'rgba(6,10,18,0.42)'); g.addColorStop(1, 'rgba(6,10,18,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, { clampEdge: true });
  const BLOB_GEO = new THREE.CircleGeometry(0.62, 28); BLOB_GEO.rotateX(-Math.PI / 2);
  const blobShadow = new THREE.Mesh(BLOB_GEO, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  blobShadow.renderOrder = 1; world.add(blobShadow);
  const HERO_RING_GEO = new THREE.RingGeometry(0.44, 0.48, 40); HERO_RING_GEO.rotateX(-Math.PI / 2);
  const heroRing = new THREE.Mesh(HERO_RING_GEO, new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  heroRing.renderOrder = 2; heroRing.visible=showGuides; world.add(heroRing);

  function paletteFor(id, lv) {
    const p = Object.assign({}, HERO_PALETTES[id] || HERO_PALETTES.miki);
    if (lv <= 0) { p.coat = '#7b8492'; p.accent = '#aab3bf'; p.scarf = '#9aa4b0'; p.trim = '#aab3bf'; p.shirt = '#cfd5dd'; p.coatLen = 0.9; }
    else if (lv === 2) { p.trim = '#ffe6a8'; }
    else if (lv >= 3) { p.accent = '#e9c983'; p.trim = '#e6c375'; }
    if (lv >= 4) { p.scarf = '#e8c377'; }
    return p;
  }

  const faceMaps={},faceDetails=[],portraitMaps={};
  const complexions={miki:'#b88e75',sujin:'#c59b83',gihong:'#b08a70',jimin:'#c79c86'};
  const faceAtlas=new Image();
  faceAtlas.onload=()=>{
    for(const id of CHAR_IDS){
      const idx=CHAR_IDS.indexOf(id),tex=faceMaps[id];if(!tex)continue;
      const c=tex.image,ctx=c.getContext('2d'),w=c.width,h=c.height;
      const sw=faceAtlas.naturalWidth/2,sh=faceAtlas.naturalHeight/2;
      const layer=makeCanvas(w,h),lc=layer.getContext('2d');
      for(let x=0;x<w;x++){
        const angle=(x/w-.5)*TAU;if(Math.abs(angle)>1.35)continue;
        const sourceX=(.5+Math.sin(angle)*.37)*sw;
        lc.drawImage(faceAtlas,(idx%2)*sw+sourceX,Math.floor(idx/2)*sh+sh*.09,1,sh*.82,x,0,1,h);
      }
      lc.globalCompositeOperation='destination-in';
      const gx=lc.createLinearGradient(0,0,w,0);gx.addColorStop(0,'transparent');gx.addColorStop(.28,'transparent');gx.addColorStop(.36,'black');gx.addColorStop(.64,'black');gx.addColorStop(.72,'transparent');gx.addColorStop(1,'transparent');lc.fillStyle=gx;lc.fillRect(0,0,w,h);
      const gy=lc.createLinearGradient(0,0,0,h);gy.addColorStop(0,'transparent');gy.addColorStop(.10,'black');gy.addColorStop(.88,'black');gy.addColorStop(1,'transparent');lc.fillStyle=gy;lc.fillRect(0,0,w,h);
      ctx.fillStyle=HERO_PALETTES[id].skin;ctx.fillRect(0,0,w,h);ctx.drawImage(layer,0,0);tex.needsUpdate=true;
    }
    for(const id of CHAR_IDS){
      const idx=CHAR_IDS.indexOf(id),tex=portraitMaps[id],cv=tex.image,ctx=cv.getContext('2d'),w=cv.width,h=cv.height;
      const sw=faceAtlas.naturalWidth/2,sh=faceAtlas.naturalHeight/2,layer=makeCanvas(w,h),lc=layer.getContext('2d');
      lc.drawImage(faceAtlas,(idx%2)*sw,Math.floor(idx/2)*sh,sw,sh,0,0,w,h);
      lc.globalCompositeOperation='destination-in';let g=lc.createLinearGradient(0,0,w,0);g.addColorStop(0,'transparent');g.addColorStop(.14,'transparent');g.addColorStop(.22,'black');g.addColorStop(.78,'black');g.addColorStop(.86,'transparent');g.addColorStop(1,'transparent');lc.fillStyle=g;lc.fillRect(0,0,w,h);
      g=lc.createLinearGradient(0,0,0,h);g.addColorStop(0,'transparent');g.addColorStop(.22,'transparent');g.addColorStop(.345,'black');g.addColorStop(.87,'black');g.addColorStop(1,'transparent');lc.fillStyle=g;lc.fillRect(0,0,w,h);
      ctx.fillStyle=complexions[id];ctx.fillRect(0,0,w,h);ctx.drawImage(layer,0,0);tex.needsUpdate=true;
    }
    document.body.dataset.faceAtlas='ready';for(const o of faceDetails)o.visible=false;
    const row=$('charRow');if(row)row.classList.add('photo-characters');
  };
  faceAtlas.onerror=()=>document.body.dataset.faceAtlas='fallback';
  for(const id of CHAR_IDS)faceMaps[id]=canvasTexture(512,512,(ctx,w,h)=>{ctx.fillStyle=HERO_PALETTES[id].skin;ctx.fillRect(0,0,w,h);},{clampEdge:true});
  for(const id of CHAR_IDS){portraitMaps[id]=canvasTexture(768,768,(ctx,w,h)=>{ctx.fillStyle=complexions[id];ctx.fillRect(0,0,w,h);},{clampEdge:true});portraitMaps[id].flipY=false;}
  faceAtlas.src='./seoul-characters.webp';
  function sculptHead(){
    const g=new THREE.SphereGeometry(1,64,48);g.rotateY(-Math.PI/2);const a=g.attributes.position,u=g.attributes.uv;
    for(let j=0;j<a.count;j++){
      const xx=a.getX(j),yy=a.getY(j),zz=a.getZ(j),front=Math.max(0,zz),abs=Math.abs(xx);
      const jaw=yy<-.15?1-.26*Math.pow((-yy-.15)/.85,1.2):1;
      const cheek=.008*Math.exp(-Math.pow((abs-.60)/.25,2)-Math.pow((yy+.06)/.30,2))*front;
      const nose=.026*Math.exp(-Math.pow(xx/.18,2)-Math.pow((yy+.04)/.24,2))*front;
      const brow=.009*Math.exp(-Math.pow((abs-.39)/.22,2)-Math.pow((yy-.30)/.12,2))*front;
      const socket=.009*Math.exp(-Math.pow((abs-.38)/.20,2)-Math.pow((yy-.12)/.12,2))*front;
      a.setXYZ(j,xx*.094*jaw,.117+yy*.117,zz*.092+cheek+nose+brow-socket);
      u.setY(j,.5+yy*.5);
    }
    g.computeVertexNormals();return g;
  }
  let clothScarfMat = null;
  /* glTF 인체 스킨: CC0 MakeHuman topology + anatomical weights, original Seoul Rush clothes and hair. */
  function heroScale(){return ({miki:1.20,sujin:1.17,gihong:1.22,jimin:1.18})[hero.charId]||1.2;}
  function buildRealHero(){
    const pal=paletteFor(hero.charId,hero.outfitLv);hero.palette=pal;
    for(const node of [...hero.root.children]){
      node.traverse(o=>{if(o.material&&o.userData.heroOwned){for(const mat of [].concat(o.material))mat.dispose();}if(o.geometry&&(o.userData.heroAccessory||o.userData.wardrobeOwned))o.geometry.dispose();if(o.skeleton&&o.userData.heroOwned)o.skeleton.dispose();});
      hero.root.remove(node);
    }
    const cloned=humanModel.clone(true),source=[],target=[],mapping=new Map();
    humanModel.traverse(o=>source.push(o));cloned.traverse(o=>target.push(o));source.forEach((o,i)=>mapping.set(o,target[i]));
    hero.root.add(cloned);hero.root.scale.setScalar(heroScale());
    hero.joints={};hero.bones=[];
    for(const node of target)if(node.isBone){hero.joints[node.name]=node;hero.bones.push(node.name);}
    const required=['pelvis','spine','chest','neck','head','shL','elL','handL','shR','elR','handR','hipL','kneeL','footL','hipR','kneeR','footR'];
    if(required.some(n=>!hero.joints[n]))throw new Error('Human rig skeleton incomplete');
    hero.bones=required;
    for(const original of source){
      const node=mapping.get(original);if(!node.isSkinnedMesh)continue;
      const old=original.skeleton;node.bind(new THREE.Skeleton(old.bones.map(b=>mapping.get(b)),old.boneInverses.map(x=>x.clone())),original.bindMatrix.clone());
      node.material=original.material.clone();node.userData.heroOwned=true;
      node.castShadow=true;node.receiveShadow=true;node.frustumCulled=false;
      const m=node.material,k=m.name;hero.mats=hero.mats||{};hero.mats[k]=m;
      if(k==='skin'){m.color.set(complexions[hero.charId]);m.roughness=.59;m.envMapIntensity=.55;}
      else if(k==='face'){m.color.set(0xffffff);m.map=portraitMaps[hero.charId];m.roughness=.58;m.envMapIntensity=.6;}
      else if(k==='jacket'||k==='pants'||k==='shirt'){
        m.color.set(k==='jacket'?(hero.outfitLv>=3?'#26313b':pal.coat):k==='pants'?pal.pants:pal.shirt);
        m.roughness=.94;m.bumpMap=fabricBump;m.bumpScale=.0018;m.roughnessMap=fabricRough;
      }else if(k==='shoe'){m.color.set(pal.shoes);m.roughness=.62;}
      else if(k==='sole'){m.color.set(0x252a2e);m.roughness=.95;}
      else if(k==='hair'||k==='longhair'){m.color.set(pal.hair);m.roughness=.62;m.envMapIntensity=.75;if(k==='longhair')node.visible=pal.hairStyle==='long';}
      else if(k==='highlight'){m.color.set(new THREE.Color(pal.hair).multiplyScalar(1.5));m.roughness=.8;}
      else if(k==='sclera'){m.color.set(0xded3c7);m.roughness=.52;}
      else if(k==='iris'){m.color.set(0x302118);m.roughness=.28;}
      if(wardrobe)wardrobe.applyWardrobe(THREE,node,hero.charId,hero.outfitLv);
      m.needsUpdate=true;
    }
    function accessory(bone,geo,mat,x,y,z){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.userData.heroAccessory=o.userData.heroOwned=true;o.castShadow=true;hero.joints[bone].add(o);return o;}
    const zipper=new THREE.MeshStandardMaterial({color:hero.outfitLv>=3?0x49545d:0x30373a,roughness:.58,metalness:.26});
    const seamMat=new THREE.MeshStandardMaterial({color:new THREE.Color(hero.outfitLv>=3?'#26313b':pal.coat).multiplyScalar(.65),roughness:.9});
    if(hero.outfitLv>=1){const silver=new THREE.MeshStandardMaterial({color:hero.charId==='sujin'||hero.charId==='jimin'?0xd1ae79:0xa6b8c8,metalness:.76,roughness:.28});const watch=accessory('handL',new THREE.BoxGeometry(.035,.039,.014),silver,0,.004,.045);watch.rotation.z=.05;accessory('handL',new THREE.BoxGeometry(.025,.028,.006),new THREE.MeshStandardMaterial({color:0x1e2d39,roughness:.24,metalness:.4}),0,.004,.054);}
    const stitch=(bone,pts,rad,mat)=>accessory(bone,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),16,rad,6,false),mat.clone(),0,0,0);
    if(!wardrobe){
    stitch('chest',[[0,.32,.061],[0,.23,.101],[0,.1,.126],[0,-.03,.12]],.0022,zipper);
    stitch('spine',[[0,.13,.12],[0,.04,.109],[0,-.09,.112]],.0022,zipper);
    stitch('pelvis',[[0,.03,.116],[0,-.075,.118]],.0022,zipper);
    for(const side of [-1,1]){
      stitch('chest',[[side*.12,.18,.081],[side*.141,.23,.064],[side*.157,.282,.038]],.0014,seamMat);
      stitch('spine',[[side*.06,-.01,.111],[side*.104,-.075,.093],[side*.126,-.10,.078]],.0021,seamMat);
    }
    }
    for(const side of [-1,1]){
      const shoeBone=side>0?'footL':'footR';
      for(let l=0;l<4;l++){const a=accessory(shoeBone,new THREE.CapsuleGeometry(.0022,.048,4,8),new THREE.MeshStandardMaterial({color:wardrobe?wardrobe.LOOKS[hero.outfitLv].shoe:pal.shoes,roughness:.9}),0,-.018,.035+l*.015);a.rotation.z=Math.PI/2;}
    }
    zipper.dispose();seamMat.dispose();
    if(pal.glasses){
      const mat=new THREE.MeshStandardMaterial({color:0x26282b,roughness:.45,metalness:.45});
      for(const side of [-1,1]){const o=accessory('head',new THREE.TorusGeometry(.023,.0021,8,28),mat.clone(),side*.033,.032,.131);o.scale.set(1.13,.73,1);}
      accessory('head',new THREE.BoxGeometry(.014,.003,.004),mat,0,.035,.131);
    }
    faceDetails.length=0;hero.root.updateMatrixWorld(true);document.body.dataset.humanRig='active';
  }
  function buildHeroModel() {
    if(humanModel){buildRealHero();return;}
    const pal = paletteFor(hero.charId, hero.outfitLv); hero.palette = pal;
    // 이전 모델 지오메트리·머티리얼 정리
    while (hero.root.children.length) {
      const c = hero.root.children.pop();
      c.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (m && m.dispose) m.dispose(); } }
      });
    }
    faceDetails.length=0;hero.joints = {}; hero.bones = [];
    const root = hero.root; root.scale.setScalar(heroScale());
    const lv = hero.outfitLv;
    const suit = lv >= 3;
    const coatCol = new THREE.Color(pal.coat);
    const coatDarkCol = coatCol.clone().multiplyScalar(0.78);
    const M = {
      skin: new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.56, metalness: 0.0, envMapIntensity: 0.45 }),
      hair: new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.5, metalness: 0.08, envMapIntensity: 0.65 }),
      coat: new THREE.MeshStandardMaterial({ color: coatCol, roughness: 0.78, metalness: 0.03, envMapIntensity: 0.45, side: THREE.DoubleSide }),
      coatDark: new THREE.MeshStandardMaterial({ color: coatDarkCol, roughness: 0.82, metalness: 0.03, envMapIntensity: 0.4 }),
      accent: new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.55, metalness: 0.12, envMapIntensity: 0.8 }),
      trim: new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.32, metalness: 0.78, envMapIntensity: 1.3 }),
      shirt: new THREE.MeshStandardMaterial({ color: pal.shirt, roughness: 0.82, metalness: 0.0 }),
      pants: new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.86, metalness: 0.02 }),
      shoes: new THREE.MeshStandardMaterial({ color: pal.shoes, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.65 }),
      sole: new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.82, metalness: 0.02 }),
      scarf: new THREE.MeshStandardMaterial({ color: pal.scarf, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.35 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.55, metalness: 0.2 }),
      eye: new THREE.MeshStandardMaterial({ color: 0x1a1411, roughness: 0.22, metalness: 0.05 }),
      eyeHi: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      lip: new THREE.MeshStandardMaterial({ color: 0xc0706a, roughness: 0.5 }),
      frame: new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.32, metalness: 0.55, envMapIntensity: 0.9 }),
    };
    for(const k of ['coat','coatDark','pants','shirt','scarf']){M[k].bumpMap=fabricBump;M[k].bumpScale=.0032;M[k].roughnessMap=fabricRough;}
    hero.mats = M;
    function part(geo, mat, parent, x, y, z) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    }
    const G = () => new THREE.Group();
    const sph = (r, ws, hs) => new THREE.SphereGeometry(r, ws || 16, hs || 12);
    const cap = (r, len, seg) => new THREE.CapsuleGeometry(r, len, 6, seg || 12);
    const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 28);
    const tuft = (parent, x, y, z, sx, sy, sz, rz, rx) => {
      const t = part(sph(1, 12, 9), M.hair, parent, x, y, z); t.scale.set(sx, sy, sz);
      t.rotation.z = rz || 0; t.rotation.x = rx || 0; return t;
    };

    /* ---------- 골반 · 허리 ---------- */
    const pelvis = G(); pelvis.position.y = 0.98; root.add(pelvis); hero.joints.pelvis = pelvis;
    const hips = part(sph(0.15, 22, 16), M.pants, pelvis, 0, 0.02, 0); hips.scale.set(1.08, 0.82, 0.78);
    const waistband = part(new THREE.CylinderGeometry(0.154, 0.158, 0.05, 22), M.dark, pelvis, 0, 0.086, 0); waistband.scale.set(1.02, 1, 0.78);
    const spine = G(); spine.position.y = 0.12; pelvis.add(spine); hero.joints.spine = spine;
    const waist = part(lathe([[0.138, -0.085], [0.148, -0.01], [0.156, 0.07], [0.164, 0.16], [0.168, 0.22]], 28), M.coat, spine, 0, 0, 0);
    waist.scale.set(1, 1, 0.74);
    const hemBot = suit ? -0.262 : -0.205;
    const hem = part(lathe([[0.172, hemBot], [0.178, hemBot + 0.05], [0.175, -0.10], [0.164, -0.02]], 28), M.coat, spine, 0, 0, 0);
    hem.scale.set(1.02, 1, 0.76);

    /* ---------- 가슴 · 목선 ---------- */
    const chest = G(); chest.position.y = 0.17; spine.add(chest); hero.joints.chest = chest;
    const torso = part(lathe([[0.166, -0.12], [0.176, -0.04], [0.186, 0.06], [0.196, 0.16], [0.198, 0.22], [0.19, 0.275], [0.16, 0.32], [0.108, 0.345], [0.075, 0.35]], 30), M.coat, chest, 0, 0, 0);
    torso.scale.set(1.08,1,.81);
    const collar = part(new THREE.TorusGeometry(0.066, 0.016, 8, 24), suit ? M.shirt : M.coatDark, chest, 0, 0.342, 0.004);
    collar.rotation.x = Math.PI / 2; collar.scale.set(1, 0.92, 1);
    if (suit) {
      const shirt = part(sph(0.04, 14, 12), M.shirt, chest, 0, 0.258, 0.132); shirt.scale.set(1.0, 1.75, 0.45); shirt.rotation.x = -0.08;
    } else {
      // 캐주얼 재킷/트레이닝복 — 앞면 지퍼 라인 + 후드 끈
      const zip = part(cap(0.0055, 0.31, 8), M.coatDark, chest, 0, 0.15, 0.143); zip.castShadow = false;
      for (const s of [-1, 1]) {
        const ds = part(cap(0.0075, 0.085, 8), M.accent, chest, s * 0.028, 0.238, 0.149);
        ds.rotation.x = 0.05; ds.rotation.z = s * 0.1;
      }
    }
    if (suit) {
      for (const s of [-1, 1]) {
        const lap = part(cap(0.0115, 0.125, 8), lv >= 4 ? M.trim : M.accent, chest, s * 0.064, 0.212, 0.141);
        lap.rotation.z = s * 0.33; lap.rotation.x = 0.08;
      }
      for (const by of [0.118, 0.045]) { const b = part(sph(0.013, 10, 8), M.trim, chest, 0, by, 0.14 - (0.118 - by) * 0.16); b.scale.set(1, 1, 0.55); }
    }
    if (lv >= 4) for (const s of [-1, 1]) { const ep = part(cap(0.017, 0.07, 8), M.trim, chest, s * 0.168, 0.305, 0); ep.rotation.x = Math.PI / 2; ep.rotation.z = s * 0.1; }
    // 목 스카프 감기 (뒤로 흐르는 얇은 스카프 꼬리와 연결)
    const scarfWrap = part(new THREE.TorusGeometry(0.075, 0.026, 10, 26), M.scarf, chest, 0, 0.36, 0.006);
    scarfWrap.rotation.x = Math.PI / 2; scarfWrap.scale.set(1, 0.95, 0.95);

    for(const side of [-1,1]){
      const pocket=part(new THREE.BoxGeometry(.082,.006,.008),M.coatDark,spine,side*.091,-.065,.128);pocket.rotation.z=side*.14;
      const seam=part(new THREE.CapsuleGeometry(.0025,.17,4,8),M.coatDark,chest,side*.135,.09,.107);seam.rotation.z=-side*.09;
    }
    /* ---------- 목 · 머리 ---------- */
    const neck = G(); neck.position.y = 0.33; chest.add(neck); hero.joints.neck = neck;
    part(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 16), M.skin, neck, 0, 0.045, 0.004);
    const head = G(); head.position.y = 0.10; head.scale.setScalar(1.06); neck.add(head); hero.joints.head = head;
    const faceMat=new THREE.MeshPhysicalMaterial({map:faceMaps[hero.charId],roughness:.67,metalness:0,clearcoat:.05,envMapIntensity:.3});
    part(sculptHead(),faceMat,head,0,0,0);
    for (const s of [-1, 1]) { const ear = part(sph(0.022, 10, 8), M.skin, head, s * 0.094, 0.108, -0.002); ear.scale.set(0.55, 1, 0.78); }
    for (const s of [-1, 1]) {
      const eye = part(sph(0.0125, 12, 10), M.eye, head, s * 0.035, 0.125, 0.089); eye.scale.set(1.05,.75,.35);eye.castShadow=false;faceDetails.push(eye);
      const hi = part(sph(0.0036, 8, 6), M.eyeHi, head, s * 0.035 - 0.0035, 0.129, 0.0955); hi.castShadow=false;hi.receiveShadow=false;faceDetails.push(hi);
      const brow = part(cap(0.0046, 0.026, 6), M.hair, head, s * 0.036, 0.153, 0.089); brow.rotation.z = Math.PI / 2 - s * 0.1; brow.castShadow=false;faceDetails.push(brow);
    }
    const nose = part(sph(0.012, 10, 8), M.skin, head, 0, 0.096, 0.096); nose.scale.set(.65,.9,.8);faceDetails.push(nose);
    const mouth = part(new THREE.TorusGeometry(0.018, 0.0042, 6, 16, Math.PI), M.lip, head, 0, 0.061, 0.0895); mouth.rotation.z=Math.PI;mouth.castShadow=false;faceDetails.push(mouth);if(document.body.dataset.faceAtlas==='ready')for(const o of faceDetails)o.visible=false;
    M.hair.roughness=.76;M.hair.metalness=0;M.hair.bumpMap=fabricBump;M.hair.bumpScale=.0015;
    // 헤어 — 공통 베이스
    const hairCap = part(new THREE.SphereGeometry(0.109, 26, 18, 0, TAU, 0, Math.PI * 0.6), M.hair, head, 0, 0.13, -0.01);
    hairCap.rotation.x = -0.2; hairCap.scale.set(0.985, 1.08, 1.04);
    const hairBack = part(sph(0.1, 22, 14), M.hair, head, 0, 0.105, -0.03); hairBack.scale.set(0.94, 0.74, 0.92);
    if (pal.hairStyle === 'long') {
      const longBack = part(sph(0.1, 22, 16), M.hair, head, 0, hero.charId === 'jimin' ? 0.0 : -0.02, -0.065);
      longBack.scale.set(1.12, hero.charId === 'jimin' ? 1.6 : 1.95, 0.68);
      for (const s of [-1, 1]) { const lock = part(cap(0.027, 0.19, 10), M.hair, head, s * 0.093, 0.0, 0.018); lock.rotation.x = 0.06; lock.rotation.z = s * 0.05; }
      if (hero.charId === 'jimin') {
        const pony = part(cap(0.038, 0.2, 12), M.hair, head, 0, 0.04, -0.15); pony.rotation.x = 0.5;
        const tie = part(new THREE.TorusGeometry(0.038, 0.012, 8, 16), M.accent, head, 0, 0.15, -0.092); tie.rotation.x = -1.0;
        // 옆으로 쓸어 넘긴 앞머리
        tuft(head, -0.058, 0.176, 0.056, 0.034, 0.028, 0.03, 0.45, 0.12);
        tuft(head, -0.02, 0.19, 0.068, 0.04, 0.028, 0.03, 0.32, 0.15);
        tuft(head, 0.026, 0.192, 0.069, 0.042, 0.027, 0.028, 0.1, 0.15);
        tuft(head, 0.062, 0.178, 0.058, 0.032, 0.026, 0.028, -0.3, 0.18);
      } else {
        // 수진 — 단정한 옆 가르마 롱 헤어
        tuft(head, -0.062, 0.172, 0.052, 0.034, 0.032, 0.032, 0.6, 0.1);
        tuft(head, -0.03, 0.192, 0.066, 0.04, 0.03, 0.03, 0.4, 0.14);
        tuft(head, 0.018, 0.195, 0.068, 0.04, 0.028, 0.028, 0.18, 0.14);
        tuft(head, 0.056, 0.184, 0.06, 0.034, 0.027, 0.028, -0.18, 0.18);
        tuft(head, 0.082, 0.158, 0.036, 0.02, 0.04, 0.03, -0.2, 0);
      }
    } else {
      // 숏 헤어 — 미키는 옆으로 쓸어 넘긴 스타일, 기홍은 질감 있는 숏컷
      if (hero.charId === 'gihong') {
        tuft(head, -0.055, 0.19, 0.056, 0.036, 0.03, 0.03, 0.32, 0.18);
        tuft(head, -0.018, 0.205, 0.062, 0.04, 0.03, 0.03, 0.12, 0.22);
        tuft(head, 0.022, 0.206, 0.056, 0.04, 0.03, 0.034, -0.12, 0.28);
        tuft(head, 0.056, 0.19, 0.052, 0.034, 0.03, 0.03, -0.34, 0.2);
        tuft(head, 0.004, 0.222, 0.018, 0.048, 0.027, 0.046, 0.1, -0.1);
      } else {
        tuft(head, -0.06, 0.178, 0.055, 0.036, 0.028, 0.03, 0.5, 0.1);
        tuft(head, -0.02, 0.192, 0.068, 0.04, 0.03, 0.03, 0.35, 0.15);
        tuft(head, 0.022, 0.194, 0.07, 0.042, 0.028, 0.028, 0.12, 0.15);
        tuft(head, 0.058, 0.183, 0.062, 0.036, 0.027, 0.028, -0.25, 0.2);
        tuft(head, 0.083, 0.16, 0.038, 0.02, 0.036, 0.032, -0.25, 0);
      }
      for (const s of [-1, 1]) tuft(head, s * 0.086, 0.135, 0.02, 0.016, 0.045, 0.028, 0, 0);
    }
    const strands=new THREE.MeshStandardMaterial({color:new THREE.Color(pal.hair).multiplyScalar(1.42),roughness:.83});
    for(let i=0;i<15;i++){const x=-.073+i*.0105;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(x,.195,.071),new THREE.Vector3(x*.85+.009,.232,.037),new THREE.Vector3(x*.75,.236,-.006),new THREE.Vector3(x*.65,.207,-.058)]);const strand=part(new THREE.TubeGeometry(curve,10,.00085,4,false),strands,head,0,0,0);strand.castShadow=false;}
    if (pal.glasses) {
      for (const s of [-1, 1]) {
        const ring = part(new THREE.TorusGeometry(0.029, 0.0042, 8, 20), M.frame, head, s * 0.036, 0.125, 0.097); ring.castShadow = false;
        const temple = part(new THREE.BoxGeometry(0.004, 0.005, 0.09), M.frame, head, s * 0.067, 0.126, 0.05); temple.castShadow = false;
      }
      const bridge = part(cap(0.0035, 0.028, 6), M.frame, head, 0, 0.128, 0.098); bridge.rotation.z = Math.PI / 2; bridge.castShadow = false;
    }

    /* ---------- 팔 (어깨 → 팔꿈치 → 손) ---------- */
    for (const s of [1, -1]) {
      const side = s > 0 ? 'L' : 'R';
      const sh = G(); sh.position.set(s * 0.178, 0.283, 0); chest.add(sh); hero.joints['sh' + side] = sh;
      const shCap = part(sph(0.058, 16, 12), M.coat, sh, 0, 0, 0); shCap.scale.set(1.0, 0.95, 0.94);
      part(lathe([[.051,-.265],[.055,-.20],[.057,-.12],[.059,-.04],[.054,.015]],24),M.coat,sh,0,0,0);
      const el = G(); el.position.y = -0.27; sh.add(el); hero.joints['el' + side] = el;
      part(sph(0.053, 14, 10), M.coat, el, 0, 0, 0);
      part(lathe([[.037,-.224],[.043,-.16],[.05,-.085],[.052,-.025],[.051,.015]],24),M.coat,el,0,0,0);
      part(new THREE.CylinderGeometry(0.048, 0.051, 0.036, 16), lv >= 2 ? M.accent : M.coatDark, el, 0, -0.205, 0);
      if (lv >= 4) { const ring = part(new THREE.TorusGeometry(0.049, 0.009, 8, 18), M.trim, el, 0, -0.188, 0); ring.rotation.x = Math.PI / 2; ring.castShadow = false; }
      const hand = G(); hand.position.y = -0.243; el.add(hand); hero.joints['hand' + side] = hand;
      const palm = part(sph(0.044, 14, 10), M.skin, hand, 0, -0.02, 0); palm.scale.set(0.86, 1.15, 0.68);
      const thumb=part(cap(.010,.03,8),M.skin,hand,-s*.034,-.005,.018);thumb.rotation.z=s*.55;thumb.rotation.x=-.3;
      for(let f=0;f<4;f++){const digit=part(cap(.0085,.026-f*.002,8),M.skin,hand,(f-1.5)*.016,-.052,.002);digit.rotation.x=-.14;}
    }

    /* ---------- 다리 (엉덩이 → 무릎 → 발) ---------- */
    for (const s of [1, -1]) {
      const side = s > 0 ? 'L' : 'R';
      const hip = G(); hip.position.set(s * 0.092, -0.02, 0); pelvis.add(hip); hero.joints['hip' + side] = hip;
      part(lathe([[.06,-.43],[.07,-.34],[.078,-.23],[.085,-.10],[.086,.01]],28),M.pants,hip,0,0,0);
      part(cap(0.073, 0.05, 12), M.pants, hip, 0, -0.02, 0);
      const knee = G(); knee.position.y = -0.44; hip.add(knee); hero.joints['knee' + side] = knee;
      part(sph(0.07, 14, 10), M.pants, knee, 0, 0, 0);
      part(lathe([[.042,-.43],[.046,-.36],[.053,-.24],[.066,-.12],[.064,-.02],[.063,.02]],28),M.pants,knee,0,0,0);
      part(new THREE.CylinderGeometry(0.045, 0.05, 0.06, 14), M.dark, knee, 0, -0.405, 0.006);
      const foot = G(); foot.position.y = -0.44; knee.add(foot); hero.joints['foot' + side] = foot;
      const shoe = part(cap(0.057, 0.125, 12), M.shoes, foot, 0, -0.023, 0.052); shoe.rotation.x = Math.PI / 2; shoe.scale.set(0.95, 0.95, 0.95);
      part(new THREE.BoxGeometry(0.104, 0.02, 0.23), M.sole, foot, 0, -0.068, 0.052);
      for(let l=0;l<4;l++){const lace=part(new THREE.CapsuleGeometry(.0028,.043,4,8),M.accent,foot,0,.019,.035+l*.018);lace.rotation.z=Math.PI/2;lace.castShadow=false;}
      const toe = part(sph(0.036, 12, 8), M.sole, foot, 0, -0.046, 0.152); toe.scale.set(1.3, 0.7, 0.5);
    }
    hero.bones = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'handL', 'shR', 'elR', 'handR', 'hipL', 'kneeL', 'footL', 'hipR', 'kneeR', 'footR'];
  }
  buildHeroModel();

  /* --- 8.1 포즈 블렌딩 (clip별 타깃 각도 → 지수 보간) ---
     three.js 관례: 캐릭터 정면 = +Z. rotation.x 음수 = 팔·다리를 앞으로, 양수 = 뒤로.
     knee 는 +x (정강이를 뒤로 굽힘), elbow 는 -x (팔뚝을 앞으로 굽힘). */
  const POSE = {};
  hero.bones.forEach((b) => { POSE[b] = { x: 0, y: 0, z: 0 }; });
  POSE.shL.z = 0.11; POSE.shR.z = -0.11; POSE.elL.x = -0.2; POSE.elR.x = -0.2;
  const POSE_T = {}; hero.bones.forEach((b) => { POSE_T[b] = { x: 0, y: 0, z: 0 }; });
  let pelvisBob = 0, pelvisBobT = 0;

  function computePoseTarget(clip, p, t, k) {
    const T = POSE_T;
    T.pelvis.x = 0; T.pelvis.y = 0; T.pelvis.z = 0; T.spine.x = 0; T.spine.y = 0; T.spine.z = 0; T.chest.x = 0; T.chest.y = 0; T.chest.z = 0;
    T.neck.x = 0; T.neck.y = 0; T.neck.z = 0; T.head.x = 0; T.head.y = 0; T.head.z = 0;
    T.shL.x = 0; T.shL.y = 0; T.shL.z = 0.11; T.shR.x = 0; T.shR.y = 0; T.shR.z = -0.11;
    T.elL.x = -0.2; T.elL.y = 0; T.elL.z = 0; T.elR.x = -0.2; T.elR.y = 0; T.elR.z = 0;
    T.handL.x = 0; T.handR.x = 0; T.hipL.x = 0; T.hipR.x = 0; T.hipL.z = 0; T.hipR.z = 0;
    T.kneeL.x = 0; T.kneeR.x = 0; T.footL.x = 0; T.footR.x = 0;
    const s1 = Math.sin(t * 1.7), b = s1 * 0.012;
    if(motion&&(clip==='run'||clip==='walk'||clip==='idle')){const q=motion.gait(p,clip==='idle'?0:clamp(k,0,1),clip==='run',t);for(const [n,v] of Object.entries(q.rot)){if(T[n]){T[n].x=v[0];T[n].y=v[1];T[n].z=v[2];}}pelvisBobT=q.bob;return;}
    if (clip === 'run') {
      const A = 0.95 * k;
      T.hipL.x = -A * Math.sin(p); T.hipR.x = A * Math.sin(p);
      T.kneeL.x = Math.max(0, Math.sin(p + 0.7)) * 1.55 * k + 0.15; T.kneeR.x = Math.max(0, Math.sin(p + Math.PI + 0.7)) * 1.55 * k + 0.15;
      T.footL.x = -0.18 * Math.sin(p); T.footR.x = 0.18 * Math.sin(p);
      T.shL.x = 0.85 * k * Math.sin(p); T.shR.x = -0.85 * k * Math.sin(p);
      T.shL.z = 0.16; T.shR.z = -0.16;
      T.elL.x = -1.15 - 0.35 * Math.max(0, Math.sin(p)); T.elR.x = -1.15 - 0.35 * Math.max(0, -Math.sin(p));
      T.spine.x = 0.13; T.chest.x = 0.18; T.chest.y = -0.16 * k * Math.sin(p);
      T.pelvis.y = 0.11 * k * Math.sin(p); T.pelvis.z = 0.045 * Math.cos(p);
      T.head.x = -0.1; T.head.y = 0.07 * Math.sin(p);
      pelvisBobT = (Math.abs(Math.sin(p)) - 0.45) * 0.1 * k;
    } else if (clip === 'walk') {
      const A = 0.56 * k;
      T.hipL.x = -A * Math.sin(p); T.hipR.x = A * Math.sin(p);
      T.kneeL.x = Math.max(0, Math.sin(p + 0.65)) * 0.95 * k + 0.04; T.kneeR.x = Math.max(0, Math.sin(p + Math.PI + 0.65)) * 0.95 * k + 0.04;
      T.footL.x = -0.1 * Math.sin(p); T.footR.x = 0.1 * Math.sin(p);
      T.shL.x = 0.46 * k * Math.sin(p); T.shR.x = -0.46 * k * Math.sin(p);
      T.elL.x = -0.36 - 0.22 * Math.max(0, Math.sin(p)); T.elR.x = -0.36 - 0.22 * Math.max(0, -Math.sin(p));
      T.spine.x = 0.045; T.chest.x = 0.04; T.chest.y = -0.1 * k * Math.sin(p);
      T.pelvis.y = 0.075 * k * Math.sin(p); T.pelvis.z = 0.03 * Math.cos(p);
      T.head.y = 0.05 * Math.sin(p);
      pelvisBobT = (Math.abs(Math.sin(p)) - 0.45) * 0.045 * k;
    } else if (clip==='cycle') { T.hipL.x=-.55+.50*Math.sin(p);T.hipR.x=-.55-.50*Math.sin(p);T.kneeL.x=.95-.40*Math.sin(p);T.kneeR.x=.95+.40*Math.sin(p);T.spine.x=.24;T.chest.x=.18;T.head.x=-.22;T.shL.x=-.84;T.shR.x=-.84;T.elL.x=-.42;T.elR.x=-.42;pelvisBobT=-.13;
    } else if (clip === 'jump') {
      const j = clamp(hero.airT / 0.55, 0, 1);
      const up = clamp(hero.vy / 5.6, -1, 1);
      T.hipL.x = -0.55 - 0.35 * j; T.hipR.x = -0.35 - 0.2 * j;
      T.kneeL.x = 0.9 + 0.6 * j; T.kneeR.x = 0.7 + 0.4 * j;
      T.shL.z = 1.9 + 0.35 * up; T.shR.z = -1.9 - 0.35 * up;
      T.shL.x = -0.25; T.shR.x = -0.25; T.elL.x = -0.45; T.elR.x = -0.45;
      T.spine.x = 0.1; T.chest.x = 0.08; T.head.x = -0.12;
      pelvisBobT = 0.05;
    } else if (clip === 'wave') {
      T.shR.z = -2.35; T.shR.x = -0.18; T.elR.x = -0.35; T.elR.z = -0.25 + Math.sin(t * 9.5) * 0.42;
      T.handR.x = Math.sin(t * 9.5) * 0.3;
      T.shL.z = 0.14; T.shL.x = 0.05; T.elL.x = -0.3;
      T.head.z = 0.06; T.head.y = 0.1 + Math.sin(t * 1.8) * 0.05; T.chest.z = -0.05;
      T.spine.x = 0.02 + b;
      pelvisBobT = Math.sin(t * 1.9) * 0.008;
    } else {
      T.spine.x = 0.02 + b; T.chest.x = 0.012 + b * 1.15; T.neck.x = -0.015; T.head.x = -0.01; T.head.y = Math.sin(t * 0.55) * 0.15; T.head.z = Math.sin(t * 0.4) * 0.025;
      T.shL.z = 0.12 + s1 * 0.012; T.shR.z = -0.12 - s1 * 0.012; T.shL.x = 0.04; T.shR.x = 0.04;
      T.elL.x = -0.22; T.elR.x = -0.22;
      pelvisBobT = Math.sin(t * 1.7) * 0.006; T.pelvis.z = Math.sin(t * 0.75) * 0.014;
    }
  }
  function applyPose(dt, t) {
    const k = 1 - Math.exp(-dt * 13);
    for (const b of hero.bones) {
      const cur = POSE[b], tg = POSE_T[b], j = hero.joints[b];
      cur.x += (tg.x - cur.x) * k; cur.y += (tg.y - cur.y) * k; cur.z += (tg.z - cur.z) * k;
      j.rotation.set(cur.x, cur.y, cur.z);
    }
    const jp = hero.joints.pelvis;
    jp.position.y += (0.98 + pelvisBobT - jp.position.y) * (1 - Math.exp(-dt * 10));
  }

  /* ======================================================================
     9. Cloth Simulation — Verlet 질점-스프링 격자 (코트 자락 + 스카프)
     ====================================================================== */
  const cloth = { coat: null, scarf: null, particles: 0, constraints: 0, motion: 0, enabled: true };
  function makeClothSim(opts) {
    const cols = opts.cols, rows = opts.rows, N = cols * rows;
    const pts = new Float32Array(N * 3), prev = new Float32Array(N * 3), anchors = new Float32Array(cols * 3);
    const pinned = new Uint8Array(N);
    const constraints = [];
    const dx = opts.width / (cols - 1), dy = opts.height / (rows - 1), dg = Math.hypot(dx, dy);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (r === 0) pinned[i] = 1;
      if (c < cols - 1) constraints.push({ a: i, b: i + 1, rest: dx, stiff: 1.0 });
      if (r < rows - 1) constraints.push({ a: i, b: i + cols, rest: dy, stiff: 1.0 });
      if (c < cols - 1 && r < rows - 1) {
        constraints.push({ a: i, b: i + cols + 1, rest: dg, stiff: 0.72 });
        constraints.push({ a: i + 1, b: i + cols, rest: dg, stiff: 0.72 });
      }
      if (c < cols - 2) constraints.push({ a: i, b: i + 2, rest: dx * 2, stiff: 0.36 });
      if (r < rows - 2) constraints.push({ a: i, b: i + cols * 2, rest: dy * 2, stiff: 0.5 });
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pts, 3); posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    const uv = new Float32Array(N * 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; uv[i * 2] = c / (cols - 1) * (opts.uRep || 1); uv[i * 2 + 1] = (1 - r / (rows - 1)) * (opts.vRep || 1); }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const idx = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const i = r * cols + c; idx.push(i, i + cols, i + 1, i + 1, i + cols, i + cols + 1); }
    geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, opts.mat); mesh.castShadow = true; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    const sim = { cols, rows, N, pts, prev, pinned, anchors, constraints, geo, mesh, anchorFn: opts.anchorFn, width: opts.width, height: opts.height, acc: 0, last: new Float32Array(3) };
    resetCloth(sim);
    return sim;
  }
  const _av = new THREE.Vector3();
  function chestAnchors(sim, yLocal, zLocal) {
    hero.root.updateMatrixWorld(true);
    const chest = hero.joints.chest;
    for (let c = 0; c < sim.cols; c++) {
      const u = (sim.cols === 1 ? 0 : c / (sim.cols - 1)) - 0.5;
      _av.set(u * sim.width, yLocal, zLocal).applyMatrix4(chest.matrixWorld);
      sim.anchors[c * 3] = _av.x; sim.anchors[c * 3 + 1] = _av.y; sim.anchors[c * 3 + 2] = _av.z;
    }
  }
  function resetCloth(sim) {
    if (!sim) return;
    sim.anchorFn(sim);
    // 처음부터 캐릭터의 '뒤쪽'으로 자연스럽게 늘어뜨려 몸통을 뚫지 않게 한다
    const byaw = hero.root.rotation.y;
    const bx = -Math.sin(byaw), bz = -Math.cos(byaw);
    for (let r = 0; r < sim.rows; r++) for (let c = 0; c < sim.cols; c++) {
      const i = (r * sim.cols + c) * 3;
      const col = c * 3;
      const back = r * 0.016;
      sim.pts[i] = sim.anchors[col] + bx * back;
      sim.pts[i + 1] = sim.anchors[col + 1] - r * sim.height / (sim.rows - 1) * 0.96;
      sim.pts[i + 2] = sim.anchors[col + 2] + bz * back;
      sim.prev[i] = sim.pts[i]; sim.prev[i + 1] = sim.pts[i + 1]; sim.prev[i + 2] = sim.pts[i + 2];
    }
    sim.geo.attributes.position.needsUpdate = true; sim.geo.computeVertexNormals();
    const mi = (Math.floor(sim.rows * 0.7) * sim.cols + Math.floor(sim.cols * 0.5)) * 3;
    sim.last[0] = sim.pts[mi]; sim.last[1] = sim.pts[mi + 1]; sim.last[2] = sim.pts[mi + 2];
  }
  function initCloths() {
    clothScarfMat = new THREE.MeshStandardMaterial({ color: hero.palette.scarf, map: fabricMap, bumpMap: fabricBump, bumpScale: 0.016, roughnessMap: fabricRough, roughness: 1.0, metalness: 0.0, side: THREE.DoubleSide, envMapIntensity: 0.4 });
    clothScarfMat.userData.pbr = true;
    if (cloth.scarf) scene.remove(cloth.scarf.mesh);
    if (cloth.scarf) { cloth.scarf.geo.dispose(); cloth.scarf = null; }
    cloth.coat = null;
    // 얇은 뒷면 스카프 꼬리 하나만 — 3×10 격자(폭 9cm · 길이 56cm), 목 뒤 스카프 감기에서 흘러내린다
    cloth.scarf = makeClothSim({ cols: 3, rows: 10, width: 0.075, height: 0.58, mat: clothScarfMat, uRep: 0.5, vRep: 3.2, anchorFn: (sim) => chestAnchors(sim, 0.345, -0.108) });
    if(humanModel)cloth.scarf.mesh.visible=false;
    cloth.particles = cloth.scarf.N;
    cloth.constraints = cloth.scarf.constraints.length;
  }
  initCloths();

  const _wv = new THREE.Vector3();
  function stepCloth(sim, h, windAcc, t) {
    sim.anchorFn(sim);
    const dt2 = h * h;
    const wx = (0.8 + Math.sin(t * 0.85) * 0.5 + Math.sin(t * 2.3 + 1.1) * 0.22) * windAcc * 0.42;
    const wy = (0.1 + Math.sin(t * 1.9) * 0.16) * windAcc * 0.15;
    const wz = (0.35 + Math.cos(t * 0.7) * 0.42 + Math.sin(t * 1.4 + 0.6) * 0.2) * windAcc * 0.26;
    const hx = hero.pos.x, hy = hero.pos.y, hz = hero.pos.z;
    const g = -13.0;
    for (let i = 0; i < sim.N; i++) {
      const i3 = i * 3;
      if (sim.pinned[i]) { sim.prev[i3] = sim.pts[i3]; sim.prev[i3 + 1] = sim.pts[i3 + 1]; sim.prev[i3 + 2] = sim.pts[i3 + 2]; sim.pts[i3] = sim.anchors[i * 3]; sim.pts[i3 + 1] = sim.anchors[i * 3 + 1]; sim.pts[i3 + 2] = sim.anchors[i * 3 + 2]; continue; }
      const px = sim.pts[i3], py = sim.pts[i3 + 1], pz = sim.pts[i3 + 2];
      const vx = (px - sim.prev[i3]) * 0.968, vy = (py - sim.prev[i3 + 1]) * 0.968, vz = (pz - sim.prev[i3 + 2]) * 0.968;
      sim.prev[i3] = px; sim.prev[i3 + 1] = py; sim.prev[i3 + 2] = pz;
      const flut = Math.sin(t * 6.2 + i * 0.9) * windAcc * 0.5;
      sim.pts[i3] = px + vx + (wx - hero.vel.x * 0.5 + flut * 0.4) * dt2;
      sim.pts[i3 + 1] = py + vy + (g + wy + flut * 0.22) * dt2;
      sim.pts[i3 + 2] = pz + vz + (wz - hero.vel.z * 0.5 + flut * 0.3) * dt2;
    }
    const ITER = 5;
    for (let it = 0; it < ITER; it++) {
      for (let ci = 0; ci < sim.constraints.length; ci++) {
        const c = sim.constraints[ci], a = c.a * 3, b = c.b * 3;
        let dx = sim.pts[b] - sim.pts[a], dy = sim.pts[b + 1] - sim.pts[a + 1], dz = sim.pts[b + 2] - sim.pts[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const diff = (d - c.rest) / d * 0.5 * c.stiff;
        dx *= diff; dy *= diff; dz *= diff;
        const pina = sim.pinned[c.a], pinb = sim.pinned[c.b];
        if (!pina && !pinb) { sim.pts[a] += dx; sim.pts[a + 1] += dy; sim.pts[a + 2] += dz; sim.pts[b] -= dx; sim.pts[b + 1] -= dy; sim.pts[b + 2] -= dz; }
        else if (pina && !pinb) { sim.pts[b] -= dx * 2; sim.pts[b + 1] -= dy * 2; sim.pts[b + 2] -= dz * 2; }
        else if (!pina && pinb) { sim.pts[a] += dx * 2; sim.pts[a + 1] += dy * 2; sim.pts[a + 2] += dz * 2; }
      }
      for (let i = 0; i < sim.N; i++) {
        const i3 = i * 3;
        if (sim.pinned[i]) { sim.pts[i3] = sim.anchors[i * 3]; sim.pts[i3 + 1] = sim.anchors[i * 3 + 1]; sim.pts[i3 + 2] = sim.anchors[i * 3 + 2]; continue; }
        // 몸통 충돌 (골반·가슴·머리 구체 — 새 캐릭터 비율에 맞춤)
        for (let s = 0; s < 3; s++) {
          const sc=hero.root.scale.x,cy = hy + (s === 0 ? 0.95 : s === 1 ? 1.2 : 1.62)*sc, cr = (s === 0 ? 0.165 : s === 1 ? 0.17 : 0.125)*sc;
          const dx = sim.pts[i3] - hx, dy = sim.pts[i3 + 1] - cy, dz = sim.pts[i3 + 2] - hz;
          const dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dd < cr && dd > 1e-5) { const push = (cr - dd) / dd; sim.pts[i3] += dx * push; sim.pts[i3 + 1] += dy * push; sim.pts[i3 + 2] += dz * push; }
        }
        if (sim.pts[i3 + 1] < hy + 0.05) sim.pts[i3 + 1] = hy + 0.05;
      }
    }
  }
  function updateCloths(dt, t) {
    if (!cloth.enabled) return;
    const windAcc = 0.4 + windLevel * 7.2;
    const h = 1 / 60;
    let moved = false;
    for (const sim of [cloth.coat, cloth.scarf]) {
      if (!sim) continue;
      sim.acc += Math.min(dt, 0.1);
      let steps = 0;
      while (sim.acc >= h && steps < 4) { stepCloth(sim, h, windAcc, t); sim.acc -= h; steps++; }
      if (steps > 0) {
        const mi = (Math.floor(sim.rows * 0.7) * sim.cols + Math.floor(sim.cols * 0.5)) * 3;
        const d = Math.hypot(sim.pts[mi] - sim.last[0], sim.pts[mi + 1] - sim.last[1], sim.pts[mi + 2] - sim.last[2]);
        sim.last[0] = sim.pts[mi]; sim.last[1] = sim.pts[mi + 1]; sim.last[2] = sim.pts[mi + 2];
        cloth.motion = lerp(cloth.motion, d / (steps * h), 0.2);
        sim.geo.attributes.position.needsUpdate = true;
        sim.geo.computeVertexNormals();
        moved = true;
      }
    }
    if (moved && cloth.scarf) cloth.scarf.geo.attributes.position.needsUpdate = true;
  }

  /* ======================================================================
     10. 입력 · 카메라 · 이동 · 점프 · 구역 자동 이동
     ====================================================================== */
  const keys = Object.create(null);
  const pad={up:false,down:false,left:false,right:false,run:false,brake:false};const padPulse={up:0,down:0,left:0,right:0};
  let walkTarget=null,nearBuilding=null,overlayOpen=false,camSnap=true;
  const transportNames={walk:'걷기',run:'달리기',bike:'자전거',car:'자동차',subway:'지하철',bus:'버스',taxi:'택시'};
  let transport='walk',vehicleSpeed=0,steer=0,trainTrip=null,selectedRoadMode='bus';
  const playerCar=makePlayerCar();playerCar.visible=false;world.add(playerCar);
  const bike=new THREE.Group(),bikeWheels=[];
  const bikePaint=new THREE.MeshPhysicalMaterial({color:0x27495a,metalness:.65,roughness:.28,clearcoat:.8});
  function tube(parent,a,b,r,mat){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),10),mat);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());parent.add(m);return m;}
  for(const z of [-.61,.61]){
    const wheel=new THREE.Group();wheel.position.set(0,.35,z);bike.add(wheel);bikeWheels.push(wheel);
    const tire=new THREE.Mesh(new THREE.TorusGeometry(.33,.027,10,36),tireMat);tire.rotation.y=Math.PI/2;wheel.add(tire);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.30,.009,8,36),steelWhiteMat);rim.rotation.y=Math.PI/2;wheel.add(rim);
    for(let j=0;j<16;j++){const a=j*TAU/16;tube(wheel,[0,0,0],[0,.29*Math.cos(a),.29*Math.sin(a)],.0027,steelWhiteMat);}
  }
  for(const [a,b] of [[[0,.35,-.61],[0,.83,-.2]],[[0,.83,-.2],[0,.84,.38]],[[0,.84,.38],[0,.43,-.02]],[[0,.43,-.02],[0,.35,-.61]],[[0,.43,-.02],[0,.83,-.2]],[[0,.84,.38],[0,.35,.61]],[[0,.84,.38],[0,1.02,.43]]])tube(bike,a,b,.025,bikePaint);
  tube(bike,[-.26,1.03,.43],[.26,1.03,.43],.017,darkMetalMat);
  const saddle=new THREE.Mesh(new THREE.BoxGeometry(.16,.055,.28),tireMat);saddle.position.set(0,.89,-.20);bike.add(saddle);
  const crank=new THREE.Group();crank.position.set(0,.43,-.02);bike.add(crank);
  tube(crank,[-.11,0,0],[.11,0,0],.02,darkMetalMat);
  for(const sign of [-1,1]){tube(crank,[sign*.10,0,0],[sign*.10,sign*.15,0],.013,steelWhiteMat);const pedal=new THREE.Mesh(new THREE.BoxGeometry(.15,.025,.085),darkMetalMat);pedal.position.set(sign*.15,sign*.15,0);crank.add(pedal);}
  bike.visible=false;world.add(bike);
  const stations=[{name:'한강공원역',x:36,z:56},{name:'테헤란로역',x:25,z:112},{name:'강남역',x:91,z:170},{name:'명동역',x:172,z:-81}];
  for(const st of stations){
    const g=new THREE.Group();g.position.set(st.x+3,0,st.z);world.add(g);
    const box=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);};
    box(3.8,.18,3.4,0,.10,0,concreteMat);box(3.8,.14,3.4,0,2.9,0,steelBlueMat);
    for(const x of [-1.7,1.7])for(const z of [-1.45,1.45])box(.15,2.8,.15,x,1.45,z,darkMetalMat);
    for(let i=0;i<5;i++)box(2.5,.13,.40,0,.10+i*.11,-.8+i*.39,concreteMat);
    box(3.4,.5,.12,0,2.55,-1.5,darkMetalMat);
    addSign('M  '+st.name,{bg:'#164f71',fg:'#ffffff',border:'#d0e7ee'},3.4,.55,st.x+3,2.56,st.z+1.75,0);
  }
  // Surface transit: shared road network and clearly marked pickup locations.
  const roadNodes=[[-190,100],[-70,100],[14,100],[55,100],[150,100],[14,72],[0,72],[0,-72],[0,-90],[172,-90],[172,-72],[14,176],[92,176],[150,176],[92,244],[150,244],[14,244]];
  const roadEdges=[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7],[7,8],[8,9],[7,10],[9,10],[2,11],[11,12],[12,13],[12,14],[13,15],[14,15],[11,16],[16,14]];
  const roadStops=[
    {name:'아파트 단지',node:0,x:-190,z:108},{name:'쇼핑거리',node:1,x:-70,z:108},
    {name:'테헤란로',node:3,x:55,z:108},{name:'강남대로',node:4,x:150,z:108},
    {name:'한강공원',node:5,x:14,z:67},{name:'명동',node:9,x:172,z:-84},
    {name:'강남 마천루',node:13,x:150,z:181}
  ];
  const stopBlue=new THREE.MeshStandardMaterial({color:0x157eaa,roughness:.4,metalness:.25});
  const stopGlass=new THREE.MeshPhysicalMaterial({color:0x8cc6dc,transparent:true,opacity:.34,roughness:.1,metalness:.1,depthWrite:false});
  const stopDark=new THREE.MeshStandardMaterial({color:0x183443,roughness:.6});
  const stopLight=new THREE.MeshBasicMaterial({color:0xeffdff});
  const transitBox=(g,w,hh,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),mat);m.position.set(x,y,z);g.add(m);return m;};
  for(const st of roadStops){
    // Keep the walking pickup point separate from the shelter itself.
    const node=roadNodes[st.node],side=Math.sign(st.z-node[1])||1,sz=st.z+side*1.6;
    const g=new THREE.Group();g.position.set(st.x,groundHeightAt(st.x,sz),sz);world.add(g);
    transitBox(g,4.5,.12,1.65,0,.06,0,concreteMat);
    transitBox(g,4.5,.16,1.65,0,2.65,0,stopBlue);
    transitBox(g,4.2,1.85,.055,0,1.35,side*.74,stopGlass);
    for(const x of [-2.05,2.05]){transitBox(g,.09,2.6,.09,x,1.3,side*.74,stopDark);transitBox(g,.09,2.6,.09,x,1.3,-side*.72,stopDark);}
    transitBox(g,2.7,.12,.42,0,.48,side*.37,stopDark);
    transitBox(g,3.7,.035,.10,0,2.54,0,stopLight);
    addSign('BUS · '+st.name,{bg:'#116581',fg:'#ffffff',border:'#9ce8ef'},4.3,.47,st.x,2.39,sz-side*.85,side>0?Math.PI:0);
    // Small taxi pickup marker, same stop but separate service mode.
    transitBox(g,.10,2.7,.10,2.65,1.35,0,darkMetalMat);
    transitBox(g,.55,.44,.15,2.65,2.5,0,new THREE.MeshBasicMaterial({color:0xffcf52}));
  }
  function makeBus(){
    const g=new THREE.Group(),paint=new THREE.MeshPhysicalMaterial({color:0x1579b7,metalness:.35,roughness:.28,clearcoat:.7}),glass=new THREE.MeshStandardMaterial({color:0x23485c,metalness:.36,roughness:.20}),strip=new THREE.MeshStandardMaterial({color:0xf0f4f6,roughness:.38});
    transitBox(g,2.38,2.65,7.6,0,1.68,0,paint);
    transitBox(g,2.36,.22,7.62,0,3.06,0,strip);
    transitBox(g,2.13,1.05,.055,0,2.19,3.82,glass);transitBox(g,2.13,.9,.055,0,2.16,-3.82,glass);
    for(const x of [-1.2,1.2]){
      transitBox(g,.035,.22,7.35,x,1.25,0,strip);
      for(let j=0;j<5;j++)transitBox(g,.045,1.05,1.30,x,2.11,-2.95+j*1.46,glass);
      for(const z of [-2.4,2.4]){
        const w=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.25,20),tireMat);w.rotation.z=Math.PI/2;w.position.set(x,.47,z);g.add(w);
        const rim=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.27,16),steelWhiteMat);rim.rotation.z=Math.PI/2;rim.position.copy(w.position);g.add(rim);
      }
    }
    for(const x of [-.8,.8]){transitBox(g,.43,.18,.07,x,.75,3.86,stopLight);transitBox(g,.30,.18,.07,x,.75,-3.86,new THREE.MeshBasicMaterial({color:0xe84b4b}));}
    const tex=canvasTexture(512,96,(c,w,h)=>{c.fillStyle='#0b1a27';c.fillRect(0,0,w,h);c.fillStyle='#ffd56e';c.font='bold 58px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('2027  MICKEY LIFE',w/2,h/2);});
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.05,.34),new THREE.MeshBasicMaterial({map:tex}));sign.position.set(0,2.87,3.87);g.add(sign);
    return g;
  }
  const roadBus=makeBus(),roadTaxi=makePlayerCar(0xe5b738);roadBus.visible=roadTaxi.visible=false;world.add(roadBus,roadTaxi);
  transitBox(roadTaxi,.47,.17,.24,0,1.67,0,new THREE.MeshBasicMaterial({color:0xffed94}));
  const trafficBus=makeBus();world.add(trafficBus);
  function nearRoadStop(){let index=0,d=Infinity;roadStops.forEach((p,i)=>{const v=Math.hypot(hero.pos.x-p.x,hero.pos.z-p.z);if(v<d){d=v;index=i;}});return{index,d};}
  function findRoadPath(from,to){
    if(!roadStops[from]||!roadStops[to]||from===to)return null;
    const a=roadStops[from].node,b=roadStops[to].node,dist=roadNodes.map(()=>Infinity),prev=roadNodes.map(()=>-1),used=new Set();dist[a]=0;
    // Verify each segment against the same building/river collision test as driving.
    const valid=(i,j)=>{const p=roadNodes[i],q=roadNodes[j],len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(len/2);for(let k=0;k<=n;k++){const f=k/n;if(!canDrive(lerp(p[0],q[0],f),lerp(p[1],q[1],f),1.28))return false;}return true;};
    while(used.size<roadNodes.length){
      let i=-1;for(let j=0;j<roadNodes.length;j++)if(!used.has(j)&&(i<0||dist[j]<dist[i]))i=j;
      if(i<0||!Number.isFinite(dist[i]))break;if(i===b)break;used.add(i);
      for(const e of roadEdges){const j=e[0]===i?e[1]:e[1]===i?e[0]:-1;if(j<0||used.has(j)||!valid(i,j))continue;const p=roadNodes[i],q=roadNodes[j],d=dist[i]+Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<dist[j]){dist[j]=d;prev[j]=i;}}
    }
    if(!Number.isFinite(dist[b]))return null;
    const path=[];for(let i=b;i!==-1;i=prev[i]){path.unshift(roadNodes[i]);if(i===a)break;}
    return{path,distance:dist[b]};
  }
  function travelToRoadStop(i){if(trainTrip||!roadStops[i])return false;const p=roadStops[i];if(blockedByBuilding(p.x,p.z,.4)){toast('미니맵에서 정류장 근처 인도로 이동하세요.');return false;}setTransport('walk',true);hero.pos.set(p.x,groundHeightAt(p.x,p.z),p.z);hero.root.position.copy(hero.pos);camSnap=true;resetCloth(cloth.scarf);transportHud(true);toast(p.name+' 정류장 도착');return true;}
  function boardRoad(mode,to){
    if(trainTrip||!['bus','taxi'].includes(mode)||!roadStops[to])return false;
    const n=nearRoadStop();if(n.d>9){toast('정류장 또는 택시 승차 위치 가까이 이동하세요.');return false;}
    if(n.index===to){toast('다른 목적지를 선택하세요.');return false;}
    const route=findRoadPath(n.index,to);if(!route){toast('현재 연결 도로가 없습니다. 다른 목적지를 선택하세요.');return false;}
    if(streetJourney)cancelStreetJourney();setTransport('walk',true);const start=route.path[0],next=route.path[1],model=mode==='bus'?roadBus:roadTaxi;
    transport=mode;trainTrip={kind:mode,from:n.index,to,path:route.path,distance:route.distance,duration:route.distance/(mode==='bus'?10:15),elapsed:0,wait:mode==='bus'?4:2,origin:hero.pos.clone(),along:0,segment:0,model};
    if(mode==='bus')window.mlBus?.start(roadStops[n.index].name,roadStops[to].name,()=>{if(trainTrip?.kind==='bus')finishRoadTrip()},()=>startBus(false));
    model.visible=true;model.position.set(start[0],groundHeightAt(...start),start[1]);model.rotation.y=Math.atan2(next[0]-start[0],next[1]-start[1]);hero.yaw=model.rotation.y;closePops();camSnap=true;transportHud(true);toast(mode==='bus'?'버스 도착 · 잠시 후 탑승합니다.':'택시 도착 · 잠시 후 출발합니다.');return true;
  }
  function finishRoadTrip(){
    const trip=trainTrip,p=roadStops[trip.to];if(trip.kind==='bus')window.mlBus?.end(p.name);trip.model.visible=false;trainTrip=null;transport='walk';hero.pos.set(p.x,groundHeightAt(p.x,p.z),p.z);hero.root.position.copy(hero.pos);setTransport('walk',true);resetCloth(cloth.scarf);toast(p.name+' 도착 · 하차했습니다.');
  }
  function updateRoadTrip(dt,t){
    const r=trainTrip,m=r.model;
    if(r.kind==='bus')window.mlBus?.tick((4-r.wait+r.elapsed)/(4+r.duration),4-r.wait+r.elapsed);
    if(r.wait>0&&r.kind==='bus'){
      r.wait=Math.max(0,r.wait-dt);
      const [x,z]=r.path[0],fx=Math.sin(m.rotation.y),fz=Math.cos(m.rotation.y);
      const approach=10*Math.pow(Math.max(0,(r.wait-2.6)/1.4),2);
      m.position.set(x-fx*approach,groundHeightAt(x,z),z-fz*approach);
      const u=clamp(1-r.wait/2.6,0,1),side=(r.origin.x-x)*fz-(r.origin.z-z)*fx>=0?1:-1;
      const dx=x+fx*2.65+side*fz*1.05-r.origin.x,dz=z+fz*2.65-side*fx*1.05-r.origin.z;
      hero.root.visible=true;hero.root.position.set(r.origin.x+dx*u,r.origin.y+.38*smoothstep(.84,1,u),r.origin.z+dz*u);
      hero.root.rotation.y=Math.atan2(dx,dz);hero.phase+=dt*9;hero.speed=0;
      computePoseTarget(u>0?'walk':'idle',hero.phase,t,1);applyPose(dt,t);hero.root.updateMatrixWorld(true);
      blobShadow.position.set(hero.root.position.x,.07,hero.root.position.z);heroRing.visible=false;transportHud();return;
    }
    if(r.wait>0){r.wait=Math.max(0,r.wait-dt);hero.speed=0;computePoseTarget('idle',hero.phase,t,1);applyPose(dt,t);transportHud();return;}
    hero.root.visible=false;cloth.scarf.mesh.visible=false;blobShadow.visible=false;heroRing.visible=false;
    r.elapsed=Math.min(r.duration,r.elapsed+dt);
    // Progress is distance based so corners do not introduce jumps.
    let distance=r.elapsed/r.duration*r.distance,seg=0;
    while(seg<r.path.length-2){const p=r.path[seg],q=r.path[seg+1],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(distance<=len)break;distance-=len;seg++;}
    const a=r.path[seg],b=r.path[seg+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]),f=clamp(distance/len,0,1),x=lerp(a[0],b[0],f),z=lerp(a[1],b[1],f);
    const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);m.rotation.y=lerpAngle(m.rotation.y,yaw,1-Math.exp(-dt*8));hero.yaw=m.rotation.y;
    hero.pos.set(x,groundHeightAt(x,z),z);m.position.copy(hero.pos);hero.speed=r.distance/r.duration;
    if(r.kind==='taxi')for(const w of m.userData.wheels){w.w.rotateY(hero.speed*dt/.34);w.rim.rotateY(hero.speed*dt/.34);}
    if(r.elapsed>=r.duration){finishRoadTrip();return;}transportHud();
  }
  function openTransit(mode){closePops();$('transportPop').classList.remove('hidden');$('btnTransport').setAttribute('aria-expanded','true');selectTransit(mode);}
  function selectTransit(mode){
    const underground=mode==='subway';$('subwayOptions').hidden=!underground;$('roadOptions').hidden=underground;
    if(!underground){selectedRoadMode=mode;$('roadPickupLabel').textContent=mode==='taxi'?'가까운 택시 승차점':'가까운 정류장';$('roadRide').textContent=mode==='taxi'?'택시 호출 · 탑승':'버스 탑승';}
    transportHud(true);
  }
  // Original subway carriage interior; a self-contained scene under the map.
  const train=new THREE.Group();train.position.y=-80;train.visible=false;scene.add(train);
  const trainWall=new THREE.MeshStandardMaterial({color:0xc4c8c7,roughness:.64,metalness:.25});
  const trainFloor=new THREE.MeshStandardMaterial({color:0x42474b,roughness:.85});
  const trainSeat=new THREE.MeshStandardMaterial({color:0x315d70,roughness:.67});
  const trainGlass=new THREE.MeshBasicMaterial({color:0x122638});
  const trainLight=new THREE.MeshBasicMaterial({color:0xfff4db});
  function trainBox(w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);train.add(m);return m;}
  trainBox(3,.16,14,0,-.08,0,trainFloor);trainBox(3,.13,14,0,2.6,0,trainWall);
  trainBox(3,2.6,.14,0,1.3,7,trainWall);trainBox(3,2.6,.14,0,1.3,-7,trainWall);
  const tunnelLights=[];
  for(const x of [-1.48,1.48]){
    trainBox(.12,.94,14,x,.47,0,trainWall);trainBox(.12,.55,14,x,2.32,0,trainWall);
    for(let z=-6;z<=6;z+=3){
      trainBox(.13,1.1,.26,x,1.48,z,trainWall);
      trainBox(.08,1.04,2.64,x,1.5,z+1.45,trainGlass);
      if(z<6){trainBox(.43,.16,2.28,x*.79,.52,z+1.45,trainSeat);trainBox(.14,.50,2.28,x*.89,.78,z+1.45,trainSeat);}
    }
    // moving streaks visible on interior windows as the train travels in tunnel
    for(let i=0;i<6;i++){let m=trainBox(.014,.055,.65,x*.94,1.7,-6+i*2,trainLight);tunnelLights.push(m);}
  }
  for(const z of [-5,-1,3,6]){tube(train,[0,0,z],[0,2.5,z],.025,steelWhiteMat);}
  for(const x of [-.8,.8]){trainBox(.12,.045,13,x,2.49,0,trainLight);tube(train,[x,2.2,-6],[x,2.2,6],.022,steelWhiteMat);}
  const cabinLight=new THREE.PointLight(0xfff4df,27,14,1.4);cabinLight.position.set(0,2.1,0);train.add(cabinLight);
  const cabinLight2=new THREE.PointLight(0xe1edff,15,11,1.5);cabinLight2.position.set(0,2.1,-4);train.add(cabinLight2);
  function nearStation(){let best=0,d=Infinity;stations.forEach((st,i)=>{const v=Math.hypot(hero.pos.x-st.x,hero.pos.z-st.z);if(v<d){best=i;d=v;}});return {index:best,d};}
  let hudTime=-20;
  function transportHud(force=false){
    if(!force&&state.t-hudTime<.12)return;hudTime=state.t;
    const el=$('transportStatus'),speed=$('transportSpeed'),label=$('transportButtonLabel');
    if(el){const list=trainTrip?.kind?roadStops:stations;el.textContent=trainTrip?transportNames[transport]+' · '+list[trainTrip.from].name+' → '+list[trainTrip.to].name:transportNames[transport];}
    if(label)label.textContent=transportNames[transport];const jump=document.querySelector('[data-act="jump"]');if(jump){const drive=transport==='bike'||transport==='car';jump.textContent=drive?'■':'🤸';jump.setAttribute('aria-label',drive?'브레이크':'점프');}
    if(speed)speed.textContent=trainTrip?(trainTrip.wait>0?'승차 준비 중 · '+Math.ceil(trainTrip.wait)+'초':Math.max(0,Math.ceil(trainTrip.duration-trainTrip.elapsed))+'초 후 도착 · '+Math.round(hero.speed*3.6)+' km/h'):Math.round(hero.speed*3.6)+' km/h';
    document.querySelectorAll('[data-transport]').forEach(b=>b.classList.toggle('on',b.dataset.transport===transport));
    const e=$('stationFrom');if(e&&!trainTrip){const n=nearStation();e.textContent=stations[n.index].name+' · '+Math.round(n.d)+'m';}
    const rn=nearRoadStop(),rf=$('roadFrom');if(rf&&!trainTrip)rf.textContent=roadStops[rn.index].name+' · '+Math.round(rn.d)+'m';
    if(!trainTrip&&rf){const bus=selectedRoadMode==='bus',near=rn.d<=9;
      $('roadGo').hidden=near;$('roadRide').textContent=!near?'승차 위치로 이동':bus?'버스 탑승':'택시 호출 · 탑승';
      $('roadHelp').textContent=near?'목적지를 고르고 탑승 버튼을 누르세요. 도착하면 자동으로 내립니다.':'먼저 가까운 승차 위치로 이동하세요.';
      const dst=$('roadDest');if(dst.options?.length){for(const opt of dst.options)opt.disabled=Number(opt.value)===rn.index;if(Number(dst.value)===rn.index)dst.value=rn.index===5?'4':'5';}
    }
    const p=$('transportProgress');if(p){p.hidden=!trainTrip;p.value=trainTrip?trainTrip.elapsed/trainTrip.duration:0;}
  }
  function setTransport(mode,quiet=false){
    if(!['walk','run','bike','car'].includes(mode)||trainTrip)return false;
    transport=mode;vehicleLook=0;vehicleSpeed=0;steer=0;hero.speed=0;hero.vel.set(0,0,0);hero.vy=0;hero.grounded=true;hero.override=null;walkTarget=null;pad.run=false;pad.brake=false;
    if(mode==='bike'||mode==='car')ensureDriveSpawn(mode);
    playerCar.visible=mode==='car';bike.visible=mode==='bike';hero.root.scale.setScalar(mode==='bike'?1:heroScale());hero.root.visible=camMode!=='first'&&mode!=='car';
    cloth.scarf.mesh.visible=!humanModel&&hero.root.visible;blobShadow.visible=mode==='walk'||mode==='run';
    heroRing.visible=showGuides&&hero.root.visible;camSnap=true;playerCar.position.copy(hero.pos);bike.position.copy(hero.pos);playerCar.rotation.y=hero.yaw;bike.rotation.y=hero.yaw;transportHud(true);
    if(!quiet)toast(transportNames[mode]+' 모드');return true;
  }
  function travelToStation(i){
    if(trainTrip||!stations[i])return false;setTransport('walk',true);const st=stations[i];hero.pos.set(st.x,groundHeightAt(st.x,st.z),st.z);hero.root.position.copy(hero.pos);hero.vel.set(0,0,0);camSnap=true;transportHud(true);toast(st.name+' 도착');return true;
  }
  function boardSubway(to){
    if(trainTrip||!stations[to])return false;const n=nearStation();
    if(n.d>11){toast('먼저 가까운 역으로 이동하세요.');return false;}
    if(n.index===to){toast('다른 목적지를 선택하세요.');return false;}
    if(streetJourney)cancelStreetJourney();setTransport('walk',true);const a=stations[n.index],b=stations[to];
    trainTrip={from:n.index,to,duration:Math.max(9,Math.min(22,Math.hypot(b.x-a.x,b.z-a.z)/18)),elapsed:0};
    transport='subway';train.visible=true;world.visible=false;skyMesh.visible=false;hero.root.visible=true;cloth.scarf.mesh.visible=false;camSnap=true;closePops();transportHud(true);return true;
  }
  function finishSubway(){
    const trip=trainTrip;if(!trip)return;const dest=stations[trip.to];trainTrip=null;
    world.visible=true;skyMesh.visible=true;train.visible=false;transport='walk';hero.pos.set(dest.x,groundHeightAt(dest.x,dest.z),dest.z);hero.root.position.copy(hero.pos);hero.vel.set(0,0,0);hero.speed=0;
    setTransport('walk',true);resetCloth(cloth.scarf);toast(dest.name+' 도착 · 하차했습니다.');
  }
  function updateTrain(dt,t){
    if(trainTrip.kind){updateRoadTrip(dt,t);return;}
    const trip=trainTrip;trip.elapsed+=dt;const f=clamp(trip.elapsed/trip.duration,0,1),a=stations[trip.from],b=stations[trip.to];
    if(f>=1){finishSubway();return;}
    hero.pos.x=lerp(a.x,b.x,f);hero.pos.z=lerp(a.z,b.z,f);hero.speed=Math.hypot(b.x-a.x,b.z-a.z)/trip.duration;
    hero.root.position.set(.45,-80,-1.7);hero.root.rotation.y=.5;
    computePoseTarget('idle',hero.phase,t,1);applyPose(dt,t);hero.root.updateMatrixWorld(true);
    for(let i=0;i<tunnelLights.length;i++)tunnelLights[i].position.z=((t*7+i*2)%12)-6;
    transportHud();
  }
  function blockedByBuilding(x,z,r){
    return solidBuildings.some(b=>{const dx=x-b.x,dz=z-b.z,c=Math.cos(b.rot),sn=Math.sin(b.rot);return Math.abs(dx*c-dz*sn)<b.w/2+r&&Math.abs(dx*sn+dz*c)<b.d/2+r;});
  }
  function canDrive(x,z,r){if(Math.abs(x)>290||Math.abs(z)>290)return false;if(Math.abs(z)<45.2&&!BRIDGES.some(b=>Math.abs(x-b.x)<5.3))return false;return !blockedByBuilding(x,z,r);}
  function ensureDriveSpawn(mode){
    const r=mode==='car'?1.12:.35;
    const x=hero.pos.x,z=hero.pos.z;
    // Find the nearest locally safe origin and a clear heading; no arbitrary long-distance jump.
    const angles=[hero.yaw,Math.PI/2,-Math.PI/2,0,Math.PI];
    for(let radius=0;radius<=12;radius+=2){
      for(let q=0;q<(radius?8:1);q++){
        const a=q*TAU/8,xx=x+Math.cos(a)*radius,zz=z+Math.sin(a)*radius;
        if(!canDrive(xx,zz,r))continue;
        for(const yaw of angles){
          if(canDrive(xx+Math.sin(yaw)*3,zz+Math.cos(yaw)*3,r)){
            hero.pos.set(xx,groundHeightAt(xx,zz),zz);hero.yaw=yaw;
            return true;
          }
        }
      }
    }
    const st=nearStation();const p=stations[st.index];hero.pos.set(p.x,groundHeightAt(p.x,p.z),p.z);hero.yaw=Math.PI/2;return false;
  }
  function updateVehicle(dt,t,ix,iy){
    const car=transport==='car',model=car?playerCar:bike,max=car?18:6.8,reverse=car?4:0;
    const target=iy>0?max:iy<0?-reverse:0,acc=car?4.8:3.4;
    if(keys.Space||pad.brake){vehicleSpeed*=Math.exp(-dt*9);}else vehicleSpeed+=clamp(target-vehicleSpeed,-acc*dt,acc*dt);
    const aim=ix*(car?.54:.7);steer+=(aim-steer)*(1-Math.exp(-dt*7));
    hero.yaw+=steer*vehicleSpeed/(car?2.75:1.25)*dt;if(Math.abs(vehicleSpeed)<.2&&ix)hero.yaw+=ix*dt*.85;
    const nx=hero.pos.x+Math.sin(hero.yaw)*vehicleSpeed*dt,nz=hero.pos.z+Math.cos(hero.yaw)*vehicleSpeed*dt;
    if(canDrive(nx,nz,car?1.12:.35)||(blockedByBuilding(hero.pos.x,hero.pos.z,car?1.12:.35)&&!blockedByBuilding(nx,nz,.05))){hero.pos.x=nx;hero.pos.z=nz;}else{vehicleSpeed=0;if(ix)hero.yaw+=ix*dt*1.2;}
    hero.pos.y=groundHeightAt(hero.pos.x,hero.pos.z);hero.speed=Math.abs(vehicleSpeed);hero.moving=hero.speed>.15;hero.running=false;
    model.position.copy(hero.pos);model.rotation.y=hero.yaw;
    if(car){for(const w of model.userData.wheels){w.swivel.rotation.y=w.front?steer:0;w.w.rotateY(vehicleSpeed*dt/.34);w.rim.rotateY(vehicleSpeed*dt/.34);}}
    else{for(const w of bikeWheels)w.rotation.x+=vehicleSpeed*dt/.33;crank.rotation.x+=vehicleSpeed*dt*2.4;bike.rotation.z=-steer*clamp(hero.speed/4,0,1)*.20;}
    hero.root.position.copy(hero.pos);hero.root.rotation.y=hero.yaw;hero.root.position.y-=.05;
    hero.phase+=Math.abs(vehicleSpeed)*dt*2.4;hero.clip=car?'drive':'cycle';
    computePoseTarget(car?'idle':'cycle',hero.phase,t,1);applyPose(dt,t);hero.root.updateMatrixWorld(true);
    transportHud();
  }
  /* 터치 가상 조이스틱 · 달리기 · 점프 상태 (PR #28) */
  const JOY_DEAD = 0.14, JOY_RUN = 0.75;
  const joy = { active: false, pointerId: null, x: 0, y: 0, mag: 0, run: false, cx: 0, cy: 0, radius: 1 };
  const runState = { toggle: false, hold: false };
  let runHoldPointer = null, runDownAt = 0;
  function runActive() { return runState.toggle || runState.hold; }
  function syncRunBtn() {
    const b = $('btnRunPad');
    if (b) { const on = runActive(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    const j = $('joyPad'); if (j) j.classList.toggle('running', runActive() || joy.run);
  }
  function joyReset() {
    const joyEl = $('joyPad'), knob = $('joyKnob');
    joy.active = false; joy.pointerId = null; joy.x = 0; joy.y = 0; joy.mag = 0; joy.run = false;
    if (joyEl) { joyEl.classList.remove('engaged'); joyEl.classList.toggle('running', runActive()); }
    if (knob) knob.style.transform = '';
  }
  function resetLook(){lookStick.id=null;lookStick.x=lookStick.y=0;const p=$('lookPad'),k=$('lookKnob');if(p)p.classList.remove('engaged');if(k)k.style.transform='';}
  function bindTouchControls() {
    const lp=$('lookPad'),lk=$('lookKnob');
    function lookAtPointer(e){const b=lp.getBoundingClientRect(),rad=Math.max(15,(b.width-lk.getBoundingClientRect().width)/2);let x=(e.clientX-b.left-b.width/2)/rad,y=(e.clientY-b.top-b.height/2)/rad;const m=Math.max(1,Math.hypot(x,y));x/=m;y/=m;lookStick.x=Math.abs(x)<.12?0:x;lookStick.y=Math.abs(y)<.12?0:y;lk.style.transform='translate('+x*rad+'px,'+y*rad+'px)';}
    lp.addEventListener('pointerdown',e=>{if(lookStick.id!==null)return;e.preventDefault();lookStick.id=e.pointerId;lp.classList.add('engaged');try{lp.setPointerCapture(e.pointerId)}catch(_){}lookAtPointer(e);});
    lp.addEventListener('pointermove',e=>{if(lookStick.id===e.pointerId)lookAtPointer(e);});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])lp.addEventListener(event,e=>{if(lookStick.id===e.pointerId)resetLook();});

    const joyEl = $('joyPad'), knob = $('joyKnob');
    if (joyEl) {
      const place = (e) => {
        let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
        const d = Math.hypot(dx, dy), R = joy.radius;
        if (d > R) { dx = dx / d * R; dy = dy / d * R; }
        if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        const nx = dx / R, ny = dy / R, m = Math.min(1, Math.hypot(nx, ny));
        joy.mag = m;
        if (m < JOY_DEAD) { joy.x = 0; joy.y = 0; joy.run = false; joy.mag = 0; }
        else { joy.x = nx; joy.y = -ny; joy.run = m > JOY_RUN; }   // 화면 위(-dy) = 전진
        joyEl.classList.toggle('engaged', m >= JOY_DEAD);
        joyEl.classList.toggle('running', joy.run || runActive());
      };
      joyEl.addEventListener('pointerdown', (e) => {
        if (joy.active) return;                                    // 멀티터치: 먼저 닿은 손가락 하나만 조이스틱
        e.preventDefault();
        const r = joyEl.getBoundingClientRect();
        const kr = knob ? knob.getBoundingClientRect().width : 0;
        joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
        joy.radius = Math.max(24, (Math.min(r.width, r.height) - kr) / 2);
        joy.active = true; joy.pointerId = e.pointerId;
        try { joyEl.setPointerCapture(e.pointerId); } catch (err) {}
        place(e);
      });
      joyEl.addEventListener('pointermove', (e) => { if (!joy.active || e.pointerId !== joy.pointerId) return; e.preventDefault(); place(e); });
      const rel = (e) => { if (!joy.active || (e && e.pointerId !== undefined && e.pointerId !== joy.pointerId)) return; joyReset(); };
      joyEl.addEventListener('pointerup', rel);
      joyEl.addEventListener('pointercancel', rel);
      joyEl.addEventListener('lostpointercapture', rel);
      joyEl.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const runBtn = $('btnRunPad');
    if (runBtn) {
      runBtn.addEventListener('pointerdown', (e) => {
        if (runHoldPointer !== null) return;
        e.preventDefault();
        runHoldPointer = e.pointerId; runDownAt = performance.now();
        runState.hold = true; runBtn.classList.add('down');
        try { runBtn.setPointerCapture(e.pointerId); } catch (err) {}
        syncRunBtn();
      });
      const rel = (e) => {
        if (runHoldPointer === null || e.pointerId !== runHoldPointer) return;
        const held = performance.now() - runDownAt;
        runHoldPointer = null; runState.hold = false; runBtn.classList.remove('down');
        if (e.type === 'pointerup' && held < 320) {           // 톡 누르면 달리기 고정 토글, 길게 누르면 그동안만
          runState.toggle = !runState.toggle;
          toast(runState.toggle ? '🏃 달리기 ON — 조이스틱을 조금만 밀어도 달려요' : '🚶 걷기 모드');
        }
        syncRunBtn();
      };
      runBtn.addEventListener('pointerup', rel);
      runBtn.addEventListener('pointercancel', rel);
      runBtn.addEventListener('lostpointercapture', rel);
      runBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const jumpBtn = $('btnJumpPad');
    if (jumpBtn) {
      jumpBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); jumpBtn.classList.add('down');
        try { jumpBtn.setPointerCapture(e.pointerId); } catch (err) {}
        if (transport === 'car' || transport === 'bike') pad.brake = true; else tryJump();
      });
      const rel = () => { jumpBtn.classList.remove('down'); pad.brake = false; };
      jumpBtn.addEventListener('pointerup', rel);
      jumpBtn.addEventListener('pointercancel', rel);
      jumpBtn.addEventListener('lostpointercapture', rel);
      jumpBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }
  /* 터치 UI 자동 표시 + 수동 토글 (pointer:coarse · maxTouchPoints · 폭 ≤900px) */
  const touchMQ = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
  const HINT_DEFAULT = (($('hint3d') || {}).textContent || '').trim();
  let padForce = false;
  function detectTouchUI() {
    const coarse = !!(touchMQ && touchMQ.matches);
    const touchPts = (navigator.maxTouchPoints || 0) > 0;
    return coarse || touchPts || window.innerWidth <= 900;
  }
  function syncTouchUI() {
    const auto = detectTouchUI();
    const show = auto || padForce;
    document.body.classList.toggle('pad-on', show);
    document.body.dataset.touchPad = show ? (auto ? 'auto' : 'forced') : 'off';
    const tg = $('btnPadToggle');
    if (tg) { tg.setAttribute('aria-pressed', show ? 'true' : 'false'); const v = tg.querySelector('.bd-val'); if (v) v.textContent = show ? (auto ? '자동' : '켜짐') : '꺼짐'; }
    const h = $('hint3d');
    if (h) h.textContent = show ? 'L 이동 · R 시점 · 두 손가락 핀치 줌' : HINT_DEFAULT;
    if (!show) clearTouchState();
  }
  function clearTouchState() {
    joyReset();resetLook();
    runState.toggle = false; runState.hold = false; runHoldPointer = null; pad.brake = false;
    const rb = $('btnRunPad'), jb = $('btnJumpPad');
    if (rb) rb.classList.remove('down'); if (jb) jb.classList.remove('down');
    syncRunBtn();
  }
  const _tv = new THREE.Vector3(), _tv2 = new THREE.Vector3(), camTarget = new THREE.Vector3(36, 1.45, 60);
  function lerpAngle(a, b, t) { let d = (b - a + Math.PI) % TAU; if (d < 0) d += TAU; d -= Math.PI; return a + d * t; }
  let toastTimer = null;
  function toast(msg) { const el = $('toast3d'); if (!el) return; el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1900); }

  function tryJump() {
    if (overlayOpen || !hero.grounded || transport==='car'||transport==='bike'||trainTrip) return;
    hero.vy = 5.8; hero.grounded = false; hero.airT = 0; hero.override = null; walkTarget = null;
  }
  function triggerAnim(name) {
    if (overlayOpen) return;
    if(name==='jump'){tryJump();toast('🤸 점프!');return;}
    if(name==='walk'||name==='run'){setTransport(name,true);const dx=Math.sin(hero.yaw),dz=Math.cos(hero.yaw);walkTarget=new THREE.Vector3(hero.pos.x+dx*(name==='run'?12:6),0,hero.pos.z+dz*(name==='run'?12:6));toast(transportNames[name]+' 시작');return;}
    hero.override = { clip: name, until: state.t + 3.0 };
    if (name === 'wave') hero.override.until = state.t + 4.0;
    walkTarget = null;
    const lb = { walk: '🚶 걷기', run: '🏃 뛰기', wave: '👋 손 인사' }[name] || name;
    toast(lb + ' 애니메이션');
  }
  function setCamMode(mode) {
    if (!['follow', 'drone', 'first'].includes(mode)) return;
    camMode = mode; camSnap = true;
    document.querySelectorAll('#camSeg button').forEach((b) => b.classList.toggle('on', b.dataset.cam === mode));
    const first=mode==='first',waiting=trainTrip?.kind&&trainTrip.wait>0;hero.root.visible=(!first||waiting)&&transport!=='car'&&!(trainTrip?.kind&&!waiting);
    if(cloth.scarf)cloth.scarf.mesh.visible=!humanModel&&hero.root.visible&&!trainTrip;
    if (blobShadow) blobShadow.visible = !first&&!trainTrip&&transport!=='car'&&transport!=='bike';
    if (heroRing) heroRing.visible = !first && showGuides&&!trainTrip&&transport!=='car';
    toast(mode === 'follow' ? '🎥 3인칭 추적 카메라' : mode === 'drone' ? '🚁 드론 오버뷰 카메라' : '👤 1인칭 시점');
  }
  function setCharacter(id) {
    if (trainTrip||!HERO_PALETTES[id]) return;
    hero.charId = id; charId = id;
    buildHeroModel();
    if(transport==='bike')hero.root.scale.setScalar(1);
    if (clothScarfMat) clothScarfMat.color.set(hero.palette.scarf);
    resetCloth(cloth.scarf);
    document.querySelectorAll('#charRow button').forEach((b) => b.classList.toggle('on', b.dataset.char === id));
    setCamMode('follow');camYaw=hero.yaw;camPitch=.14;camDist=3.5;camSnap=true;
    toast(`${hero.palette.name} 캐릭터 · ${OUTFIT_NAMES[hero.outfitLv]}`);
  }
  let streetJourney=null;
  function journeyHud(msg,fade=false){const box=$('streetJourney');if(!box)return;box.hidden=false;box.classList.toggle('fade',fade);$('streetJourneyText').textContent=msg;}
  function cancelStreetJourney(){if(!streetJourney)return;streetJourney=null;walkTarget=null;hero.vel.set(0,0,0);const box=$('streetJourney');if(box){box.hidden=true;box.classList.remove('fade');}setTransport('walk',true);toast('자동 이동 취소');}
  function startStreetJourney(id,tab=null){
    const targetId=id==='home'?'realty':id,z=ZONES.find(v=>v.id===targetId);if(!z||trainTrip)return;
    closePops();closeEnter();clearTouchState();for(const k of ['up','down','left','right']){pad[k]=false;padPulse[k]=0;}setTransport('run',true);setCamMode('follow');
    streetJourney={id,targetId,zone:z,tab,elapsed:0,phase:'run',lastPlan:-1};
    camPitch=.28;camDist=5.4;camYaw=hero.yaw+Math.PI;journeyHud((id==='home'?'내 집':z.name)+' · 달려가는 중');planStreetWaypoint();
  }
  function planStreetWaypoint(){const j=streetJourney;if(!j||j.phase!=='run')return;const [x,z]=j.zone.entry;const q=motion?.chooseWaypoint(hero.pos.x,hero.pos.z,x,z,(xx,zz)=>canDrive(xx,zz,.34));if(q)walkTarget=new THREE.Vector3(q.x,0,q.z);else walkTarget=null;j.lastPlan=j.elapsed;}
  function tickStreetJourney(dt){const j=streetJourney;if(!j)return;j.elapsed+=dt;
    if(j.phase==='run'){
      const d=Math.hypot(hero.pos.x-j.zone.entry[0],hero.pos.z-j.zone.entry[1]);
      if(hero.moving){const target=hero.yaw+Math.PI;camYaw=lerpAngle(camYaw,target,1-Math.exp(-dt*4));}
      if(d<2.2||j.elapsed>=4.2){j.phase='fade';j.elapsed=0;walkTarget=null;hero.vel.set(0,0,0);journeyHud(d<2.2?'목적지 도착':'이동 시간 압축 · 목적지에 거의 도착',true);}
      else if(!walkTarget||j.elapsed-j.lastPlan>2.0)planStreetWaypoint();
    }else if(j.phase==='fade'&&j.elapsed>=.42){
      teleport(j.targetId);j.phase='arrive';j.elapsed=0;journeyHud((j.id==='home'?'내 집':j.zone.name)+' · 도착',true);
    }else if(j.phase==='arrive'&&j.elapsed>=.55){
      streetJourney=null;if(j.zone.type==='building'){const q=new URLSearchParams({enter:j.id,view:'3d',v:'journey90'});if(j.tab)q.set('tab',j.tab);location.href='./index.html?'+q;}else{const box=$('streetJourney');if(box){box.hidden=true;box.classList.remove('fade');}toast(j.zone.name+'에 도착했습니다.');}
    }
  }
  function teleport(id) {
    const z=ZONES.find((zz)=>zz.id===id);if(!z||trainTrip)return;setTransport('walk',true);
    closeEnter();
    const e = z.entry;
    hero.pos.set(e[0], groundHeightAt(e[0], e[1]), e[1]);
    hero.vel.set(0, 0, 0); hero.vy = 0; hero.grounded = true; hero.override = null; walkTarget = null; hero.airT = 0;
    if (z.type === 'building') {
      const m = BUILDING_META[id].marker;
      hero.yaw = Math.atan2(m[0] - e[0], m[2] - e[1]);
      camYaw = hero.yaw + Math.PI; camPitch = 0.3;
    } else { hero.yaw = Math.PI; camYaw = 0; camPitch = 0.34; }
    hero.root.position.copy(hero.pos); hero.root.rotation.y = hero.yaw; hero.root.updateMatrixWorld(true);
    resetCloth(cloth.scarf);
    camSnap = true;
    toast(`✨ ${z.emoji} ${z.name}로 이동`);
  }

  function updateHero(dt,t){
    if(trainTrip){updateTrain(dt,t);return;}
    let ix = 0, iy = 0, manual = false;
    if (!overlayOpen) {
      if (keys.KeyW || keys.ArrowUp || pad.up || padPulse.up>state.t) { iy += 1; manual = true; }
      if (keys.KeyS || keys.ArrowDown || pad.down || padPulse.down>state.t) { iy -= 1; manual = true; }
      if (keys.KeyA || keys.ArrowLeft || pad.left || padPulse.left>state.t) { ix -= 1; manual = true; }
      if (keys.KeyD || keys.ArrowRight || pad.right || padPulse.right>state.t) { ix += 1; manual = true; }
      if (joy.active && (joy.x !== 0 || joy.y !== 0)) { ix += joy.x; iy += joy.y; manual = true; }    }
    if(transport==='car'||transport==='bike'){updateVehicle(dt,t,ix,iy);return;}
    if(streetJourney&&streetJourney.phase!=='run'){ix=iy=0;manual=false;}if(manual){if(streetJourney?.phase==='run')cancelStreetJourney();walkTarget=null;hero.override=null;}
    let mx = 0, mz = 0;
    const fpx = Math.sin(hero.yaw), fpz = Math.cos(hero.yaw);
    if (walkTarget) {
      const dx = walkTarget.x - hero.pos.x, dz = walkTarget.z - hero.pos.z; const d = Math.hypot(dx, dz);
      if (d < 1.4 || overlayOpen) walkTarget = null; else { mx = dx / d; mz = dz / d; }
    } else if (ix !== 0 || iy !== 0) {
      let fx, fz, rx, rz;
      if (camMode === 'first') { fx = fpx; fz = fpz; rx = -fpz; rz = fpx; }
      else { fx = -Math.sin(camYaw); fz = -Math.cos(camYaw); rx = Math.cos(camYaw); rz = -Math.sin(camYaw); }
      const l = Math.hypot(ix, iy) || 1;
      mx = (fx * iy + rx * ix) / l; mz = (fz * iy + rz * ix) / l;
    }
    const over = !!(hero.override && t < hero.override.until);
    if (hero.override && !over) hero.override = null;
    const overrideMove = over && (hero.override.clip === 'walk' || hero.override.clip === 'run');
    const hasInput = (mx !== 0 || mz !== 0);
    const wantRun = transport === 'run' || !!(keys.ShiftLeft || keys.ShiftRight || pad.run || runActive() || (joy.active && joy.run) || (overrideMove && hero.override.clip === 'run'));
    const effSpeedTarget = hasInput || overrideMove ? (wantRun ? 4.5 : 1.8) : 0;    const accK = 1 - Math.exp(-dt * 9);
    hero.vel.x += ((hasInput ? mx * effSpeedTarget : 0) - hero.vel.x) * accK;
    hero.vel.z += ((hasInput ? mz * effSpeedTarget : 0) - hero.vel.z) * accK;
    hero.speed = Math.hypot(hero.vel.x, hero.vel.z);
    hero.moving = hero.speed > 0.3;
    hero.running = wantRun && hero.moving;
    const oldX=hero.pos.x,oldZ=hero.pos.z;
    if(!overlayOpen){const nx=hero.pos.x+hero.vel.x*dt,nz=hero.pos.z+hero.vel.z*dt;const inside=blockedByBuilding(hero.pos.x,hero.pos.z,.17);if(inside||!blockedByBuilding(nx,hero.pos.z,.17))hero.pos.x=nx;if(inside||!blockedByBuilding(hero.pos.x,nz,.17))hero.pos.z=nz;}

    // 월드 경계
    hero.pos.x = clamp(hero.pos.x, -292, 292); hero.pos.z = clamp(hero.pos.z, -292, 292);
    // 한강 진입 방어 + 대교 측면 추락 방지
    if (Math.abs(hero.pos.z) < 45.2) {
      let onBridge = null, best = 9.2;
      for (const b of BRIDGES) { const d = Math.abs(hero.pos.x - b.x); if (d < best) { best = d; onBridge = b; } }
      if (onBridge && best <= 6.1) { /* 대교 위 통행 허용 */ }
      else if (onBridge && best <= 9.2) { hero.pos.x = onBridge.x + Math.sign(hero.pos.x - onBridge.x) * 6.1; }
      else { hero.pos.z = Math.sign(hero.pos.z || 1) * 45.2; }
    }
    const moved=Math.hypot(hero.pos.x-oldX,hero.pos.z-oldZ);hero.speed=moved/Math.max(dt,.001);hero.moving=hero.speed>.12;hero.running=wantRun&&hero.moving;
    if(walkTarget&&hasInput&&moved<.003){hero.blockedFor=(hero.blockedFor||0)+dt;if(hero.blockedFor>.8){walkTarget=null;hero.blockedFor=0;toast('장애물을 피해 다른 길로 이동하세요.');}}else hero.blockedFor=0;
    // 카메라 기준 회전 (1인칭은 좌우 입력으로 몸 회전)
    if (camMode === 'first' && ix !== 0 && !walkTarget) hero.yaw -= ix * dt * 2.4;
    if (hero.moving && !overrideMove && !(camMode === 'first' && ix !== 0)) {
      const ty = Math.atan2(hero.vel.x, hero.vel.z);
      hero.yaw = lerpAngle(hero.yaw, ty, 1 - Math.exp(-dt * 11));
    }
    // 중력 · 점프 · 지면 높이
    const gy = groundHeightAt(hero.pos.x, hero.pos.z);
    if (!hero.grounded) {
      hero.airT += dt; hero.vy -= 15.5 * dt; hero.pos.y += hero.vy * dt;
      if (hero.pos.y <= gy) { hero.pos.y = gy; hero.vy = 0; hero.grounded = true; hero.airT = 0; }
    } else { hero.pos.y = gy; }

    // 클립 결정 & 위상 진행
    let clip = 'idle';
    if (!hero.grounded) clip = 'jump';
    else if (over) clip = hero.override.clip;
    else if (hero.moving) clip = hero.running ? 'run' : 'walk';
    hero.clip = clip;
    const effSpeed = hero.moving ? hero.speed : (overrideMove ? effSpeedTarget : 0);
    if (clip === 'walk') hero.phase += dt * effSpeed * TAU/1.55;
    else if (clip === 'run') hero.phase += dt * effSpeed * TAU/2.65;
    const k=clip==='run'?clamp(effSpeed/4.5,.4,1.15):clamp(effSpeed/1.8,.4,1.15);

    // 루트 변환 + 리깅 포즈 블렌딩
    hero.root.position.copy(hero.pos); hero.root.rotation.y = hero.yaw;
    computePoseTarget(clip, hero.phase, t, k);
    applyPose(dt, t);
    hero.root.updateMatrixWorld(true);

    // 부드러운 원형 접지 그림자 + 은은한 얇은 발밑 링
    const hAbove = Math.max(0, hero.pos.y - gy);
    blobShadow.position.set(hero.pos.x, gy + 0.07, hero.pos.z);
    const bs = 1 + hAbove * 0.14; blobShadow.scale.set(bs, 1, bs);
    blobShadow.material.opacity = 0.85 * clamp(1 - hAbove / 5.5, 0.2, 1);
    heroRing.position.set(hero.pos.x, gy + 0.085, hero.pos.z);
    const rs = (1 + Math.sin(t * 2.4) * 0.05) * (1 + hAbove * 0.1); heroRing.scale.set(rs, 1, rs);
    heroRing.material.opacity=0.38*clamp(1-hAbove/4.5,.15,1);transportHud();
  }

  function updateCamera(dt,t){
    if(trainTrip?.kind==='bus'&&trainTrip.wait>0){
      const r=trainTrip,[x,z]=r.path[0],dx=r.origin.x-x,dz=r.origin.z-z;
      camera.position.set(x+dx*.7+dz*1.45,4.2,z+dz*.7-dx*1.45);
      camera.lookAt(x+dx*.42,1.25,z+dz*.42);skyMesh.position.copy(camera.position);camSnap=true;return;
    }
    if(trainTrip?.kind){const r=trainTrip,m=r.model,yaw=m.rotation.y,x=m.position.x,z=m.position.z,y=m.position.y,dist=(r.kind==='bus'?11:7)*vehicleZoom;camera.position.lerp(_tv.set(x-Math.sin(yaw)*dist+Math.cos(yaw)*2.7,y+(r.kind==='bus'?5:3.4),z-Math.cos(yaw)*dist-Math.sin(yaw)*2.7),camSnap?1:1-Math.exp(-dt*5));camera.lookAt(x,y+1.4,z);if(camera.fov!==60){camera.fov=60;camera.updateProjectionMatrix();}skyMesh.position.copy(camera.position);camSnap=false;return;}
    if(trainTrip){camera.position.set(-.72,-78.38,3.8);camera.lookAt(.15,-78.8,-3.5);if(camera.fov!==trainZoom){camera.fov=trainZoom;camera.updateProjectionMatrix();}camSnap=false;return;}
    if(transport==='car'||transport==='bike'){
      const car=transport==='car',x=hero.pos.x,y=hero.pos.y,z=hero.pos.z,fx=Math.sin(hero.yaw),fz=Math.cos(hero.yaw);
      if(camMode==='first'){camera.position.set(x+fx*(car?1.7:.14),y+(car?1.48:1.70),z+fz*(car?1.7:.14));camera.lookAt(x+Math.sin(hero.yaw+vehicleLook)*12,y+1.5,z+Math.cos(hero.yaw+vehicleLook)*12);}
      else{const dist=(camMode==='drone'?19:car?7:4.5)*vehicleZoom,up=(camMode==='drone'?14:car?3:2.4)*vehicleZoom;camera.position.lerp(_tv.set(x-Math.sin(hero.yaw+vehicleLook)*dist,y+up,z-Math.cos(hero.yaw+vehicleLook)*dist),camSnap?1:1-Math.exp(-dt*6));camera.lookAt(x+fx*1.3,y+.9,z+fz*1.3);}
      const vf=camMode==='first'?firstZoom:63;if(camera.fov!==vf){camera.fov=vf;camera.updateProjectionMatrix();}skyMesh.position.copy(camera.position);camSnap=false;return;
    }
    const tx = hero.pos.x, ty = hero.pos.y, tz = hero.pos.z;
    const snapK = camSnap ? 1 : (1 - Math.exp(-dt * 7.5));
    if (camMode === 'first') {
      const fxv = Math.sin(hero.yaw), fzv = Math.cos(hero.yaw);
      camera.position.set(tx + fxv * 0.16, ty + 1.6*hero.root.scale.x, tz + fzv * 0.16);
      camera.lookAt(tx + fxv * 12, ty + 1.6*hero.root.scale.x + Math.tan(fpPitch) * 12, tz + fzv * 12);
      if (camera.fov !== firstZoom) { camera.fov = firstZoom; camera.updateProjectionMatrix(); }
    } else if (camMode === 'drone') {
      if (!dragging && !gestureMulti && lookStick.id===null) camYaw += dt * 0.075;
      const elev = clamp(0.45 + (camPitch - 0.27) * 1.2, 0.12, 1.25);
      const dist = droneDist;
      const hx = tx + Math.sin(camYaw) * dist * Math.cos(elev);
      const hz = tz + Math.cos(camYaw) * dist * Math.cos(elev);
      const hy = ty + 3.5 + dist * Math.sin(elev);
      camera.position.lerp(_tv.set(hx, hy, hz), camSnap ? 1 : 1 - Math.exp(-dt * 4.2));
      camTarget.lerp(_tv2.set(tx, ty + 2.2, tz), camSnap ? 1 : 1 - Math.exp(-dt * 6));
      camera.lookAt(camTarget);
      if (camera.fov !== 48) { camera.fov = 48; camera.updateProjectionMatrix(); }
    } else {
      const pitch = clamp(camPitch, 0.06, 1.15);
      const dist = camDist;
      const hx = tx + Math.sin(camYaw) * dist * Math.cos(pitch);
      const hz = tz + Math.cos(camYaw) * dist * Math.cos(pitch);
      let hy = ty + 1.35*hero.root.scale.x + dist * Math.sin(pitch);
      hy = Math.max(hy, groundHeightAt(hx, hz) + 0.6);
      camera.position.lerp(_tv.set(hx, hy, hz), snapK);
      camTarget.lerp(_tv2.set(tx, ty + 1.30*hero.root.scale.x, tz), camSnap ? 1 : 1 - Math.exp(-dt * 10));
      camera.lookAt(camTarget);
      if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
    }
    camSnap = false;
    skyMesh.position.copy(camera.position);
  }

  /* ======================================================================
     11. 건물 문(입구) 상호작용 → 2D 게임 바로 진입 (index.html?enter=<key>)
     ====================================================================== */
  function updatePrompt() {
    const el = $('enterPrompt'); const hud = $('hud3d');
    if (hud) hud.classList.toggle('prompt-on', !!nearBuilding);
    if (!el) return;
    if (!nearBuilding) { el.classList.add('hidden'); return; }
    const b = BUILDING_META[nearBuilding];
    el.innerHTML = `<span aria-hidden="true">🚪</span> ${b.short} 들어가기 <kbd>E</kbd>`;
    el.setAttribute('aria-label', `${b.name} 문으로 들어가 2D 게임 시작`);
    el.classList.remove('hidden');
    document.querySelectorAll('#tpRow [data-tp]').forEach((btn) => btn.classList.toggle('near', btn.dataset.tp === nearBuilding));
  }
  function goBuilding(id) {
    if(!BUILDING_META[id]||trainTrip||transport==='car'||transport==='bike')return;
    overlayOpen = false;
    try { window.location.href = './index.html?enter=' + encodeURIComponent(id)+'&view=3d&v=journey90'; } catch (e) {}
  }
  function openEnter(id) { goBuilding(id); }
  function closeEnter() { overlayOpen = false; }
  /* ======================================================================
     12. 낮 ☀️ / 밤 🌙 환경 동기화
     ====================================================================== */
  function updateTodUI() {
    const ic = $('todIco'), lb = $('todLb'), b = $('btnTod');
    if (ic) ic.textContent = isNight ? '🌙' : '☀️';
    if (lb) lb.textContent = isNight ? '밤' : '낮';
    if (b) b.classList.toggle('night', isNight);
    document.body.classList.toggle('tod-night', isNight);
    document.body.classList.toggle('tod-day', !isNight);
    const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', isNight ? '#0b1220' : '#F6F9FC');
  }
  function setNight(v) {
    isNight = !!v;
    try { localStorage.setItem('mickey-life-theme', isNight ? 'dark' : 'light'); } catch (e) {}
    updateTodUI();
    toast(isNight ? '🌙 밤의 서울 — 네온과 창문 불빛' : '☀️ 낮의 서울 — 맑은 하늘과 햇살');
  }
  function applyEnvironment(n) {
    skyUniforms.uNight.value = n; skyUniforms.uTime.value = state.t;
    sun.intensity = lerp(2.35, 0.12, n);
    sun.color.copy(mixCol(0xfff1d6, 0x93a9e0, n));
    moon.intensity = 0.64 * n;
    hemi.intensity = lerp(0.75, 0.30, n);
    hemi.color.copy(mixCol(0xcfe6ff, 0x22325a, n));
    hemi.groundColor.copy(mixCol(0x8a8272, 0x0d1322, n));
    renderer.toneMappingExposure = lerp(0.97, 1.05, n);
    fog.color.copy(mixCol(0xc9d2d5, 0x101923, n));
    fog.density = lerp(0.00165, 0.00195, n);
    const env = n > 0.5 ? envNight : envDay; if (scene.environment !== env) scene.environment = env;
    const em = n * 1.55;
    for (const m of facadeList) m.emissiveIntensity = em;
    lampMat.emissiveIntensity = n * 4.4;
    windowWarmMat.emissiveIntensity = n * 1.15;
    clockFaceMat.emissiveIntensity = n * 0.8;
    beaconMat.emissiveIntensity = 0.7 + n * 2.2 + Math.sin(state.t * 3.2) * 0.5;
    waterMat.color.copy(mixCol(0x526d71, 0x122d38, n));
    waterMat.envMapIntensity = lerp(1.10, 1.25, n);
    roadMat.envMapIntensity = lerp(0.55, 0.95, n);
    groundAsphaltMat.envMapIntensity = lerp(0.5, 0.9, n);
    const sc = lerp(0.86, 1.0, n);
    for (let i = 0; i < signMats.length; i++) signMats[i].color.setScalar(sc);
    cloudMat.opacity = lerp(0.88, 0.5, n); cloudMat.color.copy(mixCol(0xffffff, 0x46557a, n));
    for (const c of cars) { c.headMat.emissiveIntensity = lerp(0.25, 2.6, n); c.tailMat.emissiveIntensity = lerp(0.5, 1.5, n); }
    heroLight.intensity = n * 22;
  }

  /* ======================================================================
     13. 실시간 미니맵 (Massive Maps) — 클릭 이동 · 구역 아이콘 자동 이동
     ====================================================================== */
  const miniCanvas = $('minimap');
  const mctx = miniCanvas ? miniCanvas.getContext('2d') : null;
  const MW = 352;
  function m2w(wx, wz) { return [(wx + 300) / 600 * MW, (wz + 300) / 600 * MW]; }
  function w2m(mx, my) { return [mx / MW * 600 - 300, my / MW * 600 - 300]; }
  let miniZoneName = '';
  function drawMinimap(t) {
    if (!mctx) return;
    const c = mctx, S = MW, night = nightMix > 0.5;
    const bg = night ? '#0c1628' : '#d8e8f4';
    const riverC = night ? '#14375c' : '#8fc4e8';
    const parkC = night ? 'rgba(52,110,72,.55)' : 'rgba(86,158,92,.55)';
    const hillC = night ? 'rgba(38,84,52,.85)' : 'rgba(72,140,78,.85)';
    const roadC = night ? 'rgba(86,104,140,.85)' : 'rgba(130,146,166,.9)';
    const bldC = night ? 'rgba(46,60,92,.9)' : 'rgba(255,255,255,.94)';
    c.clearRect(0, 0, S, S);
    c.fillStyle = bg; c.fillRect(0, 0, S, S);
    // 한강
    let y0 = m2w(0, -RIVER_HALF)[1], y1 = m2w(0, RIVER_HALF)[1];
    c.fillStyle = riverC; c.fillRect(0, y0, S, y1 - y0);
    // 공원 잔디
    c.fillStyle = parkC;
    let g0 = m2w(0, 44)[1], g1 = m2w(0, 66)[1]; c.fillRect(0, g0, S, g1 - g0);
    let g2 = m2w(0, -66)[1], g3 = m2w(0, -44)[1]; c.fillRect(0, g2, S, g3 - g2);
    // 남산
    const [nx, ny] = m2w(NAMSAN.x, NAMSAN.z); const nr = NAMSAN.r / 600 * S;
    const grad = c.createRadialGradient(nx, ny, 2, nx, ny, nr);
    grad.addColorStop(0, hillC); grad.addColorStop(1, night ? 'rgba(38,84,52,.15)' : 'rgba(72,140,78,.2)');
    c.fillStyle = grad; c.beginPath(); c.arc(nx, ny, nr, 0, TAU); c.fill();
    // 캠퍼스 잔디 / 아파트 정원 / 쇼핑 거리
    c.fillStyle = parkC;
    const R = (x, z, w, d) => { const [px, py] = m2w(x - w / 2, z - d / 2); c.fillRect(px, py, w / 600 * S, d / 600 * S); };
    R(-150, -106, 58, 20); R(-195, 177, 120, 36);
    c.fillStyle = night ? 'rgba(180,150,90,.28)' : 'rgba(236,206,150,.62)';
    R(-66, 163, 12, 106); R(172, -131, 12, 98);
    // 도로
    c.strokeStyle = roadC; c.lineCap = 'butt';
    const road = (x1, z1, x2, z2, w) => { const a = m2w(x1, z1), b = m2w(x2, z2); c.lineWidth = w / 600 * S; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
    road(-284, 100, 236, 100, 14); road(14, 73, 14, 299, 14); road(-300, 72, 300, 72, 8); road(-300, -72, 300, -72, 8);
    road(-244, -90, 236, -90, 10); road(19, 176, 225, 176, 8); road(19, 244, 225, 244, 8); road(92, 110, 92, 290, 8); road(150, 110, 150, 290, 8); road(-122, 105, -122, 291, 8);
    // 대교
    c.strokeStyle = night ? 'rgba(231,198,122,.85)' : '#f6ecd2';
    for (const b of BRIDGES) { const a = m2w(b.x, -50), bb = m2w(b.x, 50); c.lineWidth = 10 / 600 * S + 1.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bb[0], bb[1]); c.stroke(); }
    // Fictional transit line and station positions
    c.strokeStyle='#2189a2';c.lineWidth=3;c.setLineDash([5,4]);c.beginPath();stations.forEach((st,i)=>{const [x,y]=m2w(st.x,st.z);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();c.setLineDash([]);for(const st of stations){const [x,y]=m2w(st.x,st.z);c.fillStyle='#167a91';c.fillRect(x-6,y-6,12,12);}
    for(const st of roadStops){const [x,y]=m2w(st.x,st.z);c.fillStyle='#2966b6';c.beginPath();c.arc(x,y,6,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=1.4;c.stroke();}
    // 구역 마커
    for (const z of ZONES) {
      const [px, py] = m2w(z.pos[0], z.pos[1]);
      const isB = z.type === 'building';
      const rad = isB ? 26 : 21;
      const near = nearBuilding === z.id;
      c.beginPath(); c.arc(px, py, rad, 0, TAU);
      c.fillStyle = isB ? (near ? '#ffe2a0' : bldC) : (night ? 'rgba(20,32,54,.85)' : 'rgba(255,255,255,.78)'); c.fill();
      c.lineWidth = near ? 6 : 4; c.strokeStyle = near ? '#ffd25e' : (isB ? '#c9a34a' : (night ? '#8ea2c4' : '#9db0c4')); c.stroke();
      c.font = `${isB ? 32 : 26}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#111';
      c.fillText(z.emoji, px, py + 2);
    }
    // 걷기 목표
    if (walkTarget) {
      const [wx, wy] = m2w(walkTarget.x, walkTarget.z);
      c.beginPath(); c.arc(wx, wy, 9 + Math.sin(t * 5) * 3, 0, TAU); c.strokeStyle = '#ffd25e'; c.lineWidth = 4; c.stroke();
    }
    // 카메라 시야 콘
    const [hx, hy] = m2w(hero.pos.x, hero.pos.z);
    const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
    const ang = Math.atan2(fwdZ, fwdX);
    c.beginPath(); c.moveTo(hx, hy); c.arc(hx, hy, 62, ang - 0.52, ang + 0.52); c.closePath(); c.fillStyle = night ? 'rgba(231,198,122,.16)' : 'rgba(255,214,120,.28)'; c.fill();
    // 주인공 화살표
    const hd = Math.atan2(Math.cos(hero.yaw), Math.sin(hero.yaw));
    c.save(); c.translate(hx, hy); c.rotate(hd);
    c.beginPath(); c.moveTo(15, 0); c.lineTo(-10, 10); c.lineTo(-5, 0); c.lineTo(-10, -10); c.closePath();
    c.fillStyle = '#ffcf4a'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#3a2a08'; c.stroke(); c.restore();
    // 테두리
    c.strokeStyle = night ? 'rgba(231,198,122,.55)' : 'rgba(201,163,74,.55)'; c.lineWidth = 4; c.strokeRect(2, 2, S - 4, S - 4);
  }
  function miniClick(ev){
    if(trainTrip)return;if(transport==='car'||transport==='bike'){toast('탑승 중에는 직접 운전하세요.');return;}
    const r = miniCanvas.getBoundingClientRect();
    const mx = (ev.clientX - r.left) / r.width * MW, my = (ev.clientY - r.top) / r.height * MW;
    // 구역 아이콘 클릭 → 자동 이동
    let best = null, bd = 22;
    for(let i=0;i<roadStops.length;i++){const st=roadStops[i],[x,y]=m2w(st.x,st.z);if(Math.hypot(mx-x,my-y)<9){walkTarget=new THREE.Vector3(st.x,0,st.z);toast(st.name+' 정류장으로 걷기');return;}}
    for (const z of ZONES) { const [px, py] = m2w(z.pos[0], z.pos[1]); const d = Math.hypot(mx - px, my - py); if (d < bd) { bd = d; best = z; } }
    if (best) { teleport(best.id); return; }
    const [wx, wz] = w2m(mx, my);
    let tz = wz;
    if (Math.abs(wz) < 45.5) { const near = BRIDGES.some((b) => Math.abs(wx - b.x) < 6.2); if (!near) tz = Math.sign(wz || 1) * 47; }
    walkTarget = new THREE.Vector3(clamp(wx, -290, 290), 0, clamp(tz, -290, 290));
    toast('🚶 미니맵 위치로 이동');
  }
  if (miniCanvas) miniCanvas.addEventListener('click', miniClick);

  /* ======================================================================
     14. HUD 구성 · 배지 · 이벤트 바인딩
     ====================================================================== */
  const BADGES = [
    { id: 'massive', ico: '🗺', name: 'Massive Maps', full: '대형 서울 오픈월드 맵' },
    { id: 'proc', ico: '🧱', name: 'Procedural', full: '절차적 지오메트리' },
    { id: 'pbr', ico: '💎', name: 'PBR', full: '물리 기반 렌더링' },
    { id: 'rig', ico: '🦴', name: 'Rigged', full: '관절 리깅 캐릭터' },
    { id: 'cloth', ico: '🧵', name: 'Cloth', full: 'Verlet 천 시뮬레이션' },
  ];
  const badgeEls = {};
  function closePops() {
    ['movePop','camPop','charPop','transportPop'].forEach((id) => { const p = $(id); if (p) p.classList.add('hidden'); });
    ['btnMove','btnCam','btnChar','btnTransport'].forEach((id) => { const b = $(id); if (b) b.setAttribute('aria-expanded', 'false'); });
  }
  (function buildHud() {
    const tb = $('techBadges');
    if (tb) {
      tb.innerHTML = BADGES.map((b) => `<div class="h3-badge" data-badge="${b.id}" title="${b.full}"><span class="bd-dot"></span><span class="bd-ico">${b.ico}</span><span class="bd-name">${b.name}</span><span class="bd-val">…</span></div>`).join('')
        + `<button type="button" class="h3-badge h3-padtoggle" id="btnPadToggle" aria-pressed="false" title="터치 가상 조이스틱·달리기·점프 버튼을 켜거나 끕니다"><span class="bd-ico">🕹️</span><span class="bd-name">터치 패드</span><span class="bd-val">꺼짐</span></button>`;
      tb.querySelectorAll('.h3-badge[data-badge]').forEach((el) => { badgeEls[el.dataset.badge] = el.querySelector('.bd-val'); });
      const pt = $('btnPadToggle');
      if (pt) pt.addEventListener('click', (e) => {
        e.stopPropagation();
        padForce = !padForce;
        syncTouchUI();
        toast(padForce ? '🕹️ 터치 조이스틱 표시' : '🕹️ 터치 조이스틱 숨김');
      });
    }
    // 스펙 배지 — 기본 숨김, 상단 우측 'ℹ️ 스펙' 토글로만 열림
    const bSpec = $('btnSpec');
    if (bSpec && tb) bSpec.addEventListener('click', () => { const show = tb.classList.contains('hidden'); tb.classList.toggle('hidden', !show); bSpec.setAttribute('aria-expanded', show ? 'true' : 'false'); });
    const tp = $('tpRow');
    if (tp) {
      tp.innerHTML = BUILDING_ORDER.map((id) => { const b = BUILDING_META[id]; return `<button type="button" class="tp-btn" data-tp="${id}" title="${b.name}로 달려가기"><em>${b.emoji}</em>${b.short}</button>`; }).join('')
        + '<span class="tp-sep" aria-hidden="true"></span>'
        + LANDMARKS.filter((l) => l.id !== 'campus').map((l) => `<button type="button" class="tp-btn land" data-tp="${l.id}" title="${LANDMARK_MARKERS[l.id].label}로 자동 이동"><em>${l.emoji}</em>${LANDMARK_MARKERS[l.id].label.split(' ')[0]}</button>`).join('');
      tp.addEventListener('click', (e) => { const b = e.target.closest('[data-tp]'); if (b) { startStreetJourney(b.dataset.tp); } });
    }
    const portrait=$('btnPortrait');if(portrait)portrait.onclick=()=>{setCamMode('follow');camYaw=hero.yaw;camPitch=.11;camDist=2.65;camSnap=true;closePops();};
    const cr = $('charRow');
    if (cr) {
      cr.innerHTML = CHAR_IDS.map((id) => `<button type="button" data-char="${id}" class="${id === hero.charId ? 'on' : ''}" title="${HERO_PALETTES[id].name} 캐릭터로 변신">${HERO_PALETTES[id].name}</button>`).join('');
      cr.addEventListener('click', (e) => { const b = e.target.closest('[data-char]'); if (b) { setCharacter(b.dataset.char); closePops(); } });
    }
    const outfitRow=$('outfitRow');if(outfitRow){outfitRow.innerHTML=OUTFIT_NAMES.map((name,lv)=>'<button type="button" data-outfit="'+lv+'" class="h3-pill'+(lv===hero.outfitLv?' on':'')+'">'+name+'</button>').join('');outfitRow.addEventListener('click',e=>{const b=e.target.closest('[data-outfit]');if(!b||trainTrip)return;hero.outfitLv=Number(b.dataset.outfit);buildHeroModel();if(transport==='bike')hero.root.scale.setScalar(1);if(clothScarfMat)clothScarfMat.color.set(hero.palette.scarf);resetCloth(cloth.scarf);updateBadges();outfitRow.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));setCamMode('follow');camYaw=hero.yaw;camPitch=.13;camDist=3.0;camSnap=true;closePops();toast(OUTFIT_NAMES[hero.outfitLv]+' · 피팅 미리보기');});}
    // 슬림 컨트롤 바 팝오버 토글 (한 번에 하나만 열림)
    [['btnMove','movePop'],['btnCam','camPop'],['btnChar','charPop'],['btnTransport','transportPop']].forEach(([bid, pid]) => {
      const b = $(bid), p = $(pid); if (!b || !p) return;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const wasOpen = !p.classList.contains('hidden');
        closePops();
        if (!wasOpen) { p.classList.remove('hidden'); b.setAttribute('aria-expanded', 'true'); }
      });
    });
    document.querySelectorAll('.h3-pop-x').forEach((x) => x.addEventListener('click', closePops));
    $('btnTod').onclick=()=>{clockAuto=false;setNight(!isNight);clockStore();};
    const cp=$('calendarPanel'),cb=$('worldClock');cb.onclick=()=>{cp.hidden=!cp.hidden;cb.setAttribute('aria-expanded',String(!cp.hidden));if(!cp.hidden)clockFields();};$('clockClose').onclick=()=>{cp.hidden=true;cb.setAttribute('aria-expanded','false');};$('clockApply').onclick=()=>{const value=Date.parse($('worldDate').value+'T'+$('worldTime').value+':00Z');if(!Number.isFinite(value)||value<Date.UTC(2027,0,1)||value>=Date.UTC(2100,0,1)){toast('2027~2099년의 날짜와 시간을 선택하세요.');return;}gameClock=value;clockPaused=$('clockPause').checked;clockAuto=$('clockAuto').checked;clockTick(0,true);$('clockClose').click();};clockTick(0,true);
    $('transportModes').addEventListener('click',e=>{const b=e.target.closest('[data-transport]');if(!b)return;if(trainTrip){toast('도착 후 다른 이동수단을 이용하세요.');return;}if(['subway','bus','taxi'].includes(b.dataset.transport)){selectTransit(b.dataset.transport);}else{setTransport(b.dataset.transport);$('subwayOptions').hidden=true;$('roadOptions').hidden=true;closePops();}});
    $('stationDest').innerHTML=stations.map((s,i)=>'<option value="'+i+'">'+s.name+'</option>').join('');
    $('stationDest').value='2';$('stationGo').onclick=()=>travelToStation(nearStation().index);
    $('stationRide').onclick=()=>boardSubway(Number($('stationDest').value));
    $('roadDest').innerHTML=roadStops.map((p,i)=>'<option value="'+i+'">'+p.name+'</option>').join('');$('roadDest').value='2';$('roadGo').onclick=()=>travelToRoadStop(nearRoadStop().index);$('roadRide').onclick=()=>nearRoadStop().d>9?travelToRoadStop(nearRoadStop().index):boardRoad(selectedRoadMode,Number($('roadDest').value));$('nearTransit').onclick=()=>openTransit(nearStation().d<nearRoadStop().d?'subway':'bus');transportHud();
    $('windRange').oninput = (e) => { windLevel = clamp(Number(e.target.value) / 100, 0, 1); $('windVal').textContent = Math.round(windLevel * 100) + '%'; };
    $('camSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (b) { setCamMode(b.dataset.cam); closePops(); } });
    $('animSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-anim]'); if (b) { triggerAnim(b.dataset.anim); closePops(); } });
    $('streetJobs').onclick=()=>startStreetJourney('company','gigs');
    $('streetHome').onclick=()=>startStreetJourney('realty');
    $('enterPrompt').onclick = () => { if (nearBuilding) goBuilding(nearBuilding); };
    // 터치 가상 조이스틱 · 달리기 · 점프 버튼 (PR #28)
    bindTouchControls();
    // 도크 높이 실측(터치 조이스틱·힌트 위치)
    const dock = $('dock3d');
    if (dock && window.ResizeObserver) { const ro = new ResizeObserver(() => { document.documentElement.style.setProperty('--dock-h', dock.offsetHeight + 'px'); }); ro.observe(dock); }
    // 터치 기기/≤900px 자동 표시, 데스크톱은 기본 숨김 · 힌트 문구도 함께 전환
    syncTouchUI();
    if (touchMQ) { if (touchMQ.addEventListener) touchMQ.addEventListener('change', syncTouchUI); else if (touchMQ.addListener) touchMQ.addListener(syncTouchUI); }    setTimeout(() => { const h = $('hint3d'); if (h) h.classList.add('fade'); }, 9000);
    // 3D 화면을 누르면 열린 팝오버를 닫는다
    canvas.addEventListener('pointerdown', closePops);
  })();

  /* 키보드 */
  window.addEventListener('keydown', (e) => {
    if(e.target?.matches?.('input,select,textarea,button'))return;
    if (e.repeat && e.code !== 'KeyW' && e.code !== 'KeyA' && e.code !== 'KeyS' && e.code !== 'KeyD') { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); return; }
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space') tryJump();
    else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter') { if (nearBuilding) goBuilding(nearBuilding); }
    else if(e.code==='KeyV'&&!trainTrip){const a=['walk','run','bike','car'];setTransport(a[(a.indexOf(transport)+1)%a.length]);}
    else if (e.code === 'KeyN') {clockAuto=false;setNight(!isNight);clockStore();}
    else if (e.code === 'KeyC') setCamMode(camMode === 'follow' ? 'drone' : camMode === 'drone' ? 'first' : 'follow');
    else if (e.code === 'Escape') { closePops(); const bs = $('btnSpec'), tb = $('techBadges'); if (tb && !tb.classList.contains('hidden')) { tb.classList.add('hidden'); if (bs) bs.setAttribute('aria-expanded', 'false'); } }
    else if (e.code.startsWith('Digit')) { const n = parseInt(e.code.slice(5), 10); if (n >= 1 && n <= 7) teleport(BUILDING_ORDER[n - 1]); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; pad.up=pad.down=pad.left=pad.right=pad.brake=false; for (const d in padPulse) padPulse[d]=0; clearTouchState(); });
  /* 포인터 드래그(카메라 회전) · 휠(줌) */
  let dragging=false,lastPX=0,lastPY=0,dragDistance=0;
  const canvasPointers=new Map();let pinchDistance=0,gestureMulti=false;
  const tapRay=new THREE.Raycaster(),tapPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),tapHit=new THREE.Vector3();
  function zoomBy(factor){
    if(trainTrip?.kind)vehicleZoom=clamp(vehicleZoom*factor,.65,1.7);
    else if(trainTrip)trainZoom=clamp(trainZoom*factor,32,80);
    else if(camMode==='first')firstZoom=clamp(firstZoom*factor,28,80);
    else if(transport==='car'||transport==='bike')vehicleZoom=clamp(vehicleZoom*factor,.42,2.2);
    else if(camMode==='drone')droneDist=clamp(droneDist*factor,10,78);
    else camDist=clamp(camDist*factor,1.65,17);
  }
  function pinchSpan(){const [a,b]=Array.from(canvasPointers.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
  canvas.addEventListener('pointerdown', e=>{
    e.preventDefault();canvasPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(canvasPointers.size===1){dragging=true;gestureMulti=false;dragDistance=0;lastPX=e.clientX;lastPY=e.clientY;}
    else{gestureMulti=true;dragging=false;pinchDistance=pinchSpan();}
    try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!canvasPointers.has(e.pointerId))return;
    canvasPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(canvasPointers.size>=2){const d=pinchSpan();if(d>12&&pinchDistance>12)zoomBy(pinchDistance/d);pinchDistance=d;return;}
    if(gestureMulti||!dragging)return;
    const dx=e.clientX-lastPX,dy=e.clientY-lastPY;dragDistance+=Math.hypot(dx,dy);lastPX=e.clientX;lastPY=e.clientY;
    if(transport==='car'||transport==='bike'){vehicleLook=clamp(vehicleLook-dx*.005,-2.8,2.8);}
    else if(camMode==='first'){hero.yaw-=dx*.0042;fpPitch=clamp(fpPitch-dy*.0032,-.95,.95);}
    else{camYaw-=dx*.0052;camPitch=clamp(camPitch+dy*.0038,.06,1.15);}
  });
  function releaseCanvas(e){
    if(!canvasPointers.has(e.pointerId))return;
    if(e.type==='pointerup'&&!gestureMulti&&dragging&&dragDistance<9&&!trainTrip&&(transport==='walk'||transport==='run')){
      const b=canvas.getBoundingClientRect();tapRay.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);
      if(tapRay.ray.intersectPlane(tapPlane,tapHit)&&Math.hypot(tapHit.x-hero.pos.x,tapHit.z-hero.pos.z)<55){let z=clamp(tapHit.z,-290,290),x=clamp(tapHit.x,-290,290);if(Math.abs(z)<45.5&&!BRIDGES.some(b=>Math.abs(x-b.x)<6.1))z=Math.sign(z||1)*47;if(!blockedByBuilding(x,z,.2))walkTarget=new THREE.Vector3(x,0,z);}
    }
    canvasPointers.delete(e.pointerId);dragging=false;pinchDistance=pinchSpan();if(!canvasPointers.size)gestureMulti=false;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,releaseCanvas);
  window.addEventListener('blur',()=>{canvasPointers.clear();dragging=false;gestureMulti=false;pinchDistance=0;resetLook();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY,-180,180)*.002));},{passive:false});
  $('zoomIn').onclick=()=>zoomBy(.82);$('zoomOut').onclick=()=>zoomBy(1.22);

  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    syncTouchUI();
  });
  let ctxLostTimer = null;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    clearTimeout(ctxLostTimer);
    ctxLostTimer = setTimeout(() => { showFallback('WebGL 연결이 끊겼어요. 페이지를 새로고침하거나 2D 보드판을 이용해 주세요.', 'context-lost'); }, 5000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(ctxLostTimer); ctxLostTimer = null; state.shadowTick = 0;
    try { renderer.shadowMap.needsUpdate = true; toast('♻️ 3D 연결이 복구됐어요'); } catch (e) {}
  });

  /* ======================================================================
     15. 월드 애니메이션 · PBR 통계 · 메인 루프
     ====================================================================== */
  let pbrInfoCache = null;
  function computePbrInfo() {
    if (pbrInfoCache) return pbrInfoCache;
    const mats = new Set(); let standard = 0, physical = 0;
    const mapKeys = ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'normalMap'];
    const maps = {}; mapKeys.forEach((k) => { maps[k] = new Set(); });
    scene.traverse((o) => {
      if (!o.material) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m.isMeshStandardMaterial) continue;
        if (mats.has(m)) continue; mats.add(m);
        if (m.isMeshPhysicalMaterial) physical++; else standard++;
        for (const k of mapKeys) if (m[k]) maps[k].add(m[k].uuid);
      }
    });
    const countsM = {}; let total = 0; mapKeys.forEach((k) => { countsM[k] = maps[k].size; total += maps[k].size; });
    pbrInfoCache = { materials: mats.size, standard, physical, maps: countsM, uniqueMaps: total };
    return pbrInfoCache;
  }
  function updateWorld(dt, t) {
    waterNormalMap.offset.x = (t * 0.016) % 1; waterNormalMap.offset.y = (t * 0.009) % 1;
    for (const sp of cloudSprites) { sp.position.x += sp.userData.speed * dt; if (sp.position.x > 330) sp.position.x = -330; }
    for (const b of boats) { b.position.x += b.userData.vx * dt; if (b.position.x > 320) b.position.x = -320; b.position.y = -1.05 + Math.sin(t * 1.1 + b.userData.phase) * 0.08; b.rotation.z = Math.sin(t * 0.9 + b.userData.phase) * 0.02; }
    for (let i = 0; i < markers.length; i++) {
      const m=markers[i];m.sprite.visible=showGuides;m.sprite.position.y=m.baseY+Math.sin(t*1.5+m.phase)*.55;
    }
    for (let i = 0; i < zoneRings.length; i++) {
      const zr=zoneRings[i];const hot=zr.id===nearBuilding;const guide=showGuides||Math.hypot(hero.pos.x-zr.entry[0],hero.pos.z-zr.entry[1])<8;zr.ring.visible=guide;zr.disc.visible=guide;for(const sp of zr.sparks)sp.mesh.visible=guide;
      const pulse = 1 + Math.sin(t * 2.6 + i * 1.1) * 0.06;
      zr.ring.scale.setScalar(hot ? pulse * 1.14 : pulse);
      zr.ring.material.opacity = hot ? 0.95 : 0.5 + 0.22 * Math.sin(t * 2.6 + i * 1.1);
      zr.ring.material.color.setHex(hot ? 0xffd76a : 0x8fd8ff);
      for (let k = 0; k < zr.sparks.length; k++) {
        const sp = zr.sparks[k]; const tw = 0.5 + 0.5 * Math.sin(t * (2.2 + (k % 3) * 0.5) + sp.phase);
        sp.mat.opacity = 0.18 + 0.72 * tw;
        const sc = sp.base * (0.5 + 0.65 * tw); sp.mesh.scale.set(sc, 1, sc);
      }
    }
    for (const c of cars) {
      c.pos += c.dir * c.speed * dt;
      if (c.pos > c.max) c.pos = c.min; if (c.pos < c.min) c.pos = c.max;
      if (c.axis === 'x') c.g.position.set(c.pos, 0, c.lane); else c.g.position.set(c.lane, 0, c.pos);
    }
    const loop=(t*9)%760,tx=loop<380?-190+loop:570-loop;trafficBus.visible=!trainTrip||trainTrip.kind!=='bus';trafficBus.position.set(tx,groundHeightAt(tx,103.4),103.4);trafficBus.rotation.y=loop<380?Math.PI/2:-Math.PI/2;
    heroLight.position.set(hero.pos.x, hero.pos.y + 2.6, hero.pos.z);
    // 그림자 카메라가 주인공을 따라간다
    sun.position.set(hero.pos.x + 102, 67, hero.pos.z + 77);
    sun.target.position.set(hero.pos.x, 0, hero.pos.z);
    sun.target.updateMatrixWorld();
    // 다가가는 건물 판정 (문 앞 반경 5m)
    let best = null, bd = 5.0;
    for (const id of BUILDING_ORDER) {
      const e = BUILDING_META[id].entry; const d = Math.hypot(hero.pos.x - e[0], hero.pos.z - e[1]);
      if (d < bd) { bd = d; best = id; }
    }
    if(trainTrip||transport==='car'||transport==='bike')best=null;
    if (best !== nearBuilding) { nearBuilding=best;updatePrompt(); }
    $('busQuick').hidden=!!trainTrip||!!streetJourney||!$('transportPop').classList.contains('hidden');
    const nr=nearRoadStop(),ns=nearStation(),nb=$('nearTransit');nb.hidden=!!trainTrip||!['walk','run'].includes(transport)||Math.min(nr.d,ns.d)>9;if(!nb.hidden)nb.textContent=ns.d<nr.d?'🚇 '+stations[ns.index].name+' · 탑승':'🚌 '+roadStops[nr.index].name+' · 버스/택시';
    const street=(!best&&!trainTrip&&['walk','run'].includes(transport))?LANDMARKS.find(l=>['seongsu','hongdae','ikseon'].includes(l.id)&&Math.hypot(hero.pos.x-l.pos[0],hero.pos.z-l.pos[1])<13):null;
    const local=$('streetServices');local.hidden=!street;if(street&&local.dataset.street!==street.id){local.dataset.street=street.id;$('streetName').textContent=street.name;}
    // 미니맵 존 이름
    let zn = '서울'; let zd = 46;
    for (const z of ZONES) { const d = Math.hypot(hero.pos.x - z.pos[0], hero.pos.z - z.pos[1]); if (d < zd) { zd = d; zn = z.name; } }
    if (zn !== miniZoneName) { miniZoneName = zn; const el = $('miniZone'); if (el) el.textContent = zn; }
  }
  function updateBadges() {
    const pbr = computePbrInfo();
    const mob = window.innerWidth <= 700;
    if (badgeEls.massive) badgeEls.massive.textContent = mob ? `${ZONES.length}구역` : `${ZONES.length}구역 · 600m`;
    if (badgeEls.proc) badgeEls.proc.textContent = mob ? `건물 ${counts.buildings}` : `건물 ${counts.buildings} · 나무 ${counts.trees}`;
    if (badgeEls.pbr) badgeEls.pbr.textContent = mob ? `맵 ${pbr.uniqueMaps}` : `재질 ${pbr.materials} · 맵 ${pbr.uniqueMaps}`;
    if (badgeEls.rig) badgeEls.rig.textContent = mob ? `본 ${hero.bones.length + 1}` : `본 ${hero.bones.length + 1} · ${OUTFIT_NAMES[hero.outfitLv]}`;
    if (badgeEls.cloth) badgeEls.cloth.textContent = mob ? `질점 ${cloth.particles}` : `질점 ${cloth.particles} · ${Math.max(1, Math.round(cloth.motion * 10)) / 10}m/s`;
  }

  let pbrSceneCounts = null;
  function fullCounts() {
    if (!pbrSceneCounts) {
      let meshes = 0, instanced = 0;
      scene.traverse((o) => { if (o.isInstancedMesh) instanced++; else if (o.isMesh) meshes++; });
      pbrSceneCounts = { meshes, instancedMeshes: instanced };
    }
    return pbrSceneCounts;
  }

  /* 검증·조작용 공개 훅 */
  (function viewpointSigns() {
    for (const sx of [25.5, 46.5]) {
      addCyl(0.07, 0.1, 2.4, 6, sx, 1.2, 60.2, darkMetalMat);
      addSign('한강 전망 광장', { bg: '#12233a', fg: '#ffe4a8', border: '#7cc7d6' }, 5.6, 1.1, sx, 2.5, 60.3, 0);
    }
  })();
  const api = {
    ready: false,
    version:'mickey-life-transit-2027.1',
    zoomInfo(){return{camDist,droneDist,firstZoom,vehicleZoom,trainZoom,look:{...lookStick}};},
    humanRig(){return{active:!!humanModel,bones:hero.bones.length,asset:document.body.dataset.humanRig,face:document.body.dataset.faceAtlas};},
    inputStatus(){return{pad:{...pad},pulses:{...padPulse},position:[hero.pos.x,hero.pos.z],speed:hero.speed};},
    setTransport,travelToStation,boardSubway,travelToRoadStop,boardRoad,findRoadPath,clockInfo(){return{ms:gameClock,paused:clockPaused,auto:clockAuto};},transportInfo(){const t=trainTrip;return {mode:transport,speed:hero.speed,stations,roadStops,trip:t?{kind:t.kind||'subway',from:t.from,to:t.to,elapsed:t.elapsed,duration:t.duration,wait:t.wait||0}:null};},
    teleport, setNight, setCamMode, triggerAnim, jump: tryJump, enter: goBuilding, openEnter: goBuilding, closeEnter, setCharacter, toast,
    setWind(v) { windLevel = clamp(Number(v) / (Number(v) > 1 ? 100 : 1), 0, 1); $('windRange').value = Math.round(windLevel * 100); $('windVal').textContent = Math.round(windLevel * 100) + '%'; },
    setOutfit(lv) { hero.outfitLv = clamp(lv | 0, 0, 4); buildHeroModel(); if (clothScarfMat) clothScarfMat.color.set(hero.palette.scarf); resetCloth(cloth.scarf); updateBadges(); },
    camOrbit(yaw, pitch, dist) { if (yaw !== undefined) camYaw = yaw; if (pitch !== undefined) camPitch = pitch; if (dist !== undefined) { if (camMode === 'drone') droneDist = dist; else camDist = dist; } camSnap = true; },
    snapCamera() { camSnap = true; },
    place(x, z, yaw) { hero.pos.set(x, groundHeightAt(x, z), z); if (yaw !== undefined) hero.yaw = yaw; hero.vel.set(0, 0, 0); hero.vy = 0; hero.grounded = true; hero.override = null; walkTarget = null; hero.root.position.copy(hero.pos); hero.root.rotation.y = hero.yaw; hero.root.updateMatrixWorld(true); resetCloth(cloth.scarf); camSnap = true; },
    tick(n, dt) { const k = n | 0; const d = dt || 1 / 60; for (let i = 0; i < k; i++) step(d, d); renderer.render(scene, camera); return state.t; },
    setKey(code, down) { keys[code] = !!down; },
    touchPad: { get visible() { return document.body.classList.contains('pad-on'); }, get auto() { return detectTouchUI(); }, get forced() { return padForce; }, get joystick() { return { active: joy.active, x: joy.x, y: joy.y, mag: joy.mag, run: joy.run }; }, get run() { return { toggle: runState.toggle, hold: runState.hold, active: runActive() }; } },
    walkTo(x, z) { walkTarget = new THREE.Vector3(x, 0, z); },
    scenes: { get THREE() { return THREE; }, get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; }, get world() { return world; }, get hero() { return hero; }, get cloth() { return cloth; }, get computePbrInfo() { return computePbrInfo; } },
    jointQuat(name) { hero.root.updateMatrixWorld(true); const q = new THREE.Quaternion(); (hero.joints[name] || hero.root).getWorldQuaternion(q); return [q.x, q.y, q.z, q.w]; },
    clothSample() { const s = cloth.scarf, out = []; for (let i = 0; i < 15; i++) { const k = ((4 + (i % 3)) * s.cols + (i % s.cols)) * 3; out.push(s.pts[k], s.pts[k + 1], s.pts[k + 2]); } return out; },
    lightSample() { return { sun: sun.intensity, moon: moon.intensity, hemi: hemi.intensity, emissive: facadeList[0].emissiveIntensity, exposure: renderer.toneMappingExposure, nightMix, sunColor: sun.color.getHexString(), fog: fog.color.getHexString() }; },
    minimapPixel() { try { const d = mctx.getImageData(Math.floor(MW * 0.5), Math.floor(MW * 0.5), 1, 1).data; return [d[0], d[1], d[2], d[3]]; } catch (e) { return null; } },
    info() {
      const pbr = computePbrInfo(), fc = fullCounts();
      return {
        ready: state.ready, fps: state.fps, quality: state.quality, degradeStep: state.degradeStep,
        render: { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
        counts: Object.assign({}, counts, { meshesInScene: fc.meshes, instancedMeshes: fc.instancedMeshes }),
        massiveMaps: { worldSize: 600, zones: ZONES.length, buildings7: BUILDING_ORDER.length, landmarks: LANDMARKS.length, bridges: BRIDGES.length, riverWidth: RIVER_HALF * 2, minimap: '2d-canvas', teleport: typeof teleport === 'function', entrances: zoneRings.filter((z) => z.building).length, arches: archCount, entryBeams: 0 },
        procedural: { buildings: counts.buildings, towers: counts.towers, trees: counts.trees, leafClusters: counts.leaves, streetlights: counts.streetlights, benches: counts.benches, cables: counts.cables, beams: counts.beams, signs: counts.signs, sprites: counts.sprites, instancedMeshes: fc.instancedMeshes },
        pbr: Object.assign({}, pbr, { facadeSets: TEX.facadeSets }),
        rig: { bones: hero.bones.length + 1, boneNames: ['root'].concat(hero.bones), clip: hero.clip, charId: hero.charId, outfit: hero.outfitLv, outfitName: OUTFIT_NAMES[hero.outfitLv], moving: hero.moving, phase: hero.phase },
        cloth: { particles: cloth.particles, constraints: cloth.constraints, motion: cloth.motion, wind: windLevel, enabled: cloth.enabled, coat: null, scarf: { cols: cloth.scarf.cols, rows: cloth.scarf.rows, width: 0.09, height: 0.56 }, ribbon: true },
        hero: { x: hero.pos.x, y: hero.pos.y, z: hero.pos.z, yaw: hero.yaw, speed: hero.speed, grounded: hero.grounded, airT: hero.airT },
        camera: { mode: camMode, x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: camYaw, pitch: camPitch, fov: camera.fov },
        day: !isNight, nightMix,
        nearBuilding, overlayOpen,
        touchPad: { visible: document.body.classList.contains('pad-on'), auto: detectTouchUI(), forced: padForce, joystick: { active: joy.active, x: joy.x, y: joy.y, mag: joy.mag, run: joy.run }, run: { toggle: runState.toggle, hold: runState.hold, active: runActive() }, hint: (($('hint3d') || {}).textContent || '') },
        zones: ZONES.map((z) => ({ id: z.id, type: z.type, name: z.name, entry: z.entry })),
      };
    },
  };
  window.__sr3d=api;
  const guideToggle=$('realGuide');
  if(guideToggle){guideToggle.checked=showGuides;guideToggle.addEventListener('change',()=>{showGuides=guideToggle.checked;heroRing.visible=showGuides&&camMode!=='first'&&transport!=='car'&&!trainTrip;});}
  /* ---------- 메인 루프 ---------- */
  let lastT = performance.now(), frameCnt = 0, fpsAcc = 0, hudAcc = 0, miniAcc = 0;
  function setQuality(q) {
    state.quality = q;
    const el = $('qualChip'); if (el) { el.textContent = q === 'high' ? '고품질' : q; el.classList.toggle('low', q !== 'high'); }
  }
  function finishLoad() {
    const ld = $('loading3d'); if (ld) { ld.classList.add('done'); setTimeout(() => { if (ld && ld.parentNode) ld.parentNode.removeChild(ld); }, 650); }
    state.ready = true; api.ready = true;
  }
  function step(dt, cdt) {
    state.t += dt;clockTick(dt);
    const t=state.t;
    if(lookStick.id!==null&&!trainTrip){if(transport==='car'||transport==='bike'){vehicleLook=clamp(vehicleLook-lookStick.x*dt*2.1,-2.8,2.8);}else if(camMode==='first'){hero.yaw-=lookStick.x*dt*2.1;fpPitch=clamp(fpPitch-lookStick.y*dt*1.4,-.95,.95);}else{camYaw-=lookStick.x*dt*2.1;camPitch=clamp(camPitch+lookStick.y*dt*1.4,.06,1.15);}}
    updateHero(dt,t);tickStreetJourney(dt);
    if(!trainTrip&&transport!=='car')updateCloths(cdt,t);
    updateCamera(dt, t);
    updateWorld(dt, t);
    const targetNight = isNight ? 1 : 0;
    if (Math.abs(nightMix - targetNight) > 0.0005) nightMix += (targetNight - nightMix) * (1 - Math.exp(-dt * 3.4)); else nightMix = targetNight;
    applyEnvironment(nightMix);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dtRaw = Math.max(0.0005, (now - lastT) / 1000); lastT = now;
    // Simulation runs in bounded substeps: slow graphics no longer slow movement to a crawl.
    const dt=clamp(dtRaw,.001,.24);const steps=Math.max(1,Math.ceil(dt/.04));for(let i=0;i<steps;i++)step(dt/steps,Math.min(dt/steps,.04));
    const t = state.t;
    if (isSoftGPU) { state.shadowTick = (state.shadowTick || 0) + 1; if (state.shadowTick % 3 === 0) renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);

    // 통계 · HUD 갱신
    frameCnt++; fpsAcc += dtRaw;
    if (fpsAcc >= 0.5) {
      state.fps = Math.round(frameCnt / fpsAcc); frameCnt = 0; fpsAcc = 0;
      const fv = $('fpsVal'); if (fv) fv.textContent = state.fps;
      if(state.ready&&state.fps>0&&state.fps<22)state.fpsLowT+=.5;else state.fpsLowT=Math.max(0,state.fpsLowT-.25);
      if(visualMode==='auto'&&state.degradeStep===0&&state.fpsLowT>=2.5){state.degradeStep=1;renderer.setPixelRatio(Math.min(baseDPR,.95));renderer.shadowMap.enabled=false;sun.castShadow=false;setQuality('성능 모드');}
      else if(visualMode==='auto'&&state.degradeStep===1&&state.fpsLowT>=5){state.degradeStep=2;renderer.setPixelRatio(Math.min(baseDPR,.72));const d=world.getObjectByName('distant-skyline');if(d)d.visible=false;setQuality('최적화');}
    }
    hudAcc += dt; if (hudAcc >= 0.3) { hudAcc = 0; updateBadges(); }
    miniAcc += dt; if (miniAcc >= 0.08) { miniAcc = 0; drawMinimap(t); }

    if (!state.ready) {
      // 첫 프레임 완료 → 로더 제거
      state.ready = true; api.ready = true; finishLoad(); updateTodUI(); updateBadges();
    }
  }

  /* ---------- 시작 ---------- */
  if(isSoftGPU)setQuality('성능 모드');else setQuality('자동 HD');
  const qbutton=$('qualChip');if(qbutton)qbutton.onclick=()=>{
    if(visualMode==='auto'){visualMode='high';renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isSoftGPU?1:1.8));renderer.shadowMap.enabled=!isSoftGPU;sun.castShadow=!isSoftGPU;setQuality('고화질');}
    else if(visualMode==='high'){visualMode='fast';renderer.setPixelRatio(Math.min(baseDPR,.78));renderer.shadowMap.enabled=false;sun.castShadow=false;setQuality('성능');}
    else{visualMode='auto';state.degradeStep=0;state.fpsLowT=0;renderer.setPixelRatio(baseDPR);renderer.shadowMap.enabled=!mobileGPU&&!isSoftGPU;sun.castShadow=!isSoftGPU;setQuality('자동 HD');}
    const distant=world.getObjectByName('distant-skyline');if(distant)distant.visible=visualMode!=='fast';renderer.setSize(window.innerWidth,window.innerHeight,false);
  };
  updateTodUI();
  nightMix = isNight ? 1 : 0;
  applyEnvironment(nightMix);
  hero.root.position.copy(hero.pos); hero.root.rotation.y = hero.yaw; hero.root.updateMatrixWorld(true);
  resetCloth(cloth.scarf);
  const ldSub = $('ldSub'), ldBar = $('ldBar');
  if (ldBar) ldBar.style.width = '100%';
  if (ldSub) ldSub.textContent = '서울 오픈월드 완성!';
  window.__sr3d = api;
  if(BUILDING_META[qs.get('return')])teleport(qs.get('return'));
  const dest=qs.get('destination');if(dest&& (dest==='home'||ZONES.some(z=>z.id===dest)))setTimeout(()=>startStreetJourney(dest,qs.get('tab')),800);
  
  function startBus(demo){
    if(trainTrip||streetJourney)return;
    const i=demo?4:nearRoadStop().index;if(!travelToRoadStop(i))return;
    setCamMode('follow');camYaw=0;camPitch=.21;camDist=4.8;
    if(demo){boardRoad('bus',5);return;}
    if(window.mlBus){closePops();window.mlBus.choose(roadStops.map(p=>p.name),i,j=>boardRoad('bus',j));return;}
    openTransit('bus');$('roadDest').value=i===5?'4':'5';
    toast(roadStops[i].name+' 정류장 · 목적지를 선택하세요');
  }
  $('busStart').onclick=()=>startBus(false);$('busDemo').onclick=()=>startBus(true);
  if((qs.get('demo')==='bus'||qs.get('ride')==='bus')&&!dest){const runDemo=()=>{if(api.ready)startBus(qs.get('demo')==='bus');else requestAnimationFrame(runDemo)};requestAnimationFrame(runDemo);}
  const jc=$('streetJourneyCancel');if(jc)jc.onclick=cancelStreetJourney;
  requestAnimationFrame(frame);
  // 디버그: 초기화 실패 시 상태 기록
  document.body.dataset.sr3d = 'init-ok';
}

})();
