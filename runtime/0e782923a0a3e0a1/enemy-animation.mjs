import {contactIndex} from './actions.mjs';
import {difficulty} from './rules.mjs';
const sample=(frames,t)=>frames[Math.min(frames.length-1,Math.max(0,Math.floor(t*frames.length)))];
export function enemyActionPose(enemy,config){const a=enemy.def.actionAnimation;if(!a)return null;const e=enemy,d=e.def,age=e.age||0;
 if(e.phase==='tell')return {...a,frame:sample(a.tell,age/(d.tell*difficulty(config).tell))};
 if(e.phase==='attack'){const duration=d.active||(d.behavior==='charger'?.55:.32),impact=d.signature==='leap'?duration*.8:Math.min(.12,duration*.4);return {...a,frame:a.attack[contactIndex(a.attack.length,age,duration,impact,3)]};}
 if(e.phase==='recover'&&e.recoveryFrom==='attack')return {...a,frame:sample(a.recover,age/.35)};
 if(['approach','waiting'].includes(e.phase)&&!e.moving||e.phase==='recover'&&e.recoveryFrom==='entry')return {...a,frame:sample(a.idle,(age/1.4)%1)};
 return null;
}
