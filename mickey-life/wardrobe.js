/* Seoul Rush original wardrobe. Shared by street and interiors.
   Geometry refinement keeps the existing rig and skin weights. */
const cache=new Map(), baseGeom=new WeakMap();
export const LOOKS=[
 {name:'트레이닝복', top:'#8d9599', trim:'#687276', pants:'#364149', shoe:'#e7e6df', shirt:'#b8bdbb', type:'sweat'},
 {name:'데일리룩',top:'#e2d6bb',trim:'#b7a78e',pants:'#38546e',shoe:'#eeeae1',shirt:'#e2d6bb',type:'knit'},
 {name:'스트릿룩',top:'#4d6454',trim:'#2b4037',pants:'#31373b',shoe:'#e9e5d9',shirt:'#efebe4',type:'bomber'},
 {name:'비즈니스 정장',top:'#34465d',trim:'#23354a',pants:'#34465d',shoe:'#302923',shirt:'#f2f0e9',type:'suit'},
 {name:'테일러드 수트',top:'#41413f',trim:'#242827',pants:'#41413f',shoe:'#231e1c',shirt:'#eeeae4',type:'tailored'}
];
const sat=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const hash=n=>{let v=Math.sin(n*127.1+91.7)*43758.5453;return v-Math.floor(v);};
function colors(id,level){
 const o={...LOOKS[level]}; if(id==='sujin'){if(level===1){o.top='#c9b5ad';o.trim='#99867c';o.pants='#383e4b';}if(level===2){o.top='#6c4951';o.trim='#492d37';}if(level===3){o.top=o.pants='#3d3d4a';}}
 if(id==='jimin'){if(level===1){o.top='#d8d9c9';o.trim='#a3ad99';}if(level===2){o.top='#527181';o.trim='#355363';}}
 if(id==='gihong'&&level===2){o.top='#645771';o.trim='#41394b';}return o;
}
function canvas(T,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function shade(hex,n){const v=parseInt(hex.slice(1),16);return 'rgb('+[v>>16,(v>>8)&255,v&255].map(x=>sat(Math.round(x*n),0,255)).join(',')+')';}
function stroke(c,pts,col,w=1){c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke();}
function fill(c,pts,col){c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle=col;c.fill();}
function weave(c,w,h,denim=false){for(let i=0;i<9500;i++){let x=hash(i*5)*w,y=hash(i*5+1)*h;c.fillStyle=hash(i*5+2)>.49?'rgba(255,255,255,.045)':'rgba(0,0,0,.055)';c.fillRect(x,y,denim?2.4:1,1);}if(denim){for(let i=-h;i<w;i+=5)stroke(c,[[i,0],[i+h,h]],'#ffffff08',1);}}
function maps(T,id,level){
 const key=id+'-'+level;if(cache.has(key))return cache.get(key);const o=colors(id,level),formal=level>=3;
 const jacket=canvas(T,1024,512,(c,w,h)=>{
  c.fillStyle=o.top;c.fillRect(0,0,w,h);
  // Torso and sleeves use independent atlas halves. Front midline is u=.25.
  for(let p=0;p<2;p++){c.save();c.translate(p*512,0);const g=c.createLinearGradient(0,0,512,0);g.addColorStop(0,shade(o.top,.82));g.addColorStop(.25,o.top);g.addColorStop(.5,shade(o.top,.88));g.addColorStop(.75,shade(o.top,.94));g.addColorStop(1,shade(o.top,.82));c.fillStyle=g;c.fillRect(0,0,512,512);
   for(let k=0;k<20;k++){const x=hash(k+29)*512,y=80+hash(k+59)*350;stroke(c,[[x,y],[x+8,y+5],[x+24,y+6]],'#0000000d',2);stroke(c,[[x,y-2],[x+9,y+2],[x+24,y+3]],'#ffffff0c',2);}
   if(!p){
    const X=128;
    if(formal){
     // Open white dress shirt, folded notched lapels, real double seam and buttons.
     fill(c,[[X-34,0],[X+34,0],[X+28,75],[X,239],[X-28,75]],o.shirt);
     fill(c,[[X-12,12],[X+12,12],[X+7,31],[X-7,31]],level===4?'#a49880':'#31465e');
     fill(c,[[X-6,31],[X+6,31],[X+10,154],[X,174],[X-10,154]],level===4?'#a49880':'#31465e');
     for(const s of [-1,1]){
      fill(c,[[X+s*32,0],[X+s*69,60],[X+s*48,92],[X+s*62,111],[X+s*8,244]],shade(o.top,1.19));
      stroke(c,[[X+s*32,0],[X+s*69,60],[X+s*48,92],[X+s*62,111],[X+s*8,244]],shade(o.top,.65),2);
      stroke(c,[[X+s*48,323],[X+s*92,318]],shade(o.top,.64),5);
      stroke(c,[[X+s*48,320],[X+s*92,315]],shade(o.top,1.12),2);
     }
     stroke(c,[[X,236],[X+1,494]],shade(o.top,.65),3);
     for(const y of (level===4?[258,316,374]:[266,335])){c.fillStyle='#1f2527';c.beginPath();c.arc(X+7,y,4,0,Math.PI*2);c.fill();c.fillStyle='#a8acaa';c.fillRect(X+5,y-1,3,1);}
     stroke(c,[[187,136],[215,132]],shade(o.top,.72),4);
     if(level===4)fill(c,[[191,131],[197,117],[203,127],[211,120],[215,131]],'#dad5c7');
    }else if(level===2){
     fill(c,[[X-23,0],[X+23,0],[X+17,87],[X+10,423],[X-10,423],[X-17,87]],o.shirt);
     for(const s of [-1,1]){stroke(c,[[X+s*25,4],[X+s*19,80],[X+s*12,424]],o.trim,7);stroke(c,[[X+s*51,310],[X+s*84,354]],o.trim,9);stroke(c,[[X+s*51,306],[X+s*84,350]],shade(o.top,1.2),2);}
     for(let y=60;y<425;y+=7){c.fillStyle='#c7bda3';c.fillRect(X-14,y,3,2);c.fillRect(X+11,y,3,2);}
    }else{
     // Crew neck rather than tall, closed coat.
     c.beginPath();c.ellipse(X,3,34,38,0,0,Math.PI*2);c.fillStyle=o.trim;c.fill();
     c.beginPath();c.ellipse(X,0,24,25,0,0,Math.PI*2);c.fillStyle=o.shirt;c.fill();
     if(level===0){stroke(c,[[38,103],[65,90]],'#cfd4d5',4);stroke(c,[[191,90],[218,103]],'#cfd4d5',4);}
     if(level===1){stroke(c,[[187,142],[209,142],[207,170],[188,170],[187,142]],shade(o.top,.76),2);}
    }
    if(!formal){c.fillStyle=o.trim;c.fillRect(0,479,512,33);for(let i=0;i<512;i+=5)stroke(c,[[i,482],[i,511]],'#00000021',1);}
    stroke(c,[[384,75],[384,478]],shade(o.top,.89),1);
   }else{if(!formal){c.fillStyle=o.trim;c.fillRect(0,476,512,36);for(let i=0;i<512;i+=5)stroke(c,[[i,478],[i,511]],'#00000021',1);}else{c.fillStyle=o.shirt;c.fillRect(0,504,512,8);}
    stroke(c,[[256,55],[256,479]],shade(o.top,.72),2);if(formal){for(let y=450;y<480;y+=10){c.fillStyle='#23282b';c.beginPath();c.arc(270,y,3,0,Math.PI*2);c.fill();}}
   }
   weave(c,512,512);c.restore();
  }
 });
 const pants=canvas(T,512,512,(c,w,h)=>{c.fillStyle=o.pants;c.fillRect(0,0,w,h);const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,shade(o.pants,.75));g.addColorStop(.25,shade(o.pants,1.16));g.addColorStop(.5,shade(o.pants,.79));g.addColorStop(.75,o.pants);g.addColorStop(1,shade(o.pants,.75));c.fillStyle=g;c.fillRect(0,0,w,h);for(const x of [3,256,508])stroke(c,[[x,0],[x,512]],shade(o.pants,.64),2);if(formal)stroke(c,[[128,3],[128,512]],'#ffffff1b',2);else{for(let i=0;i<15;i++){const x=hash(i+5)*512,y=hash(i+17)*512;stroke(c,[[x,y],[x+35,y+4],[x+55,y]],'#00000021',2);}if(level===0){c.fillStyle=shade(o.pants,.76);c.fillRect(0,484,512,28);}}weave(c,w,h,level===1);});
 const bump=canvas(T,128,128,(c,w,h)=>{c.fillStyle='#808080';c.fillRect(0,0,w,h);for(let i=0;i<128;i+=3){stroke(c,[[i,0],[i,128]],'#8e8e8e',1);stroke(c,[[0,i],[128,i]],'#727272',1);}});bump.colorSpace=T.NoColorSpace;bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.repeat.set(2,2);
 const data={o,jacket,pants,bump};cache.set(key,data);return data;
}
function refine(node,level,type){
 if(!baseGeom.has(node))baseGeom.set(node,node.geometry);
 const base=baseGeom.get(node),g=base.clone(),p=g.attributes.position,u=g.attributes.uv,j=g.attributes.skinIndex,w=g.attributes.skinWeight;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=u.getY(i),a=u.getX(i);
  const side=Math.sign(x)||1;let best=0;for(let k=1;k<4;k++)if(w.array[i*4+k]>w.array[i*4+best])best=k;let bone=j.array[i*4+best];
  if(type==='jacket'){
   const sleeve=[5,6,8,9].includes(bone);
   if(sleeve){
    const center=side*.178,r=x-center;const taper=level>=3?.86:.88;
    x=center+r*taper;z*=.90;
    // Remove rounded shoulder-cap bump, preserving the shoulder pivot and wrist.
    if(y>1.47){const t=sat((y-1.47)/.115);y-=.035*t*t;x-=side*.012*t;}
    const elbow=Math.exp(-Math.pow((y-1.27)/.075,2));z+=.0035*Math.sin(a*31+y*70)*elbow;
    u.setX(i,.505+a*.49);
   }else{
    const hem=level>=3?.925:level===2?.946:.950;
    if(y<1.22)y=mix(hem,1.22,sat((y-.865)/(.355)));
    const shoulder=Math.exp(-Math.pow((y-1.49)/.13,2));x*=1-.070*shoulder;
    // Relax exaggerated hourglass and broad shoulders. Cloth fold displacement is small.
    x*=1+(level===1?.035:.018)*Math.exp(-Math.pow((y-1.10)/.10,2));
    z*=.90;const lower=sat((1.10-y)/.14);z*=1+.10*lower;x*=1+.025*lower;
    const wave=Math.sin(a*Math.PI*8+y*47)*Math.sin(y*28)*.0027;
    const normalAngle=a*Math.PI*2;x+=Math.cos(normalAngle)*wave;z+=Math.sin(normalAngle)*wave;
    u.setX(i,.005+a*.49);
   }
  }else if(type==='pants'){
   if(p.count===1568&&i<1248){
    const legSide=i<624?-1:1,center=legSide*.092,rad=x-center,t=sat((.83-y)/.68);
    x=center+rad*(level===0?1+.09*t:level===1?1+.13*t:level===2?1+.18*t:1+.06*t);
    z+=.0025*Math.sin(y*65+a*20)*Math.exp(-Math.pow((y-.51)/.17,2));
    // Merge leg tubes into one continuous waistband rather than stacking a separate pelvic tube.
    if(y>.77){
      const alpha=sat((y-.77)/.17),blend=alpha*alpha*(3-2*alpha),ang=a*Math.PI*2;
      const tx=legSide*.157*Math.max(0,legSide*Math.cos(ang));
      x=mix(x,tx,blend);z=mix(z,.010+.092*Math.sin(ang),blend);
      const pelvis=blend*.98;j.setXYZW(i,legSide>0?11:14,0,0,0);w.setXYZW(i,1-pelvis,pelvis,0,0);
      y+=.043*blend;
    }
   }
  }
  p.setXYZ(i,x,y,z);
 }
 if(type==='pants'&&p.count===1568){const ix=Array.from(g.index.array),tri=[];for(let k=0;k<ix.length;k+=3)if(ix[k]<1248&&ix[k+1]<1248&&ix[k+2]<1248)tri.push(ix[k],ix[k+1],ix[k+2]);g.setIndex(tri);j.needsUpdate=w.needsUpdate=true;}
 g.computeVertexNormals();p.needsUpdate=true;u.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 if(node.geometry!==base)node.geometry.dispose();node.geometry=g;node.userData.wardrobeOwned=true;
}
export function applyWardrobe(T,node,id,level){
 level=sat(Math.round(Number(level)||0),0,4);const type=node.material.name;if(!['jacket','pants','shirt','shoe','sole'].includes(type))return;
 const {o,jacket,pants,bump}=maps(T,id,level),m=node.material;
 if(type==='jacket'||type==='pants'){
  refine(node,level,type);m.color.set(0xffffff);m.map=type==='jacket'?jacket:pants;m.bumpMap=bump;m.bumpScale=.0008;m.roughness=.87;m.roughnessMap=null;m.metalness=0;
 }else if(type==='shirt'){m.color.set(o.shirt);m.roughness=.91;}
 else if(type==='shoe'){m.color.set(o.shoe);m.roughness=level>=3?.49:.83;}
 else if(type==='sole'){m.color.set(level>=3?'#2a2623':'#c8c5bb');m.roughness=.9;}
 m.needsUpdate=true;
}
