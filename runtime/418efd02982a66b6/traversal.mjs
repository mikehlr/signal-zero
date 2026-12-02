import {trackCamera} from './presentation.mjs';
import {atmosphere} from './environment.mjs';
// Simulation retains route-distance + lane coordinates. Every renderer and input
// device uses this same projection; camera motion never rewrites physical anchors.
export const ROUTE_MODES=['horizontal','descent','elevator'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function routePreset(mode,length,floor=350){const first=Math.round(length*.34),travel=mode==='horizontal'?0:Math.min(700,Math.round(length*.2)),y=mode==='elevator'?425+travel:floor+75;return {enabled:mode!=='elevator',mode,width:190,points:mode==='horizontal'?[{s:0,x:0,y},{s:length,x:length,y}]:[{s:0,x:0,y},{s:first,x:first,y},{s:first+travel,x:first,y:y+(mode==='elevator'?-travel:travel)},{s:length,x:length-travel,y:y+(mode==='elevator'?-travel:travel)}],...(mode==='elevator'?{lift:{at:first,to:first+travel,duration:7}}:{})};}
export function routeSegment(level,s){const points=level.route?.enabled===false?null:level.route?.points;if(!points?.length)return null;for(let i=1;i<points.length;i++)if(s<points[i].s||i===points.length-1)return {a:points[i-1],b:points[i],index:i-1};}
export function routePoint(level,s,lane=425){const segment=routeSegment(level,s);if(!segment)return {x:s,y:lane,tx:1,ty:0};const {a,b}=segment,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);let tx=dx/length,ty=dy/length;const sample=q=>{const z=routeSegment(level,q),t=clamp((q-z.a.s)/(z.b.s-z.a.s),0,1);return {x:z.a.x+(z.b.x-z.a.x)*t,y:z.a.y+(z.b.y-z.a.y)*t};},lo=sample(Math.max(0,s-70)),hi=sample(Math.min(level.length,s+70)),span=Math.hypot(hi.x-lo.x,hi.y-lo.y);if(span){tx=(hi.x-lo.x)/span;ty=(hi.y-lo.y)/span;}const raw=(s-a.s)/(b.s-a.s),t=level.route.authoredScenery?raw:clamp(raw,0,1),offset=(lane-(level.scene.floor+75))*(level.route.laneScale??1);return {x:a.x+dx*t-(level.route.sideDescent?0:ty*offset),y:a.y+dy*t+(level.route.sideDescent?offset:tx*offset),tx,ty};}
export function routeInput(level,h,input){if(!level.route||level.route.enabled===false||level.route.sideDescent){h.travelPose=null;return input;}const p=routePoint(level,h.x),segment=routeSegment(level,h.x),vertical=segment.a.x===segment.b.x;if(vertical){if(Math.abs(input.y||0)>.08)h.travelPose=input.y>0?'walkDown':'walkUp';else h.travelPose||=segment.b.y>segment.a.y?'walkDown':'walkUp';}else h.travelPose=null;return {...input,x:(input.x||0)*p.tx+(input.y||0)*p.ty,y:-(input.x||0)*p.ty+(input.y||0)*p.tx};}
export function routeView(r){const l=r.config.campaign.levels[r.level],p=routePoint(l,r.camera+480,l.scene.floor+75);
 const y=l.route?.sideDescent?
  (routePoint(l,r.camera+360).y+2*p.y+routePoint(l,r.camera+600).y)/4:p.y;
 return {x:p.x-480,y:y-390};
}
export function routeScreen(r,x,y){const l=r.config.campaign.levels[r.level];if(!l.route||l.route.enabled===false)return {x:x-r.camera,y};const p=routePoint(l,x,y),v=routeView(r);return {x:p.x-v.x,y:p.y-v.y};}
export function validateRoute(l,assets={}){const route=l.route;if(!route||route.enabled===false)return [];const p=route.points,errors=[];
 if(route.sideDescent!==undefined&&typeof route.sideDescent!=='boolean'||route.sideDescent&&(route.mode!=='descent'||!route.authoredScenery))errors.push('Side-view descent requires a descent route with authored scenery');if(!Array.isArray(p)||p.length<2||p.length>12)return ['Route needs 2–12 ordered points'];if(!ROUTE_MODES.includes(route.mode)||p[0].s!==0||p.at(-1).s!==l.length||p.some((a,i)=>![a.s,a.x,a.y].every(Number.isFinite)||a.x<0||a.x>50000||a.y<0||a.y>10000||i&&a.s<=p[i-1].s))errors.push('Invalid route geometry');else for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],distance=Math.hypot(b.x-a.x,b.y-a.y);if(route.sideDescent){
   if(distance<100||Math.abs(distance-(b.s-a.s))>1||b.x<=a.x||b.y<a.y||b.y-a.y>(b.x-a.x)*.55)errors.push('Side-view descent must advance right on flat decks and shallow declines');
  }else if(distance<100||Math.abs(distance-(b.s-a.s))>1||b.x!==a.x&&b.y!==a.y)errors.push('Route segments must be orthogonal and preserve travel distance');}
 if(route.authoredScenery!==undefined&&typeof route.authoredScenery!=='boolean')errors.push('Invalid route artwork mode');if(route.authoredScenery&&!l.layers?.some(layer=>layer.plane==='mid'))errors.push('Authored route needs a registered mid layer');
 if(route.laneScale!==undefined&&(!Number.isFinite(route.laneScale)||route.laneScale<.3||route.laneScale>1.5))errors.push('Invalid route lane projection scale');if(route.width!==undefined&&(!Number.isFinite(route.width)||route.width<130||route.width>300))errors.push('Invalid route width');const lift=route.lift;if(route.mode==='elevator'&&!lift)errors.push('Elevator route needs a registered platform');if(lift){const s=routeSegment(l,lift.at);if(!s||s.a.s!==lift.at||s.b.s!==lift.to||s.a.x!==s.b.x||!Number.isFinite(lift.duration)||lift.duration<3||lift.duration>30||!assets[lift.asset]||assets[lift.asset].state!=='confirmed')errors.push('Invalid elevator segment / confirmed platform');if(l.encounters.some(e=>e.x>=lift.at-400&&e.x<=lift.to+400))errors.push('Elevator needs safe boarding and docking clearance');}return errors;}
export function liftTarget(r){const l=r.config.campaign.levels[r.level],lift=l.route?.enabled===false?null:l.route?.lift;if(!lift||r.battle||r.routeRide||r.liftsDone?.includes(l.id))return null;if(l.encounters.some(e=>e.x<lift.at&&!r.cleared.includes(e.id)))return null;return {kind:'lift',id:l.id,name:lift.name||{el:'ΑΣΑΝΣΕΡ',en:'LIFT',uk:'ЛІФТ'},x:lift.at-45,y:l.scene.floor+75,interactionRadius:130,interactionDepth:90};}
export function beginLift(r){const target=liftTarget(r),l=r.config.campaign.levels[r.level];if(!target)return false;r.routeRide={phase:'board',age:0,s:l.route.lift.at,origins:r.party.map(h=>({x:h.x,y:h.y})),offsets:r.party.map((h,i)=>({s:0,lane:(i?1:-1)*35}))};return true;}
export function updateLift(r,dt){if(!r.routeRide)return false;const l=r.config.campaign.levels[r.level],lift=l.route.lift,v=r.routeRide;v.age+=dt;r.clock+=dt;const duration=v.phase==='board'?1.1:v.phase==='travel'?lift.duration:.6,t=clamp(v.age/duration,0,1),ease=t*t*(3-2*t);if(v.phase==='travel')v.s=lift.at+(lift.to-lift.at)*ease;
 for(const [i,h]of r.party.entries()){if(!h.lives)continue;const old=h.x;if(v.phase==='board'){h.x=v.origins[i].x+(lift.at-v.origins[i].x)*ease;h.y=v.origins[i].y+(l.scene.floor+75+v.offsets[i].lane-v.origins[i].y)*ease;}else{h.x=v.s;h.y=l.scene.floor+75+v.offsets[i].lane;}h.z=0;h.vz=0;h.attack=0;h.blocking=false;h.moving=v.phase==='board'&&t<1;h.stride+=Math.abs(h.x-old);h.gaitPhase=(h.gaitPhase||0)+Math.abs(h.x-old)/144;h.poseAge=(h.poseAge||0)+dt;h.inv=Math.max(h.inv,.1);h.travelPose=null;}
 // The route camera follows the platform continuously; leave its state intact at dock.
 const target=clamp(v.s-480,0,l.length-960);r.cameraMotion||={x:r.camera,velocity:0};r.camera=trackCamera(r.cameraMotion,target,dt,{max:l.length-960,speed:520});if(t===1){if(v.phase==='board'){v.phase='travel';v.age=0;(r.sounds||=[]).push('lift');}else if(v.phase==='travel'){v.phase='dock';v.age=0;}else{(r.liftsDone||=[]).push(l.id);r.routeRide=null;}}return true;}
export function gateLift(r,h){const l=r.config.campaign.levels[r.level],lift=l.route?.enabled===false?null:l.route?.lift;if(lift&&!r.liftsDone?.includes(l.id)&&!r.routeRide)h.x=Math.min(h.x,lift.at-18);}

export function renderRouteWorld(ctx,r,options,draw){const l=r.config.campaign.levels[r.level],view=routeView(r),project=o=>{const p=routeScreen(r,o.x,o.y);return {...o,x:p.x,y:p.y,logicalDepth:o.y};},level={...l,scene:{...l.scene},props:l.props.map(project),npcs:l.npcs.map(project),shops:l.shops.map(s=>project({...s,y:s.y??l.scene.floor+55})),encounters:l.encounters.map(e=>({...e,x:routeScreen(r,e.x,l.scene.floor+75).x,entry:e.entry?{...e.entry,...routeScreen(r,e.entry.x,e.entry.y),path:e.entry.path?.map(project),exitX:e.entry.exitX===undefined?undefined:routeScreen(r,e.entry.exitX,e.entry.exitY??e.entry.y).x,exitY:e.entry.exitY===undefined?undefined:routeScreen(r,e.entry.exitX??e.entry.x,e.entry.exitY).y}:undefined}))},config={...r.config,campaign:{...r.config.campaign,levels:r.config.campaign.levels.map((o,i)=>i===r.level?level:o)}},party=r.party.map(project),render={...r,config,party,camera:0,environmentProgress:Math.max(...r.party.map(h=>h.x))/l.length};render.npcStates=Object.fromEntries(Object.entries(r.npcStates||{}).map(([id,state])=>{const n=l.npcs.find(n=>n.id===id);return [id,{...state,x:n?routeScreen(r,state.x,n.y).x:state.x}];}));
 if(l.vehicle){const a=l.vehicle;level.vehicle={...a,x:routeScreen(r,a.x+180,l.scene.floor+100).x-180,exitX:routeScreen(r,a.exitX,l.scene.floor+75).x,groundY:routeScreen(r,a.x+180,l.scene.floor+100).y};if(r.ride){render.ride={...r.ride,entryCamera:0,x:routeScreen(r,r.ride.entryCamera+r.ride.x,r.ride.y).x,y:routeScreen(r,r.ride.entryCamera+r.ride.x,r.ride.y).y};}}
 if(r.mini)render.mini={...r.mini,camera:0,escortX:routeScreen(r,r.mini.escortX??r.camera+420,l.scene.floor+45).x,objects:r.mini.objects.map(project)};
 const drawScenery=plane=>{
  if(!l.route.authoredScenery)return;
  for(const layer of l.layers||[]){
   if(layer.plane!==plane)continue;
   const im=draw.cache.get(layer.url);
   if(!im)continue;
   const columns=layer.columns||1,rows=layer.rows||1;
   const frame=layer.frames?.length?layer.frames[Math.floor(r.clock*(layer.fps||6))%layer.frames.length]:layer.frame||0;
   const sw=im.naturalWidth/columns,sh=im.naturalHeight/rows;
   const width=layer.width??layer.height*sw/sh;
   const x=layer.x-view.x-width/2,y=layer.y-view.y-layer.height*layer.anchor;
   if(x+width<=0||x>=960||y+layer.height<=0||y>=540)continue;
   ctx.drawImage(im,frame%columns*sw,Math.floor(frame/columns)*sh,sw,sh,x,y,width,layer.height);
  }
 };
 ctx.save();ctx.globalAlpha=1;ctx.fillStyle='#06121d';ctx.fillRect(0,0,960,540);
 const bg=draw.cache.get(l.art.far);
 if(bg){
  const cols=l.route.backgroundColumns||1,rows=l.route.backgroundRows||1,frame=l.route.backgroundFrame||0;
  const sw=bg.naturalWidth/cols,sh=bg.naturalHeight/rows;
  if(l.route.authoredScenery){
   // A single painted reservoir needs overscan and continuous drift, not wrapping.
   const scale=Math.max(1040/sw,620/sh),w=sw*scale,h=sh*scale;
   const marginX=(w-960)/2,marginY=(h-540)/2;
   const x=options.parallax===false?0:clamp(view.x*.035,-marginX,marginX);
   const y=options.parallax===false?0:clamp(view.y*.045,-marginY,marginY);
   ctx.drawImage(bg,frame%cols*sw,Math.floor(frame/cols)*sh,sw,sh,-marginX-x,-marginY-y,w,h);
  }else{
   const x=options.parallax===false?0:view.x*.025%40,y=options.parallax===false?0:view.y*.025%40;
   ctx.drawImage(bg,frame%cols*sw,Math.floor(frame/cols)*sh,sw,sh,-40-x,-40-y,1040,620);
  }
 }
 drawScenery('back');const points=l.route.points,width=l.route.width||190;
 if(!l.route.authoredScenery){
 function path(){ctx.beginPath();points.forEach((p,i)=>{const x=p.x-view.x,y=p.y-view.y;i&&!(l.route.lift&&points[i-1].s===l.route.lift.at)?ctx.lineTo(x,y):ctx.moveTo(x,y);});}
 ctx.lineJoin='round';ctx.lineCap='butt';path();ctx.strokeStyle='#030a10';ctx.lineWidth=width+30;ctx.stroke();path();ctx.strokeStyle='#657b86';ctx.lineWidth=width+8;ctx.stroke();ctx.save();path();ctx.lineWidth=width;ctx.strokeStyle='#1d3848';ctx.stroke();path();ctx.lineWidth=width; // Clip a physically continuous corridor, then tile the actual deck material.
 const floor=draw.cache.get(l.art.ground);if(floor){const g=l.groundRegistration||{columns:1,rows:1,frame:0},sw=floor.naturalWidth/g.columns,sh=floor.naturalHeight/g.rows;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(l.route.lift&&a.s===l.route.lift.at)continue;const x=Math.min(a.x,b.x)-view.x-width/2,y=Math.min(a.y,b.y)-view.y-width/2,w=Math.abs(b.x-a.x)+width,h=Math.abs(b.y-a.y)+width;ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();for(let yy=Math.floor(y/192)*192;yy<y+h;yy+=192)for(let xx=Math.floor(x/384)*384;xx<x+w;xx+=384)ctx.drawImage(floor,g.frame%g.columns*sw,Math.floor(g.frame/g.columns)*sh,sw,sh,xx,yy,384,192);ctx.restore();}}ctx.restore();
 }
 drawScenery('mid');
 // A moving deck occupies the real vertical shaft; actors share its route position.
 const lift=l.route.lift;if(lift){const s=r.routeRide?.s??(r.liftsDone?.includes(l.id)?lift.to:lift.at),p=routeScreen(r,s,l.scene.floor+75),im=draw.cache.get(lift.url);if(im){const frame=r.routeRide?.phase==='travel'?2:r.routeRide?.phase==='board'?1:r.liftsDone?.includes(l.id)?3:0,sw=im.naturalWidth/4,w=340,h=w*im.naturalHeight/sw;ctx.drawImage(im,frame*sw,0,sw,im.naturalHeight,p.x-w/2,p.y-h*(lift.surface??.51),w,h);}}
 if(options.lighting!==false){ctx.fillStyle='#061322';ctx.globalAlpha=(1-atmosphere(r).light)*.6;ctx.fillRect(0,0,960,540);ctx.globalAlpha=1;}draw.sources?.(ctx,render);for(const o of level.props.filter(o=>o.geometry?.occlusion?.split&&!r.broken.includes(o.id)))draw.prop(ctx,o,level,render,'back');const actors=level.props.filter(o=>!r.broken.includes(o.id)).map(o=>({y:o.y,draw:()=>draw.prop(ctx,o,level,render,o.geometry?.occlusion?.split?'front':undefined)}));if(level.vehicle?.enabled!==false&&level.vehicle)actors.push({y:level.vehicle.groundY,draw:()=>draw.vehicle?.(ctx,render,'back')});for(const n of level.npcs)actors.push({y:n.y,draw:()=>draw.npc(ctx,n,level,render)});for(const s of level.shops)actors.push({y:s.y,draw:()=>draw.kiosk(ctx,s,level,render)});
 if(r.battle&&draw.art){const battle={...r.battle,hero:party[r.party.indexOf(r.battle.hero)]||party[0],party,enemies:r.battle.enemies.map(e=>({...project(e),source:e.source?{...e.source,...routeScreen(r,e.source.x,e.source.y)}:undefined})),shots:r.battle.shots.map(project),hazards:(r.battle.hazards||[]).map(project),effects:r.battle.effects.map(project)};for(const h of party)if(h!==battle.hero)actors.push({y:h.y,draw:()=>draw.hero(ctx,h,render)});draw.combat(ctx,battle,0,draw.art,draw.cache,()=>draw.hero(ctx,battle.hero,render),actors);}else{for(const h of party)actors.push({y:h.y,draw:()=>draw.hero(ctx,h,render)});actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());}
 if(level.vehicle?.enabled!==false&&level.vehicle)draw.vehicle?.(ctx,render,'front');draw.mini?.(ctx,render);
 for(const p of r.pickups.filter(p=>!p.taken)){const q=project(p);if(p.kind==='weapon'&&p.weaponType!=='load'&&draw.tool(ctx,r.config.campaign.toolsUrl,draw.cache,p.weaponType==='water'?1:0,q.x,q.y-8,38))continue;const item=r.config.campaign.items.find(i=>i.id===p.item),im=draw.cache.get(item?.url);if(im){const cols=item.iconColumns||1,rows=item.iconRows||1,f=item.iconFrame||0,sw=im.naturalWidth/cols,sh=im.naturalHeight/rows;ctx.drawImage(im,f%cols*sw,Math.floor(f/cols)*sh,sw,sh,q.x-19,q.y-39,38,38);continue;}ctx.fillStyle='#ffda78';ctx.beginPath();ctx.arc(q.x,q.y-8,6,0,Math.PI*2);ctx.fill();}for(const q of r.projectiles)draw.projectile?.(ctx,render,project(q));
 for(const q of r.debris||[]){if(!options.reducedMotion&&q.age>r.config.design.items.debrisLife-.8&&Math.floor(q.age*12)%2)continue;const p=project(q);ctx.save();ctx.translate(p.x,p.y-q.z);ctx.rotate((q.angle||0)+q.age*(q.spin||3));ctx.fillStyle=q.material==='glass'?'#b4edffb0':q.material==='wood'?'#b58e63':'#b0c1cc';const size=q.size||3;ctx.beginPath();ctx.moveTo(-size,-size);ctx.lineTo(size*1.6,-size*.2);ctx.lineTo(size*.5,size);ctx.closePath();ctx.fill();ctx.restore();}
 for(const q of r.sceneEffects||[]){const p=project(q),radius=15+q.age*100;ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=Math.max(0,1-q.age/.8);const light=ctx.createRadialGradient(p.x,p.y-20,1,p.x,p.y-20,radius);light.addColorStop(0,'#fff6bb');light.addColorStop(.3,'#ffb97099');light.addColorStop(1,'#ff8b4800');ctx.fillStyle=light;ctx.fillRect(p.x-radius,p.y-20-radius,2*radius,2*radius);ctx.restore();}
 drawScenery('front');
 draw.ambient?.(ctx,render);draw.weather?.(ctx,render);if(options.lighting!==false)for(const o of level.props)draw.emission?.(ctx,render,o);if(options.grain!==false&&l.scene.grain){ctx.globalAlpha=.04;ctx.fillStyle='#d5efff';for(let n=0;n<100;n++)ctx.fillRect((n*91+Math.floor(r.clock*17))%960,(n*137)%540,1,1);}ctx.restore();}
