import {rule} from './rules.mjs';
import {createCombat} from './combat.mjs';
import {MINIGAMES,MINIGAME_KINDS,activeStrike,gustForce} from './minigame-library.mjs';
export const CHALLENGES=MINIGAME_KINDS;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Strikes resolve in their active frames, not at button-down during wind-up.
export function challengeAttack(){}
function sound(r,key){(r.sounds||=[]).push(key);}
function bump(r,m,h,amount,hurt){const hp=h.hp;hurt(r,h,amount*m.damageScale);if(h.hp<hp){m.misses++;m.points=Math.max(0,m.points-1);}}
function spawn(m,l,difficulty,warning=.9){const n=m.serial++,dir=n%4===3?1:-1,lane=l.scene.floor+45+n%3*38,edge=m.camera+(dir===1?-140:1100),base={x:edge,y:lane,z:0,dir,age:0,warning,hit:[],done:false};
 if(m.kind==='forest'){const log=m.serial%3!==0;m.objects.push({...base,kind:log?'log':'fly',z:log?0:20,vx:dir*(log?260:180),warning:warning*.85/.9});}
 if(m.kind==='ruins')m.objects.push({...base,kind:'rock',x:m.camera+120+(m.serial*166)%680,z:440,vy:0,broken:false});
 if(m.kind==='scooters')m.objects.push({...base,kind:'rider',rider:true,resolved:false,vx:dir*({easy:240,normal:300,hard:364}[difficulty]||300)});
 if(m.kind==='wind'){const side=Math.sin(m.age*.8)>0?1:-1;m.objects.push({...base,kind:'lantern',x:m.camera+(side===1?-60:1020),dir:side,vx:side*160,z:20,warning:0});}
}
function startWaterBattle(r,m,l){const types=structuredClone(r.config.combat.types.filter(e=>!e.isBoss).slice(0,3)).map(e=>({...e,hp:24}));if(!types.length)return;const b=createCombat({...r.config.combat,types,waves:[],difficulty:r.difficulty},r.party.find(h=>h.lives),l.scene.floor);Object.assign(b,{hero:r.party.find(h=>h.lives),party:r.party,camera:m.camera,lockCamera:true,challenge:true,phase:'fight',wave:0,pending:[]});r.battle=b;}
function finish(r,m,l,{notice,localized},skip=false){const ok=!skip&&m.points>=m.target,reward=ok?Math.min(m.reward||20,Math.floor(m.points*.6)):0;r.coins+=reward;
 if(m.kind==='water')for(const [i,h]of r.party.entries()){if(h.weapon?.temporary||!h.weapon)h.weapon=m.gear[i];delete h.waterTank;delete h.waterCooldown;h.charge=0;}
 if(r.battle?.challenge)r.battle=null;r.projectiles=[];r.strikes=[];r.miniDone.push(l.id);(r.challengeResults||=[]).push({level:l.id,kind:m.kind,mechanicsVersion:1,points:m.points,target:m.target,success:ok,misses:m.misses,reward});r.cameraMotion={x:m.camera,velocity:0};r.mini=null;notice(r,ok?'reward':'failed',localized(ok?'ΔΟΚΙΜΑΣΙΑ ΟΛΟΚΛΗΡΩΘΗΚΕ':'Η ΔΟΚΙΜΑΣΙΑ ΧΑΘΗΚΕ',ok?'CHALLENGE CLEAR':'CHALLENGE FAILED',ok?'ВИПРОБУВАННЯ ПРОЙДЕНО':'ВИПРОБУВАННЯ ПРОГРАНО'));
}
export function updateChallenge(r,dt,inputs,services){const {hurt,notice,localized}=services,l=r.config.campaign.levels[r.level],authored=l.minigame;
 if(!authored||!MINIGAMES[authored.kind]||r.miniDone.includes(l.id)||r.battle&&!r.battle.challenge)return false;
 if(!r.mini&&Math.max(...r.party.map(h=>h.x))<authored.x)return false;
 if(!r.mini&&!(r.taughtChallenges||[]).includes(l.id)){r.phase='briefing';r.dialog={name:authored.name||MINIGAMES[authored.kind].title,line:authored.briefing||MINIGAMES[authored.kind].guide};return true;}
 if(!r.mini){const mode=r.difficulty;r.mini={...authored,mechanicsVersion:1,duration:authored.useDifficulty===false?authored.duration:rule(r.config,'challenge.'+mode+'Duration'),target:Math.ceil((authored.target||MINIGAMES[authored.kind].target)*rule(r.config,'challenge.'+mode+'Target')),damageScale:rule(r.config,'challenge.'+mode+'Damage'),age:0,spawn:1.2,serial:0,phase:1,points:0,hits:0,misses:0,objects:[],gear:r.party.map(h=>h.weapon?structuredClone(h.weapon):null),camera:r.camera,exposure:r.party.map(()=>0),waves:0,nextWave:2,equipped:false};if(authored.kind==='water')r.mini.objects.push({kind:'cart',x:r.camera-180,y:l.scene.floor+35,z:0,age:0,warning:0});notice(r,'mini',authored.name||MINIGAMES[authored.kind].title);}
 const m=r.mini;m.age+=dt;m.spawn-=dt;m.phase=Math.min(3,1+Math.floor(m.age/(m.duration/3)));r.camera=m.camera;r.cameraMotion={x:m.camera,velocity:0};const living=r.party.filter(h=>h.lives&&h.hp>0);
 for(const h of living)h.x=clamp(h.x,m.camera+26,m.camera+934);
 if(m.kind==='water'){
  const cart=m.objects.find(q=>q.kind==='cart');cart.x=m.age>=m.duration?cart.x-dt*360:Math.min(m.camera+160,cart.x+dt*360);
  if(m.age>1.15&&!m.equipped){m.gear=r.party.map(h=>h.weapon?structuredClone(h.weapon):null);m.equipped=true;for(const h of living){h.weapon={type:'water',id:'challenge-water',durability:99999,temporary:true};h.waterTank=8;h.waterCooldown=0;}startWaterBattle(r,m,l);}
  if(m.equipped)for(const h of living){if(!h.weapon)h.weapon={type:'water',id:'challenge-water',durability:99999,temporary:true};h.waterTank=Math.min(8,(h.waterTank??8)+dt*2);h.waterCooldown=Math.max(0,(h.waterCooldown||0)-dt);}
  const b=r.battle;for(const event of b?.events||[])if(event.type==='hero-hit'&&event.damage>0&&!event.miniCounted){event.miniCounted=true;m.misses++;m.points=Math.max(0,m.points-1);}if(b?.challenge&&m.age>=m.nextWave&&m.age<m.duration-6){const active=b.enemies.filter(e=>e.hp>0).length;if(active<3){const count=Math.min(6-active,2+m.phase+(living.length>1?1:0));for(let n=0;n<count;n++)b.pending.push({typeId:b.config.types[(n+m.waves)%b.config.types.length].id,side:(n+m.waves)%2?'left':'right',at:b.clock+.55+n*.9,index:++b.serial,entrance:'side'});m.waves++;m.nextWave=m.age+6.5;}else m.nextWave=m.age+1;}
 }else if(m.spawn<=0&&m.age<m.duration-1){spawn(m,l,r.difficulty,rule(r.config,'challenge.warning'));m.spawn=(m.kind==='scooters'?(r.difficulty==='easy'?1.85:1.55):1.4)*(1-(m.phase-1)*.08);}
 if(m.kind==='wind'){m.windForce=gustForce(m.age);for(const [i,h]of r.party.entries()){if(!h.hp)continue;const guard=h.blocking||h.actionKind==='special'&&h.attack>0;h.x=clamp(h.x+m.windForce*dt*(guard?.12:h.z>20?1.3:1),m.camera+26,m.camera+934);m.exposure[i]=Math.max(0,(m.exposure[i]||0)+dt*(m.age>5&&Math.abs(m.windForce)>60&&!guard&&!h.inv?1:-1.8));if(m.exposure[i]>=rule(r.config,'challenge.windExposure')){bump(r,m,h,9,hurt);m.exposure[i]=0;}}}
 for(const q of m.objects){if(q.kind==='cart')continue;q.age+=dt;const was=q.warning>0;q.warning=Math.max(0,q.warning-dt);if(q.warning>0)continue;if(was)q.age=0;
  if(q.kind==='rock'){if(q.broken){if(living.some(h=>Math.hypot(h.x-q.x,(h.y-q.y)*1.3)<52)){q.done=true;m.points++;sound(r,'pickup');}}else{q.vy+=660*dt;q.z=Math.max(0,q.z-q.vy*dt);for(const h of living)if(q.z<130&&activeStrike(h)&&Math.abs(h.x-q.x)<102&&Math.abs(h.y-q.y)<36){q.broken=true;q.z=16;q.vy=0;m.points+=2;for(let n=0;n<8;n++)r.debris.push({x:q.x,y:q.y,z:25,vx:(n-3.5)*35,vz:100+n%3*30,material:'glass',age:0});sound(r,'break');break;}if(!q.broken&&!q.z){let safe=true;for(const h of living)if(Math.abs(h.x-q.x)<52&&Math.abs(h.y-q.y)<28&&h.z<50){bump(r,m,h,m.damage,hurt);safe=false;}if(safe)m.points++;q.done=true;}}if(q.age>3.6)q.done=true;continue;}
  q.x+=q.vx*dt;if(q.ejected){const e=q.ejected;e.age+=dt;e.x+=e.vx*dt;e.z=Math.max(0,e.z+e.vz*dt);e.vz-=600*dt;}
  if(['fly','lantern'].includes(q.kind)){if(living.some(h=>Math.hypot(h.x-q.x,(h.y-q.y)*1.2)<50||activeStrike(h)&&Math.abs(h.x-q.x)<90&&Math.abs(h.y-q.y)<36)){q.done=true;m.points++;sound(r,'pickup');}}
  else for(const [i,h]of r.party.entries()){if(!h.hp||Math.abs(h.x-q.x)>(q.kind==='rider'?70:50)||Math.abs(h.y-q.y)>=28)continue;const shot=r.projectiles.find(p=>!p.hit&&Math.abs(p.x-q.x)<70&&Math.abs(p.y-q.y)<36);if(q.kind==='rider'&&q.rider&&(activeStrike(h)||shot)){q.rider=false;q.resolved=true;q.ejected={x:q.x,y:q.y,z:20,vx:-q.dir*100,vz:230,age:0};m.points+=2;if(shot)shot.hit=true;r.sceneEffects.push({kind:'impact',x:q.x,y:q.y,age:0});sound(r,'kick-hit');}else if((q.kind==='log'||q.rider)&&h.z<40&&!q.hit.includes(i)){q.hit.push(i);bump(r,m,h,m.damage,hurt);}}
  if(q.x<m.camera-190||q.x>m.camera+1150){if(q.kind==='rider'&&!q.resolved&&!q.hit.length||q.kind==='log'&&!q.hit.length)m.points++;q.done=true;}
 }
 m.objects=m.objects.filter(q=>!q.done);m.hits=m.points;
 if(m.age>=m.duration){if(m.kind==='water'){if(m.objects.find(q=>q.kind==='cart').x<m.camera-180)finish(r,m,l,services);}else if(!m.objects.length||m.age>=m.duration+9)finish(r,m,l,services);}
 return true;
}
