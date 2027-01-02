import {gait,optics,pinchFactor} from './journey-motion.js?v=journey90';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {SCENES,socialState,relation,applySocial} from './social-logic.js?v=life80';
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
function releaseActor(a){if(!a)return;scene?.remove(a.group);if(a.tag){a.tag.material.dispose();a.tagMap.dispose();}a.parts.forEach(o=>{o.material.dispose();o.skeleton.dispose();if(o.userData.wardrobeOwned)o.geometry.dispose();});}
function pose(a,step,walking,running,t,dt=.016){
 const k=1-Math.exp(-dt*14);a.motion=(a.motion||0)+((walking?1:0)-(a.motion||0))*k;
 const target=gait(step,a.motion,running,t);a.rotCache??={};
 for(const [name,values] of Object.entries(target.rot)){const b=a.bones[name];if(!b)continue;const q=a.rotCache[name]??=[0,0,0];for(let i=0;i<3;i++)q[i]+=(values[i]-q[i])*k;b.rotation.set(...q);}
 const p=a.bones.pelvis;p.position.y+=(a.baseY+target.bob-p.position.y)*k;
}

/* Live NPC encounters */
let talking=null,selectedNPC=null,pendingNPC=null,warningUntil=0,security=null,attackAt=0,taskNotice='',lastSocialHud=0;
const now=()=>performance.now()/1000;
function socialCommit(id,action){const s=state();if(!window.__ml?.state)return {ok:false,result:''};const r=applySocial(s,id,action,kind);if(r.ok){window.__ml.save();window.__ml.updateHUD({instant:true});}if(r.result)setNote(r.result);return r;}
function actorLabel(actor,title){
 const cv=document.createElement('canvas');cv.width=512;cv.height=100;const c=cv.getContext('2d');c.fillStyle='#152334e8';c.fillRect(0,0,512,100);c.strokeStyle='#d6e9f69a';c.lineWidth=3;c.strokeRect(2,2,508,96);c.font='bold 42px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(title,256,50,480);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:true,depthWrite:false}));sprite.position.set(0,2.13,0);sprite.scale.set(1.8,.35,1);actor.group.add(sprite);actor.tag=sprite;actor.tagMap=map;
}
function faceActor(a,x,z){if(!a)return;let p=a.group.position;const dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)>.06)a.group.rotation.y=Math.atan2(dx,dz);}
function freePoint(points){for(const [x,z] of points){if(canMove(room,x,z,.45)&&Math.hypot(x-pos.x,z-pos.z)>1.4&&!npcs.some(a=>Math.hypot(x-a.group.position.x,z-a.group.position.z)<1.1))return {x,z};}return null;}
function addSocialActors(){
 const ctx=SCENES[kind];for(const [i,a] of npcs.entries()){a.social={id:kind+':staff:'+i,name:PLACES[kind].staff||'안내 직원',role:'staff',job:'직원'};actorLabel(a,a.social.name);}
 if(kind==='home')return;
 const p=freePoint([[-3,7.0],[3,7.0],[-4,6],[4,6],[-2,4],[2,4],[-5,8],[5,8]]);if(!p)return;
 const a=cloneActor('jimin',1,false);a.group.position.set(p.x,0,p.z);a.group.rotation.y=.2;a.social={id:kind+':visitor',name:ctx.visitor,role:'visitor',job:ctx.role};a.patrol=true;a.nextWalk=now()+7;a.route=[];a.walkPhase=0;scene.add(a.group);npcs.push(a);actorLabel(a,a.social.name);
}
function nearestNPC(max=2.35){let best=null,d=max;for(const a of npcs){const p=a.group.position,n=Math.hypot(p.x-pos.x,p.z-pos.z);if(n<d&&a.social){d=n;best=a;}}return best;}
function nearestStaff(spot){let best=null,d=Infinity;for(const a of npcs){if(a.social?.role!=='staff')continue;const p=a.group.position,n=Math.hypot(p.x-(spot?.x??pos.x),p.z-(spot?.z??pos.z));if(n<d){d=n;best=a;}}return best;}
function playAct(a,name,duration=.9){if(a){a.act={name,start:now(),end:now()+duration};}}
function animateAct(a,t){
 const act=a.act;if(!act||t>=act.end){a.act=null;return;}
 const k=clamp((t-act.start)/(act.end-act.start),0,1),b=a.bones,s=Math.sin(Math.PI*k);
 if(act.name==='wave'){b.shR.rotation.set(-1.0*s,0,-.55*s);b.elR.rotation.x=-1.8*s;b.handR.rotation.z=.35*Math.sin(k*22)*s;}
 if(act.name==='talk'){b.shL.rotation.x=-.42*s;b.elL.rotation.x=-.75*s;b.head.rotation.x=.08*Math.sin(k*16);}
 if(act.name==='strike'){const hit=Math.sin(Math.PI*Math.min(1,k*1.4));b.shR.rotation.set(-1.65*hit,0,-.05);b.elR.rotation.x=-.55*(1-hit);b.chest.rotation.y=-.32*hit;b.spine.rotation.x=.10*hit;}
 if(act.name==='recoil'){b.chest.rotation.x=-.30*s;b.head.rotation.x=-.32*s;b.shL.rotation.x=-.48*s;b.shR.rotation.x=-.48*s;b.elL.rotation.x=-1.0*s;b.elR.rotation.x=-1.0*s;}
 if(act.name==='bow'){b.spine.rotation.x=.24*s;b.head.rotation.x=.16*s;}
}
function hideConversation(){talking=null;$('socialPanel').hidden=true;game.classList.remove('social-talking');}
function showConversation(a,spot,line,choices){
 talking={a,spot};resetInput();game.classList.add('social-talking');$('socialPanel').hidden=false;
 $('socialSpeaker').textContent=a?.social?.name||PLACES[kind].staff||'내 집';
 $('socialRelation').textContent=a?.social?'관계 '+relation(state(),a.social.id):'';
 $('socialLine').textContent=line;const row=$('socialChoices');row.replaceChildren();
 for(const [label,fn] of choices){const btn=document.createElement('button');btn.type='button';btn.textContent=label;btn.onclick=()=>{if(active&&talking)fn();};row.append(btn);}
 if(a){const p=a.group.position;faceActor(player,p.x,p.z);faceActor(a,pos.x,pos.z);playAct(a,'talk',1.0);if(!first){yaw=player.group.rotation.y+Math.PI+.65;pitch=.32;}}
}
function closeOption(){return ['대화 끝내기',hideConversation];}
function staffConversation(a,spot){
 if(kind==='home'){openActions(spot);return;}
 if(!a){openActions(spot);return;}
 const ctx=SCENES[kind],id=a.social.id;let choices=[];
 if(socialState(state()).task?.place===kind)choices.push(['부탁 전달하기',()=>{const r=socialCommit(id,'complete');showConversation(a,spot,r.ok?'알겠습니다. 제가 안내해 드릴게요. 부탁을 해결했어요!':r.result,[closeOption(),['상담 계속하기',()=>staffConversation(a,spot)]]);}]);
 choices.push(['상담하기',()=>showConversation(a,spot,ctx.question,ctx.answer.map((v,i)=>[v,()=>{socialCommit(id,i===2&&kind==='company'?'rude':'good');showConversation(a,spot,ctx.response[i],[['상세 메뉴 열기',()=>{hideConversation();openActions(spot);}],closeOption()]);}]))],['인사하기',()=>{socialCommit(id,'greet');playAct(player,'bow');showConversation(a,spot,'반갑습니다. 편하게 말씀하세요.',[['상담하기',()=>staffConversation(a,spot)],closeOption()]);}],closeOption());
 if(now()<warningUntil)showConversation(a,spot,'다른 손님에게 위협적인 행동은 하지 말아 주세요. 먼저 사과해 주세요.',[['사과하기',()=>{socialCommit(id,'apology');warningUntil=0;playAct(player,'bow');staffConversation(a,spot);}],closeOption()]);else showConversation(a,spot,ctx.staff,choices);
}
function visitorConversation(a){
 if(!a)return;const ctx=SCENES[kind],id=a.social.id;
 if(a.social.role==='security'){showConversation(a,null,'소란이 발생했습니다. 다른 사람에게 피해를 주지 마세요.',[['사과하고 진정하기',()=>{socialCommit(id,'apology');warningUntil=0;playAct(player,'bow');hideConversation();setNote('경비 경고가 해제되었습니다.');}],['밖으로 나가기',()=>{hideConversation();window.__ml.showBoard();}],closeOption()]);return;}
 if(relation(state(),id)<-10){showConversation(a,null,'가까이 오지 마세요. 아까 행동은 불쾌했어요.',[['사과하기',()=>{socialCommit(id,'apology');playAct(player,'bow');showConversation(a,null,'다음부터 조심해 주세요.',[closeOption()]);}],closeOption()]);return;}
 showConversation(a,null,ctx.small,[['인사하고 이야기하기',()=>{socialCommit(id,'greet');playAct(player,'wave');showConversation(a,null,ctx.favor,[['도와줄게요',()=>{const r=socialCommit(id,'accept');showConversation(a,null,r.ok?'감사해요! 상담 직원에게 전달해 주세요.':r.result,[closeOption()]);}],['다음에 도와드릴게요',()=>showConversation(a,null,'괜찮아요. 좋은 하루 보내세요!',[closeOption()])]]);}],['도움이 필요한가요?',()=>showConversation(a,null,ctx.favor,[['부탁 수락',()=>{const r=socialCommit(id,'accept');showConversation(a,null,r.result,[closeOption()]);}],closeOption()])],closeOption()]);
}
function stationTalk(spot){if(!spot)return;hideConversation();staffConversation(nearestStaff(spot),spot);}
function npcTalk(a){if(!a)return;if(a.social.role==='staff'){const p=a.group.position;let spot=room.spots.reduce((b,c)=>!b||Math.hypot(c.x-p.x,c.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?c:b,null);staffConversation(a,spot);}else visitorConversation(a);}
function routeNPC(a){const p=a.group.position;if(Math.hypot(p.x-pos.x,p.z-pos.z)<2.35){npcTalk(a);return;}const options=[];for(let i=0;i<12;i++){const angle=i*Math.PI/6;let x=p.x+Math.cos(angle)*1.5,z=p.z+Math.sin(angle)*1.5;if(canMove(room,x,z))options.push({x,z,d:Math.hypot(x-pos.x,z-pos.z)});}options.sort((x,y)=>x.d-y.d);for(const q of options){const way=findPath(room,pos.x,pos.z,q.x,q.z);if(way.length){pendingNPC=a;pendingSpot=null;path=way;const v=path.shift();walkTarget=new T.Vector3(v.x,0,v.z);a.nextWalk=now()+12;return;}}setNote('상대에게 다가갈 수 있는 길을 찾아보세요.');}
function spawnSecurity(){
 if(security||!room||kind==='home')return;
 const p=freePoint([[0,9],[3,8],[-3,8],[4,5],[-4,5],[0,5]]);if(!p)return;
 security=cloneActor('gihong',3,true);security.group.position.set(p.x,0,p.z);security.social={id:kind+':security',name:'경비 요원',role:'security',job:'보안'};scene.add(security.group);npcs.push(security);actorLabel(security,'경비 요원');security.patrol=true;security.route=[];security.nextWalk=now();security.walkPhase=0;
}
function strike(){
 if(!active||pauseInput()||journey||now()-attackAt<1.0)return;
 attackAt=now();resetInput();const a=nearestNPC(1.65);if(a){const p=a.group.position;faceActor(player,p.x,p.z);}playAct(player,'strike',.55);
 if(!a){setNote('허공에 주먹을 휘둘렀습니다.');return;}
 const epoch0=epoch;setTimeout(()=>{if(!active||epoch!==epoch0||!npcs.includes(a))return;const p=a.group.position;if(Math.hypot(p.x-pos.x,p.z-pos.z)>1.85)return;const repeated=now()<warningUntil;faceActor(a,pos.x,pos.z);playAct(a,'recoil',.8);socialCommit(a.social.id,'hit');warningUntil=now()+20;
 if(a.patrol){const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz)||1;const q={x:p.x+dx/d*1.2,z:p.z+dz/d*1.2};a.route=findPath(room,p.x,p.z,q.x,q.z);a.nextWalk=now()+8;}
 spawnSecurity();setNote(repeated?'경비가 다시 경고합니다. 평판 하락!':'상대가 물러났습니다. 경비 출동 · 평판 -12');if(repeated&&security)setTimeout(()=>{if(active&&epoch===epoch0&&security&&now()<warningUntil){hideConversation();window.__ml.showBoard();window.__ml.toast('소란으로 건물에서 퇴장했습니다.','');}},1400);},220);
}
function wave(){if(!active||pauseInput()||journey)return;playAct(player,'wave',1.2);const a=nearestNPC(3);if(a){const p=a.group.position;faceActor(player,p.x,p.z);faceActor(a,pos.x,pos.z);playAct(a,'wave',1.2);socialCommit(a.social.id,'greet');}}
function patrolNPC(a,dt,t){
 if(!a.patrol||talking?.a===a||pendingNPC===a||t<attackAt+.4)return false;
 const p=a.group.position;if(a===security){if(now()>=warningUntil)return false;if(Math.hypot(p.x-pos.x,p.z-pos.z)<2.1){faceActor(a,pos.x,pos.z);return false;}if(t>=a.nextWalk){const q=freePoint([[pos.x+1.8,pos.z],[pos.x-1.8,pos.z],[pos.x,pos.z+1.8],[pos.x,pos.z-1.8]]);a.route=q?findPath(room,p.x,p.z,q.x,q.z):[];a.nextWalk=t+2;}}
 else if(!a.route?.length&&t>=a.nextWalk){const q=freePoint([[p.x+2,p.z],[p.x-2,p.z],[p.x,p.z-2],[p.x,p.z+2]].sort(()=>Math.random()-.5));a.route=q?findPath(room,p.x,p.z,q.x,q.z):[];a.nextWalk=t+7+Math.random()*5;}
 const target=a.route?.[0];if(!target)return false;const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);if(d<.27){a.route.shift();return false;}faceActor(a,target.x,target.z);const speed=1.0,step=Math.min(d,dt*speed),nx=p.x+dx/d*step,nz=p.z+dz/d*step;if(canMove(room,nx,nz)&&Math.hypot(nx-pos.x,nz-pos.z)>.65){p.x=nx;p.z=nz;a.walkPhase+=step*2*Math.PI/1.55;return true;}a.route=[];return false;
}
function socialTick(dt,t){
 for(const a of npcs){const walking=patrolNPC(a,dt,t);pose(a,a.walkPhase||0,walking,false,t,dt);animateAct(a,t);if(a.tag)a.tag.visible=Math.hypot(a.group.position.x-pos.x,a.group.position.z-pos.z)<9;}
 animateAct(player,t);selectedNPC=nearestNPC(2.35);
 if(pendingNPC&&Math.hypot(pendingNPC.group.position.x-pos.x,pendingNPC.group.position.z-pos.z)<2.0){const a=pendingNPC;pendingNPC=null;walkTarget=null;path=[];npcTalk(a);}
 if(t-lastSocialHud>.25){lastSocialHud=t;const s=socialState(state());$('socialRep').textContent='평판 '+s.rep+(now()<warningUntil?' · 경비 경고':'');$('socialTask').hidden=!s.task;$('socialTask').textContent=s.task?(s.task.place===kind?'부탁: 상담 직원에게 전달':'부탁: '+(PLACES[s.task.place]?.name||'다른 장소')+' 방문'):'';}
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
function cleanRoom(){hideConversation();journey=null;hideTravel();selectedNPC=pendingNPC=security=null;warningUntil=0;attackAt=0;for(const a of npcs)releaseActor(a);npcs=[];releaseActor(player);player=null;if(room){scene?.remove(room.root);room.dispose();room=null;}}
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
 kind=place;try{sessionStorage.setItem('seoul-last-place',kind);}catch(_){}panel.hidden=false;game.classList.add('indoor-world');game.classList.remove('indoor-deck-open');$('interiorLoading').hidden=false;$('interiorPlace').textContent=PLACES[kind].name;$('interiorNav').value=kind;$('interiorExit').href='./seoul-3d.html?v=journey90&return='+encodeURIComponent(kind==='home'?'realty':kind);$('interiorInteract').disabled=true;setNote('3D 공간을 불러오는 중…');
 document.body.dataset.interior3d='loading';if(!texturesStarted){texturesStarted=true;faceTextures();}
 try{template=await Promise.race([loadModel(),new Promise((_,reject)=>setTimeout(()=>reject(Error('model timeout')),15000))]);}catch(e){if(token===epoch)fail('3D 캐릭터를 불러오지 못해 2D 화면으로 전환했어요.');return;}
 if(token!==epoch||game.classList.contains('board-mode')||game.classList.contains('hidden'))return;
 try{
  room=buildRoom(kind,{...state(),housingRank:window.__ml?.DATA.HOUSING[state().housing]?.level??state().housing});scene.add(room.root);scene.background=new T.Color(kind==='park'?0xb4d4e8:0xe1ddd5);scene.fog=new T.Fog(scene.background,26,70);
  lastChar=state().charId||'miki';lastClothes=state().clothing||0;player=cloneActor(lastChar,lastClothes);scene.add(player.group);player.group.position.copy(pos);
  for(const [i,p] of room.npcPoints.entries()){const a=cloneActor(i%2?'gihong':'sujin',3,true);a.group.position.set(p.x,0,p.z);a.group.rotation.y=p.yaw;scene.add(a.group);npcs.push(a);}
  pos.set(0,0,8.7);player.group.position.copy(pos);player.group.rotation.y=Math.PI;yaw=0;pitch=.37;phase=0;first=false;camera.fov=optics(dist).fov;camera.updateProjectionMatrix();$('interiorZoomLevel').textContent=Math.round(4.4/dist*100)+'%';$('interiorViewCam').textContent='1인칭';player.group.visible=true;resetInput();selected=null;lastLook=null;addSocialActors();
  $('interiorLoading').hidden=true;active=true;document.body.dataset.interior3d='active';resize();updateCamera(.016,true);renderer.render(scene,camera);last=performance.now();frame=requestAnimationFrame(tick);setNote('L 이동 · A 대화 · X 때리기 · Y 인사');
  if(opts.tab){const sp=room.spots.find(s=>s.key===opts.tab);if(sp){routeTo(sp.x,sp.z,sp);}}
 }catch(e){console.error(e);fail('3D 실내를 준비하지 못해 기존 화면으로 전환했어요.');}
}
function pauseInput(){return journey?.phase==='fade'||!!talking||game.classList.contains('indoor-deck-open')||!!document.querySelector('.overlay:not(.hidden)')||!active;}
function resetInput(){keys.clear();move.x=move.y=look.x=look.y=0;move.id=look.id=null;walkTarget=pendingSpot=pendingNPC=null;path=[];pointerMap.clear();multi=false;pinch=0;touchPinch=0;touchZoomActive=false;run=false;$('interiorRun').classList.remove('on');for(const id of ['interiorMoveKnob','interiorLookKnob'])$(id).style.transform='';}
function setRun(v){run=v;$('interiorRun').classList.toggle('on',v);$('interiorRun').setAttribute('aria-pressed',String(v));}
function setZoom(k){if(!active||!camera)return;if(first){camera.fov=clamp(camera.fov*k,33,82);}else{const o=optics(dist*k);dist=o.distance;camera.fov=o.fov;}camera.updateProjectionMatrix();$('interiorZoomLevel').textContent=Math.round((first?66/camera.fov:4.4/dist)*100)+'%';}
function closeActions(){game.classList.remove('indoor-deck-open');resetInput();}
function openActions(spot){
 if(!active)return;hideConversation();
 resetInput();
 if(kind==='home'){window.__ml?.openMyHome();return;}
 if(spot?.key)window.__ml?.selectInteriorTab(spot.key);
 $('interiorDialogue').textContent=$('dlgText')?.textContent||PLACES[kind].staff+' 상담을 시작합니다.';
 game.classList.add('indoor-deck-open');$('cardGrid').scrollTop=0;
}
function interact(){if(!active||pauseInput()||journey)return;const sp=selected||nearestSpot(room,pos.x,pos.z),a=nearestNPC(2.35);if(a&&a.social.role!=='staff')npcTalk(a);else if(sp)stationTalk(sp);else if(a)npcTalk(a);else setNote('NPC 또는 상담 창구에 가까이 이동하세요.');}
function walkable(x,z){if(!canMove(room,x,z))return false;return !npcs.some(a=>{const p=a.group.position,d=Math.hypot(x-p.x,z-p.z),before=Math.hypot(pos.x-p.x,pos.z-p.z);return d<.60&&d<before-.001;});}
function step(dt,t){
 if(!room||!player)return;
 const paused=pauseInput();let x=0,z=0;
 if(!paused){
  if(look.id!==null){yaw-=look.x*dt*2.2;pitch=clamp(pitch+look.y*dt*1.5,.08,.91);}
  let ix=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+move.x;
  let iy=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+move.y;
  if(Math.hypot(ix,iy)>.09){if(journey)cancelTravel();walkTarget=pendingSpot=pendingNPC=null;path=[];const norm=Math.max(1,Math.hypot(ix,iy));ix/=norm;iy/=norm;x=Math.cos(yaw)*ix-Math.sin(yaw)*iy;z=-Math.sin(yaw)*ix-Math.cos(yaw)*iy;}
  else if(walkTarget){let dx=walkTarget.x-pos.x,dz=walkTarget.z-pos.z,d=Math.hypot(dx,dz);if(d<.4||(pendingSpot&&Math.hypot(pendingSpot.x-pos.x,pendingSpot.z-pos.z)<1.4)){if(pendingSpot&&Math.hypot(pendingSpot.x-pos.x,pendingSpot.z-pos.z)<1.4){const p=pendingSpot;walkTarget=pendingSpot=null;path=[];stationTalk(p);}else if(path.length){const p=path.shift();walkTarget=new T.Vector3(p.x,0,p.z);}else{const p=pendingSpot;walkTarget=pendingSpot=null;if(p&&Math.hypot(p.x-pos.x,p.z-pos.z)<2.7)stationTalk(p);}}else{x=dx/d;z=dz/d;}}
 }
 const sprint=!!walkTarget||run||keys.has('ShiftLeft')||keys.has('ShiftRight'),speed=sprint?3.9:1.75;let walking=false,moved=0;
 if(!paused&&(Math.abs(x)+Math.abs(z)>.002)){
  const dx=x*speed*dt,dz=z*speed*dt;const beforeX=pos.x,beforeZ=pos.z;
  if(walkable(pos.x+dx,pos.z+dz)){pos.x+=dx;pos.z+=dz;}
  else {if(walkable(pos.x+dx,pos.z))pos.x+=dx;if(walkable(pos.x,pos.z+dz))pos.z+=dz;}
  moved=Math.hypot(pos.x-beforeX,pos.z-beforeZ);walking=moved>.00001;if(!walking&&walkTarget){walkTarget=pendingSpot=pendingNPC=null;path=[];}
  if(walking){const target=Math.atan2(x,z),d=Math.atan2(Math.sin(target-player.group.rotation.y),Math.cos(target-player.group.rotation.y));player.group.rotation.y+=d*Math.min(1,dt*11);}
 }
 if(walking)phase+=moved*2*Math.PI/(sprint?2.65:1.55);player.group.position.copy(pos);pose(player,phase,walking,sprint,t,dt);if(walking&&walkTarget){const desired=player.group.rotation.y+Math.PI;const da=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));if(look.id===null&&pointerMap.size===0)yaw+=da*Math.min(1,dt*3);}
 advanceJourney(t);
 socialTick(dt,t);
 selected=nearestSpot(room,pos.x,pos.z);for(const s of room.spots){const on=s===selected;s.ring.material.opacity=on?1:.65;s.ring.scale.setScalar(on?1+.08*Math.sin(t*5):1);s.disk.material.opacity=on?.26:.10;s.billboard.visible=Math.hypot(s.x-pos.x,s.z-pos.z)<9.0;}
 const target=selectedNPC?.social?.role!=='staff'&&selectedNPC?selectedNPC.social.name:(selected?.title||selectedNPC?.social?.name);$('interiorInteract').disabled=!target;$('interiorInteract').title=target||'NPC 또는 창구에 접근';$('interiorPrompt').hidden=!target||!!talking;$('interiorPrompt').textContent=target?target+' · A 대화':'';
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
function routeTo(x,z,spot=null){const p=findPath(room,pos.x,pos.z,x,z);if(!p.length){setNote('이 경로는 가구에 막혀 있어요. 다른 방향으로 이동하세요.');return false;}pendingNPC=null;pendingSpot=spot;path=p;const a=path.shift();walkTarget=new T.Vector3(a.x,0,a.z);return true;}
let journey=null,travelProbe=null,travelTimer=0;
const places=Object.keys(PLACES);
function hideTravel(){clearTimeout(travelTimer);const e=$('interiorTravel');if(e){e.hidden=true;e.classList.remove('fade');}}
function cancelTravel(){journey=null;hideTravel();walkTarget=pendingSpot=pendingNPC=null;path=[];$('interiorNav').value=kind;setNote('자동 이동 취소');}
function travelURL(dest,source,tab){const q=new URLSearchParams({v:'journey90'});if(source)q.set('return',source==='home'?'realty':source);if(dest!=='street')q.set('destination',dest);if(tab)q.set('tab',tab);return './seoul-3d.html?'+q;}
function arriveOutside(dest,source,tab){window.__ml?.save();location.href=travelURL(dest,source,tab);}
function beginJourney(dest,tab=null){
 if(!active||(!places.includes(dest)&&dest!=='street'))return false;if(dest===kind)return true;
 hideConversation();closeActions();journey={dest,source:kind,tab,started:now(),phase:'exit'};
 $('interiorNav').value=kind;$('interiorTravelLabel').textContent=(PLACES[dest]?.name||'서울 거리')+' · 출구로 이동 중';$('interiorTravel').hidden=false;
 setNote('출구를 향해 달리는 중 · 직접 이동하면 취소');routeTo(0,9.0,null);return true;
}
function advanceJourney(t){if(!journey||journey.phase!=='exit')return;if(Math.hypot(pos.x,pos.z-9)<.85||t-journey.started>6){journey.phase='fade';walkTarget=null;path=[];$('interiorTravelLabel').textContent='서울 거리로 나가는 중…';$('interiorTravel').classList.add('fade');const j=journey;travelTimer=setTimeout(()=>{if(journey===j)arriveOutside(j.dest,j.source,j.tab);},380);}}
function travelFromBoard(dest){if(manual2D||!places.includes(dest)||window.__ml?.demo?.active)return false;if(travelProbe===null){try{const x=document.createElement('canvas'),gl=x.getContext('webgl2')||x.getContext('webgl');travelProbe=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();}catch(_){travelProbe=false;}}if(!travelProbe)return false;let source=null;try{source=sessionStorage.getItem('seoul-last-place');}catch(_){}if(!places.includes(source))source=null;arriveOutside(dest,source,null);return true;}

function groundAt(e){const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);return ray.ray.intersectPlane(plane,hit);}
function pointerSpan(){const [a,b]=Array.from(pointerMap.values());return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;}
let touchPinch=0,touchZoomActive=false;
function stopGestureSticks(){move.x=move.y=look.x=look.y=0;move.id=look.id=null;for(const id of ['interiorMoveKnob','interiorLookKnob'])$(id).style.transform='';}
function pointDistance(t){return t.length>=2?Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY):0;}
panel.addEventListener('touchstart',e=>{if(!active||e.touches.length<2)return;touchZoomActive=true;multi=true;touchPinch=pointDistance(e.touches);stopGestureSticks();e.preventDefault();},{capture:true,passive:false});
panel.addEventListener('touchmove',e=>{if(!active||e.touches.length<2)return;let d=pointDistance(e.touches);if(!touchZoomActive){touchZoomActive=true;multi=true;touchPinch=d;stopGestureSticks();}else if(d>8&&touchPinch>8){setZoom(pinchFactor(touchPinch,d));touchPinch=d;}e.preventDefault();},{capture:true,passive:false});
for(const ev of ['touchend','touchcancel'])panel.addEventListener(ev,e=>{if(touchZoomActive){multi=true;e.preventDefault();if(e.touches.length===0){touchZoomActive=false;touchPinch=0;pointerMap.clear();lastLook=null;}}},{capture:true,passive:false});
panel.addEventListener('pointerdown',e=>{if(!active)return;const onCanvas=e.target===canvas;if(!onCanvas&&!(e.pointerType==='touch'&&pointerMap.size))return;if(!onCanvas&&pointerMap.size===0)return;e.preventDefault();pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size===1){multi=false;drag=0;lastLook={x:e.clientX,y:e.clientY};}else{multi=true;pinch=pointerSpan();stopGestureSticks();}try{canvas.setPointerCapture(e.pointerId);}catch(_){}},{capture:true,passive:false});
panel.addEventListener('pointermove',e=>{if(!pointerMap.has(e.pointerId))return;pointerMap.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointerMap.size>=2){const d=pointerSpan();if(!touchZoomActive&&d>8&&pinch>8)setZoom(pinchFactor(pinch,d));pinch=d;return;}if(multi||touchZoomActive||!lastLook)return;const dx=e.clientX-lastLook.x,dy=e.clientY-lastLook.y;drag+=Math.hypot(dx,dy);lastLook={x:e.clientX,y:e.clientY};yaw-=dx*.005;pitch=clamp(pitch+dy*.0038,.08,.91);},{capture:true,passive:false});
function release(e){if(!pointerMap.has(e.pointerId))return;
 if(e.type==='pointerup'&&!multi&&!touchZoomActive&&!pauseInput()&&drag<8&&groundAt(e)){if(journey)cancelTravel();
  const npcHit=ray.intersectObjects(npcs.filter(a=>a.tag?.visible).map(a=>a.tag),false)[0];const picked=(npcHit&&npcs.find(a=>a.tag===npcHit.object))||npcs.find(a=>Math.hypot(a.group.position.x-hit.x,a.group.position.z-hit.z)<.65);if(picked){routeNPC(picked);pointerMap.delete(e.pointerId);return;}
  const spriteHit=ray.intersectObjects(room.spots.filter(s=>s.billboard.visible).map(s=>s.billboard),false)[0];const spot=(spriteHit&&room.spots.find(s=>s.billboard===spriteHit.object))||nearestSpot(room,hit.x,hit.z,1.20);
  if(spot){if(Math.hypot(spot.x-pos.x,spot.z-pos.z)<2.7)stationTalk(spot);else{routeTo(spot.x,spot.z,spot);}}
  else if(canMove(room,hit.x,hit.z)){routeTo(hit.x,hit.z);}
 }
 pointerMap.delete(e.pointerId);pinch=pointerSpan();if(!pointerMap.size){multi=false;lastLook=null;}
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(ev,release,true);
canvas.addEventListener('wheel',e=>{if(active){e.preventDefault();setZoom(Math.exp(clamp(e.deltaY,-180,180)*.002));}},{passive:false});
function stick(id,knobId,st){const el=$(id),k=$(knobId);
 const place=e=>{const b=el.getBoundingClientRect(),r=Math.max(20,(b.width-k.offsetWidth)/2),x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r,m=Math.max(1,Math.hypot(x,y));st.x=Math.abs(x/m)<.09?0:x/m;st.y=Math.abs(y/m)<.09?0:-y/m;k.style.transform='translate('+x/m*r+'px,'+y/m*r+'px)';};
 el.addEventListener('pointerdown',e=>{if(st.id!==null||pauseInput()||multi||touchZoomActive)return;e.preventDefault();st.id=e.pointerId;try{el.setPointerCapture(e.pointerId);}catch(_){}place(e);});
 el.addEventListener('pointermove',e=>{if(e.pointerId===st.id)place(e);});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>{if(e.pointerId!==st.id)return;st.id=null;st.x=st.y=0;k.style.transform='';});
}
stick('interiorMoveStick','interiorMoveKnob',move);stick('interiorLookStick','interiorLookKnob',look);
window.addEventListener('keydown',e=>{if(!active||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(e.code==='Escape'){if(journey)cancelTravel();hideConversation();closeActions();return;}if(pauseInput())return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE','KeyF','KeyQ','Space'].includes(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat){if(e.code==='KeyE')interact();if(e.code==='KeyF')strike();if(e.code==='KeyQ')wave();}}});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',resetInput);window.addEventListener('resize',resize);if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
$('interiorRun').onclick=()=>setRun(!run);$('interiorInteract').onclick=interact;$('interiorPrompt').onclick=interact;
$('interiorZoomIn').onclick=()=>setZoom(.82);$('interiorZoomOut').onclick=()=>setZoom(1.22);
$('interiorViewCam').onclick=()=>{if(!active)return;first=!first;player.group.visible=!first;camera.fov=first?66:optics(dist).fov;camera.updateProjectionMatrix();$('interiorViewCam').textContent=first?'3인칭':'1인칭';};
$('interiorHit').onclick=strike;$('interiorWave').onclick=wave;$('socialClose').onclick=hideConversation;
$('interiorMenu').onclick=()=>{if(!active)return;const sp=selected||room.spots[0];if(!sp)return;if(Math.hypot(sp.x-pos.x,sp.z-pos.z)<2.7)stationTalk(sp);else routeTo(sp.x,sp.z,sp);};$('interiorCloseDeck').onclick=closeActions;
$('interiorBoard').onclick=()=>window.__ml?.showBoard();$('interior2D').onclick=()=>{manual2D=true;close();};
$('btnInteriorView').onclick=()=>{manual2D=false;open(window.__ml?.ui.building||'shop',{force:true});};
function openHome(opts={}){if(active&&!opts.direct)return beginJourney('home');if(!opts.direct&&window.__ml?.boardOpen&&travelFromBoard('home'))return;if(manual2D){window.__ml?.openMyHome();return;}window.__ml?.hideBoard();open('home',{force:true}).then(()=>{if(!active&&kind==='home')window.__ml?.openMyHome();});}
$('interiorNav').onchange=e=>beginJourney(e.target.value);$('interiorExit').onclick=e=>{if(active){e.preventDefault();beginJourney('street');}};$('interiorTravelCancel').onclick=cancelTravel;
window.addEventListener('seoul:enter-building',e=>{if(!window.__ml?.demo?.active)open(e.detail.id,{tab:e.detail.tab});});
window.addEventListener('seoul:leave-building',close);
window.__indoor3d={open,openHome,travelFromBoard,close,visible:()=>active,info:()=>({active,kind,position:pos.toArray(),station:selected?.key||null,spots:room?.spots.map(({key,title,x,z})=>({key,title,x,z})),npcCount:npcs.length,npcs:npcs.map(a=>({name:a.social?.name,role:a.social?.role,position:a.group.position.toArray()})),conversation:talking?.a?.social?.name||null,reputation:window.__ml?.state?socialState(state()).rep:50,playerBones:player?Object.keys(player.bones).length:0,mode:first?'first':'third',zoom:dist,fov:camera?.fov,journey:journey?.dest||null})};
if(window.__ml?.state&&!window.__ml.boardOpen&&!game.classList.contains('hidden'))open(window.__ml.ui.building);
