// Player: stats from the build, swimming and walking physics, bite, meters.
const GRAV=520;
function approach(v,t,d){return v<t?min(v+d,t):max(v-d,t);}
function boxSolid(st,x,y,w,h){const x0=x-w/2,x1=x+w/2-.01,y0=y-h/2,y1=y+h/2-.01;
  for(let yy=y0;;yy=min(yy+T,y1)){for(let xx=x0;;xx=min(xx+T,x1)){if(solidAt(st,xx,yy))return true;if(xx>=x1)break;}if(yy>=y1)break;}return false;}
// axis-separated move with pixel-accurate contact; o needs x,y,w,h. step: allow climbing small ledges.
function moveBox(st,o,dx,dy,step){let hx=false,hy=false;
  if(dx){o.x+=dx;if(boxSolid(st,o.x,o.y,o.w,o.h)){let up=0;
      if(step)for(const s of(step>1?[4,8,12,16]:[4,8,12])){if(!boxSolid(st,o.x,o.y-s,o.w,o.h)){up=s;break;}}
      if(up)o.y-=up;else{o.x-=dx;const s=sgn(dx);let n=abs(dx);while(n>0){const m=min(1,n);o.x+=s*m;if(boxSolid(st,o.x,o.y,o.w,o.h)){o.x-=s*m;break;}n-=m;}hx=true;}}}
  if(dy){o.y+=dy;if(boxSolid(st,o.x,o.y,o.w,o.h)){o.y-=dy;const s=sgn(dy);let n=abs(dy);while(n>0){const m=min(1,n);o.y+=s*m;if(boxSolid(st,o.x,o.y,o.w,o.h)){o.y-=s*m;break;}n-=m;}hy=true;}}
  return{hx,hy};}
// a pounce: how soon after a dash or jump a bite still counts, how much harder it hits,
// and how far down a land jump-pounce reaches so jumping onto ground prey connects
const POUNCE_T=.4,POUNCE_M=2,POUNCE_DROP=10;
function newPlayer(){return{x:0,y:0,vx:0,vy:0,w:12,h:5,face:1,hp:1,en:100,breath:100,moist:100,inv:0,biteT:0,biteCd:0,dashT:0,dashCd:0,
  onGround:false,inWater:true,wasWater:true,anim:0,hits:[],flop:0,noDmg:9,envT:0,slow:1,dead:false,morph:0};}
function refreshPlayer(){const P=G.P;G.S=calcStats(G.save.build);G.spr=playerSprites(G.save.build);P.w=G.S.w;P.h=G.S.h;
  P.hp=min(P.hp,G.S.hp);P.en=min(P.en,G.S.emax);
  if(G.st)unstick();}
// A body must never stay wedged in terrain (growing in a tunnel, being shoved): move it to the nearest free spot.
function unstick(){const P=G.P,st=G.st;if(!boxSolid(st,P.x,P.y,P.w,P.h))return;
  for(let r=2;r<=160;r+=2)for(const d of[[0,-1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[1,1],[-1,1]]){const x=P.x+d[0]*r,y=P.y+d[1]*r;
    if(x>P.w/2+2&&x<st.pw-P.w/2-2&&y>P.h/2&&!boxSolid(st,x,y,P.w,P.h)){P.x=x;P.y=y;return;}}}
function noticeMul(){const S=G.S,P=G.P;return S.notice*((S.camo&&S.size<2&&P.dashT<=0)?.65:1);}
function envDamage(amt){const P=G.P;if(P.hp>1){P.hp=max(1,P.hp-amt);P.envT+=amt;if(P.envT>=1){P.envT=0;P.hurtFlash=.15;}}P.noDmg=0;}
function hurtPlayer(dmg,sx,e){const P=G.P,S=G.S;if(P.inv>0||P.dead||G.god||tutSafe())return false;if(e&&e.sp)studyGain(e,2);
  const d=max(1,round(dmg*(1-S.armor)));P.hp-=d;P.inv=1;P.noDmg=0;P.hurtFlash=.2;
  P.vx=sgn(P.x-sx||1)*130;P.vy=P.inWater?-40:-110;P.dashT=0;
  G.cam.shake=5;sfx('hurt');pop(P.x,P.y-P.h,'-'+d,'#ff6a5a');burst(P.x,P.y,'#ffffff',6);
  if(e&&S.thorns&&!e.dead)hitEnemy(e,max(1,S.bite*S.thorns),true);
  if(P.hp<1)killPlayer(e&&e.sp?e.id:null);else if(P.hp<S.hp*.4)hint('heal');return true;}
// ---- tap scheme steering ----
// The creature under a finger, with a margin so a thumb can hit small animals.
function tapPick(wx,wy,extra){let best=null,bd=1e9;const m=9+(extra||0);for(const e of G.ents){if(e.dead||e.hidden)continue;
    if(wx<e.x-e.w/2-m||wx>e.x+e.w/2+m||wy<e.y-e.h/2-m||wy>e.y+e.h/2+m)continue;const d=hypot(wx-e.x,wy-e.y);if(d<bd){bd=d;best=e;}}return best;}
// Turns the tap state into a steering direction. A finger held on one creature locks on: the player closes in and bites
// for as long as the finger stays down. Double-tapping a creature locks on at once and dashes/jumps in to pounce.
// A plain touch is a destination, kept after the finger lifts.
function tapAxis(){const tp=Input.tap,P=G.P,S=G.S,cam=G.cam,dt=DT,o={x:0,y:0};tp.bite=false;
  if(tp.down||tp.fresh){const wx=cam.x+(tp.sx-Lay.cx)/Lay.cw*W,wy=cam.y+(tp.sy-Lay.cy)/Lay.ch*H;tp.tx=wx;tp.ty=wy;tp.has=true;tp.stall=0;tp.best=1e9;
    // The creature under the finger when it first lands stays the candidate while the finger keeps still,
    // even though the view scrolls under it as you start to move. Dragging onto a creature also works.
    if(tp.fresh){tp.fresh=false;tp.overE=tapPick(wx,wy,tp.dbl?3:0);tp.overT=0;tp.held=!!tp.overE;
      if(tp.dbl&&tp.overE){tp.lock=tp.overE;tp.plock=P.inWater?.8:1.1;sfx('sel');}
      tp.dbl=false;}
    if(tp.down&&!tp.lock){const still=hypot(tp.sx-tp.x0,tp.sy-tp.y0)<16;
      if(tp.held&&still&&tp.overE&&!tp.overE.dead&&!tp.overE.hidden){tp.overT+=dt;if(tp.overT>=.28){tp.lock=tp.overE;sfx('sel');}}
      else{tp.held=false;const e=tapPick(wx,wy);if(e&&e===tp.overE){tp.overT+=dt;if(tp.overT>=.28){tp.lock=e;sfx('sel');}}else{tp.overE=e;tp.overT=0;}}}}
  if(tp.plock>0){tp.plock-=dt;if(!tp.down&&!Input.press.dash&&(tp.plock<=0||(!P.inWater&&P.onGround&&P.lunge>.2))){tp.plock=0;tp.lock=null;tp.has=false;}}
  if(tp.lock&&(tp.lock.dead||tp.lock.hidden)){tp.lock=null;tp.plock=0;tp.overE=null;tp.overT=0;}
  if(tp.lock){const e=tp.lock,dx=e.x-P.x,dy=e.y-P.y,reach=S.reach+(P.inWater?0:S.reachLand)+P.w/2+e.w/2+3;tp.tx=e.x;tp.ty=e.y;
    const airP=!P.inWater&&!P.onGround&&P.lunge<1.2;
    if(abs(dx)<reach&&dy>-(P.h+e.h)/2-3&&dy<(P.h+e.h)/2+3+(airP?POUNCE_DROP:0)){P.face=sgn(dx)||P.face;tp.bite=true;o.y=P.inWater?clamp(dy/8,-1,1):0;return o;}}
  if(!tp.has)return o;
  const dx=tp.tx-P.x,dy=P.inWater?tp.ty-P.y:0,d=hypot(dx,dy);
  if(d<4){if(!tp.down)tp.has=false;return o;}
  // after the finger lifts, give up on a spot that cannot be reached
  // (rising over a wall counts as progress while the fish keeps going up)
  if(!tp.down){const climb=(tp.blockT||0)>.25&&P.y<tp.climbY-.5;if(climb)tp.climbY=P.y;
    if(d<tp.best-1){tp.best=d;tp.stall=0;}else if(climb)tp.stall=0;else{tp.stall+=dt;if(tp.stall>.8){tp.has=false;return o;}}}
  const k=min(1,d/12);o.x=dx/d*k;o.y=dy/d*k;
  // swimming into a wall towards a spot beyond it: after a moment, rise to get over it rather than stay pinned
  // (or sink, when the spot is close by, lower, and there is room below: that is how a tap finds the mouth of a crack)
  if(P.inWater&&abs(o.x)>.5&&abs(dx)>P.w){if(abs(P.x-(tp.lastX||0))<.15)tp.blockT=(tp.blockT||0)+dt;else tp.blockT=0;tp.lastX=P.x;
    if(tp.blockT>.25){o.y=abs(dx)<40&&dy>P.h&&!solidAt(G.st,P.x,P.y+P.h/2+3)?1:-1;o.x*=.5;}else tp.climbY=P.y;}else{tp.blockT=0;tp.climbY=P.y;}
  return o;}
function updatePlayer(){const P=G.P,S=G.S,st=G.st,dt=DT;
  const a=Lay.tap?tapAxis():axis();let ix=a.x,iy=a.y;const m=hypot(ix,iy);if(m>1){ix/=m;iy/=m;}
  const hop=Lay.tap&&Input.tap.hop;Input.tap.hop=false;
  if(abs(ix)>.25)P.face=sgn(ix);
  P.wasWater=P.inWater;P.inWater=isWater(st,P.x,P.y);
  if(P.inWater!==P.wasWater){splash(P.x,waterTop(st,P.x));if(P.inWater)P.vy*=.45;drawPadButtons();}
  const land=!P.inWater;
  // meters
  const z=G.zone;let slow=1;
  // in a survival chapter the cold bites harder: more energy used, a little slower, and starving there can kill
  const svc=z.cold&&st.def.survival;if(svc){slow*=.9;G.coldT=(G.coldT||0)+dt;}
  P.en=max(0,P.en-S.up*dt*(z.cold?(svc?2.2:1.6):1)*(st.def.hunger||1)*heatDrain());
  const starving=P.en<=0;if(starving){slow*=.8;if(P.hp>S.hp*.25)envDamage(.6*dt);else if(svc){P.hp-=S.hp*.04*dt;P.noDmg=0;P.hurtFlash=max(P.hurtFlash,.05);if(P.hp<1&&!G.god)killPlayer();}hint(svc?'coldsv':'starve');}
  P.noDmg+=dt;if(!starving&&P.noDmg>3&&P.hp<S.hp)P.hp=min(S.hp,P.hp+S.hp*.012*S.regen*dt);
  const needAir=(z.dead&&P.inWater)||(land&&S.lung<1);
  // in a survival chapter, heavy armour burns more oxygen and running out hurts more
  const sv2=!land&&st.def.survival;
  if(needAir&&S.lung<1){P.breath=max(0,P.breath-(land?26:15)*(1-S.lung)*(sv2?1+S.armor*1.5:1)*dt);if(P.breath<=0){envDamage(S.hp*(sv2?.08:.05)*dt);slow*=land?.6:.75;}}
  else P.breath=min(100,P.breath+45*dt);
  if(land&&S.land&&S.dry>0&&!z.rain){P.moist=max(0,P.moist-8.5*S.dry*dt);if(P.moist<=0){envDamage(S.hp*.035*dt);slow*=.75;hint('dry');}}
  else if(!land||S.dry<=0)P.moist=min(100,P.moist+60*dt);
  if(z.fire){envDamage(S.hp*.09*dt);if((G.tick&7)===0)burst(P.x,P.y,'#ffb030',1);}
  P.slow=slow;
  // movement
  if((G.tick&7)===0)unstick();
  let step=false;
  if(P.inWater){const sp=S.swim*slow;
    if(P.dashT>0)P.dashT-=dt;
    else{const ac=400*S.acc*dt;P.vx=approach(P.vx,ix*sp,ac*(ix?1:.55));P.vy=approach(P.vy,iy*sp,ac*(iy?1:.55));}
    if(take('dash')){if(P.dashCd<=0&&P.en>=3){let dx=ix,dy=iy;if(m<.3){dx=P.face;dy=0;}else{dx/=max(m,.01)*1;dy/=max(m,.01)*1;const mm=hypot(dx,dy);dx/=mm;dy/=mm;}
        const v=sp*2.5*S.dashMul;P.vx=dx*v;P.vy=dy*v;P.dashT=.2;P.lunge=0;P.dashCd=S.dashCd;P.en=max(0,P.en-3);sfx('dash');
        for(let i=0;i<5;i++)part(P.x-dx*6,P.y-dy*6+rnd.r(-3,3),-dx*30+rnd.r(-10,10),-dy*30+rnd.r(-10,10),.4,'#e8fbff');hintDone('dash');tutEvent('dash');}}
    if(z.fx)moveBox(st,P,z.fx*dt,0,false);
    step=true;
  }else{P.dashT=0;P.vy=min(P.vy+GRAV*dt,300);const wsp=S.walk*slow*(z.hot?HEAT.slow:1);
    if(P.onGround){P.vx=approach(P.vx,ix*wsp,700*dt);
      if(wsp<12&&abs(ix)>.3){P.flop-=dt;if(P.flop<=0){P.flop=.5;P.vy=-75;P.vx=ix*22;}}
      if(take('dash')||hop){if(S.jump>0){P.vy=-S.jump*(slow<1?.85:1);P.onGround=false;P.lunge=0;sfx('jump');hintDone('jump');}}
      step=true;}
    else{P.vx=approach(P.vx,ix*max(wsp,34)*.9,260*dt);Input.press.dash=0;}
  }
  const r=moveBox(st,P,P.vx*dt,0,step&&(P.inWater?2:P.onGround?1:0));
  // tap scheme: walking into a ledge hops it, since there is no jump button to reach for
  if(Lay.tap&&r.hx&&!P.inWater&&P.onGround&&S.jump>0&&abs(ix)>.3)Input.tap.hop=true;
  if(r.hx)P.vx=0;
  const r2=moveBox(st,P,0,P.vy*dt,false);P.onGround=false;if(r2.hy){if(P.vy>0)P.onGround=true;P.vy=0;}
  P.x=clamp(P.x,P.w/2+2,st.pw-P.w/2-2);if(P.y<P.h/2){P.y=P.h/2;P.vy=max(0,P.vy);}
  // bite
  P.biteCd-=dt;P.dashCd-=dt;P.lunge=(P.lunge===undefined?9:P.lunge)+dt;P.inv-=dt;if(P.hurtFlash>0)P.hurtFlash-=dt;if(P.morph>0)P.morph-=dt;
  if((take('bite')||Input.held.bite||(Lay.tap&&Input.tap.bite))&&P.biteCd<=0){P.biteT=.16;P.biteCd=S.bcd;P.hits.length=0;
    // pounce (playtest, 15 Dec): a bite at the end of a dash, or while still in the air from a jump, hits twice as hard
    const airP=!P.inWater&&!P.onGround&&P.lunge<1.2;
    P.pounce=P.lunge<(Lay.tap?POUNCE_T+.3:POUNCE_T)||airP;P.jumpPounce=airP;
    // one pounce per dash or jump, so it rewards timing and not spamming; the dash stops so a close bite lands
    if(P.pounce){P.lunge=9;if(P.dashT>0){P.dashT=0;P.vx*=.4;P.vy*=.4;}}
    // a quick double-tap pounce (finger lifted) lands one clean bite and lets go
    if(Lay.tap&&Input.tap.plock>0){Input.tap.plock=0;if(!Input.tap.down){Input.tap.lock=null;Input.tap.has=false;}}
    sfx('bite');if(P.inWater&&P.dashT<=0)P.vx+=P.face*34;hintDone('bite');}
  if(P.biteT>0){P.biteT-=dt;const reach=S.reach+(land?S.reachLand:0)+5,bx0=P.face>0?P.x:P.x-P.w/2-reach,bx1=P.face>0?P.x+P.w/2+reach:P.x,by0=P.y-P.h/2-4,by1=P.y+P.h/2+4+(P.jumpPounce?POUNCE_DROP:0);
    const dmg=S.bite*(P.inWater?S.biteWater:1)*(starving?.8:1)*(P.pounce?POUNCE_M:1);
    for(const e of G.ents){if(e.dead||e.hidden||P.hits.includes(e))continue;
      if(e.x+e.w/2>bx0&&e.x-e.w/2<bx1&&e.y+e.h/2>by0&&e.y-e.h/2<by1){P.hits.push(e);hitEnemy(e,dmg,false,P.pounce);}}}
  else{P.pounce=false;P.jumpPounce=false;}
  // animation: a fast metabolism beats the tail quicker, a slow one lazier
  const bt=G.save.build.t,met=bt.fastmet?1.5:bt.slowmet?.65:1;
  const mv=hypot(P.vx,P.vy);P.anim+=dt*met*(P.inWater?(3+mv*.09):(P.onGround?mv*.16:2));
  if(P.inWater&&(G.tick%50)===0&&rnd()<.5)part(P.x+P.face*P.w*.4,P.y-2,rnd.r(-4,4),-14,1.2,'#d8f6ff',-6);
  traitFx(mv);
}
// Things you can see your hidden traits doing. Looks only: none of this changes the rules.
function traitFx(mv){const P=G.P,S=G.S,st=G.st,bt=G.save.build.t,mx=P.x+P.face*P.w*.45;
  // lungs or an air pouch: gulp air at the surface; a trail of held-air bubbles in dead water
  if(S.lung>0&&P.inWater){const top=waterTop(st,P.x);
    if(P.y-top<P.h/2+5){P.gulpT=(P.gulpT||0)-DT;if(P.gulpT<=0){P.gulpT=1.6;for(let i=0;i<6;i++)part(mx+rnd.r(-4,4),top,rnd.r(-24,24),rnd.r(-60,-20),.45,'#e8fbff',260);for(let i=0;i<4;i++)part(mx+rnd.r(-2,2),P.y+2+i*2,rnd.r(-3,3),-22-i*4,.9,'#ffffff',-6);}}
    else if(G.zone.dead&&(G.tick%24)===0)part(mx,P.y-1,rnd.r(-3,3),-18,1.4,'#c8ecff',-4);}
  // fast metabolism: little speed streaks behind you when moving quickly
  if(bt.fastmet&&mv>(P.inWater?S.swim:S.walk)*.6&&(G.tick%5)===0)part(P.x-P.face*P.w*.5,P.y+rnd.r(-P.h/3,P.h/3),-P.face*40,0,.25,'#ffd8a8');
  // camouflage: fade into the background while keeping still (the rules already make you harder to notice)
  const hide=S.camo&&S.size<2&&P.dashT<=0&&mv<10;P.camoA=approach(P.camoA===undefined?1:P.camoA,hide?.5:1,DT*1.5);
  // hatching after a respawn
  if(G.hatch){const h=G.hatch;
    // moving straight away cracks the egg at once, so you never steer an animal you cannot see
    if(h.t>.46&&hypot(P.x-h.x,P.y-h.y)>2){h.t=.46;h.x=P.x;h.y=P.y;}
    const was=h.t;h.t-=DT;if(was>.45&&h.t<=.45){burst(h.x,h.y,h.k===1?'#ffd23a':'#fbf8ee',10);sfx('cp');pop(h.x,h.y-10,'Hatched!','#fff6c0');}if(h.t<=0)G.hatch=null;}
  if(G.earT>0)G.earT-=DT;}
function drawHatch(){const h=G.hatch;if(!h)return;const cam=G.cam,eg=ITEM.eggs[h.k];
  if(h.t>.45){const wob=h.t<.9?((G.tick>>2)&1?1:-1):0;blit(eg,h.x-cam.x+wob,h.y-cam.y);}
  else{ctx.fillStyle=h.k===1?'#ffd23a':'#fbf8ee';ctx.fillRect(round(h.x-cam.x-4),round(h.y-cam.y+2),3,2);ctx.fillRect(round(h.x-cam.x+2),round(h.y-cam.y+1),3,2);}}
// sound waves by your head when your ears pick up a hidden or swooping hunter
function drawEars(){const P=G.P,cam=G.cam;if(!(G.earT>0)||P.dead)return;const d=G.earDir||1,x=round(P.x-cam.x+d*(P.w/2+3)),y=round(P.y-cam.y-P.h/2-3);
  ctx.fillStyle='#ffe060';for(let k=0;k<3;k++){if(((G.earT*6)|0)%3<k)continue;const r=2+k*2;for(let j=-r;j<=r;j++)ctx.fillRect(x+d*(r-abs(j)>>1)+d*k*2,y+j,1,1);}}
function drawPlayer(){const P=G.P,cam=G.cam;if(P.dead)return;drawHatch();drawEvoEgg();if(G.hatch&&G.hatch.t>.45||evoHides())return;drawEars();if(P.inv>0&&((G.tick>>2)&1)&&P.hp>0&&!G.hatch&&!G.evoMo&&!G.lastSwim)return;
  const f=floor(P.anim)&3,s=(P.biteT>0?G.spr.o:G.spr.f)[f];
  let y=P.y;if(!P.inWater&&s.feet)y=P.y+P.h/2-s.feet;
  const white=P.hurtFlash>0||(P.morph>0&&((G.tick>>1)&1));
  if(P.camoA<1)ctx.globalAlpha=P.camoA;blit(s,P.x-cam.x,y-cam.y,P.face<0,white);ctx.globalAlpha=1;
  if(P.morph>0){ctx.fillStyle='#fff8c0';for(let i=0;i<6;i++){const a=G.time*6+i,rr=(1-P.morph)*26+6;ctx.fillRect(round(P.x-cam.x+cos(a)*rr),round(P.y-cam.y+sin(a)*rr),1,1);}}}
