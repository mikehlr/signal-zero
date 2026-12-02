import {liftTarget} from './traversal.mjs';
// One target resolver for hints, all input devices and the actual action.
export function interactionTarget(r,index=0){
 if(!r||r.phase!=='play'||r.mini||r.ride)return null;
 const h=r.party[index];if(!h?.lives||h.down||h.falling)return null;
 const l=r.config.campaign.levels[r.level],targets=[];
 const offer=(kind,o,x,y,radius,depth)=>{const dx=x-h.x,dy=y-h.y;if(Math.abs(dy)>depth)return;const distance=Math.hypot(dx,dy*1.4);if(distance<=radius)targets.push({kind,id:o.id,name:o.name,x,y,distance,item:kind==='pickup'||kind==='use',busy:!!(h.stun||h.cooldown||h.z>12)});};
 if(!r.battle){const lift=liftTarget(r);if(lift)offer('lift',lift,lift.x,lift.y,lift.interactionRadius,lift.interactionDepth);
  if(r.config.design.economy.shops)for(const s of l.shops)offer('shop',s,s.x,s.y??l.scene.floor+55,s.interactionRadius??120,s.interactionDepth??70);
  for(const n of l.npcs)offer('npc',n,r.npcStates?.[n.id]?.x??n.x,n.y,n.interactionRadius??100,n.interactionDepth??60);
 }
 targets.sort((a,b)=>a.distance-b.distance);if(targets.length)return targets[0];
 if(h.weapon&&!h.weapon.temporary)return {kind:'use',item:true,name:h.weapon.name,busy:!!(h.cooldown||h.stun),id:h.weapon.id};
 for(const p of r.pickups)if(p.kind==='weapon'&&!p.taken)offer('pickup',p,p.x,p.y,70,45);
 return targets.sort((a,b)=>a.distance-b.distance)[0]||null;
}
