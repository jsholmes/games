// The Permian Drylands (wave 3): the dry season's sun, grazing, the spring cave, and a boss that guards the way on.
// HEAT. In a stage's `heat` columns, out of `shade` and out of water, the sun builds up on you (P.sun, 0 to 1).
// When it is full you pant: energy drains faster and you move a little slower. Shade or water cools you in about a
// second and a half. Heat never hurts you. Water-saving insides (S.heat .4) make the sun build up far more slowly
// and panting cost less.
const HEAT={build:1/2.6,cool:1/1.4,drain:1.6,slow:.9};
Object.assign(HINTS,{
 hot:{key:'Too hot! You are panting. Rest in shade or water to cool off',touch:'Too hot! You are panting. Rest in shade or water to cool off'},
 graze:{key:'Walk through ferns to eat them',touch:'Walk through ferns to eat them'},
 fern:{key:'Seed ferns: food for an animal with a grinding mouth',touch:'Seed ferns: food for an animal with a grinding mouth'}});
function spanHas(list,c){return!!list&&list.some(s=>c>=s[0]&&c<=s[1]);}
function heatZone(z){const P=G.P,def=G.st.def,S=G.S;if(!def.heat){P.sun=0;P.pant=0;return;}const c=P.x/T,dt=DT;
  const sun=spanHas(def.heat,c)&&!spanHas(def.shade,c)&&!P.inWater;
  if(sun)P.sun=min(1,(P.sun||0)+HEAT.build*S.heat*dt);else P.sun=max(0,(P.sun||0)-HEAT.cool*dt*(P.inWater?2:1));
  if(P.sun>=1)P.pant=1;else if(P.sun<.45)P.pant=0;
  z.hot=!!P.pant;z.shade=spanHas(def.shade,c);if(z.hot)hint('hot');}
// how much faster energy drains while panting
function heatDrain(){return G.zone.hot?1+HEAT.drain*G.S.heat:1;}
// ---- grazing: seed ferns along the ground. With a grinding mouth, walking through one eats it. ----
const PLANT_REGROW=45;
function plantsInit(def){G.plants=[];G.graze={n:0,t:0};if(!def.plants)return;const st=G.st,r=RNG(def.seed*91+5);
  if(!G.plantSpr)G.plantSpr=[0,1,2,3].map(k=>DECO.seedfern(RNG(77+k*13)));
  const used={};
  for(const sp of def.plants)for(let k=0;k<sp[2];k++)for(let tries=0;tries<24;tries++){const c=r.i(sp[0],sp[1]);if(c<2||c>=st.w-2)continue;const fy=st.gy[c]*T;
    if(st.wt[c]<=fy+2||used[c]||used[c-1]||used[c+1]||used[c-2]||used[c+2])continue;
    if(st.drybeds&&st.drybeds.some(b=>c>=b.c0-1&&c<=b.c1+1))continue;
    used[c]=1;G.plants.push({x:c*T+4,y:fy,ep:3,t:0,k:k&3});break;}}
function plantsUpdate(dt){const P=G.P,S=G.S,g=G.graze;if(!G.plants||!G.plants.length)return;if(g.t>0){g.t-=dt;if(g.t<=0)g.n=0;}
  for(const p of G.plants){if(p.t>0){p.t-=dt;continue;}
    const over=!P.inWater&&abs(P.x-p.x)<P.w/2+5&&P.y>p.y-26&&P.y<p.y+4;if(!over)continue;
    if(S.graze>0){p.t=PLANT_REGROW;g.n++;g.t=3.5;const sv=G.save,bonus=g.n%5===0?5:0,ep=p.ep+bonus;sv.ep+=ep;sv.total+=ep;
      P.en=min(S.emax,P.en+ep*2.2+4);P.hp=min(S.hp,P.hp+1);pop(p.x,p.y-14,'+'+ep+(g.n>1?'  x'+g.n:''),bonus?'#fff070':'#b8f070');sfx('eat');
      for(let i=0;i<7;i++)part(p.x+rnd.r(-4,4),p.y-6,rnd.r(-45,45),rnd.r(-80,-20),.6,rnd()<.5?'#6aaa4a':'#b8e070',260);hintDone('graze');tutEvent('eat');}
    else if(!G.bot&&G.stageT>6)hint('fern');}
  if(S.graze>0&&!G.save.hints.graze&&!G.bot&&G.plants.some(p=>p.t<=0&&abs(p.x-P.x)<70))hint('graze');}
function drawPlants(){if(!G.plants||!G.plants.length)return;const cam=G.cam,food=G.S.graze>0;
  for(const p of G.plants){const x=round(p.x-cam.x),y=round(p.y-cam.y);if(x<-16||x>W+16)continue;
    if(p.t>0){// grazed down to stubs; they grow back
      const g=1-p.t/PLANT_REGROW;ctx.fillStyle='#5a7a34';for(let k=-2;k<=2;k+=2)ctx.fillRect(x+k,y-1-round(g*4),1,1+round(g*4));continue;}
    const s=G.plantSpr[p.k];blit(s,x,y-s.h/2+1);
    // with a grinding mouth the ferns are food, and say so with a green mark, like the food marks over animals
    if(food){const b=round(sin(G.time*3+p.x*.1));ctx.fillStyle='#b8f070';ctx.fillRect(x-1,y-s.h-4+b,3,1);ctx.fillRect(x,y-s.h-5+b,1,3);}}}
// ---- the spring cave and dry pond beds (drawn into the terrain once), shade thickets and nest stumps ----
function drylandsTerrain(st,r){const def=st.def,g=st.terrain.getContext('2d');
  // cave walls: a dark backdrop behind the flooded channel and spring cave
  for(const cv of st.caves||[])for(let c=cv.c0;c<=cv.c1;c++)for(let rr=cv.r0;rr<=cv.r1;rr++){if(st.solid[rr*st.w+c])continue;
    g.fillStyle='#3e2822';g.fillRect(c*T,rr*T,T,T);
    for(let k=0;k<3;k++){const h=hash2(c*3+k,rr*5-k);g.fillStyle=h<.5?'#4a3028':'#30201a';g.fillRect(c*T+floor(hash2(rr+k,c)*7),rr*T+floor(hash2(c+k,rr+3)*7),h<.25?3:2,1);}}
  // dried-up ponds: pale, cracked mud
  for(const b of st.drybeds||[])for(let c=b.c0;c<=b.c1;c++){const y=st.gy[c]*T;g.fillStyle='#e0aa84';g.fillRect(c*T,y,T,4);g.fillStyle='#c88a68';g.fillRect(c*T,y+4,T,1);
    // cracks: dried mud breaks into plates
    g.fillStyle='#7a4030';const k=floor(hash2(c,9)*5);g.fillRect(c*T+k,y,1,4);if(hash2(c,8)<.6)g.fillRect(c*T+((k+4)&7),y+1,1,2);g.fillRect(c*T,y+(hash2(c,4)<.5?2:1),k+1,1);}
  // shade: thickets of seed ferns arching over the ground, and a grove of early conifers
  const rr=RNG(def.seed*13+1);
  for(const sh of def.shade||[]){const grove=sh[1]-sh[0]>9;
    for(let c=sh[0];c<=sh[1];c+=grove?4:2){const y=st.gy[c]*T;
      if(grove){const s=DECO.walchia(rr);g.drawImage(s.c,c*T-(s.w>>1)+4,y-s.h+2);}
      else{const h=rr.i(20,30);g.fillStyle='#3c6a30';for(let j=0;j<5;j++){const a=-PI*.5+(j-2)*.5;for(let k=0;k<h;k++)g.fillRect(round(c*T+4+cos(a)*k*1.1),round(y-sin(-a)*k+k*k*.03),2,1);}
        g.fillStyle='#5a8a3c';for(let k=0;k<6;k++)g.fillRect(c*T+rr.i(-6,10),y-rr.i(8,h),3,1);}}}
  // a hollow stump or log at each spawning ground: a sheltered place for a nest of shelled eggs
  if(def.id==='redbeds')for(const c of def.cps){const s=DECO.stump(RNG(c*7+3)),y=st.gy[c]*T;g.drawImage(s.c,c*T-(s.w>>1)+14,y-s.h+2);}}
// translucent water in the spring cave and its channel, and bubbles rising from the channel mouth
function drawCaves(st,cam,time){if(!st.caves)return;const cx=round(cam.x),cy=round(cam.y);
  for(const cv of st.caves){if((cv.c1+1)*T<cx||cv.c0*T>cx+W)continue;
    for(let c=cv.c0;c<=cv.c1;c++)for(let rr=cv.r0;rr<=cv.r1;rr++){if(st.solid[rr*st.w+c])continue;const y0=max(rr*T,cv.level),y1=(rr+1)*T;if(y1<=y0)continue;
      ctx.fillStyle='rgba(70,120,140,.55)';ctx.fillRect(c*T-cx,y0-cy,T,y1-y0);if(y0===cv.level&&((c+floor(time*2))&3)<2){ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(c*T-cx,y0-cy,T,1);}}}
  // the channel mouth breathes bubbles: a sign that the pool goes somewhere
  const ch=st.caves[0];if(ch){const mx=ch.c0*T+4-cx,my=(ch.r1+1)*T-cy;for(let k=0;k<4;k++){const p=(time*.5+k*.25)%1;ctx.fillStyle='#e8f8ff';ctx.fillRect(round(mx+sin(time*3+k*2)*3+k*2),round(my-p*40),1,1);}}}
// panting: little heat wiggles over your back, and a drip from the open mouth
function drawPant(){const P=G.P;if(!P||!P.sun||P.dead)return;const cam=G.cam,x=round(P.x-cam.x),y=round(P.y-cam.y-P.h/2-4);
  ctx.fillStyle=P.pant?'rgba(255,240,200,.8)':'rgba(255,240,200,.35)';const n=P.pant?3:P.sun>.6?2:0;
  for(let k=0;k<n;k++){const yy=y-((G.time*14+k*5)%12);ctx.fillRect(x-4+k*4+round(sin(G.time*8+k)*1.5),round(yy),1,2);}
  if(P.pant&&((G.tick>>3)&1)){ctx.fillStyle='#bfe6ff';ctx.fillRect(round(x+P.face*(P.w/2+1)),round(y+P.h/2+5),1,1);}}
// ---- a boss that guards the way on: until it is beaten (in this save) you cannot get past its arena ----
function bossGate(){const def=G.st.def,P=G.P;if(!def.bossGate||!G.boss||G.bossDown||G.save.beaten[def.boss.sp])return;
  const lim=(def.boss.a1+3)*T;if(P.x<=lim)return;P.x=lim;P.vx=min(P.vx,-30);
  G.bgateT=(G.bgateT||0)-DT;if(G.bgateT<=0){G.bgateT=6;hintText(G.boss.sp.n+' guards the way on. Beat it to cross the '+def.n+'.',5);}}
// ---- Dimetrodon warms up: slow and stiff while it is cool from basking, faster as its sail soaks up the sun.
// When it is hot it flops into the mud to cool off, and lies there long enough to bite it. ----
function warmK(e){const h=e.heat||0;return{v:lerp(.55,1.25,h),tele:lerp(1.5,.75,h),rest:lerp(1.4,.8,h)};}
function bossWarm(e,see,dt){if(e.heat===undefined)e.heat=0;
  if(e.flop>0){e.flop-=dt;e.heat=max(.25,e.heat-dt*.25);if(e.flop<=0){e.flop=0;e.st='idle';e.t=.6;e.cd=.8;}return true;}
  if(see)e.heat=min(1,e.heat+dt/24);
  // cool off: once it is hot, the next rest becomes a long flop in the mud
  if(e.st==='rest'&&e.heat>=.98&&!e.flopNow){e.flopNow=1;e.flop=3.6;e.t=3.6;pop(e.x,e.y-e.h,'It flops into the mud to cool off!','#ffe8a0');sfx('splash');burst(e.x,e.y+e.h/2,'#9a4a30',10);return true;}
  if(e.st!=='rest')e.flopNow=0;return false;}
function warmSprId(e){const h=e.heat||0;return h>.66?e.id+'_h':h>.33?e.id+'_w':e.id;}
// the sail glows redder as Dimetrodon warms up: two extra colourings of its sprite
SPECIES.dimetro_w=Object.assign({},SPECIES.dimetro,{look:Object.assign({},SPECIES.dimetro.look,{sailCol:'#d8603a'})});
SPECIES.dimetro_h=Object.assign({},SPECIES.dimetro,{look:Object.assign({},SPECIES.dimetro.look,{sailCol:'#ff5a2a',sailSp:'#ffe0a0'})});
// ---- things the drylands add to a stage's start and to each frame ----
function drylandsStart(def){plantsInit(def);const P=G.P;if(P){P.sun=0;P.pant=0;}G.bgateT=0;}
function drylandsUpdate(dt){plantsUpdate(dt);bossGate();}
