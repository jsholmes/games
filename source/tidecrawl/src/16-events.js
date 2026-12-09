// Environment event: wildfire (coal swamp). Warned in advance, cannot kill, leaves roasted food.
function updateFire(){const f=G.fire,d=G.st.def.fire,P=G.P,st=G.st;if(f.done)return;
  if(!f.on){if(!f.warned&&P.x>d.c0*T+40){f.warned=true;f.t=3.4;banner('Lightning!','Wildfire: run, or shelter in water',3.4);sfx('warn');f.flash=.5;}
    if(f.warned){f.t-=DT;if(f.flash>0)f.flash-=DT;if(f.t<=0){f.on=true;f.x=max(d.c0*T-30,P.x-230);}}return;}
  f.x+=d.speed*DT;if((G.tick%45)===0&&abs(f.x-P.x)<W)sfx('fire');
  for(const e of G.ents){if(e.dead||e.sp.boss||e.sp.trample||e.sp.ai==='fly')continue;if(e.x<f.x&&e.x>f.x-26&&!isWater(st,e.x,e.y)){e.roast=true;killEnemy(e,true);}}
  if(f.x>d.c1*T){f.on=false;f.done=true;banner('The fire burns out','Roasted food lies in the ash',3);}}
function drawFire(){const f=G.fire,cam=G.cam,st=G.st;
  if(!f.on){if(f.flash>0&&((G.tick>>2)&1)){ctx.fillStyle='rgba(255,255,240,.5)';ctx.fillRect(0,0,W,H);}return;}
  const x1=f.x-cam.x,x0=x1-72;if(x1<-10||x0>W+10)return;
  ctx.fillStyle='rgba(255,120,20,.16)';ctx.fillRect(x0,0,72,H);
  for(let x=floor(max(0,x0));x<min(W,x1);x+=2){const wx=x+cam.x,gy=groundBelow(st,wx,0);if(gy>waterTop(st,wx)+1)continue;
    const k=(wx-(f.x-72))/72,hh=(6+hash2(wx>>1,floor(G.time*9))*16)*(.35+k*.65),y=gy-cam.y;
    ctx.fillStyle='#d83818';ctx.fillRect(x,y-hh,2,hh);ctx.fillStyle='#f89020';ctx.fillRect(x,y-hh*.7,2,hh*.7);ctx.fillStyle='#fff090';ctx.fillRect(x,y-hh*.3,2,hh*.3);
    if(hash2(wx,G.tick>>2)<.04)part(wx,gy-hh,rnd.r(-6,6),-30,.8,'#ffc040',-20);}
  ctx.fillStyle='rgba(20,14,10,.28)';const d=st.def.fire,bx=max(0,d.c0*T-30-cam.x);if(x0>bx)ctx.fillRect(bx,0,x0-bx,H);}
