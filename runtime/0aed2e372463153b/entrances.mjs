// World-space entrance geometry shared by scenery, staging and runtime actors.
export function entryAnchor(level,enc,side='right') {
 if(enc.entry&&enc.entry.kind!=='side')return {x:enc.entry.x,y:enc.entry.y};
 const camera=Math.max(0,Math.min(level.length-960,enc.x-480));
 return {x:camera+(side==='left'?45:915),y:level.scene.floor+45};
}
export function workCast(combat,enc,floor) {
 if(enc.entry?.kind==='work'){const wave=combat.waves.find(w=>enc.waves.includes(w.id)),u=wave?.units[0];return u?[{index:0,typeId:u.typeId,x:enc.entry.x,y:enc.entry.y+65}]:[];}
 const wave=combat.waves.find(w=>enc.waves.includes(w.id)),cast=[];
 for(const u of wave?.units||[])for(let k=0;k<u.count&&cast.length<3;k++) {
  const index=cast.length;
  cast.push({index,typeId:u.typeId,x:enc.x+110+(index%3)*95,y:floor+70+(index%2)*50});
 }
 return cast;
}
export function entryClip(ctx,e,camera) {
 // This plane belongs to the doorway/cover, never to a walking sprite or its facing.
 if(e.phase!=='enter'||!Number.isFinite(e.entryPlane))return;
 const x=e.entryPlane-camera;
 ctx.beginPath();ctx.rect(e.entryFace>0?x:-2000,-1000,e.entryFace>0?3000:2000+x,2500);ctx.clip();
}
export function ropeAttachment(e,camera) {
 if(e.phase!=='enter'||e.entrance!=='rope'||e.z<=(e.def.hover||0))return null;
 return {x:e.x-camera,y:e.y-e.z-e.def.height*.72};
}
