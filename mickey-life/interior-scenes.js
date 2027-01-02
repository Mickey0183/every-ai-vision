import * as T from './vendor/three.module.min.js';
export const PLACES={
 shop:{name:'쇼핑몰 · 백화점',short:'쇼핑',staff:'윤센스 스타일리스트',theme:'boutique',accent:0xb48b55,stations:[['clothing','패션 · 피팅룸',-8,-3],['appliance','가전 · 라이프',8,-3],['car','자동차 쇼룸',8,5],['travel','여행 상담',-8,5],['hobby','취미 · 스포츠',-8,-8],['all','안내 · 전체 상품',0,-7]]},
 burger:{name:'버거 · 카페',short:'식당',staff:'김햇살 매니저',theme:'cafe',accent:0xc0753e,stations:[['all','카운터 · 전체 메뉴',0,-6],['meal','식사 메뉴',-7,-4],['cafe','카페 · 디저트',7,-4],['night','야식 메뉴',-7,5],['fine','프리미엄 다이닝',7,5]]},
 company:{name:'회사 · 취업센터',short:'회사',staff:'박까칠 HR 팀장',theme:'office',accent:0x468bad,stations:[['jobs','정규직 채용 · 면접',-7,-5],['gigs','서울 단기 구인',7,-5],['side','사이드 프로젝트',0,3]]},
 school:{name:'대학교 · 평생교육원',short:'대학',staff:'정연구 교수',theme:'school',accent:0x496b9f,stations:[['deg','수강 신청 · 자격증',0,-6],['deg','도서관 · 연구실',-8,4],['deg','강의실',8,4]]},
 realty:{name:'부동산 · 분양라운지',short:'부동산',staff:'오능글 공인중개사',theme:'realty',accent:0x9b7a5a,stations:[['house','매물 상담 · 계약',0,-6],['house','주택 모형 전시',-7,0],['house','프리미엄 분양',7,0]]},
 bank:{name:'프라이빗 뱅크',short:'은행',staff:'최냉철 지점장',theme:'bank',accent:0x296d87,stations:[['save','예금 · 적금 창구',-7,-5],['loan','대출 상담',0,-5],['invest','ETF · 주식 투자',7,-5]]},
 park:{name:'한강 공원 · 카페',short:'공원',staff:'한활력 코치',theme:'park',accent:0x538761,stations:[['park','러닝 · 산책 코스',-7,-3],['park','야외 운동 · 힐링',7,-3],['park','카페 · 피크닉',0,-7]]},
 home:{name:'내 집',short:'내 집',staff:'',theme:'home',accent:0x9a795b,stations:[['home','내 물품 · 주거 정보',0,-5],['home','거실 · 라이프',-7,3],['home','침실 · 휴식',7,3]]}
};
const W=13,D=11,TAU=Math.PI*2;
export const bounds={x:W-.5,z:D-.5};
const hash=n=>{const a=Math.sin(n*127.1+91.7)*43758.5453;return a-Math.floor(a);};
function tex(kind){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),w=256;
 ctx.fillStyle=kind==='wood'?'#987857':kind==='marble'?'#e4e1d9':kind==='carpet'?'#526268':kind==='grass'?'#52744a':'#777b7d';ctx.fillRect(0,0,w,w);
 if(kind==='wood'){
  for(let i=0;i<140;i++){let y=hash(i)*w;ctx.strokeStyle='rgba(55,34,19,'+(.035+hash(i+9)*.18)+')';ctx.lineWidth=.5+hash(i+11)*1.4;ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=256;x+=12)ctx.lineTo(x,y+Math.sin(x*.032+i)*(.8+hash(i+5)*4));ctx.stroke();}
  for(let x=0;x<w;x+=64){ctx.fillStyle='#382b2250';ctx.fillRect(x,0,1,w);}
 }else if(kind==='marble'){
  for(let i=0;i<28;i++){ctx.strokeStyle=i%3?'#a5a29b25':'#99968a70';ctx.lineWidth=.4+hash(i+6)*2;ctx.beginPath();let y=hash(i+10)*512-128;ctx.moveTo(0,y);for(let x=0;x<=256;x+=10)ctx.lineTo(x,y+x*.39+Math.sin(x*.044+i)*8+Math.sin(x*.12+i)*2);ctx.stroke();}
 }
 for(let i=0;i<4500;i++){const x=hash(i*2+1)*w,y=hash(i*2+2)*w;ctx.fillStyle=hash(i+3)>.5?'#ffffff12':'#00000012';ctx.fillRect(x,y,1+hash(i)*1.4,1);}
 const out=new T.CanvasTexture(c);out.wrapS=out.wrapT=T.RepeatWrapping;out.colorSpace=T.SRGBColorSpace;out.anisotropy=4;return out;
}
const mat=(color,roughness=.7,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
export function buildRoom(kind,state={}){
 const cfg=PLACES[kind]||PLACES.shop,root=new T.Group(),colliders=[],spots=[],npcPoints=[],ownedTextures=new Set();
 const materials={wall:mat(0xe5e1d8),trim:mat(0x313536,.37,.55),dark:mat(0x232b30,.55,.26),ivory:mat(0xece7dc),wood:mat(0xbfa98a,.79,0,{map:tex('wood')}),floor:mat(0xffffff,.35,0,{map:tex(kind==='park'?'grass':kind==='company'?'carpet':kind==='home'?'wood':'marble')}),accent:mat(cfg.accent,.56,.12),glass:mat(0x9cbbc7,.18,.15,{transparent:true,opacity:.22,depthWrite:false}),fabric:mat(0x49535d,.94),screen:mat(0x192c37,.35,.15),light:new T.MeshBasicMaterial({color:0xfff2db}),green:mat(0x43653c,.88),leaf:mat(0x507748,.89),steel:mat(0x7f8d93,.28,.75),black:mat(0x131b21,.9),white:mat(0xf2f2f0,.68)};
 materials.floor.map.repeat.set(10,8);materials.floor.roughness=kind==='park'||kind==='company'?.93:.42;materials.wood.map.repeat.set(2,1);
 for(const m of Object.values(materials))if(m.map)ownedTextures.add(m.map);
 const geos={box:new T.BoxGeometry(1,1,1),sphere:new T.SphereGeometry(1,12,8),cyl:new T.CylinderGeometry(1,1,1,16)};
 const M=materials;
 function box(x,y,z,w,h,d,m=M.wall,rot=0,parent=root){const o=new T.Mesh(geos.box,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=rot;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function cyl(x,y,z,r,h,m=M.steel,parent=root){const o=new T.Mesh(geos.cyl,m);o.position.set(x,y,z);o.scale.set(r,h,r);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function sphere(x,y,z,rx,ry,rz,m=M.leaf,parent=root){const o=new T.Mesh(geos.sphere,m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function block(x,z,w,d){colliders.push({x,z,w,d});}
 function label(str,x,y,z,w=2.5,h=.44,rot=0,bg='#17232b',color='#f0e6d5'){
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.strokeStyle='#ffffff38';ctx.lineWidth=4;ctx.strokeRect(3,3,506,122);ctx.fillStyle=color;ctx.font='600 47px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(str,256,64,480);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;ownedTextures.add(map);const m=new T.MeshBasicMaterial({map,side:T.DoubleSide});const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=rot;root.add(o);return o;
 }
 function spot(key,title,x,z){const o=new T.Mesh(new T.RingGeometry(.55,.62,32),new T.MeshBasicMaterial({color:cfg.accent,transparent:true,opacity:.75,side:T.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.set(x,.045,z);root.add(o);const disk=new T.Mesh(new T.CircleGeometry(.51,32),new T.MeshBasicMaterial({color:cfg.accent,transparent:true,opacity:.13,side:T.DoubleSide}));disk.rotation.x=-Math.PI/2;disk.position.copy(o.position);root.add(disk);const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#10212cdd';ctx.fillRect(0,0,512,96);ctx.strokeStyle='#ffffff55';ctx.lineWidth=4;ctx.strokeRect(3,3,506,90);ctx.font='600 42px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f7f5ee';ctx.fillText(title,256,48,492);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;ownedTextures.add(map);const billboard=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:true,depthWrite:false}));billboard.position.set(x,1.79,z);billboard.scale.set(2.45,.46,1);root.add(billboard);spots.push({key,title,x,z,ring:o,disk,billboard});}
 function table(x,z,w=1.45,d=.8,y=.8,material=M.wood){box(x,y,z,w,.1,d,material);for(const sx of [-1,1])for(const sz of [-1,1])box(x+sx*(w/2-.13),y/2,z+sz*(d/2-.12),.07,y,.07,M.trim);block(x,z,w,d);}
 function chair(x,z,rot=0,col=M.fabric){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;root.add(g);box(0,.48,0,.54,.12,.52,col,0,g);box(0,.80,-.24,.54,.58,.11,col,0,g);for(const a of [-1,1])for(const b of [-1,1])box(a*.21,.23,b*.20,.045,.46,.045,M.trim,0,g);block(x,z,.55,.55);}
 function couch(x,z,w=2.2,rot=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;root.add(g);box(0,.38,0,w,.34,.86,M.fabric,0,g);box(0,.70,-.36,w,.63,.18,M.fabric,0,g);for(const s of [-1,1])box(s*(w/2-.09),.65,0,.19,.49,.86,M.fabric,0,g);for(let j=0;j<3;j++)box((j-1)*w*.28,.59,.03,w*.27,.14,.63,M.ivory,0,g);block(x,z,Math.abs(Math.sin(rot))>.5?.9:w,Math.abs(Math.sin(rot))>.5?w:.9);}
 function plant(x,z,size=1){cyl(x,.30*size,z,.24*size,.6*size,M.wood);cyl(x,.77*size,z,.035*size,.52*size,M.wood);for(let j=0;j<12;j++){const a=j*2.4;const l=sphere(x+Math.cos(a)*.23*size,(.85+hash(j)*.42)*size,z+Math.sin(a)*.23*size,.09*size,.28*size,.15*size,M.green);l.rotation.z=Math.cos(a)*.6;}block(x,z,.5*size,.5*size);}
 function counter(x,z,w=3.4,d=1.05){box(x,.54,z,w,1.08,d,M.wood);box(x,1.1,z,w+.12,.09,d+.12,M.ivory);box(x,.50,z+d/2+.018,w-.2,.70,.03,M.accent);block(x,z,w,d);}
 function monitor(x,y,z,rot=0){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=rot;root.add(g);box(0,.26,0,.62,.36,.07,M.black,0,g);box(0,.26,.042,.56,.30,.015,M.screen,0,g);box(0,.05,0,.07,.18,.06,M.trim,0,g);box(0,-.02,0,.25,.035,.16,M.trim,0,g);for(let i=0;i<4;i++)box(-.15,.34-i*.052,.054,.22+.05*(i%2),.012,.006,i%2?M.accent:M.ivory,0,g);}
 function rack(x,z,w=3.0){
  box(x,.08,z,w,.16,.9,M.wood);for(const s of [-1,1])box(x+s*w/2,1.13,z,.06,2.2,.06,M.trim);box(x,2.2,z,w,.06,.06,M.steel);
  const shades=[0x212e40,0x73818b,0xc0a78e,0x39332f,0xe0daca,0x555b63];for(let i=0;i<10;i++){const xx=x-w/2+.22+i*(w-.44)/9;const co=mat(shades[i%shades.length],.96);box(xx,1.64,z,.13,.82,.47,co);box(xx,1.70,z-.18,.12,.63,.12,co);box(xx,1.70,z+.18,.12,.63,.12,co);box(xx,2.04,z,.14,.035,.49,M.wood);cyl(xx,2.13,z,.012,.14,M.trim);}
  block(x,z,w,.92);
 }
 function shelf(x,z,w=3.2,h=2.2,depth=.44){
  box(x,h/2,z,w,h,.08,M.wood);for(let j=0;j<4;j++){let y=.14+j*(h-.25)/3;box(x,y,z+.17,w,.05,depth,M.wood);}
  for(const s of [-1,1])box(x+s*w/2,h/2,z+.17,.05,h,depth,M.wood);block(x,z,w,depth+.25);
 }
 function car(x,z){
  const paint=mat(0x355a6d,.24,.65);const g=new T.Group();g.position.set(x,0,z);root.add(g);
  box(0,.50,0,1.65,.54,3.7,paint,0,g);box(0,.84,-.08,1.50,.44,1.76,M.glass,0,g);box(0,1.07,-.12,1.40,.08,1.48,paint,0,g);
  for(const sx of [-1,1])for(const sz of [-1,1]){const wheel=cyl(sx*.84,.34,sz*1.20,.36,.24,M.black,g);wheel.rotation.z=Math.PI/2;const rim=cyl(sx*.96,.34,sz*1.20,.21,.035,M.steel,g);rim.rotation.z=Math.PI/2;}
  box(0,.57,1.87,1.3,.12,.06,M.trim,0,g);for(const sx of [-1,1])box(sx*.56,.65,1.89,.38,.13,.04,M.light,0,g);block(x,z,1.9,3.9);
 }
 function houseModel(x,z,scale=1,h=1){
  box(x,.70,z,2.20*scale,.12,1.7*scale,M.ivory);box(x,1.0+h*.15,z,1.2*scale,.55+h*.3,1.0*scale,M.wall);
  const roof=box(x,1.40+h*.32,z,1.4*scale,.08,1.16*scale,M.dark);for(let j=0;j<Math.min(3,h+1);j++)for(let i=0;i<3;i++)box(x+(i-1)*.33*scale,.87+j*.23,z+.51*scale,.20*scale,.14,.025,M.glass);
  for(let i=0;i<4;i++)sphere(x-.9*scale,.88,z-.55*scale+i*.32*scale,.12,.20,.12,M.leaf);block(x,z,2.3*scale,1.8*scale);
 }
 const floor=box(0,-.09,0,W*2,.18,D*2,M.floor);floor.castShadow=false;
 if(kind!=='park'){
  box(0,2.05,-D,2*W,4.1,.24,M.wall);box(-W,2.05,0,.24,4.1,D*2,M.wall);box(W,2.05,0,.24,4.1,D*2,M.wall);
  for(let i=-10;i<=10;i+=4){box(i,2.15,D-.08,3.85,3.75,.13,M.glass);box(i,2.1,D-.04,.09,4.0,.14,M.trim);}
  for(const x of [-W+.18,W-.18])box(x,.12,0,.1,.24,D*2,M.trim);
  box(0,.13,-D+.18,W*2,.22,.12,M.trim);
  // ceiling perimeter and luminous recessed track; open roof permits third-person camera
  for(const x of [-W+.4,W-.4])box(x,3.95,0,.42,.17,D*2,M.trim);
  box(0,3.95,-D+.4,W*2,.17,.42,M.trim);
  for(let z=-8;z<=8;z+=4){box(0,3.87,z,21,.07,.09,M.trim);for(let x=-9;x<=9;x+=3){cyl(x,3.78,z,.105,.17,M.trim);cyl(x,3.67,z,.085,.035,M.light);}}
  label(cfg.name,0,3.30,-D+.15,5.1,.65,0,'#263339');
  // window side wall with city-light panels
  for(let i=-7;i<=7;i+=3.5){box(W-.16,2.3,i,.06,2.25,3.1,M.glass);box(W-.20,1.12,i,.1,.10,3.3,M.trim);}
 }
 if(kind==='shop'){
  rack(-10.4,-3.5,3.6);rack(-10.4,-7.8,3.6);rack(-5.3,-7.8,3.0);
  table(-8,-.7,2.7,1.15,.87,M.wood);for(let i=0;i<4;i++){box(-8.9+i*.6,.99,-.7,.45,.13,.54,mat([0x243c53,0xc4b4a0,0x3c4853,0x9e8168][i],.94));}
  label('FASHION / FITTING',-9.5,2.8,-10.82,4.0,.39);label('LIFESTYLE',9,2.8,-10.82,3.6,.39);
  shelf(9,-8.0,4.5,2.0,.7);for(let i=0;i<4;i++){box(7.3+i*1.1,.85,-7.68,.73,1.45,.50,M.white);box(7.3+i*1.1,1.08,-7.39,.43,.35,.025,M.screen);}
  table(9.8,-1.0,3.5,1.0,.75);box(9.8,1.3,-1.0,1.5,.85,.10,M.black);box(9.8,1.3,-.94,1.40,.76,.04,M.screen);
  car(10.5,5.2);label('AUTO STUDIO',10,2.7,9.0,3.4,.5,Math.PI);
  counter(-10,7,3.4);monitor(-10,1.13,7);label('TRAVEL DESK',-10,2.4,7.2,3,.42,Math.PI);
  shelf(-4.8,-9.7,3,2.2,.55);for(let i=0;i<4;i++)sphere(-5.9+i*.7,1.2,-9.35,.19,.19,.19,M.accent);
  counter(0,-9.0,4.4);monitor(-.9,1.13,-9);monitor(.9,1.13,-9);plant(3.5,-8.8);plant(-3.5,-8.8);npcPoints.push({x:0,z:-9.7,yaw:0});
 }else if(kind==='burger'){
  counter(0,-8.6,10,1.4);for(let i=-4;i<=4;i+=2){monitor(i,1.13,-8.6);box(i,2.62,-10.78,1.75,.88,.08,M.dark);label(i===0?'BURGER SET':i<0?'COFFEE':'DESSERT',i,2.62,-10.71,1.62,.60);}
  for(let x of [-9.5,9.5])for(let z of [-5.5,0,5.5]){table(x,z,1.45,1.05);chair(x,z-1.0,Math.PI);chair(x,z+1.0,0);cyl(x,.92,z,.11,.20,M.ivory);}
  for(let x of [-4.3,4.3]){table(x,1.7,1.1,.9);chair(x,2.7);chair(x,.7,Math.PI);}
  for(let x of [-3,0,3]){box(x,.6,-10.0,1.7,1.2,.65,M.steel);box(x,1.25,-10.0,1.6,.1,.62,M.dark);}
  plant(-5.8,-8);plant(5.8,-8);npcPoints.push({x:0,z:-9.5,yaw:0});
 }else if(kind==='company'){
  for(let x of [-10,-5.0,5.0,10])for(let z of [-1.7,6.4]){table(x,z,2.4,1.15);monitor(x-.65,.86,z-.13);monitor(x+.65,.86,z-.13);chair(x,z+1.0);box(x,.9,z-0.57,2.35,.34,.06,M.fabric);}
  counter(-7,-8,3.5);counter(7,-8,3.5);label('CAREER / HR',-7,2.7,-10.82,4,.44);label('CITY JOBS',7,2.7,-10.82,4,.44);monitor(-7,1.13,-8);monitor(7,1.13,-8);
  table(0,-2.5,3.4,1.1);monitor(-1,.87,-2.5);monitor(1,.87,-2.5);chair(0,-1.4);label('PROJECT STUDIO',0,2.55,-10.82,3.7,.45);
  plant(-11.6,-8.7);plant(11.6,-8.7);npcPoints.push({x:-7,z:-8.9,yaw:0},{x:7,z:-8.9,yaw:0});
 }else if(kind==='school'){
  counter(0,-8.9,4.5);monitor(0,1.15,-8.9);box(0,2.4,-10.77,7.5,1.8,.12,M.screen);label('AI · DATA · BUSINESS',0,2.4,-10.68,7.2,1.3);
  for(let x of [-9,-5,5,9])for(let z of [-2.2,2.3,6.7]){table(x,z,1.6,.72);chair(x,z+1);box(x,.88,z,.45,.025,.32,M.ivory);}
  for(let x of [-11,11]){shelf(x,-7.8,2.7,2.4,.55);for(let i=0;i<8;i++)box(x-1.05+i*.29,.98,-7.45,.22,.48,.22,mat([0x866448,0x335b77,0x8a4d46][i%3]));}npcPoints.push({x:0,z:-9.8,yaw:0});
 }else if(kind==='realty'){
  counter(0,-8.2,5.0);monitor(0,1.12,-8.2);label('SEOUL RESIDENCE',0,2.7,-10.8,5,.48);
  for(let i=0;i<4;i++){const x=i<2?-9.5:9.5,z=i%2?-3.2:3.7;table(x,z,2.7,2.0,.65);houseModel(x,z,.85,i+1);}
  couch(-5.0,5.6,2.4,Math.PI/2);couch(5.0,5.6,2.4,-Math.PI/2);plant(-4.1,-8.5);plant(4.1,-8.5);npcPoints.push({x:0,z:-9.2,yaw:0});
 }else if(kind==='bank'){
  for(let x of [-7,0,7]){counter(x,-8,4.2);monitor(x,1.15,-8);box(x,1.83,-8.15,3.8,1.38,.07,M.glass);label(x<0?'SAVINGS':x===0?'LOAN':'INVESTMENTS',x,2.7,-10.8,3.7,.44);for(const s of [-1,1])cyl(x+s*1.8,1.8,-8.15,.035,1.32,M.steel);}
  for(let x of [-9.7,9.7]){box(x,.95,4.5,1.15,1.9,.62,M.dark);box(x,1.36,4.84,.72,.5,.04,M.screen);label('ATM',x,2.15,4.85,1.0,.30);block(x,4.5,1.15,.65);}
  couch(-6,2.0,2.7);couch(6,2.0,2.7);table(-6,3.5,1.8,.8,.45);table(6,3.5,1.8,.8,.45);plant(-11,-8.5);plant(11,-8.5);npcPoints.push({x:-7,z:-9,yaw:0},{x:7,z:-9,yaw:0});
 }else if(kind==='park'){
  box(0,.012,0,3.4,.022,D*2,M.ivory);box(0,.014,0,W*2,.024,2.8,M.ivory);
  for(const x of [-11,-5.5,5.5,11])for(let z of [-9,8]){cyl(x,1.45,z,.12,2.9,M.wood);for(let i=0;i<12;i++){let a=i*2.4;sphere(x+Math.cos(a)*.65,2.6+hash(i)*1.1,z+Math.sin(a)*.65,.55,.65,.55,M.leaf);}block(x,z,.55,.55);}
  for(let x of [-9,9]){box(x,.46,1.3,2.3,.15,.58,M.wood);box(x,.92,1.05,2.3,.43,.09,M.wood);for(const q of [-1,1])box(x+q*.8,.23,1.3,.1,.46,.48,M.trim);block(x,1.3,2.3,.6);}
  for(let x of [-9.5,-6.8,6.8,9.5]){cyl(x,.95,-4.7,.065,1.9,M.steel);box(x,1.9,-4.7,1.45,.07,.08,M.accent);}
  counter(0,-9,4.8);box(0,2.8,-9,5.3,.18,2.3,M.wood);label('HANGANG CAFE',0,2.45,-7.8,3.6,.5);npcPoints.push({x:0,z:-9.6,yaw:0});
 }else if(kind==='home'){
  const tier=Number(state.housingRank??state.housing)||0;
  if(tier>=3){box(0,-.005,0,18,.03,16,M.wood);label('SEOUL HOME',0,2.8,-10.75,5,.5);}
  couch(-8.5,5.5,3.5,Math.PI/2);table(-6.5,5.5,1.8,1.3,.42);box(-11.8,.93,5.5,.55,1.05,2.5,M.wood);
  box(-11.5,1.65,5.5,.1,.88,1.55,M.black);block(-11.8,5.5,.6,2.6);
  box(8.8,.40,5.6,2.3,.6,3.0,M.wood);box(8.8,.77,5.6,2.2,.18,2.94,M.ivory);box(8.8,.94,6.6,2.0,.15,.72,M.fabric);box(8.8,.65,7.1,2.4,1.25,.13,M.wood);block(8.8,5.6,2.4,3.2);
  counter(-8.8,-6.8,4.1,1.1);box(-11.5,1.2,-7.5,.95,2.4,.85,M.white);block(-11.5,-7.5,1,.9);box(-7.8,1.17,-6.8,.65,.08,.50,M.dark);table(6.8,-6.5,2.6,1.0);monitor(6.8,.86,-6.5);chair(6.8,-5.5);plant(10.8,-8);
  label('LIVING ROOM',-8.5,2.8,-10.8,3.8,.44);label('BEDROOM',8.5,2.8,-10.8,3.8,.44);
  if(tier>=4){for(let i=0;i<5;i++)box(-10+i*5,2.1,-10.82,4.9,2.7,.06,M.glass);}
 }
 for(const [key,title,x,z] of cfg.stations)spot(key,title,x,z);
 return {root,kind,cfg,colliders,spots,npcPoints,dispose(){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m);});for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ownedTextures)t.dispose();}};
}
export function canMove(room,x,z,r=.28){if(Math.abs(x)>bounds.x-r||Math.abs(z)>bounds.z-r)return false;return !room.colliders.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);}
export function nearestSpot(room,x,z,distance=2.7){let best=null;for(const s of room.spots){const d=Math.hypot(x-s.x,z-s.z);if(d<distance){distance=d;best=s;}}return best;}

/* Furniture-aware navigation. A* uses the identical collision rule as manual walking. */
export function findPath(room,sx,sz,tx,tz){
 const step=.55,cols=Math.floor(bounds.x*2/step)+1,rows=Math.floor(bounds.z*2/step)+1;
 const coord=(i,j)=>({x:i*step-bounds.x,z:j*step-bounds.z}),key=(i,j)=>j*cols+i,indices=(x,z)=>[Math.max(0,Math.min(cols-1,Math.round((x+bounds.x)/step))),Math.max(0,Math.min(rows-1,Math.round((z+bounds.z)/step)))];
 const free=(i,j)=>i>=0&&i<cols&&j>=0&&j<rows&&canMove(room,coord(i,j).x,coord(i,j).z);
 function nearest(x,z){const [i,j]=indices(x,z);let best=null,dd=Infinity;for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const ii=i+a,jj=j+b;if(!free(ii,jj))continue;const p=coord(ii,jj),d=Math.hypot(p.x-x,p.z-z);if(d<dd){best=[ii,jj];dd=d;}}return best;}
 const st=nearest(sx,sz),goal=nearest(tx,tz);if(!st||!goal)return [];
 const id=key(...st),gid=key(...goal),open=[id],closed=new Set(),cost=new Map([[id,0]]),parent=new Map();
 function h(k){const i=k%cols,j=Math.floor(k/cols);return Math.hypot(i-goal[0],j-goal[1]);}
 let hit=false;while(open.length){let idx=0,best=Infinity;for(let i=0;i<open.length;i++){const v=cost.get(open[i])+h(open[i]);if(v<best){best=v;idx=i;}}const cur=open.splice(idx,1)[0];if(cur===gid){hit=true;break;}closed.add(cur);
 const i=cur%cols,j=Math.floor(cur/cols);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const a=i+dx,b=j+dz,k=key(a,b);if(!free(a,b)||closed.has(k)||dx&&dz&&(!free(i+dx,j)||!free(i,j+dz)))continue;const n=cost.get(cur)+Math.hypot(dx,dz);if(n<(cost.get(k)??Infinity)){cost.set(k,n);parent.set(k,cur);if(!open.includes(k))open.push(k);}}
 }
 if(!hit)return [];const path=[];for(let k=gid;k!==id;k=parent.get(k)){if(k===undefined)return [];path.push(coord(k%cols,Math.floor(k/cols)));}path.reverse();if(canMove(room,tx,tz))path.push({x:tx,z:tz});return path;
}
