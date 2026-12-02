// Shared by the editor, CLI, compiler and simulation. Coordinates are route distance
// and lane; traversal projects them into physical world coordinates exactly once.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function surfaces(level){
 if(level.surfaces?.length)return level.surfaces;
 const points=level.route?.enabled===false?null:level.route?.points;
 if(!points)return [{id:'ground',from:0,to:level.length,far:level.scene?.floor+25||375,near:505}];
 return points.slice(1).map((b,i)=>({id:'deck-'+i,from:points[i].s,to:b.s,far:(level.scene?.floor??350)+25,near:505,vertical:b.x===points[i].x,...(level.route.sideDescent&&b.y!==points[i].y?{inclined:true}:{}),transport:!!level.route.lift&&points[i].s===level.route.lift.at}));
}
export function surfaceFor(level,x,{arena=false,id}={}){return surfaces(level).filter(s=>!s.transport&&(!arena||!s.vertical&&!s.inclined)&&(!id||s.id===id)).sort((a,b)=>Math.abs(clamp(x,a.from,a.to)-x)-Math.abs(clamp(x,b.from,b.to)-x))[0];}
export function footprint(o){return {width:o.geometry?.footprint?.width??Math.min(80,(o.width||50)*.5),depth:o.geometry?.footprint?.depth??16,solid:o.geometry?.footprint?.solid===true};}
export function snapPlacement(level,kind,o,surfaceId){
 const surface=surfaceFor(level,o.x,{id:surfaceId});if(!surface)throw Error('No walkable surface');
 const margin=Math.min((o.width||40)/2,(surface.to-surface.from)/4),far=surface.far,near=surface.near;
 o.x=clamp(o.x,surface.from+margin,surface.to-margin);o.y=clamp(o.y??far+30,far,near);
 o.placement={...o.placement,surface:surface.id};return o;
}
export function resolveFootprints(level,actor,previous,broken=[]){
 if(actor.z>25||actor.phase==='enter'||actor.phase==='defeated')return;
 for(const o of level.props||[]){const f=footprint(o);if(!f.solid||broken.includes(o.id))continue;const rx=f.width/2+12,ry=f.depth/2+6,dx=actor.x-o.x,dy=actor.y-o.y;if(Math.abs(dx)>=rx||Math.abs(dy)>=ry)continue;
  if(previous&&Math.abs(previous.x-o.x)>=rx)actor.x=o.x+Math.sign(previous.x-o.x)*rx;else if(previous&&Math.abs(previous.y-o.y)>=ry)actor.y=o.y+Math.sign(previous.y-o.y)*ry;else if(rx-Math.abs(dx)<ry-Math.abs(dy))actor.x=o.x+(Math.sign(dx)||1)*rx;else actor.y=o.y+(Math.sign(dy)||1)*ry;
 }
}
export const MECHANIC_COMPOSITIONS=[
 {id:'brawl',name:'Μάχη και ανάσα',purpose:'Combat with recovery and a clear exit',requires:'A flat arena and authored enemy sources',duration:'Encounter-driven',exit:'Clear the last wave',allows:['horizontal','descent','elevator']},
 {id:'water',name:'Σταθμός νερού',purpose:'Limited tank, refill and enemy waves',requires:'Flat span and registered station',duration:'Difficulty / authored seconds',exit:'Reach target or lose health on failure',allows:['horizontal','descent','elevator']},
 {id:'forest',name:'Μεταφορά / εμπόδια',purpose:'Collect while avoiding hazards',requires:'Flat span and visible hazard source',duration:'Difficulty / authored seconds',exit:'Target or failure',allows:['horizontal','descent','elevator']},
 ...['ruins','wind','scooters'].map(id=>({id,name:({ruins:'Πτώσεις και αποφυγή',wind:'Ριπές και συλλογή',scooters:'Κινητές διελεύσεις'})[id],purpose:'A distinct timed challenge between battles',requires:'Flat span with an authored source',duration:'Difficulty / authored seconds',exit:'Target or failure',allows:['horizontal','descent','elevator']})),
 {id:'skiff',name:'Όχημα',purpose:'Board, drive, fire and disembark',requires:'Flat continuous span, vehicle and boarding artwork',duration:'Authored driving seconds',exit:'Reach end then grounded exit',allows:['horizontal','descent','elevator']},
 {id:'lift',name:'Δύο όροφοι / ασανσέρ',purpose:'Carry the party between connected decks',requires:'Registered platform, clear boarding and docking',duration:'3–30 seconds',exit:'Dock on the destination deck',allows:['elevator']}
];
function safeSpans(l,margin=430){return surfaces(l).filter(s=>!s.transport&&!s.vertical&&!s.inclined&&s.to-s.from>margin*2+40).map(s=>({from:Math.max(350,s.from+margin),to:Math.min(l.length-200,s.to-margin)}));}
function reserved(l){const lift=l.route?.enabled!==false&&l.route?.lift;return [...(lift?[{from:lift.at-400,to:lift.to+400,kind:'lift'}]:[]),...(l.vehicle?.enabled?[{from:l.vehicle.x-430,to:l.vehicle.exitX+430,kind:'vehicle'}]:[]),...(l.minigame?[{from:l.minigame.x-450,to:l.minigame.x+450,kind:'mini'}]:[])];}
export function mechanicIssues(l){const out=[],spans=safeSpans(l),mode=l.route?.enabled===false?'horizontal':l.route?.mode||'horizontal';
 const flat=(x,margin=430)=>surfaces(l).some(s=>!s.vertical&&!s.inclined&&!s.transport&&x>=s.from+margin&&x<=s.to-margin);
 for(const e of l.encounters||[])if(!flat(e.x))out.push({code:'arena-surface',entity:e.id,message:'Arena needs a flat span with 430px camera clearance'});
 const a=l.minigame,v=l.vehicle;if(a&&!flat(a.x))out.push({code:'mini-surface',entity:'mini',message:'Mini-game needs a flat span'});
 if(v?.enabled&&(!flat(v.x)||!flat(v.exitX)||!surfaces(l).some(s=>!s.vertical&&!s.inclined&&!s.transport&&v.x>=s.from+430&&v.exitX<=s.to-430)))out.push({code:'vehicle-surface',entity:'vehicle',message:'Vehicle entry/exit must share one continuous flat span'});
 const blocks=reserved(l);for(const e of l.encounters||[])for(const b of blocks)if(e.x>b.from&&e.x<b.to)out.push({code:'mechanic-overlap',entity:e.id,message:'Arena overlaps '+b.kind});
 if(a&&v?.enabled&&a.x>v.x-500&&a.x<v.exitX+500)out.push({code:'mechanic-overlap',entity:'mini',message:'Mini-game overlaps vehicle boarding / driving / exit'});
 if(l.route?.lift&&l.route.enabled!==false&&mode!=='elevator')out.push({code:'lift-mode',entity:'lift',message:'A lift requires elevator geometry'});
 if(!spans.length)out.push({code:'no-arena',message:'No flat span can support an arena'});return out;
}
export function reflowLevel(original,newRoute=original.route){
 const l=structuredClone(original);l.route=structuredClone(newRoute);if(JSON.stringify(newRoute)!==JSON.stringify(original.route))delete l.surfaces;const changes=[],blocks=reserved(l),candidates=[];
 const spans=safeSpans(l),safe=x=>spans.some(s=>x>=s.from&&x<=s.to)&&!blocks.some(b=>x>b.from&&x<b.to);
 for(const span of spans){for(let x=span.from;x<=span.to;x+=40)if(safe(x))candidates.push(x);if(safe(span.to))candidates.push(span.to);}for(const e of l.encounters)if(safe(e.x))candidates.push(e.x);
 const grid=[...new Set(candidates)].sort((a,b)=>a-b),ordered=[...l.encounters].sort((a,b)=>a.x-b.x),costs=[],parents=[];
 for(let n=0;n<ordered.length;n++){const row=grid.map(()=>Infinity),parent=grid.map(()=>-1);let cursor=0,best=-1;for(let j=0;j<grid.length;j++){if(n){while(cursor<j&&grid[cursor]<=grid[j]-700){if(best<0||costs[n-1][cursor]<costs[n-1][best])best=cursor;cursor++;}}const cost=n?best<0?Infinity:costs[n-1][best]:0;row[j]=cost+(grid[j]-ordered[n].x)**2;parent[j]=best;}costs.push(row);parents.push(parent);}
 let last=ordered.length?costs.at(-1).reduce((best,v,i,row)=>best<0||v<row[best]?i:best,-1):-1;
 if(ordered.length&&(last<0||!Number.isFinite(costs.at(-1)[last])))return {ok:false,level:original,changes:[],issues:[{code:'capacity',message:'Not enough safe arena space; extend a deck or reduce encounters before applying'}]};
 const positions=[];for(let n=ordered.length-1;n>=0;n--){positions[n]=grid[last];last=parents[n][last];}
 for(const [index,e]of ordered.entries()){const x=positions[index];const dx=x-e.x;if(dx){changes.push({kind:'encounter',id:e.id,from:e.x,to:x});e.x=x;if(e.entry){e.entry.x+=dx;if(e.entry.exitX!==undefined)e.entry.exitX+=dx;for(const p of e.entry.path||[])p.x+=dx;}if(e.coverProp){const prop=l.props.find(p=>p.id===e.coverProp);if(prop){prop.x+=dx;changes.push({kind:'support',id:prop.id});}}if(e.entry?.supportProp){const prop=l.props.find(p=>p.id===e.entry.supportProp);if(prop&&!changes.some(c=>c.id===prop.id)){prop.x+=dx;changes.push({kind:'support',id:prop.id});}}}}
 for(const kind of ['props','npcs','shops'])for(const o of l[kind]||[]){const before={x:o.x,y:o.y};snapPlacement(l,kind,o);if(o.x!==before.x||o.y!==before.y)changes.push({kind,id:o.id,from:before,to:{x:o.x,y:o.y}});}
 const issues=mechanicIssues(l);return {ok:!issues.length,level:issues.length?original:l,changes,issues};
}
export function spatialIssues(l){const out=[];
 for(const kind of ['props','npcs','shops'])for(const o of l[kind]||[]){const s=surfaceFor(l,o.x,{id:o.placement?.surface});if(!s||o.x<s.from||o.x>s.to||(o.y??405)<s.far||(o.y??405)>s.near)out.push({code:'unsupported',entity:o.id,message:'Object is outside its registered surface'});const f=footprint(o);if(f.solid&&s&&f.depth>s.near-s.far-45)out.push({code:'blocked-lane',entity:o.id,message:'Footprint leaves less than 45px passable depth'});
  if(o.emission?.groundPool)for(const b of l.props||[])if(b.id!==o.id&&footprint(b).solid&&Math.abs(b.x-o.x)<Math.min(100,o.emission.radius)&&b.y>o.y&&Math.abs(b.y-o.y)<80)out.push({code:'blocked-light',entity:o.id,message:'Solid object blocks the lamp ground pool'});
 }
 return out;
}
export function validateLevelDesign(l){const errors=[];const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 if(l.surfaces!==undefined&&(!Array.isArray(l.surfaces)||!l.surfaces.length||l.surfaces.length>24||new Set(l.surfaces.map(s=>s.id)).size!==l.surfaces.length||l.surfaces.some(s=>typeof s.id!=='string'||!num(s.from,0,l.length)||!num(s.to,s.from+40,l.length)||!num(s.far,350,480)||!num(s.near,s.far+45,510))))errors.push('Invalid walkable surfaces');
 for(const o of l.props||[]){const g=o.geometry;if(!g)continue;if(g.footprint&&(!num(g.footprint.width,4,400)||!num(g.footprint.depth,4,160)||typeof g.footprint.solid!=='boolean')||g.body?.height!==undefined&&!num(g.body.height,20,600)||g.occlusion?.split!==undefined&&!num(g.occlusion.split,.05,.95))errors.push('Invalid body / footprint / occlusion registration');}
 if(l.authoring?.strict===true)errors.push(...mechanicIssues(l).map(i=>i.message),...spatialIssues(l).filter(i=>i.code==='unsupported'||i.code==='blocked-lane').map(i=>i.message));
 if(l.pacing){if(typeof l.pacing.enabled!=='boolean'||!Array.isArray(l.pacing.beats)||l.pacing.beats.length>40||l.pacing.beats.some((b,i,a)=>typeof b.id!=='string'||!num(b.at,0,l.length)||i&&b.at<=a[i-1].at||!['approach','threat','pressure','reward','breather','objective'].includes(b.kind)||b.waitFor&&!l.encounters.some(e=>e.id===b.waitFor)||b.duration!==undefined&&!num(b.duration,1,20)||b.heal!==undefined&&!num(b.heal,0,50)||b.energy!==undefined&&!num(b.energy,0,50)))errors.push('Invalid pacing beats');}
 return errors;
}
export function pacingTemplate(l){const beats=[];for(const [i,e]of [...l.encounters].sort((a,b)=>a.x-b.x).entries()){
 beats.push({id:e.id+'-approach',at:Math.max(i?1:0,e.x-480),kind:i?'objective':'approach',duration:2.4,text:{el:'Εντόπισε την επόμενη δίοδο.',en:'Find the next passage.',uk:'Знайди наступний прохід.'}});
 beats.push({id:e.id+'-threat',at:e.x-360,kind:'threat',duration:2.8,text:e.label||{el:'Κίνηση μπροστά. Ετοιμάσου!',en:'Movement ahead. Get ready!',uk:'Попереду рух. Приготуйся!'}});
 beats.push({id:e.id+'-reward',at:e.x+80,kind:'breather',waitFor:e.id,duration:3.2,energy:5,text:{el:'Η δίοδος άνοιξε. Πάρε μια ανάσα.',en:'The passage is clear. Catch your breath.',uk:'Прохід вільний. Перепочинь.'}});
 }return {enabled:true,beats:beats.sort((a,b)=>a.at-b.at).filter((b,i,a)=>!i||b.at>a[i-1].at)};}
export function updatePacing(r){const l=r.config.campaign.levels[r.level];if(!l.pacing?.enabled)return;r.beatsDone||=[];const lead=Math.max(...r.party.filter(h=>h.lives).map(h=>h.x));for(const b of l.pacing.beats){if(lead<b.at||r.beatsDone.includes(b.id)||b.waitFor&&!r.cleared.includes(b.waitFor))continue;r.beatsDone.push(b.id);if(b.text)r.objective={text:b.text,until:r.clock+(b.duration||3),kind:b.kind};for(const h of r.party.filter(h=>h.lives)){h.hp=Math.min(h.maxHp,h.hp+(b.heal||0));h.energy=Math.min(100,h.energy+(b.energy||0));}}
 if(r.objective&&r.clock>=r.objective.until)r.objective=null;
}
export function pacingAudit(l,speed=180){const marks=[0,...l.encounters.map(e=>e.x),...(l.minigame?[l.minigame.x]:[]),...(l.vehicle?.enabled?[l.vehicle.x,l.vehicle.exitX]:[]),...(l.route?.lift?[l.route.lift.at,l.route.lift.to]:[]),l.length].sort((a,b)=>a-b);return marks.slice(1).map((at,i)=>({from:marks[i],to:at,seconds:Math.round((at-marks[i])/speed*10)/10})).filter(g=>g.seconds>8);}
