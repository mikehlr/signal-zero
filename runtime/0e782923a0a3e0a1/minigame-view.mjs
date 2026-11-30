export function drawMiniObjects(ctx,r,cache,drawTool){const m=r.mini;if(!m)return;const atlas=cache.get(m.artUrl);
 function sprite(frame,x,y,width,face=1,angle=0){if(!atlas)return false;const sw=atlas.naturalWidth/4,sh=atlas.naturalHeight/4,height=width*sh/sw;ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.rotate(angle);ctx.drawImage(atlas,frame%4*sw,Math.floor(frame/4)*sh,sw,sh,-width/2,-height*.93,width,height);ctx.restore();return true;}
 for(const q of m.objects){if(!q.kind)continue;const x=q.x-r.camera,y=q.y-q.z;ctx.save();if(q.warning>0){const xx=q.kind==='rock'?x:q.dir===1?30:930;ctx.strokeStyle='#ffd58d';ctx.lineWidth=3;ctx.beginPath();if(q.kind==='rock')ctx.ellipse(xx,q.y,36,11,0,0,Math.PI*2);else{ctx.moveTo(xx-q.dir*8,q.y-24);ctx.lineTo(xx+q.dir*8,q.y-12);ctx.lineTo(xx-q.dir*8,q.y);}ctx.stroke();ctx.restore();continue;}
 const frame=({log:4+Math.floor(q.age*10)%4,rock:q.broken?10:q.z<130?9:8,cart:11,fly:12+Math.floor(q.age*12)%4,rider:q.rider?Math.floor(q.age*10)%2:2})[q.kind],width=({log:70,rock:q.broken?48:66,cart:140,fly:46,rider:125})[q.kind];
 if(frame!==undefined&&sprite(frame,x,y,width,q.dir||1)){}else if(!drawTool(ctx,r.config.campaign.toolsUrl,cache,q.kind==='lantern'?4:5,x,y,45)){ctx.fillStyle='#86e9e4';ctx.beginPath();ctx.arc(x,y-15,12,0,Math.PI*2);ctx.fill();}
 if(q.ejected&&q.ejected.age<1){const e=q.ejected;ctx.globalAlpha=Math.max(0,1-Math.max(0,e.age-.65)/.35);sprite(3,e.x-r.camera,e.y-e.z,65,q.dir||1,-e.age*3);}
 ctx.restore();}
}
