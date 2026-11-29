import {rule} from './rules.mjs';
export const CHALLENGES=['water','forest','ruins','wind','scooters'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),targetBase={water:20,forest:15,ruins:18,wind:10,scooters:15};
export function challengeAttack(r,h,spec){const m=r.mini;if(!m||!CHALLENGES.includes(m.kind))return;for(const q of m.objects){if(q.done||q.warning>0)continue;if(['rock','rider','drone'].includes(q.kind)&&Math.abs(q.x-h.x)<spec.range&&Math.abs(q.y-h.y)<spec.lane&&Math.abs(q.z-h.z)<80){q.done=true;m.points++;}}}
export function updateChallenge(r,dt,inputs,{hurt,notice,localized}){
 const l=r.config.campaign.levels[r.level],authored=l.minigame;if(!authored||!CHALLENGES.includes(authored.kind)||r.miniDone.includes(l.id)||r.battle)return false;
 if(!r.mini&&Math.max(...r.party.map(h=>h.x))<authored.x)return false;
 if(!r.mini&&authored.briefing&&!(r.taughtChallenges||[]).includes(l.id)){r.phase='briefing';r.dialog={name:authored.name||l.name,line:authored.briefing};return true;}
 if(!r.mini){const mode=r.difficulty,gear=r.party.map(h=>h.weapon?structuredClone(h.weapon):null);r.mini={...authored,duration:authored.useDifficulty===false?authored.duration:rule(r.config,'challenge.'+mode+'Duration'),target:Math.ceil((authored.target||targetBase[authored.kind])*rule(r.config,'challenge.'+mode+'Target')),damageScale:rule(r.config,'challenge.'+mode+'Damage'),age:0,spawn:1,phase:1,points:0,hits:0,misses:0,objects:[],gear,camera:r.camera,exposure:r.party.map(()=>0)};if(authored.kind==='water')for(const h of r.party)h.weapon={type:'water',id:'challenge-water',durability:9999,temporary:true};notice(r,'mini',authored.name||localized(...({water:['ΠΙΔΑΚΑΣ · Χτύπα τους στόχους','WATER JET · Hit the targets','ВОДОМЕТ · Влучай у цілі'],forest:['ΣΥΛΛΟΓΗ · Πήδα τα εμπόδια','COLLECT · Jump over obstacles','ЗБИРАЙ · Перестрибуй перешкоди'],ruins:['ΚΡΥΣΤΑΛΛΟΙ · Χτύπα και απόφυγε','CRYSTALS · Strike and dodge','КРИСТАЛИ · Бий та ухиляйся'],wind:['ΜΠΑΤΑΡΙΕΣ · Μάζεψε και προφυλάξου','BATTERIES · Gather and guard','БАТАРЕЇ · Збирай та захищайся'],scooters:['ΔΙΕΛΕΥΣΗ · Απόφυγε ή χτύπα','TRAFFIC · Dodge or strike','РУХ · Ухиляйся або бий']})[authored.kind]));}
 const m=r.mini;m.age+=dt;m.spawn-=dt;m.phase=1+Math.min(2,Math.floor(m.age/(m.duration/3)));r.camera=m.camera;
 for(const h of r.party)h.x=clamp(h.x,m.camera+26,m.camera+934);
 if(m.spawn<=0){m.serial=(m.serial||0)+1;m.spawn=Math.max(.65,1.55-m.phase*.2);const n=m.serial,lane=l.scene.floor+45+(n%3)*45,x=m.camera+80+(n*137)%800,kind=m.kind==='water'?'drone':m.kind==='forest'?(n%3?'log':'fly'):m.kind==='ruins'?'rock':m.kind==='wind'?'lantern':'rider';m.objects.push({kind,x:['rock','lantern'].includes(kind)?x:m.camera+1030,y:lane,z:kind==='rock'?180:kind==='fly'?20:0,vx:['drone','log','fly','rider'].includes(kind)?-(80+m.phase*30):0,age:0,warning:rule(r.config,'challenge.warning'),hit:[],done:false});}
 for(const q of m.objects){q.age+=dt;q.warning=Math.max(0,q.warning-dt);if(q.warning>0)continue;q.x+=q.vx*dt;if(q.kind==='rock')q.z=Math.max(0,q.z-125*dt);
  if(q.kind==='drone')for(const p of r.projectiles)if(!p.hit&&p.kind==='water'&&Math.abs(p.x-q.x)<35&&Math.abs(p.y-q.y)<32){p.hit=true;q.done=true;m.points++;}
  for(const [i,h]of r.party.entries()){if(!h.lives||q.hit.includes(i))continue;const near=Math.hypot(q.x-h.x,(q.y-h.y)*1.6)<38;if(!near)continue;
   if(['fly','lantern'].includes(q.kind)){q.done=true;m.points++;break}
   if(Math.abs(h.z-q.z)<30&&h.dodge<=0&&(!h.inv)&&!h.blocking){hurt(r,h,m.damage*m.damageScale);q.hit.push(i);m.misses++;if(q.kind==='rock')q.done=true;}
  }
  if(q.x<m.camera-40)q.done=true;
 }
 if(m.kind==='wind'&&Math.floor(m.age/4)%2===1)for(const [i,h]of r.party.entries()){if(!h.lives)continue;if(h.blocking||h.dodge)m.exposure[i]=0;else {m.exposure[i]+=dt;h.x=clamp(h.x-35*dt,m.camera+26,m.camera+934);if(m.exposure[i]>=rule(r.config,'challenge.windExposure')){hurt(r,h,m.damage*m.damageScale);m.exposure[i]=0;m.misses++;}}}
 m.objects=m.objects.filter(q=>!q.done);m.hits=m.points;
 if(m.age>=m.duration){const ok=m.points>=m.target;if(!ok)for(const h of r.party)if(h.lives)hurt(r,h,m.damage*m.damageScale);if(ok)r.coins+=m.reward||rule(r.config,'challenge.reward');if(m.kind==='water')r.party.forEach((h,i)=>h.weapon=m.gear[i]);r.miniDone.push(l.id);r.challengeResults||=[];r.challengeResults.push({level:l.id,kind:m.kind,points:m.points,target:m.target,success:ok,misses:m.misses});r.mini=null;notice(r,ok?'reward':'failed',localized(ok?'ΔΟΚΙΜΑΣΙΑ ΟΛΟΚΛΗΡΩΘΗΚΕ':'Η ΔΟΚΙΜΑΣΙΑ ΧΑΘΗΚΕ',ok?'CHALLENGE CLEAR':'CHALLENGE FAILED',ok?'ВИПРОБУВАННЯ ПРОЙДЕНО':'ВИПРОБУВАННЯ ПРОГРАНО'));}
 return true;
}
