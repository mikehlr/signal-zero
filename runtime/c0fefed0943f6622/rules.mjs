// Shared editable rules: studio, CLI, runtime and acceptance checks use the same definitions.
const definitions={
 story:[['typewriterSpeed',37,10,100]],
 movement:[['jumpImpulse',310,100,600],['gravity',760,200,1600],['runMultiplier',1.5,1,3],['depthMultiplier',.55,.2,1],['walkStride',144,50,350],['runStride',112,50,350],['airAttacks',1,1,4],['heldTransition',.16,.08,.4],['manualPickup',false],['dropOnHit',false],['dropOnSpecial',false],['liftSeconds',.23,.1,.6],['throwSeconds',.34,.2,.8],['throwRelease',.095,.05,.3]],
 punch:[['duration',.29,.1,1.5],['windup',.10,.01,.6],['cooldownMultiplier',.83,.5,2],['lane',27,10,80],['damageMultiplier',1,.1,5],['force',1,.1,4]],
 kick:[['duration',.46,.2,1.5],['windup',.17,.01,.8],['cooldown',.43,.2,2],['extraRange',25,0,100],['lane',29,10,80],['damageMultiplier',1.3,.1,5],['force',1.6,.1,4]],
 air:[['duration',.46,.2,1.5],['windup',.17,.01,.8],['damageMultiplier',1.5,.1,5],['extraRange',25,0,100],['lane',30,10,80]],
 combo:[['window',.85,.2,2],['finisherMultiplier',1.35,1,4],['finisherForce',1.4,1,4],['inputBuffer',.16,.02,.4]],
 defense:[['blockDamage',.22,0,1],['parryWindow',.16,0,.4],['parryEnergy',5,0,30],['dodgeDuration',.25,.1,.8],['dodgeCooldown',.7,.25,3],['dodgeSpeed',300,100,600],['shieldReduction',.3,.1,1],['shieldBreak',1.4,.2,4]],
 special:[['holdSeconds',.65,.3,1.5],['duration',.65,.3,2],['windup',.2,.05,.8],['cooldown',.8,.3,3],['radialRange',155,50,400],['waveRange',240,100,600],['lane',85,20,150],['damageMultiplier',2.2,1,5],['force',2.2,1,4],['invulnerability',.32,0,1],['energyRegen',2.4,0,20]],
 team:[['enabled',false],['window',.65,.1,2],['range',110,40,300],['depth',32,10,80],['cooldown',8,2,30],['damage',14,1,80],['bossDamage',8,1,50]],
 life:[['startEnergy',65,0,100],['respawnDelay',.9,.2,3],['respawnHeight',180,80,400],['respawnSpeed',320,100,700],['respawnInvulnerability',2,0,5],['shockRange',120,30,250],['shockDamage',15,1,80],['maxLives',5,3,9],['maxHp',160,100,500]],
 easy:[['pickupHeal',0,0,100],['soloHelp',false],['enemyHealth',.8,.2,3],['bossHealth',.8,.2,3],['incoming',.6,.1,5],['speed',.85,.5,2],['tell',1.25,.5,3],['rest',1,.4,3],['stageHealth',0,0,100],['gateHeal',0,0,40],['energyGain',0,0,20],['extraUnits',0,0,4],['attackBudget',1,1,8]],
 normal:[['pickupHeal',0,0,100],['soloHelp',true],['enemyHealth',1,.2,3],['bossHealth',1,.2,3],['incoming',1,.1,5],['speed',1,.5,2],['tell',1,.5,3],['rest',1,.4,3],['stageHealth',0,0,100],['gateHeal',0,0,40],['energyGain',0,0,20],['extraUnits',0,0,4],['attackBudget',2,1,8]],
 hard:[['pickupHeal',0,0,100],['soloHelp',true],['enemyHealth',1.2,.2,4],['bossHealth',1.2,.2,4],['incoming',1.55,.1,5],['speed',1.12,.5,2],['tell',.8,.4,3],['rest',1,.4,3],['stageHealth',0,0,100],['gateHeal',0,0,40],['energyGain',0,0,20],['extraUnits',1,0,4],['attackBudget',3,1,8]],
 enemy:[['pressure',1,1,1.8],['coopHp',1,1,2],['attackBudgetEnabled',false],['recoveryBonus',1,1,2],['rearBonus',1,1,2],['knockback',140,50,400],['koKnockback',210,80,500],['lift',95,0,250],['koLift',160,50,300],['gravity',520,200,1000],['stun',.5,.1,1.5],['koDuration',1.8,.8,4],['blinkStart',.65,.2,2],['blinkFrequency',12,2,20]],
 bomb:[['fuse',1.6,.6,4],['radius',95,30,180],['damage',18,1,60],['speed',180,50,350],['lift',170,50,300],['deflect',true],['deflectSpeed',260,100,500]],
 loot:[['coin',10,1,100],['enemyCoin',8,0,100],['clearCoin',15,0,100],['heal',15,1,100],['energy',25,1,100],['blastDamage',45,10,120],['blastRadius',145,50,300],['blastPlayerDamage',15,0,50],['debrisCount',9,3,24],['blink',true]],
 collection:[['pageSize',6,3,12],['cardEnergy',20,0,100],['setScore',500,0,5000],['setEnergy',100,0,100],['persistentWallet',false],['pulseCount',3,2,8],['pulseHeal',20,0,80],['pulseEnergy',35,0,100],['pulseCoins',2,0,30],['noticeSeconds',3.2,1.5,6]],
 challenge:[['warning',.9,.4,2],['easyDuration',46,20,120],['normalDuration',54,20,120],['hardDuration',62,20,120],['easyDamage',.75,.2,2],['normalDamage',1,.2,2],['hardDamage',1.15,.2,3],['easyTarget',.8,.4,2],['normalTarget',1,.4,2],['hardTarget',1.2,.4,2],['windExposure',1.4,.5,3],['reward',15,0,100]],
 world:[['cameraEase',520,0,900],['encounterLead',270,0,350],['dayCycle',false],['nightBrightness',.18,.08,.5],['lampRadius',170,50,300],['lightningSeconds',13,6,40],['fogOpacity',.13,0,.35],['weatherIntensity',1,0,2],['nearMidParallax',.64,.3,.85],['foregroundParallax',1.12,1,1.4]],
 input:[['deadzone',.18,.05,.4],['runThreshold',.9,.65,1],['menuRepeat',220,100,500],['haptics',true]],
 quality:[['walkFrames',8,4,24],['runFrames',8,4,24],['airFrames',8,4,24],['specialFrames',8,4,24],['punchFrames',4,3,24],['kickFrames',4,3,24],['reactionFrames',4,2,12],['strictAnimation',false]]
};
export const RULES=Object.entries(definitions).flatMap(([group,fields])=>fields.map(([name,value,min,max])=>({key:group+'.'+name,group,name,default:value,type:typeof value,min,max})));
const byKey=Object.fromEntries(RULES.map(d=>[d.key,d]));
export function rule(config,key){return config?.campaign?.rules?.[key]??config?.rules?.[key]??byKey[key]?.default;}
export function enemyPacing(config){
 const pressure=rule(config,'enemy.pressure');
 const base=difficulty(config);
 return {...base,pressure,approach:base.speed*(1+(pressure-1)*1.3),tell:base.tell/Math.sqrt(pressure),rest:base.rest/pressure,recovery:.35/pressure};
}
export function difficulty(config,name=config?.difficulty||'easy'){return Object.fromEntries(['pickupHeal','soloHelp','enemyHealth','bossHealth','incoming','speed','tell','rest','stageHealth','gateHeal','energyGain','extraUnits','attackBudget'].map(k=>[k,rule(config,name+'.'+k)]));}
export function validateRules(values){if(values===undefined)return [];if(!values||typeof values!=='object'||Array.isArray(values))return ['Invalid arcade rules'];return Object.entries(values).flatMap(([key,value])=>{const d=byKey[key];return !d||typeof value!==d.type||d.type==='number'&&(!Number.isFinite(value)||value<d.min||value>d.max)?['Invalid arcade rule '+key]:[]});}
export function animationCoverage(c){const r=c.actionRegistration||{},motion=c.motionRegistration||{},a=c.animations||{};return {walk:new Set(a.walk?.frames||Array.from({length:c.frames||0},(_,i)=>i)).size,run:new Set(a.run?.frames||motion.runFrames||c.runFrames||[]).size,punch:new Set(r.punchFrames||c.attackFrames||[]).size,kick:new Set(r.kickFrames||[]).size,air:new Set(a.airkick?.frames||motion.airKickFrames||r.airKickFrames||c.airAttackFrames||[]).size,special:new Set(a.special?.frames||motion.specialFrames||r.specialFrames||[]).size,heldWalk:a.heldWalk?.frames?.length||(c.heldAsset?c.heldRegistration?.frames||0:0),heldIdle:a.heldIdle?.frames?.length||0,heldStart:a.heldStart?.frames?.length||0,heldStop:a.heldStop?.frames?.length||0,heldAttack:a.heldPunch?.frames?.length||c.heldRegistration?.attackFrames?.length||0,heldAir:a.heldAir?.frames?.length||0,heldLift:a.heldLift?.frames?.length||0,heldThrow:a.heldThrow?.frames?.length||0};}
