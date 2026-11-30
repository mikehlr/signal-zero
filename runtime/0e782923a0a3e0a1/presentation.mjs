// Persistent UI ownership: a HUD refresh must never restart a notice's entrance.
export function reconcileNotices(root, notices, create, update=()=>{}) {
 const wanted=new Set(notices);
 for(const node of [...root.children])if(!wanted.has(node.notice))node.remove();
 notices.forEach((notice,index)=>{let node=[...root.children].find(n=>n.notice===notice);if(!node){node=create(notice);node.notice=notice;}update(node,notice);if(root.children[index]!==node)root.insertBefore(node,root.children[index]||null);});
}

// Exact critically damped tracking. The same state survives gate/free hand-offs.
export function trackCamera(state,target,dt,{min=0,max=Infinity,speed=720,response=.38}={}){
 target=Math.max(min,Math.min(max,target));const x=state.x??target,v=state.velocity||0;
 if(!speed){state.x=target;state.velocity=0;return target;}
 const omega=4/Math.max(.08,response),error=x-target,term=v+omega*error,decay=Math.exp(-omega*dt);
 let next=target+(error+term*dt)*decay,velocity=(v-omega*term*dt)*decay;
 const desired=Math.max(-speed,Math.min(speed,(next-x)/dt)),limit=speed*4*dt;
velocity=v+Math.max(-limit,Math.min(limit,desired-v));next=x+(v+velocity)*.5*dt;
 if((target-x)*(target-next)<0){next=target;velocity=0;}
 state.x=Math.max(min,Math.min(max,next));state.velocity=state.x===next?velocity:0;return state.x;
}
