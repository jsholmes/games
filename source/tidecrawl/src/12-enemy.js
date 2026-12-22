// Creatures: spawning, behaviour (swim, crawl, drift, ambush, walk, fly, boss), damage, drops.
const sprCache={};
function sprOf(id){let s=sprCache[id];if(s)return s;const sp=SPECIES[id],n=sp.fr||(sp.d==='vert'?4:2),np=sp.poses||(sp.d==='vert'?2:1);s=[];
  for(let p=0;p<np;p++){s.push([]);for(let f=0;f<n;f++)s[p].push(sp.d==='vert'?drawVert(sp.look,f,p===1):DRAW[sp.d](sp.look||{},f,p));}
  return sprCache[id]=s;}
function spawnEnemy(id,x,y,grp){const sp=SPECIES[id];
  const e={sp,id,x,y,vx:0,vy:0,w:sp.w,h:sp.h,hp:sp.hp,mhp:sp.hp,face:rnd()<.5?1:-1,st:'idle',t:rnd()*2,hx:x,hy:y,anim:rnd()*4,flash:0,cd:rnd(),
    grp,pose:0,mad:0,dead:false,tx:x,ty:y,hidden:false,ph:rnd()*TAU};
  if(sp.ai==='ambush'){e.st='hide';e.hidden=true;}
  if(sp.boss&&sp.boss.lurk){e.st='lurk';e.hidden=true;}
  G.ents.push(e);return e;}
function spawnPoint(st,sp,c0,c1){// find a fitting spot for a species between two columns
  for(let i=0;i<40;i++){const c=rnd.i(c0,c1),x=c*T+4,fy=st.floor[clamp(c,0,st.w-1)]*T,wt=st.wt[clamp(c,0,st.w-1)];
    const ai=sp.ai,wet=fy>wt+10;
    if(ai==='crawl'||ai==='ambush'){if(sp.landOnly&&wet)continue;if(sp.waterOnly&&!wet)continue;return{x,y:fy-sp.h/2};}
    if(ai==='walk'){if(wet)continue;return{x,y:fy-sp.h/2};}
    if(ai==='fly')return{x,y:min(fy,wt)-(sp.low?rnd.r(34,56):rnd.r(56,92))};
    if(!wet||fy-wt<sp.h+14)continue;const y=rnd.r(wt+sp.h/2+6,fy-sp.h/2-6);if(!solidAt(st,x,y)&&!solidAt(st,x-sp.w/2,y)&&!solidAt(st,x+sp.w/2,y))return{x,y};}
  return null;}
function los(st,x0,y0,x1,y1){const d=hypot(x1-x0,y1-y0),n=ceil(d/8);for(let i=1;i<n;i++){const t=i/n;if(solidAt(st,x0+(x1-x0)*t,y0+(y1-y0)*t))return false;}return true;}
function detects(e,range){const P=G.P;if(P.dead)return false;const d=hypot(P.x-e.x,P.y-e.y);
  if(d>(range||e.sp.aggro||60)*noticeMul()*(e.mad>0?1.6:1))return false;
  const ai=e.sp.ai,sw=ai==='swim'||(ai==='boss'&&!e.sp.boss.gnd);
  if(sw&&!e.sp.amph&&!P.inWater)return false;if(ai==='walk'&&P.inWater&&!e.sp.amph)return false;if(ai==='fly'&&P.inWater)return false;
  return los(G.st,e.x,e.y,P.x,P.y);}
function touching(e,m){const P=G.P;m=m||0;return abs(P.x-e.x)<(P.w+e.w)/2+m-2&&abs(P.y-e.y)<(P.h+e.h)/2+m-2;}
// Armour comes in two kinds. Light armour (sp.armor alone) only takes some of the sting out of a bite.
// A hard shell (sp.shell, or any armoured animal curled into a ball) stops a bite dead unless your jaws crack shells
// (S.pierce >= SHELL_CRACK: Crushing plates, Rows of teeth). Where the real animal had a weak moment, so does this one:
// arthropods with sp.molt shed their shell now and then and stay soft for a while; sp.bareTail has no armour behind.
const SHELL_CRACK=.5,MOLT={soft:9,gap:[28,48],first:[6,26],shed:22};
function cracksShells(){return G.S.pierce>=SHELL_CRACK;}
function shellOf(e){const sp=e.sp;if(sp.boss)return{arm:0,hard:false};
  if(e.soft>0)return{arm:0,hard:false,soft:true};
  // curled up: a hard-shelled animal is sealed shut; a thin-shelled one (Olenoides) only gets harder to dent
  if(e.st==='curl')return{arm:.75,hard:!!sp.shell};
  if(sp.bareTail&&tailSide(e))return{arm:0,hard:false,tail:true};
  return{arm:sp.armor||0,hard:!!sp.shell};}
// are you at its bare tail? Decided with a margin either way, so the mark over it does not flicker as you move
function tailSide(e){const P=G.P,rel=(P.x-e.x)*e.face;
  if(abs(P.x-e.x)>e.w+40||abs(P.y-e.y)>40)return e.behind=false;
  if(rel<-e.w*.25)e.behind=true;else if(rel>-e.w*.05)e.behind=false;return!!e.behind;}
function hitEnemy(e,dmg,thorn,pounce){const P=G.P,S=G.S,sp=e.sp;if(e.dead)return;if(!thorn)studyGain(e,2);let d=dmg,clink=false;
  const sh=shellOf(e),arm=sh.arm;
  if(sh.hard&&!thorn&&!cracksShells()){shellBounce(e);return;}
  if(arm)d*=1-arm*(1-min(1,S.pierce));
  if(sp.boss&&!thorn){const B=sp.boss,front=sgn(P.x-e.x)===e.face;
    if(B.headOnly&&(P.x-e.x)*e.face<e.w*.18){d*=.15+S.pierce*.2;clink=true;}
    else if(B.front<1&&front&&e.st!=='rest'){d*=B.front+(1-B.front)*S.pierce*.6;clink=true;}
    // a sun-warmed boss is hurt most while it lies cooling in the mud; others while they rest after a charge
    if(B.warm){if(e.flop>0)d*=2;}else if(e.st==='rest')d*=1.4;}
  d=max(1,round(d));e.hp-=d;e.flash=.12;e.mad=8;
  if(!thorn){G.hitstop=pounce?.08:.045;G.cam.shake=max(G.cam.shake,pounce?4:2);if(clink)sfx('clink');else chomp(sp);}
  if(pounce&&!clink){pop(e.x,e.y-e.h/2-28,'POUNCE!','#ffd860',{sc:2,out:'#201000',t:1.05});hintDone('pounce');if(P.jumpPounce)hintDone('pounceLand');}
  pop(e.x,e.y-e.h/2-4,(clink?'':'')+d,clink?'#c8d0e0':'#fff2a0');burst(e.x+rnd.r(-3,3),e.y,clink?'#d8e0f0':'#fff6c8',clink?3:5);
  if(!sp.boss&&!pounce&&sp.ai!=='ambush'&&sp.ai!=='crawl'){e.vx+=sgn(e.x-P.x||1)*70;}
  if(sp.curl&&e.st!=='curl'&&e.hp>0){e.st='curl';e.t=2.2;e.pose=1;}
  if(e.st==='lurk'){e.st='rest';e.t=.5;e.hidden=false;}
  if(e.hp<=0){killEnemy(e);if(!thorn)tutEvent('bite');}}
// a bite that bounces off a hard shell: a clink, a 0, and no harm done
function shellBounce(e){const P=G.P,sp=e.sp;e.mad=8;e.flash=.06;G.hitstop=.03;G.cam.shake=max(G.cam.shake,1);sfx('clink');
  // one "0" at a time over the shell, refreshed by more bites, so mashing does not stack a blob of them
  const old=G.pops.find(p=>p.shell===e);if(old){old.t=.9;old.y=e.y-e.h/2-4;old.x=e.x;}else{pop(e.x,e.y-e.h/2-4,'0','#e8eef8');G.pops[G.pops.length-1].shell=e;}
  burst(e.x+sgn(P.x-e.x)*e.w*.3,e.y,'#d8e0f0',4);
  if(sp.ai!=='ambush'&&sp.ai!=='crawl')e.vx+=sgn(e.x-P.x||1)*50;
  if(sp.curl&&e.st!=='curl'){e.st='curl';e.t=2.2;e.pose=1;}
  // the first time ever, say what happened (unless the animal's own tip, which says the same, is on screen right now)
  if(!G.bot&&!G.tut&&G.save&&!G.save.hints.shell&&!(G.hintCur&&G.hintCur.t>1.5)){G.save.hints.shell=1;hintText('Clink! Your bite bounced off. That shell is too hard for your jaws.',6);}
  else nudgeClink(e);}
// arthropods grow by shedding their shell: the empty one is left behind, and the animal stays soft for a while
function updateMolt(e){const sp=e.sp,dt=DT;if(e.shed){e.shed.t-=dt;if(e.shed.t<=0)e.shed=null;}if(!sp.molt)return;
  if(e.soft>0){e.soft-=dt;return;}if(e.st==='curl')return;
  if(e.moltT===undefined)e.moltT=rnd.r(MOLT.first[0],MOLT.first[1]);
  e.moltT-=dt;if(e.moltT>0)return;
  e.moltT=rnd.r(MOLT.gap[0],MOLT.gap[1]);e.soft=MOLT.soft;e.shed={x:e.x,y:e.y,face:e.face,t:MOLT.shed};
  const sx=e.x-G.cam.x;if(sx>-10&&sx<W+10&&!G.bot)pop(e.x,e.y-e.h/2-6,'molting','#e8eef8');}
function killEnemy(e,quiet){const sp=e.sp;e.dead=true;
  if(e===G.boss){const sv=G.save;if(!quiet)sv.kills[e.id]=(sv.kills[e.id]||0)+1;G.bossDown=true;const first=!sv.beaten[e.id];sv.beaten[e.id]=1;saveGame();bossFall(e,first);return;}
  burst(e.x,e.y,'#ffffff',10);burst(e.x,e.y,'#ffd0b0',6);
  const n=sp.ep<8?1:sp.ep<30?2:sp.ep<100?3:6;let left=sp.ep;
  for(let i=0;i<n;i++){const v=i===n-1?left:max(1,round(sp.ep/n));left-=v;dropMeat(e.x+rnd.r(-e.w*.3,e.w*.3),e.y+rnd.r(-3,3),v,n>2?2:sp.ep>=10?1:0,e.roast);}
  if(!quiet){const sv=G.save;sv.kills[e.id]=(sv.kills[e.id]||0)+1;}
  if(e.grp)G.respawns.push({grp:e.grp,t:rnd.r(28,44)});}
function dropMeat(x,y,ep,size,roast){G.meats.push({x,y,vx:rnd.r(-22,22),vy:rnd.r(-30,-6),ep,size:size||0,t:26,roast:!!roast,bob:rnd()*6});}
function enemyBite(e,range){// shared wind-up -> lunge -> back-off attack for ordinary hunters
  const P=G.P,sp=e.sp,dt=DT;
  if(e.st==='wind'){e.t-=dt;e.vx*=.8;e.vy*=.8;e.pose=1;if(e.t<=0){const d=hypot(e.tx-e.x,e.ty-e.y)||1;e.vx=(e.tx-e.x)/d*sp.spd*3.4;e.vy=sp.ai==='walk'?0:(e.ty-e.y)/d*sp.spd*3.4;e.st='lunge';e.t=.26;}return true;}
  if(e.st==='lunge'){e.t-=dt;if(touching(e)&&hurtPlayer(sp.dmg,e.x,e))e.t=0;if(e.t<=0){e.st='back';e.t=.8;e.pose=0;}return true;}
  if(e.st==='back'){e.t-=dt;const s=sgn(e.x-P.x||1);e.vx=approach(e.vx,s*sp.spd*.9,200*dt);if(sp.ai!=='walk')e.vy=approach(e.vy,-10,100*dt);if(e.t<=0){e.st='idle';e.cd=.7;}return true;}
  return false;}
function updateEnemy(e){const sp=e.sp,P=G.P,st=G.st,dt=DT,ai=sp.ai;
  updateMolt(e);
  e.anim+=dt*(3+hypot(e.vx,e.vy)*.08);if(e.flash>0)e.flash-=dt;if(e.cd>0)e.cd-=dt;if(e.mad>0)e.mad-=dt;
  const dx=P.x-e.x,dy=P.y-e.y,dist=hypot(dx,dy);
  if(ai==='swim'){
    if(!enemyBite(e)){e.pose=0;
      const hunt=(sp.mood==='hunt'||(sp.mood==='terr'&&e.mad>0))&&sp.dmg&&detects(e);
      const flee=!hunt&&((sp.mood==='shy'&&dist<50&&P.inWater)||(e.mad>0&&sp.mood!=='hunt'&&sp.mood!=='terr'&&dist<90));
      let tvx=0,tvy=0;
      if(hunt){tvx=dx/dist*sp.spd*1.25;tvy=dy/dist*sp.spd*1.25;
        if(dist<(e.w+P.w)/2+12&&e.cd<=0){e.st='wind';e.t=.32;e.tx=P.x;e.ty=P.y;e.flash=.1;}}
      else if(flee){tvx=-dx/dist*sp.spd*1.7;tvy=-dy/dist*sp.spd*1.2+(e.y>e.hy?-10:10);}
      else{e.t-=dt;if(e.t<=0||hypot(e.tx-e.x,e.ty-e.y)<6){e.t=rnd.r(1.5,4);for(let i=0;i<6;i++){const tx=e.hx+rnd.r(-70,70),ty=e.hy+rnd.r(-34,34);if(isWater(st,tx,ty-sp.h/2-3)&&!solidAt(st,tx,ty+sp.h/2+2)){e.tx=tx;e.ty=ty;break;}}}
        const d=hypot(e.tx-e.x,e.ty-e.y)||1;if(d>4){tvx=(e.tx-e.x)/d*sp.spd*.55;tvy=(e.ty-e.y)/d*sp.spd*.55;}}
      e.vx=approach(e.vx,tvx,160*dt);e.vy=approach(e.vy,tvy,160*dt);}
    if(abs(e.vx)>4)e.face=sgn(e.vx);
    let nx=e.x+e.vx*dt,ny=e.y+e.vy*dt;const lead=e.w*.4*sgn(e.vx);
    if(!isWater(st,nx+lead,e.y)||G.inDead(nx+lead,e.y)){e.vx*=-.6;nx=e.x;e.t=0;}
    if(!isWater(st,nx,ny-sp.h/2-2)||solidAt(st,nx,ny+sp.h/2+1)){e.vy*=-.6;ny=e.y;e.t=0;}
    e.x=nx;e.y=ny;
  }else if(ai==='crawl'||ai==='walk'){
    const walk=ai==='walk';let spd=sp.spd,dir=e.face;
    if(e.st==='curl'){e.t-=dt;if(e.t<=0){e.st='idle';e.pose=0;}spd=0;}
    else if(walk&&enemyBite(e)){spd=0;const nx=e.x+e.vx*dt;if(!isWater(st,nx,e.y+e.h/2-2)&&!solidAt(st,nx+sgn(e.vx)*e.w/2,e.y-2))e.x=nx;}
    else{e.pose=0;
      const hunt=walk&&sp.dmg&&(sp.mood==='hunt'||(sp.mood==='terr'&&e.mad>0))&&abs(dy)<40&&detects(e);
      if(hunt){dir=sgn(dx)||1;spd*=1.5;if(abs(dx)<(e.w+P.w)/2+10&&e.cd<=0){e.st='wind';e.t=.36;e.tx=P.x;e.ty=e.y;e.flash=.1;spd=0;}}
      else if((e.mad>0||(sp.mood==='shy'&&dist<46))&&!sp.trample){dir=-sgn(dx)||1;spd*=2;}
      else if(abs(e.x-e.hx)>(sp.range||70))dir=sgn(e.hx-e.x);
      else{e.t-=dt;if(e.t<=0){e.t=rnd.r(2,5);if(rnd()<.4)dir=-dir;}}
      e.face=dir;const nx=e.x+dir*spd*dt,gy=groundBelow(st,nx+dir*e.w*.3,e.y-10),cur=e.y+e.h/2;
      const blocked=abs(gy-cur)>10||nx<8||nx>st.pw-8||(walk&&gy>waterTop(st,nx)+3)||(!walk&&sp.waterOnly!==0&&st.def.sea!=null&&gy<st.wt[0]+6);
      if(blocked){e.face=-dir;e.t=rnd.r(1,3);if(abs(e.x-e.hx)>(sp.range||70)+30)e.hx=e.x;}else{e.x=nx;e.y+=(gy-e.h/2-e.y)*.4;}
      if(sp.hop&&spd>sp.spd)e.y-=abs(sin(G.time*14+e.ph))*5;
      if(sp.trample&&spd>0&&e.cd<=0&&touching(e)&&(P.x-e.x)*e.face>e.w*.22){if(hurtPlayer(sp.dmg,e.x,e))e.cd=1.4;}}
  }else if(ai==='drift'){e.ph+=dt;e.y=e.hy+sin(e.ph*.9)*14;e.x=e.hx+sin(e.ph*.23)*18;
    if(sp.dmg&&touching(e)&&e.cd<=0){if(hurtPlayer(sp.dmg,e.x,e))e.cd=1.4;}
  }else if(ai==='ambush'){
    if(e.st==='hide'){e.hidden=true;e.pose=0;if(e.cd<=0&&abs(dx)<24&&dy<8&&dy>-64&&P.inWater){e.st='tele';e.t=.42;burst(e.x,e.y+e.h/2-2,G.st.def.pal.g[0],5);}}
    else if(e.st==='tele'){e.t-=dt;if(e.t<=0){e.st='out';e.t=1.2;e.hidden=false;e.pose=1;e.hit=false;sfx('hit');}}
    else if(e.st==='out'){e.t-=dt;if(!e.hit&&e.t>.7&&abs(dx)<(e.w+P.w)/2+3&&dy<4&&dy>-e.h-10){if(hurtPlayer(sp.dmg,e.x,e))e.hit=true;}
      if(e.t<=0){e.st='hide';e.cd=2.4;}}
  }else if(ai==='fly'){
    if(e.st==='idle'){e.ph+=dt;const tx=e.hx+sin(e.ph*.5)*60,ty=e.hy+sin(e.ph*1.3)*8;e.vx=approach(e.vx,(tx-e.x)*1.5,140*dt);e.vy=approach(e.vy,(ty-e.y)*2,140*dt);
      if(e.cd<=0&&sp.dmg&&detects(e,sp.aggro)){e.st='tele';e.t=.45;e.flash=.1;if(G.S.hear){pop(e.x,e.y-10,'!','#ffe060');G.earT=1;G.earDir=sgn(e.x-G.P.x)||1;}}}
    else if(e.st==='tele'){e.t-=dt;e.vx*=.85;e.vy*=.85;if(e.t<=0){e.st='swoop';e.t=1;e.tx=P.x+P.vx*.3;e.ty=P.y-2;e.pose=sp.poses>1?1:0;}}
    else if(e.st==='swoop'){e.t-=dt;const d=hypot(e.tx-e.x,e.ty-e.y)||1;e.vx=(e.tx-e.x)/d*sp.spd*2.6;e.vy=(e.ty-e.y)/d*sp.spd*2.6;
      if(touching(e)&&hurtPlayer(sp.dmg,e.x,e))e.t=0;if(d<6||e.t<=0||solidAt(st,e.x,e.y+e.h/2+2)){e.st='rise';e.t=1.4;e.pose=0;}}
    else{e.t-=dt;e.vx=approach(e.vx,(e.hx-e.x)*.8,120*dt);e.vy=approach(e.vy,-60,200*dt);if(e.y<=e.hy||e.t<=0){e.st='idle';e.cd=2.6;}}
    if(abs(e.vx)>4)e.face=sgn(e.vx);e.x+=e.vx*dt;e.y+=e.vy*dt;
  }else if(ai==='boss')updateBoss(e,dx,dy,dist);
}
function updateBoss(e,dx,dy,dist){const sp=e.sp,B=sp.boss,P=G.P,st=G.st,dt=DT,A=G.bossDef;
  const a0=A.a0*T+e.w*.3,a1=A.a1*T-e.w*.3;
  const inArena=P.x>A.a0*T-30&&P.x<A.a1*T+30;
  const see=inArena&&detects(e,sp.aggro);
  // (lying in the mud to cool off, a sun-warmed boss has its eyes shut: you can slip past then)
  if(see&&!(e.flop>0))G.bossSee=true;
  if(see&&!G.bossSeen){G.bossSeen=true;sfx('boss');music('boss');banner(sp.n,sp.size,2.6);}
  if(e.st==='lurk'){e.hidden=true;e.vx=e.vy=0;if(see&&dist<(sp.aggro*.62)){e.st='tele';e.t=B.tele;e.hidden=false;sfx('warn');}
    else if((G.S.hear||G.S.sense)&&dist<(G.S.sense>1?210:120)&&(G.tick%70)===0){pop(e.x,e.y-12,'!','#ffe060');if(G.S.hear){G.earT=1;G.earDir=sgn(e.x-G.P.x)||1;}}return;}
  // a cold-blooded boss (Dimetrodon) is slow until it warms up, and flops into the mud when it gets too hot
  let kv=1,kt=1,kr=1;if(B.warm){const K=warmK(e);kv=K.v;kt=K.tele;kr=K.rest;bossWarm(e,see,dt);}
  if(e.flop>0){e.pose=0;e.vx*=.85;e.vy*=.85;}
  else if(e.st==='idle'){e.pose=0;e.t-=dt;
    if(e.t<=0||abs(e.tx-e.x)<8){e.t=rnd.r(2,4);e.tx=rnd.r(a0,a1);e.ty=e.hy+rnd.r(-26,26);}
    if(see){e.tx=P.x-sgn(dx)*((e.w+P.w)/2+30);e.ty=P.y;}
    const d=hypot(e.tx-e.x,e.ty-e.y)||1;e.vx=approach(e.vx,(e.tx-e.x)/d*sp.spd*kv*(see?1.3:.7),120*dt);e.vy=B.gnd?0:approach(e.vy,(e.ty-e.y)/d*sp.spd*(see?1:.5),90*dt);
    if(abs(e.vx)>3)e.face=sgn(e.vx);
    if(see&&e.cd<=0&&dist<(B.range||sp.aggro*.85)&&(B.vert||abs(dy)<e.h*.5+26)){e.st='tele';e.t=B.tele*kt;e.face=sgn(dx)||1;sfx('warn');}
    if(B.lurk&&!see){e.lt=(e.lt||0)+dt;if(e.lt>4){e.st='lurk';e.lt=0;}}else e.lt=0;}
  else if(e.st==='tele'){e.t-=dt;e.vx*=.86;e.vy*=.86;e.face=sgn(dx)||e.face;e.pose=sp.poses>1?1:0;e.flash=((G.tick>>2)&1)?.02:0;
    if(e.t<=0){let ux=dx/(dist||1),uy=dy/(dist||1);if(!B.vert){uy=clamp(uy,-.3,.3);ux=sgn(dx||e.face)*Math.sqrt(1-uy*uy);}if(B.gnd)uy=0,ux=sgn(dx)||e.face;
      e.vx=ux*B.atkV*kv;e.vy=uy*B.atkV*kv;e.st='atk';e.t=B.atkT;e.hit=false;sfx('dash');}}
  else if(e.st==='atk'){e.t-=dt;e.pose=sp.poses>1?1:0;
    if(!e.hit&&touching(e,B.headOnly?4:0)&&hurtPlayer(sp.dmg,e.x,e))e.hit=true;
    if(e.t<=0){e.st='rest';e.t=B.rest*kr;}}
  else if(e.st==='rest'){e.t-=dt;e.pose=0;e.vx*=.9;e.vy*=.9;if(e.t<=0){e.st='idle';e.t=.4;e.cd=.5;}}
  // move, staying in water / on ground and inside the arena
  let nx=e.x+e.vx*dt,ny=e.y+e.vy*dt;
  if(nx<a0||nx>a1){nx=clamp(nx,a0,a1);e.vx=0;if(e.st==='atk')e.t=min(e.t,.05);}
  if(B.gnd){const gy=groundBelow(st,nx+e.face*e.w*.3,e.y-14);if(abs(gy-(e.y+e.h/2))>12||gy>waterTop(st,nx)+3){nx=e.x;e.vx=0;}else ny=e.y+(gy-e.h/2-e.y)*.4;}
  else{const top=waterTop(st,nx)+e.h*.5+2;if(ny<top){ny=top;e.vy=0;}
    if(solidAt(st,nx+sgn(e.vx)*e.w*.45,e.y)){nx=e.x;e.vx=0;if(e.st==='atk')e.t=min(e.t,.05);}
    if(solidAt(st,nx,ny+e.h*.5)||solidAt(st,nx,ny-e.h*.5)){ny=e.y;e.vy=0;}}
  e.x=nx;e.y=ny;
  if(e.st!=='atk'&&e.st!=='lurk'&&!(e.flop>0)&&e.cd<=0&&touching(e,-4)){if(hurtPlayer(max(1,round(sp.dmg*.5)),e.x,e))e.cd=1;}
}
function drawEnemy(e){const cam=G.cam,sx=e.x-cam.x,sy=e.y-cam.y;if(e.shed)drawShed(e);if(sx<-120||sx>W+120||sy<-80||sy>H+80)return;
  const set=sprOf(e.sp.boss&&e.sp.boss.warm?warmSprId(e):e.id),fr=set[min(e.pose,set.length-1)],s=fr[floor(e.anim)%fr.length];
  if(e.st==='lurk'){ctx.fillStyle='#e8e060';ctx.fillRect(round(sx+e.face*e.w*.36),round(sy-e.h*.3),2,1);ctx.fillRect(round(sx+e.face*e.w*.36)-4,round(sy-e.h*.3),2,1);return;}
  let y=sy;const ai=e.sp.ai;if(ai==='crawl'||ai==='walk'||ai==='ambush'||(e.sp.boss&&e.sp.boss.gnd))y=sy+e.h/2-s.h/2+1+(s.feet?s.h/2-s.feet-e.h/2+e.h/2:0);
  if(s.feet&&(ai==='walk'||(e.sp.boss&&e.sp.boss.gnd)))y=sy+e.h/2-s.feet;
  let ox=0;if(e.st==='tele'&&e.sp.boss)ox=((G.tick>>1)&1)?1:-1;
  // flopped in the mud: half sunk, with mud splashed round it
  if(e.flop>0){y+=4;}
  blit(s,sx+ox,y,e.face<0,e.flash>0);
  // a freshly molted shell is pale and soft
  if(e.soft>0&&!(e.flash>0)){ctx.globalAlpha=(.34+.14*sin(G.time*5))*min(1,e.soft/1.5);blit(s,sx+ox,y,e.face<0,true);ctx.globalAlpha=1;}
  if(e.flop>0){ctx.fillStyle='#7a3c28';for(let k=-4;k<=4;k++)ctx.fillRect(round(sx+k*e.w/9),round(sy+e.h/2-1-(k&1)),round(e.w/9)+1,3);
    if(((G.tick>>3)&1)){ctx.fillStyle='#e8f4ff';ctx.fillRect(round(sx-e.face*e.w*.1),round(sy-e.h*1.2-((G.time*12)%8)),1,2);}}
  if(e.hidden&&ai==='ambush'&&G.S.sense&&G.P.inWater&&abs(e.x-G.P.x)<(G.S.sense>1?200:110)){txt('!',sx,sy-e.h/2-2+sin(G.time*6)*1.5,'#ffe060',1,'#402000');
    // lateral line: ripple rings spreading from the hidden animal
    for(let j=0;j<2;j++){const rr=5+(G.time*12+j*9)%18;ctx.fillStyle='rgba(255,224,96,'+(.95-(rr-5)/20).toFixed(2)+')';for(let k=0;k<20;k++){const a=k/20*PI*2;ctx.fillRect(round(sx+cos(a)*rr),round(sy+sin(a)*rr*.55),1,1);}}}}
// the empty shell left after a molt, lying where it was dropped and fading away
function drawShed(e){const c=e.shed,cam=G.cam,sx=c.x-cam.x,sy=c.y-cam.y;if(sx<-120||sx>W+120||sy<-80||sy>H+80)return;
  const s=sprOf(e.id)[0][0];const y=sy+e.h/2-s.h/2+1;
  ctx.globalAlpha=.4*min(1,c.t/4);blit(s,sx,y,c.face<0,false);ctx.globalAlpha=1;}
