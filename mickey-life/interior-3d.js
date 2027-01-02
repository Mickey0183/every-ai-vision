import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {applyWardrobe} from './wardrobe.js?v=cloth71';
import {PLACES,buildRoom,canMove,nearestSpot,findPath} from './interior-scenes.js?v=inside60';
const $=id=>document.getElementById(id),game=$('game'),panel=$('interior3d'),canvas=$('interiorCanvas'),stage=$('stage');
const query=new URLSearchParams(location.search);let manual2D=(window.__indoorViewMode||query.get('view'))==='2d',active=false,epoch=0,renderer=null,scene=null,camera=null,room=null,player=null,npcs=[],modelPromise=null,template=null,frame=0,last=0,kind='shop',yaw=0,pitch=.43,dist=4.8,run=false,first=false,walkTarget=null,path=[],pendingSpot=null,phase=0,selected=null,statusTime=0,lastLook=null,lastClothes=-1,lastChar='',pointerMap=new Map(),pinch=0,multi=false,drag=0;
const pos=new T.Vector3(0,0,8.7),keys=new Set(),move={x:0,y:0,id:null},look={x:0,y:0,id:null};const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3(),temp=new T.Vector3(),cameraGoal=new T.Vector3();
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));const palette={miki:{skin:'#b88e75',hair:'#2b2119',coat:'#456989',pants:'#293949',shirt:'#e5e7e9',shoes:'#d8dcdf'},sujin:{skin:'#c59b83',hair:'#211a18',coat:'#26303b',pants:'#28272b',shirt:'#e7d9c4',shoes:'#2a2828',long:true},gihong:{skin:'#b08a70',hair:'#231c17',coat:'#67608a',pants:'#313b46',shirt:'#edeced',shoes:'#554c43'},jimin:{skin:'#c79c86',hair:'#3a2a20',coat:'#e4d6bf',pants:'#2a2d30',shirt:'#343c45',shoes:'#4e403b',long:true}};
const ids=Object.keys(palette),faceMaps={};
function setNote(s){$('interiorNote').textContent=s;}
function faceTextures(){
 const image=new Image();image.onload=()=>{for(const [i,id] of ids.entries()){
  const tx=faceMaps[id],c=tx.image,ctx=c.getContext('2d'),w=c.width,h=c.height,sw=image.naturalWidth/2,sh=image.naturalHeight/2,layer=document.createElement('canvas');layer.width=w;layer.height=h;const lc=layer.getContext('2d');
  lc.drawImage(image,(i%2)*sw,Math.floor(i/2)*sh,sw,sh,0,0,w,h);lc.globalCompositeOperation='destination-in';
  let g=lc.createLinearGradient(0,0,w,0);g.addColorStop(0,'transparent');g.addColorStop(.15,'transparent');g.addColorStop(.24,'black');g.addColorStop(.76,'black');g.addColorStop(.86,'transparent');g.addColorStop(1,'transparent');lc.fillStyle=g;lc.fillRect(0,0,w,h);
  g=lc.createLinearGradient(0,0,0,h);g.addColorStop(0,'transparent');g.addColorStop(.22,'transparent');g.addColorStop(.345,'black');g.addColorStop(.9,'black');g.addColorStop(1,'transparent');lc.fillStyle=g;lc.fillRect(0,0,w,h);
  ctx.fillStyle=palette[id].skin;ctx.fillRect(0,0,w,h);ctx.drawImage(layer,0,0);tx.needsUpdate=true;
 }};
 for(const id of ids){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=palette[id].skin;ctx.fillRect(0,0,512,512);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.flipY=false;faceMaps[id]=tx;}
 image.src='./seoul-characters.webp';
}
let texturesStarted=false;
function actorStyle(o,id,clothes=1,staff=false){
 const p=palette[id]||palette.miki,formal=staff||clothes>=3;
 for(const m of o.parts){const k=m.material.name,x=m.material;
  if(k==='skin')x.color.set(p.skin);else if(k==='face'){x.color.set(0xffffff);x.map=faceMaps[id]||faceMaps.miki;x.roughness=.68;}
  else if(k==='jacket'){x.color.set(formal?'#283442':clothes===0?'#7d8187':p.coat);x.roughness=.92;}
  else if(k==='shirt')x.color.set(p.shirt);else if(k==='pants')x.color.set(p.pants);else if(k==='shoe')x.color.set(p.shoes);
  else if(k==='hair'||k==='longhair'){x.color.set(p.hair);if(k==='longhair')m.visible=!!p.long;}
  else if(k==='highlight')x.color.set(new T.Color(p.hair).multiplyScalar(1.45));
  else if(k==='sclera')x.color.set(0xe3d9cf);else if(k==='iris')x.color.set(0x32241b);
  if(['jacket','pants','shirt','shoe','sole'].includes(k))applyWardrobe(T,m,id,staff?3:clothes);
  x.needsUpdate=true;
 }
 o.group.scale.setScalar(p.long?.96:1);
}
function cloneActor(id,clothes,staff=false){
 const group=template.clone(true),src=[],dst=[],mapping=new Map(),parts=[],bones={};template.traverse(o=>src.push(o));group.traverse(o=>dst.push(o));src.forEach((o,i)=>mapping.set(o,dst[i]));
 for(const o of src){const n=mapping.get(o);if(n.isBone)bones[n.name]=n;if(!n.isSkinnedMesh)continue;n.bind(new T.Skeleton(o.skeleton.bones.map(x=>mapping.get(x)),o.skeleton.boneInverses.map(x=>x.clone())),o.bindMatrix.clone());n.material=o.material.clone();n.frustumCulled=false;n.castShadow=true;n.receiveShadow=true;parts.push(n);}
 if(!bones.pelvis||!bones.head||!bones.hipL)throw Error('invalid actor rig');const a={group,bones,parts,baseY:bones.pelvis.position.y};actorStyle(a,id,clothes,staff);return a;
}
function releaseActor(a){if(!a)return;scene?.remove(a.group);a.parts.forEach(o=>{o.material.dispose();o.skeleton.dispose();if(o.userData.wardrobeOwned)o.geometry.dispose();});}
function pose(a,step,walking,running,t){
 const b=a.bones,amp=walking?(running?.74:.48):0,p=step;

 function rot(n,x=0,y=0,z=0){if(b[n])b[n].rotation.set(x,y,z);}
 rot('hipL',-amp*Math.sin(p));rot('hipR',amp*Math.sin(p));rot('kneeL',Math.max(0,Math.sin(p+.55))*amp*1.55);rot('kneeR',Math.max(0,-Math.sin(p+.55))*amp*1.55);
 rot('shL',amp*.80*Math.sin(p),0,.105);rot('shR',-amp*.80*Math.sin(p),0,-.105);
 rot('elL',running&&walking?-.95:-.19-amp*.38*Math.max(0,Math.sin(p)));rot('elR',running&&walking?-.95:-.19-amp*.38*Math.max(0,-Math.sin(p)));
 rot('spine',walking?amp*.12:0,0,walking?.026*Math.sin(p):0);rot('chest',walking?amp*.08:0,amp*.13*Math.sin(p));rot('head',0,walking?.04*Math.sin(p):.035*Math.sin(t*1.2));
 b.pelvis.position.y=a.baseY+(walking?(Math.abs(Math.sin(p))-.45)*amp*.075:Math.sin(t*2)*.003);
}
function readyRenderer(){
 if(renderer)return true;
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('3D 연결이 끊겼어요. 2D 화면으로 전환합니다.');});
  scene=new T.Scene();camera=new T.PerspectiveCamera(58,1,.08,85);
  const hemi=new T.HemisphereLight(0xdbe9fa,0x8e7e6b,2.1);scene.add(hemi);
  const key=new T.DirectionalLight(0xffecd3,2.0);key.position.set(3,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-16,right:16,top:15,bottom:-15,near:.5,far:35});key.shadow.bias=-.00035;key.shadow.normalBias=.025;scene.add(key);
  const fill=new T.DirectionalLight(0xe0eafc,.45);fill.position.set(-8,4,-5);scene.add(fill);
  return true;
 }catch(e){console.warn('Indoor 3D unavailable',e);return false;}
}
function loadModel(){
 if(!modelPromise)modelPromise=new GLTFLoader().loadAsync('./seoul-human.glb?v=human50').then(r=>r.scene).catch(e=>{modelPromise=null;throw e;});
 return modelPromise;
}
function resize(){if(!active||!renderer)return;const r=canvas.getBoundingClientRect();if(r.width<2||r.height<2)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
function cleanRoom(){for(const a of npcs)releaseActor(a);npcs=[];releaseActor(player);player=null;if(room){scene?.remove(room.root);room.dispose();room=null;}}
function close(){
 epoch++;active=false;cancelAnimationFrame(frame);frame=0;panel.hidden=true;game.classList.remove('indoor-world','indoor-deck-open');resetInput();cleanRoom();
}
function fail(message){close();manual2D=true;document.body.dataset.interior3d='fallback';$('btnInteriorView').textContent='3D 다시 시도';window.__ml?.toast(message,'');}
function state(){return window.__ml?.state||{};}
async function open(place,opts={}){
 if(!PLACES[place]||!window.__ml?.state||game.classList.contains('hidden'))return;
 if(manual2D&&!opts.force)return;
 manual2D=false;const token=++epoch;
 active=false;cancelAnimationFrame(frame);frame=0;cleanRoom();kind=place;
 if(!readyRenderer()){fail('이 기기는 WebGL을 지원하지 않아 기존 2D 화면으로 열었어요.');return;}
 kind=place;panel.hidden=false;game.classList.add('indoor-world');game.classList.remove('indoor-deck-open');$('interiorLoading').hidden=false;$('interiorPlace').textContent=PLACES[kind].name;$('interiorNav').value=kind;$('interiorExit').href='./seoul-3d.html?v=inside60&return='+encodeURIComponent(kind==='home'?'realty':kind);$('interiorInteract').disabled=true;setNote('3D 공간을 불러오는 중…');
 document.body.dataset.interior3d='loading';if(!texturesStarted){texturesStarted=true;faceTextures();}
 try{template=await Promise.race([loadModel(),new Promise((_,reject)=>setTimeout(()=>reject(Error('model timeout')),15000))]);}catch(e){if(token===epoch)fail('3D 캐릭터를 불러오지 못해 2D 화면으로 전환했어요.');return;}
 if(token!==epoch||game.classList.contains('board-mode')||game.classList.contains('hidden'))return;
 try{
  room=buildRoom(kind,{...state(),housingRank:window.__ml?.DATA.HOUSING[state().housing]?.level??state().housing});scene.add(room.root);scene.background=new T.Color(kind==='park'?0xb4d4e8:0xe1ddd5);scene.fog=new T.Fog(scene.background,26,70);
  lastChar=state().charId||'miki';lastClothes=state().clothing||0;player=cloneActor(lastChar,lastClothes);scene.add(player.group);player.group.position.copy(pos);
  for(const [i,p] of room.npcPoints.entries()){const a=cloneActor(i%2?'gihong':'sujin',3,true);a.group.position.set(p.x,0,p.z);a.group.rotation.y=p.yaw;scene.add(a.group);npcs.push(a);}
  pos.set(0,0,8.7);player.group.position.copy(pos);player.group.rotation.y=Math.PI;yaw=0;pitch=.37;dist=4.4;phase=0;first=false;camera.fov=58;camera.updateProjectionMatrix();$('interiorViewCam').textContent='1인칭';player.group.visible=true;resetInput();selected=null;lastLook=null;
  $('interiorLoading').hidden=true;active=true;document.body.dataset.interior3d='active';resize();updateCamera(.016,true);renderer.render(scene,camera);last=performance.now();frame=requestAnimationFrame(tick);setNote('L 이동 · R 시점 · A 상호작용 · 핀치 줌');
  if(opts.tab){const sp=room.spots.find(s=>s.key===opts.tab);if(sp){routeTo(sp.x,sp.z,sp);}}
 }catch(e){console.error(e);fail('3D 실내를 준비하지 못해 기존 화면으로 전환했어요.');}
}
function pauseInput(){return game.classList.contains('indoor-deck-open')||!!document.querySelector('.overlay:not(.hidden)')||!active;}
function resetInput(){keys.clear();move.x=move.y=look.x=look.y=0;move.id=look.id=null;walkTarget=pendingSpot=null;path=[];pointerMap.clear();multi=false;pinch=0;run=false;$('interiorRun').classList.remove('on');for(const id of ['interiorMoveKnob','interiorLookKnob'])$(id).style.transform='';}
function setRun(v){run=v;$('interiorRun').classList.toggle('on',v);$('interiorRun').setAttribute('aria-pressed',String(v));}
function setZoom(k){if(first){camera.fov=clamp(camera.fov*k,35,78);camera.updateProjectionMatrix();}else dist=clamp(dist*k,1.8,7.5);}
function closeActions(){game.classList.remove('indoor-deck-open');resetInput();}
function openActions(spot){
 if(!active)return;
 resetInput();
 if(kind==='home'){window.__ml?.openMyHome();return;}
 if(spot?.key)window.__ml?.selectInteriorTab(spot.key);
 $('interiorDialogue').textContent=$('dlgText')?.textContent||PLACES[kind].staff+' 상담을 시작합니다.';
 game.classList.add('indoor-deck-open');$('cardGrid').scrollTop=0;
}
function interact(){const sp=selected||nearestSpot(room,pos.x,pos.z);if(sp)openActions(sp);else setNote('표시된 상담 창구나 진열대로 가까이 이동하세요.');}
function step(dt,t){
 if(!room||!player)return;
 const paused=pauseInput();let x=0,z=0;
 if(!paused){
  if(look.id!==null){yaw-=look.x*dt*2.2;pitch=clamp(pitch+look.y*dt*1.5,.08,.91);}
  let ix=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+move.x;
  let iy=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+move.y;
  if(Math.hypot(ix,iy)>.09){walkTarget=pendingSpot=null;path=[];const norm=Math.max(1,Math.hypot(ix,iy));ix/=norm;iy/=norm;x=Math.cos(yaw)*ix-Math.sin(yaw)*iy;z=-Math.sin(yaw)*ix-Math.cos(yaw)*iy;}
  else if(walkTarget){let dx=walkTarget.x-pos.x,dz=walkTarget.z-pos.z,d=Math.hypot(dx,dz);if(d<.4||(pendingSpot&&Math.hypot(pendingSpot.x-pos.x,pendingSpot.z-pos.z)<1.4)){if(pendingSpot&&Math.hypot(pendingSpot.x-pos.x,pendingSpot.z-pos.z)<1.4){const p=pendingSpot;walkTarget=pendingSpot=null;path=[];openActions(p);}else if(path.length){const p=path.shift();walkTarget=new T.Vector3(p.x,0,p.z);}else{const p=pendingSpot;walkTarget=pendingSpot=null;if(p&&Math.hypot(p.x-pos.x,p.z-pos.z)<2.7)openActions(p);}}else{x=dx/d;z=dz/d;}}
 }
 const sprint=run||keys.has('ShiftLeft')||keys.has('ShiftRight'),speed=sprint?4.6:2.35;let walking=false;
 if(!paused&&(Math.abs(x)+Math.abs(z)>.002)){
  const dx=x*speed*dt,dz=z*speed*dt;const beforeX=pos.x,beforeZ=pos.z;
  if(canMove(room,pos.x+dx,pos.z+dz)){pos.x+=dx;pos.z+=dz;}
  else {if(canMove(room,pos.x+dx,pos.z))pos.x+=dx;if(canMove(room,pos.x,pos.z+dz))pos.z+=dz;}
  walking=Math.hypot(pos.x-beforeX,pos.z-beforeZ)>.00001;if(!walking&&walkTarget){walkTarget=pendingSpot=null;path=[];}
  if(walking){const target=Math.atan2(x,z),d=Math.atan2(Math.sin(target-player.group.rotation.y),Math.cos(target-player.group.rotation.y));player.group.rotation.y+=d*Math.min(1,dt*11);}
 }
 if(walking)phase+=dt*(sprint?10:7.0);player.group.position.copy(pos);pose(player,phase,walking,sprint,t);
 for(const [i,a] of npcs.entries())pose(a,0,false,false,t+i*2.1);
 selected=nearestSpot(room,pos.x,pos.z);for(const s of room.spots){const on=s===selected;s.ring.material.opacity=on?1:.65;s.ring.scale.setScalar(on?1+.08*Math.sin(t*5):1);s.disk.material.opacity=on?.26:.10;s.billboard.visible=Math.hypot(s.x-pos.x,s.z-pos.z)<9.0;}
 $('interiorInteract').disabled=!selected;$('interiorInteract').title=selected?selected.title:'가까운 창구에서 상호작용';$('interiorPrompt').hidden=!selected;$('interiorPrompt').textContent=selected?selected.title+' · A 상호작용':'';
 if(t-statusTime>.3){statusTime=t;const s=state();if(s.charId!==lastChar||s.clothing!==lastClothes){lastChar=s.charId||'miki';lastClothes=s.clothing||0;actorStyle(player,lastChar,lastClothes);}
  $('interiorVitals').textContent='🍚 '+($('hungerVal')?.textContent||'–')+'  ·  😊 '+($('happyVal')?.textContent||'–')+'  ·  스트레스 '+($('stressVal')?.textContent||'–');
  if(game.classList.contains('indoor-deck-open'))$('interiorDialogue').textContent=$('dlgText')?.textContent||PLACES[kind].staff;
 }
}
function updateCamera(dt,snap=false){
 const fx=Math.sin(yaw),fz=Math.cos(yaw);
 if(first){cameraGoal.set(pos.x-fx*.13,1.65,pos.z-fz*.13);camera.position.copy(cameraGoal);camera.lookAt(pos.x-fx*8,1.65-Math.tan(pitch-.37)*8,pos.z-fz*8);}
 else{
  cameraGoal.set(clamp(pos.x+fx*dist*Math.cos(pitch),-12.45,12.45),clamp(1.22+dist*Math.sin(pitch),1.50,3.68),clamp(pos.z+fz*dist*Math.cos(pitch),-10.45,10.45));
  camera.position.lerp(cameraGoal,snap?1:1-Math.exp(-dt*9));camera.lookAt(pos.x,1.14,pos.z);
 }
}
function tick(now){if(!active)return;frame=requestAnimationFrame(tick);const dt=clamp((now-last)/1000,.001,.065);last=now;
 if(game.classList.contains('hidden')||game.classList.contains('board-mode')){close();return;}
 step(dt,now/1000);updateCamera(dt);renderer.render(scene,camera);
}
function routeTo(x,z,spot=null){const p=findPath(room,pos.x,pos.z,x,z);if(!p.length){setNote('이 경로는 가구에 막혀 있어요. 다른 방향으로 이동하세요.');return;}pendingSpot=spot;path=p;const a=path.shift();walkTarget=new T.Vector3(a.x,0,a.z);}
function groundAt(e){const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);return ray.ray.intersectPlane(plane,hit);}
function pointerSpan(){const [a,b]=Array.from(pointerMap.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
canvas.addEventListener('pointerdown',e=>{if(!active||pauseInput())return;e.preventDefault();pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size===1){multi=false;drag=0;lastLook={x:e.clientX,y:e.clientY};}else{multi=true;pinch=pointerSpan();}try{canvas.setPointerCapture(e.pointerId);}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(!pointerMap.has(e.pointerId))return;pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size>=2){const d=pointerSpan();if(d>10&&pinch>10)setZoom(pinch/d);pinch=d;return;}if(multi||!lastLook)return;const dx=e.clientX-lastLook.x,dy=e.clientY-lastLook.y;drag+=Math.hypot(dx,dy);lastLook={x:e.clientX,y:e.clientY};yaw-=dx*.005;pitch=clamp(pitch+dy*.0038,.08,.91);});
function release(e){if(!pointerMap.has(e.pointerId))return;
 if(e.type==='pointerup'&&!multi&&drag<8&&groundAt(e)){
  const spriteHit=ray.intersectObjects(room.spots.filter(s=>s.billboard.visible).map(s=>s.billboard),false)[0];const spot=(spriteHit&&room.spots.find(s=>s.billboard===spriteHit.object))||nearestSpot(room,hit.x,hit.z,1.20);
  if(spot){if(Math.hypot(spot.x-pos.x,spot.z-pos.z)<2.7)openActions(spot);else{routeTo(spot.x,spot.z,spot);}}
  else if(canMove(room,hit.x,hit.z)){routeTo(hit.x,hit.z);}
 }
 pointerMap.delete(e.pointerId);pinch=pointerSpan();if(!pointerMap.size){multi=false;lastLook=null;}
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
canvas.addEventListener('wheel',e=>{if(active){e.preventDefault();setZoom(Math.exp(clamp(e.deltaY,-180,180)*.002));}},{passive:false});
function stick(id,knobId,st){const el=$(id),k=$(knobId);
 const place=e=>{const b=el.getBoundingClientRect(),r=Math.max(20,(b.width-k.offsetWidth)/2),x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r,m=Math.max(1,Math.hypot(x,y));st.x=Math.abs(x/m)<.09?0:x/m;st.y=Math.abs(y/m)<.09?0:-y/m;k.style.transform='translate('+x/m*r+'px,'+y/m*r+'px)';};
 el.addEventListener('pointerdown',e=>{if(st.id!==null||pauseInput())return;e.preventDefault();st.id=e.pointerId;try{el.setPointerCapture(e.pointerId);}catch(_){}place(e);});
 el.addEventListener('pointermove',e=>{if(e.pointerId===st.id)place(e);});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(e.pointerId!==st.id)return;st.id=null;st.x=st.y=0;k.style.transform='';});
}
stick('interiorMoveStick','interiorMoveKnob',move);stick('interiorLookStick','interiorLookKnob',look);
window.addEventListener('keydown',e=>{if(!active||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(e.code==='Escape'){closeActions();return;}if(pauseInput())return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)interact();}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',resetInput);window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
$('interiorRun').onclick=()=>setRun(!run);$('interiorInteract').onclick=interact;$('interiorPrompt').onclick=interact;
$('interiorZoomIn').onclick=()=>setZoom(.82);$('interiorZoomOut').onclick=()=>setZoom(1.22);
$('interiorViewCam').onclick=()=>{first=!first;player.group.visible=!first;camera.fov=first?66:58;camera.updateProjectionMatrix();$('interiorViewCam').textContent=first?'3인칭':'1인칭';};
$('interiorMenu').onclick=()=>openActions(null);$('interiorCloseDeck').onclick=closeActions;
$('interiorBoard').onclick=()=>window.__ml?.showBoard();$('interior2D').onclick=()=>{manual2D=true;close();};
$('btnInteriorView').onclick=()=>{manual2D=false;open(window.__ml?.ui.building||'shop',{force:true});};
function openHome(){if(manual2D){window.__ml?.openMyHome();return;}window.__ml?.hideBoard();open('home',{force:true}).then(()=>{if(!active&&kind==='home')window.__ml?.openMyHome();});}
$('interiorNav').onchange=e=>{const v=e.target.value;if(v==='home')openHome();else window.__ml?.enterBuilding(v);};
window.addEventListener('seoul:enter-building',e=>{if(!window.__ml?.demo?.active)open(e.detail.id,{tab:e.detail.tab});});
window.addEventListener('seoul:leave-building',close);
window.__indoor3d={open,openHome,close,visible:()=>active,info:()=>({active,kind,position:pos.toArray(),station:selected?.key||null,spots:room?.spots.map(({key,title,x,z})=>({key,title,x,z})),npcCount:npcs.length,playerBones:player?Object.keys(player.bones).length:0,mode:first?'first':'third',zoom:dist})};
if(window.__ml?.state&&!window.__ml.boardOpen&&!game.classList.contains('hidden'))open(window.__ml.ui.building);
