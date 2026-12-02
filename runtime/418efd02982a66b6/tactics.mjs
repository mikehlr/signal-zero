import {rule} from './rules.mjs';
export const APPROACHES=['close','orbit','strafe','anchor','feint','shield','lumber','circle','statue','roll','reader','sneak','bait','burst','hop'];
export const SIGNATURES=['ring','fan','dash','drop','lanes','leap','bomb'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function validateTactic(t){const errors=[];if(t.signature!==undefined&&!SIGNATURES.includes(t.signature))errors.push('Invalid enemy signature');if(t.approach!==undefined&&!APPROACHES.includes(t.approach))errors.push('Invalid enemy approach');for(const [k,min,max]of [['radius',15,200],['active',.15,2],['projectileSpeed',40,400],['mass',.5,5],['hover',0,50]])if(t[k]!==undefined&&(!Number.isFinite(t[k])||t[k]<min||t[k]>max))errors.push('Invalid enemy tactic '+k);return errors;}
// This supplements the legacy close/charge/ranged behavior with committed, readable signatures.
export function tacticalStep(s,e,h,dt,{hurtHero,rules,event,effect}){
 const d=e.def;if(!d.signature&&!d.approach)return false;const form=d.signature||(d.behavior==='ranged'?'fan':d.behavior==='charger'?'dash':'ring'),approach=d.approach||'close',dx=h.x-e.x,dy=h.y-e.y,range=d.range,radius=d.radius||55,active=d.active||.45,rest=d.cooldown*rules.rest;
 if(e.phase!=='attack')e.z+=(Math.max(-100*dt,Math.min(100*dt,(d.hover||0)-e.z)));
 if(e.phase==='tell'){
  if(e.age<d.tell*rules.tell)return true;e.phase='attack';e.age=0;e.contact=false;e.released=false;event(s,'enemy-attack',{enemy:e.id,signature:form});
  return true;
 }
 if(e.phase==='attack'){
  if(e.age>=.12&&!e.released){e.released=true;
  if(form==='fan'||form==='lanes')for(const lane of form==='fan'?[-.22,0,.22]:[0]){const angle=Math.atan2(e.aimY-e.y,e.aimX-e.x)+lane,v=d.projectileSpeed||210;s.shots.push({x:e.x,y:e.y,z:form==='lanes'?5:30,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,damage:d.damage,owner:e.id,age:0})}
  if(form==='drop'||form==='bomb'){s.hazards||=[];s.hazards.push({kind:form,x:form==='bomb'?e.x:e.aimX,y:form==='bomb'?e.y:e.aimY,z:form==='bomb'?30:180,vz:form==='bomb'?rule(s.config,'bomb.lift'):0,vx:form==='bomb'?e.face*rule(s.config,'bomb.speed'):0,age:0,fuse:form==='bomb'?rule(s.config,'bomb.fuse'):1.1,radius:form==='bomb'?rule(s.config,'bomb.radius'):radius,damage:form==='bomb'?rule(s.config,'bomb.damage'):d.damage,owner:e.id,deflected:false})}
  }

  const previousX=e.x;
  if(form==='dash'){const speed=(d.projectileSpeed||300)*rules.speed*(approach==='roll'?1+Math.min(.6,e.age*1.5):1);e.x=clamp(e.x+e.face*speed*dt,s.camera+30,s.camera+930);e.stride+=speed*dt;}
  if(form==='leap'){const duration=active,t=clamp(e.age/duration,0,1);e.x=e.startX+(e.aimX-e.startX)*t;e.y=e.startY+(e.aimY-e.startY)*t;e.z=Math.sin(t*Math.PI)*90;}
   const hitTime=form==='leap'?active*.8:.12;
  if(!e.contact&&e.age>=hitTime&&['dash','ring','leap'].includes(form)){
   const targets=(s.party||[h]).filter(hero=>{
    const hitX=form==='dash'?clamp(hero.x,Math.min(previousX,e.x),Math.max(previousX,e.x)):e.x;
    return hero.lives>0&&hero.z<(form==='ring'?30:45)&&Math.hypot(hero.x-hitX,(hero.y-e.y)*1.8)<(form==='dash'?42:radius);
   });
   for(const hero of targets)hurtHero(s,d.damage,form,e.face,hero);
   // A dash only spends its contact when it actually reaches someone.
   if(form!=='dash'||targets.length){e.contact=true;effect(s,'heavy',e.x,e.y-10);}
  }
  if(e.age>=active){e.phase='recover';e.recoveryFrom='attack';e.age=0;e.cooldown=rest;e.z=d.hover||0;}return true;
 }
 if(e.phase==='recover'){if(e.age>rules.recovery){e.phase='approach';e.feinted=false;}return true;}
 if(e.phase==='enter'||e.phase==='hurt'||e.phase==='ko')return false;
 if(approach==='statue'&&!e.awakened){if(Math.hypot(dx,dy*1.5)>180)return true;e.awakened=true;}if(approach==='shield')d.guard=true;if(approach==='lumber')d.mass=Math.max(2,d.mass||1);
 const preferred=['ring','dash'].includes(form)?Math.min(form==='ring'?radius*.7:75,range*.65):range*.8,speed=d.speed*rules.approach*(approach==='lumber'?Math.min(.85,.55+(rules.pressure-1)*.55):approach==='burst'?(Math.floor(s.clock*2)%3===0?1.8:.65):approach==='roll'?1+Math.min(.6,e.age):1);let vx=Math.abs(dx)>preferred?Math.sign(dx)*speed:0;
 if(['anchor','orbit','reader'].includes(approach)&&Math.abs(dx)<preferred-25&&(e.retreatTravel||0)<50){vx=-Math.sign(dx)*speed*.7;e.retreatTravel=(e.retreatTravel||0)+Math.abs(vx*dt)}
 if(['feint','bait'].includes(approach)&&!e.feinted&&Math.abs(dx)<110&&h.attack>0){e.feinted=true;e.feintUntil=s.clock+.28;}
 if(s.clock<(e.feintUntil||0))vx=-Math.sign(dx)*speed;if(approach==='sneak')vx=Math.abs(h.x-h.face*70-e.x)>15?Math.sign(h.x-h.face*70-e.x)*speed:0;if(approach==='circle'||approach==='orbit'){const orbitX=h.x+Math.cos(s.clock*(approach==='circle'?1.8:1.1)+e.id)*(approach==='circle'?65:95);vx=Math.sign(orbitX-e.x)*Math.min(speed,Math.abs(orbitX-e.x)/dt);}if(approach==='hop'){e.hopBlend=Math.min(1,(e.hopBlend||0)+dt*4);e.z=(d.hover||0)+Math.abs(Math.sin(s.clock*5+e.id))*32*e.hopBlend;}
 const lane=h.y+(approach==='reader'&&h.attack>0?(h.y<s.floor+100?42:-42):['strafe','circle','orbit','sneak'].includes(approach)?Math.sin(s.clock*1.7+e.id)*(approach==='sneak'?32:24):0),old=e.x,oldY=e.y;e.x=clamp(e.x+vx*dt,s.camera+40,s.camera+920);e.y=clamp(e.y+Math.sign(lane-e.y)*Math.min(Math.abs(lane-e.y),speed*.55*dt),s.floor+25,500);e.moving=Math.hypot(e.x-old,e.y-oldY)>.01;e.stride+=Math.hypot(e.x-old,e.y-oldY);e.face=dx<0?-1:1;
 const budget=rule(s.config,'enemy.attackBudgetEnabled')?rules.attackBudget:Infinity,attacking=s.enemies.filter(a=>a!==e&&a.hp>0&&['tell','attack'].includes(a.phase)).length;
 const inRange=form==='ring'?Math.hypot(h.x-e.x,(h.y-e.y)*1.8)<radius:Math.abs(h.x-e.x)<range+20&&Math.abs(h.y-e.y)<35;
 if(e.cooldown<=0&&inRange&&attacking<budget&&(approach!=='hop'||e.z<4)){e.phase='tell';e.age=0;e.aimX=h.x;e.aimY=h.y;e.startX=e.x;e.startY=e.y;e.face=dx<0?-1:1;e.retreatTravel=0;event(s,'enemy-tell',{enemy:e.id,signature:form});}return true;
}
export function updateHazards(s,dt,{hurtHero,hurtEnemy,effect,event}){
 for(const q of s.hazards||[]){q.age+=dt;if(q.kind==='bomb'){q.x+=q.vx*dt;q.vx*=Math.exp(-dt*1.2);q.z=Math.max(0,q.z+q.vz*dt);q.vz-=520*dt;if(q.z===0)q.vx*=Math.exp(-dt*5);}else q.z=Math.max(0,180*(1-q.age/q.fuse));
  if(q.age<q.fuse)continue;q.done=true;effect(s,'explosion',q.x,q.y-10);event(s,'explosion',{x:q.x,y:q.y});
  if(q.deflected){for(const e of s.enemies)if(e.hp>0&&Math.hypot(e.x-q.x,(e.y-q.y)*1.6)<q.radius)hurtEnemy(s,e,q.damage*2,e.x<q.x?-1:1,'special',2);}else for(const h of s.party||[s.hero])if(h.lives&&h.z<45&&Math.hypot(h.x-q.x,(h.y-q.y)*1.6)<q.radius)hurtHero(s,q.damage,q.kind,q.x<h.x?1:-1,h);
 }
 s.hazards=(s.hazards||[]).filter(q=>!q.done);
}
