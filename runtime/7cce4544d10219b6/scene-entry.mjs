const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SOURCE_KINDS=['door','cover','rope','work','lift','vehicle','side'];
export function validateSource(o,level,assets={}){
 if(!o)return [];
 const errors=[],num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 if(!SOURCE_KINDS.includes(o.kind)||!num(o.x,0,level.length)||!num(o.y,level.scene?.floor??300,510)||!num(o.width,80,500))errors.push('Invalid architectural entrance source');
 if(o.asset&&(!assets[o.asset]||assets[o.asset].state!=='confirmed'))errors.push('Entrance requires confirmed source artwork');
 if(o.backing&&(!assets[o.backing.asset]||assets[o.backing.asset].state!=='confirmed'||!num(o.backing.width,200,1600)||!num(o.backing.anchor,.1,1)||![o.backing.columns,o.backing.rows].every(v=>Number.isInteger(v)&&v>=1&&v<=16)||!Number.isInteger(o.backing.frame)||o.backing.frame<0||o.backing.frame>=o.backing.columns*o.backing.rows))errors.push('Invalid architectural backing');
 if(o.path&&(!Array.isArray(o.path)||o.path.length<1||o.path.length>8||o.path.some(p=>!num(p.x,0,level.length)||!num(p.y,level.scene?.floor??300,510))))errors.push('Invalid entrance travel path');
 for(const k of ['exitX','exitY','beamY','cueSeconds','anchor'])if(o[k]!==undefined&&!num(o[k],k==='anchor'?.1:0,k==='exitX'?level.length:k==='cueSeconds'?5:k==='anchor'?1:600))errors.push('Invalid entrance coordinate '+k);
 if(o.aperture&&(['left','right','top','bottom'].some(k=>!num(o.aperture[k],0,1))||o.aperture.left>=o.aperture.right||o.aperture.top>=o.aperture.bottom))errors.push('Invalid entrance aperture');
 if(['door','lift','vehicle'].includes(o.kind)&&(!o.asset||!o.aperture))errors.push('Entrance requires architecture and registered aperture');
 if(['cover','work','rope'].includes(o.kind)&&!level.props.some(p=>p.id===o.supportProp))errors.push('Entrance requires a real support/workstation');
 for(const k of ['columns','rows'])if(o[k]!==undefined&&(!Number.isInteger(o[k])||o[k]<1||o[k]>16))errors.push('Invalid entrance atlas');
 if(o.frames&&(!Array.isArray(o.frames)||!o.frames.length||o.frames.some(f=>!Number.isInteger(f)||f<0||f>=(o.columns||1)*(o.rows||1))))errors.push('Invalid entrance frames');
 return errors;
}
export function sourceRect(o,im){const columns=o.columns||1,rows=o.rows||1,sw=im.naturalWidth/columns,sh=im.naturalHeight/rows,w=o.width,h=w*sh/sw,x=o.x-w*(o.center??.5),y=o.y-h*(o.anchor??.8);const a=o.aperture||{left:.22,right:.79,top:.34,bottom:.8};return {x,y,w,h,sw,sh,columns,rows,mouth:{x:x+w*a.left,y:y+h*a.top,w:w*(a.right-a.left),h:h*(a.bottom-a.top)}};}
export function prepareSourceEntry(s,e,p){
 const o=s.origin;if(!o||p.entrance==='side'||o.kind==='side')return false;if(['work','cover','rope'].includes(o.kind)&&p.index>0){e.entrance='side';return false;}
 e.source=structuredClone(o);e.entryStage='cue';e.reveal=0;e.entryFace=-1;e.face=-1;e.moving=false;
 if(o.kind==='work'){
  if(p.index>0)return false;e.x=o.x;e.y=o.y+65;e.z=e.def.hover||0;e.goal=e.x-70;(s.startedWork||=[]).push(0);return true;
 }
 if(o.kind==='rope'){
  if(p.index>0)return false;e.x=o.x;e.y=o.y+75;e.z=Math.max(0,e.y-(o.beamY??o.y-170)+e.def.height*.15);e.entryStage='suspended';return true;
 }
 if(o.kind==='cover'){
  if(p.index>0)return false;e.x=o.x;e.y=o.y-8;e.z=0;e.entryStage='hidden';e.path=[{x:o.x-o.width*.5-e.def.height*.6,y:o.y-8},{x:o.x-o.width*.5-e.def.height*.6,y:o.y+77}];e.pathIndex=0;return true;
 }
 if(o.kind==='side')return false;
 e.x=o.x+(p.index%2?-1:1)*(o.width*.65+e.def.height);e.y=o.y;e.z=e.def.hover||0;e.entryFace=e.x>o.x?-1:1;e.face=e.entryFace;e.entryStage='room';
 const mouthX=o.x+o.width*((o.aperture?((o.aperture.left+o.aperture.right)/2):.5)-(o.center??.5));e.path=o.path||[{x:mouthX,y:o.y},{x:mouthX,y:o.y+65},{x:clamp(o.exitX??o.x-80,s.camera+100,s.camera+860),y:clamp(o.exitY??o.y+85,s.floor+25,500)}];e.pathIndex=0;
 return true;
}
export function stepSourceEntry(s,e,dt){
 if(!e.source)return false;
 const o=e.source;
 if(o.kind==='work'){
  e.reveal=1;e.entryStage=e.age<.4?'task-stop':'step-out';
  if(e.age<.7)return true;
  const delta=e.goal-e.x,step=Math.sign(delta)*Math.min(Math.abs(delta),e.def.speed*dt);e.x+=step;e.stride+=Math.abs(step);e.moving=!!step;
  if(Math.abs(delta)<2){e.phase='recover';e.recoveryFrom='entry';e.age=0;e.cooldown=.7;}return true;
 }
 if(o.kind==='rope'){
  if(e.age<.45)return true;
  const before=e.z;e.z=Math.max(e.def.hover||0,e.z-120*dt-100*Math.max(0,e.age-.45)*dt);e.entryStage=e.z>(e.def.hover||0)?'lowering':'landing';e.reveal=e.z<40?1:0;
  if(e.z<=(e.def.hover||0)){e.landAge=(e.landAge||0)+dt;if(e.landAge>.3){e.phase='recover';e.recoveryFrom='entry';e.age=0;e.cooldown=.7;}}e.moving=false;return true;
 }
 if(o.kind==='cover'&&e.age<.35){e.moving=false;return true;}
 if(e.age<(o.kind==='cover'?.35:o.cueSeconds??.55)){e.moving=false;return true;}
 const target=e.path?.[e.pathIndex];if(!target){e.phase='recover';e.recoveryFrom='entry';e.age=0;e.cooldown=.65;e.reveal=1;return true;}
 const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy),step=Math.min(d,e.def.speed*1.35*dt);
 if(d){e.x+=dx/d*step;e.y+=dy/d*step;e.stride+=step;e.moving=step>.01;if(Math.abs(dx)>2)e.face=dx<0?-1:1;}
 e.entryStage=e.pathIndex===0?'room':'step-out';e.reveal=e.pathIndex>0?1:0;e.inFront=e.y>=o.y+20;
 e.stageAge=(e.stageAge||0)+dt;if(d<2){e.pathIndex++;e.stageAge=0;}return true;
}
export function clipSource(ctx,e,camera,cache){
 const o=e.source;if(!o||e.phase!=='enter')return false;
 if(o.kind==='work')return true;if(o.kind==='rope'){ctx.beginPath();ctx.rect(-1000,(o.beamY??o.y-170)+3,3000,1500);ctx.clip();return true;}
 if(o.kind==='cover'){
  if(e.age<.35){ctx.beginPath();ctx.rect(0,0,0,0);ctx.clip();return true;}
  return true; // Actual opaque crate silhouette and world depth perform the occlusion.
 }
 if(e.inFront)return true;
 const im=cache.get(o.url);if(!im)return true;const r=sourceRect(o,im),a=r.mouth;
 const opening=clamp(e.openAmount??1,0,1);ctx.beginPath();ctx.rect(a.x-camera+a.w*(1-opening)/2,a.y,a.w*opening,a.h);if(e.pathIndex>0)ctx.rect(-1000,o.y,3000,1000);ctx.clip();return true;
}
export function drawSources(ctx,r,cache){
 const level=r.config.campaign.levels[r.level];
 for(const enc of level.encounters){const o=enc.entry;if(!o)continue;const active=r.encounter===enc.id?r.battle:null,x=o.x-r.camera;
  const backing=o.backing,wall=cache.get(backing?.url);if(wall){const cols=backing.columns||1,rows=backing.rows||1,f=backing.frame||0,sw=wall.naturalWidth/cols,sh=wall.naturalHeight/rows,w=backing.width||760,h=w*sh/sw;ctx.drawImage(wall,f%cols*sw,Math.floor(f/cols)*sh,sw,sh,x-w/2,o.y-h*(backing.anchor??.96),w,h);}
  const im=cache.get(o.url);if(im){const z=sourceRect(o,im);if(x<-z.w||x>960+z.w)continue;const open=active?.sourceOpen||0,frames=o.frames||[0],f=frames.at(-1);ctx.fillStyle='#060d17';ctx.fillRect(z.mouth.x-r.camera,z.mouth.y,z.mouth.w,z.mouth.h);ctx.drawImage(im,f%z.columns*z.sw,Math.floor(f/z.columns)*z.sh,z.sw,z.sh,z.x-r.camera,z.y,z.w,z.h);
   if(['door','lift','vehicle'].includes(o.kind)&&open<1){const a=o.aperture,first=frames[0],left=z.mouth.x-r.camera,half=z.mouth.w/2,sourceX=first%z.columns*z.sw+a.left*z.sw,sourceY=Math.floor(first/z.columns)*z.sh+a.top*z.sh,sourceW=(a.right-a.left)*z.sw/2,sourceH=(a.bottom-a.top)*z.sh;ctx.save();ctx.beginPath();ctx.rect(left,z.mouth.y,z.mouth.w,z.mouth.h);ctx.clip();ctx.drawImage(im,sourceX,sourceY,sourceW,sourceH,left-half*open,z.mouth.y,half,z.mouth.h);ctx.drawImage(im,sourceX+sourceW,sourceY,sourceW,sourceH,left+half+half*open,z.mouth.y,half,z.mouth.h);ctx.restore();}}

  if(o.kind==='rope'){
   const beam=o.beamY??o.y-170;ctx.save();ctx.strokeStyle='#728a99';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-52,o.y);ctx.lineTo(x-52,beam);ctx.lineTo(x+52,beam);ctx.lineTo(x+52,o.y);if(!level.props.find(p=>p.id===o.supportProp)?.asset)ctx.stroke();ctx.strokeStyle='#c4d8dd';ctx.lineWidth=2;
   for(const e of active?.enemies||[])if(e.source&&e.entryStage!=='landing'&&e.phase==='enter'){ctx.beginPath();ctx.moveTo(x,beam);ctx.lineTo(e.x-r.camera,e.y-e.z-e.def.height*.7);ctx.stroke();}ctx.restore();
  }
 }
}
