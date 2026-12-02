export function stickSample(x,y,{deadzone=.12,runThreshold=.9,running=false}={}){
 const distance=Math.hypot(x,y),magnitude=Math.min(1,distance),strength=Math.max(0,(magnitude-deadzone)/(1-deadzone));
 return {x:strength?x/distance*strength:0,y:strength?y/distance*strength:0,running:strength>(running?Math.max(.1,runThreshold-.12):runThreshold)};
}
export function bindTouchControls({stick,buttons,held,edges,state,resolve=k=>k,unlock=()=>{},threshold=()=>.9}){
 let owner=null;const owners=new Map();
 const release=id=>{const k=owners.get(id);owners.delete(id);if(k&&![...owners.values()].includes(k))held.delete(k);};
 for(const b of buttons){b.addEventListener('pointerdown',e=>{e.preventDefault();if(owners.has(e.pointerId))return;unlock();const k=resolve(b.dataset.action||b.dataset.dir);owners.set(e.pointerId,k);b.setPointerCapture(e.pointerId);held.add(k);edges.add(k);b.classList.add('pressed')});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{release(e.pointerId);b.classList.remove('pressed')});}
 const move=e=>{const b=stick.getBoundingClientRect(),x=(e.clientX-b.x-b.width/2)/(b.width*.35),y=(e.clientY-b.y-b.height/2)/(b.height*.35);Object.assign(state,stickSample(x,y,{runThreshold:threshold(),running:state.running}));stick.querySelector('i').style.transform=`translate(${state.x*33}px,${state.y*33}px)`;stick.classList.toggle('running',state.running);};
 stick.addEventListener('pointerdown',e=>{if(owner!==null)return;e.preventDefault();unlock();owner=e.pointerId;stick.setPointerCapture(owner);move(e)});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===owner){e.preventDefault();move(e)}});
 const clearStick=()=>{owner=null;Object.assign(state,{x:0,y:0,running:false});stick.querySelector('i').style.transform='none';stick.classList.remove('running');};
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId===owner)clearStick()});
 return ()=>{clearStick();owners.clear();held.clear();edges.clear();for(const b of buttons)b.classList.remove('pressed');};
}
