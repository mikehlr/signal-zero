import {rule} from './rules.mjs';
export const ACTION_ATLAS={columns:4,rows:4,groundAnchor:.97,center:.5,punchFrames:[0,1,2,3],kickFrames:[4,5,6,7],airKickFrames:[8,9,10,11],specialFrames:[12,13,14,15]};
export const BASE_ATLAS={columns:4,rows:4,frames:8,idleFrame:12,runFrames:[8,9,10,11],blockFrame:13,hurtFrame:14,fallFrame:15,jumpFrame:9,groundAnchor:.97,center:.5,fps:10};
export function validateActions(r){
 if(!r||!Number.isInteger(r.columns)||!Number.isInteger(r.rows)||r.columns<1||r.columns>16||r.rows<1||r.rows>16||!Number.isFinite(r.groundAnchor)||r.groundAnchor<.1||r.groundAnchor>1||!Number.isFinite(r.center)||r.center<0||r.center>1)return false;
 return ['punchFrames','kickFrames','airKickFrames','specialFrames'].every(key=>Array.isArray(r[key])&&r[key].length>0&&r[key].length<=24&&r[key].every(n=>Number.isInteger(n)&&n>=0&&n<r.columns*r.rows));
}
export function moveSpec(kind,h,combat){
 const air=h.z>12||h.vz>0,group=kind==='special'?'special':air?'air':kind==='kick'?'kick':'punch',get=k=>rule(combat,group+'.'+k);
 if(kind==='special')return {kind,duration:get('duration'),windup:get('windup'),cooldown:get('cooldown'),range:rule(combat,h.specialType==='wave'?'special.waveRange':'special.radialRange'),lane:get('lane'),multiplier:get('damageMultiplier'),force:get('force')};
 return {kind:air?'airkick':kind==='kick'?'kick':'punch',duration:get('duration'),windup:get('windup'),cooldown:air?.4:kind==='kick'?Math.max(rule(combat,'kick.cooldown'),combat.cooldown*1.2):Math.max(.23,combat.cooldown*get('cooldownMultiplier')),range:combat.range+(group==='punch'?0:get('extraRange')),lane:get('lane'),multiplier:get('damageMultiplier'),force:group==='punch'?get('force'):rule(combat,'kick.force')};
}
export function heroPose(h,c){
 const active=h.attack>0,air=h.z>12,kind=h.dodge>0?'dodge':active?(h.actionKind||'punch'):h.landing>0?'land':h.down?'fall':h.stun?'hurt':air?'jump':h.moving?(h.running?'run':'walk'):h.blocking?'block':'idle',weapon=h.weapon||h.poseWeapon,heldMap={block:'heldIdle',land:'heldLand',punch:'heldPunch',kick:'heldPunch',airkick:'heldAir',jump:'heldJump',throw:'heldThrow',lift:'heldLift',idle:'heldIdle',walk:'heldWalk',run:'heldWalk'},transition=weapon&&h.poseAge<rule(c,'movement.heldTransition')&&['walk','run','idle'].includes(kind),heldKey=transition?(h.moving?'heldStart':'heldStop'):weapon?(heldMap[kind]||kind):kind,key=weapon?.type==='water'?(heldKey.replace(/^held/,'water')):weapon?.type==='load'?(air&&kind==='throw'?'loadAir':heldKey==='block'?'loadIdle':heldKey.replace(/^held/,'load')):heldKey,registered=c.animations?.[!weapon&&h.poseAge<rule(c,'movement.heldTransition')&&['idle','walk','run'].includes(kind)?(h.moving?'start':'stop'):key]||c.animations?.[key]||(['heldLand','loadLand'].includes(key)&&c.animations?.[key==='heldLand'?'heldJump':'loadJump']?{...c.animations[key==='heldLand'?'heldJump':'loadJump'],frames:c.animations[key==='heldLand'?'heldJump':'loadJump'].frames.slice(-1)}:null);if(registered?.url&&registered.frames?.length){const n=registered.frames.length,duration=transition?rule(c,'movement.heldTransition'):kind==='dodge'?(h.dodgeDuration||.25):kind==='land'?.14:(h.attackDuration||.3),progress=(transition||!weapon&&h.poseAge<rule(c,'movement.heldTransition')&&['idle','walk','run'].includes(kind))?h.poseAge/rule(c,'movement.heldTransition'):kind==='jump'?Math.min(.99,(h.jumpAge||0)/(h.jumpDuration||.82)):kind==='dodge'?1-h.dodge/duration:kind==='land'?1-h.landing/.14:active?1-h.attack/duration:0,frame=registered.frames[registered.times&&active?Math.min(n-1,registered.times.findIndex(t=>h.attackDuration-h.attack<t)<0?n-1:registered.times.findIndex(t=>h.attackDuration-h.attack<t)):!transition&&!(!weapon&&h.poseAge<rule(c,'movement.heldTransition'))&&(kind==='walk'||kind==='run')?Math.floor((h.gaitPhase??h.stride/(kind==='run'?rule(c,'movement.runStride'):rule(c,'movement.walkStride')))*n)%n:Math.min(n-1,Math.max(0,Math.floor(progress*n)))];return {url:registered.url,columns:registered.columns,rows:registered.rows,frame,anchor:registered.groundAnchor,center:registered.center,heightScale:registered.scale||1,authoredHeld:key.startsWith('held')||key.startsWith('load')||key.startsWith('water'),state:key,action:active};}

 if(active&&c.actionsUrl&&validateActions(c.actionRegistration)){
  const reg=c.actionRegistration,kind=h.actionKind||'punch',frames=reg[kind==='special'?'specialFrames':kind==='airkick'||air?'airKickFrames':kind==='kick'?'kickFrames':'punchFrames'];
  const duration=h.attackDuration||.3,progress=Math.max(0,Math.min(.999,(duration-h.attack)/duration));
  return {url:c.actionsUrl,frame:frames[Math.floor(progress*frames.length)],columns:reg.columns,rows:reg.rows,anchor:reg.groundAnchor,center:reg.center,action:true};
 }
 const useIdle=c.idleUrl&&!h.down&&!h.stun&&(!air||active)&&((active&&c.attackSource==='idle')||!active&&!h.moving&&h.transition<=0);
 const columns=useIdle?c.idleColumns:c.columns,rows=useIdle?c.idleRows:c.rows;
 let frame=h.moving||h.transition>0?Math.floor(h.stride/(rule(c,'movement.walkStride')/c.frames*10/(c.fps||10)))%c.frames:c.idleFrame||0;
 if(h.moving&&h.running&&c.runFrames?.length)frame=c.runFrames[Math.floor(h.stride/(rule(c,'movement.runStride')/c.runFrames.length))%c.runFrames.length];
 if(active){const frames=air&&c.airAttackFrames?.length?c.airAttackFrames:c.attackFrames;if(frames?.length)frame=frames[Math.min(frames.length-1,Math.floor((1-h.attack/(h.attackDuration||.3))*frames.length))];}
 else if(h.down)frame=c.fallFrame??0;
 else if(h.stun)frame=c.hurtFrame??0;
 else if(h.blocking)frame=c.blockFrame??c.idleFrame??0;
 else if(air)frame=c.jumpFrame??0;
 return {url:useIdle?c.idleUrl:c.url,frame:Math.max(0,Math.min(columns*rows-1,frame)),columns,rows,anchor:c.groundAnchor,center:c.center,action:active};
}
