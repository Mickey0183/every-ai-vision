/* Seoul Rush: original animation, pinch optics and short travel chapter. */
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2;
export function pinchFactor(previous,next){return previous>8&&next>8?clamp(previous/next,.65,1.55):1;}
export function optics(distance){const d=clamp(distance,1.35,9);return {distance:d,fov:clamp(58*Math.pow(d/4.4,.33),36,76)};}
export function gait(phase,amount,run,t){
 const p=((phase/TAU)%1+1)%1,k=clamp(amount,0,1),stance=run?.43:.63,A=(run?.80:.43)*k;
 const leg=(q)=>{q=(q+1)%1;if(q<stance){const u=q/stance;return {hip:-A*Math.cos(u*Math.PI),knee:(.08+.16*Math.sin(u*Math.PI))*k,foot:(-.10+.23*u)*k};}const u=(q-stance)/(1-stance);return {hip:A*Math.cos(u*Math.PI),knee:(.12+(run?1.24:.80)*Math.sin(Math.PI*u))*k,foot:(.17*Math.sin(Math.PI*u)-.10)*k};};
 const l=leg(p),r=leg(p+.5),s=Math.sin(phase),co=Math.cos(phase),breath=Math.sin(t*1.7);
 const rot={pelvis:[0,.065*k*s,.025*k*co],spine:[(run?.105:.025)*k+.009*breath,0,-.014*k*co],chest:[(run?.075:.015)*k,-.105*k*s,.012*k*co],neck:[-.035*k,0,0],head:[-.05*k,.025*k*s+.020*(1-k)*Math.sin(t*.9),.009*breath],hipL:[l.hip,0,.012*k],hipR:[r.hip,0,-.012*k],kneeL:[l.knee,0,0],kneeR:[r.knee,0,0],footL:[l.foot,0,0],footR:[r.foot,0,0],shL:[-l.hip*(run?.74:.72)+.015,0,.070+.018*k],shR:[-r.hip*(run?.74:.72)+.015,0,-.070-.018*k],elL:[-.16-(run?.90:.15)*k-.10*k*Math.max(0,-l.hip),0,0],elR:[-.16-(run?.90:.15)*k-.10*k*Math.max(0,-r.hip),0,0],handL:[.025*k*s,0,0],handR:[-.025*k*s,0,0]};
 return {rot,bob:(Math.cos(phase*2)*-(run?.035:.018)+.006)*k+.003*(1-k)*breath};
}
export function chooseWaypoint(x,z,tx,tz,canMove){
 const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.8)return null;const angle=Math.atan2(dx,dz);let best=null,score=-Infinity;
 for(const delta of [0,.28,-.28,.55,-.55,.85,-.85,1.15,-1.15,1.57,-1.57,2.1,-2.1,Math.PI]){
  const a=angle+delta;for(const len of [Math.min(8,d),Math.min(5,d),Math.min(2.8,d)]){if(len<.8)continue;let good=true;for(let v=.35;v<len+.1;v+=.35){let s=Math.min(v,len);if(!canMove(x+Math.sin(a)*s,z+Math.cos(a)*s)){good=false;break;}}const xx=x+Math.sin(a)*len,zz=z+Math.cos(a)*len;if(!good||!canMove(xx,zz))continue;const n=d-Math.hypot(tx-xx,tz-zz),v=n*2+len*.25-Math.abs(delta)*.6;if(v>score){score=v;best={x:xx,z:zz};}}
 }return best;
}
