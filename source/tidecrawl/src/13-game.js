// Game state, stage flow, pickups, particles, zones, camera, HUD and world drawing.
const G={state:'boot',time:0,tick:0,timeScale:1,save:null,st:null,stageIdx:0,P:null,S:null,spr:null,ents:[],meats:[],scraps:[],parts:[],pops:[],respawns:[],
  cam:{x:0,y:0,shake:0},boss:null,bossDef:null,bossSeen:false,bossDown:false,cp:-1,zone:{},hintCur:null,ban:null,hitstop:0,god:false,
  perf:{n:0,sum:0,max:0,cpu:0},stageT:0,fire:null,canEvo:false,deadT:0,pen:0,ret:'map',gateT:0};
const stageCache={};
const HINTS={
 move:{key:'Arrow keys or WASD to swim',touch:'Use the stick to swim',tap:'Touch where you want to swim'},
 blind:{key:'No eyes yet, but you can smell. Green marks point to food, red to danger',touch:'No eyes yet, but you can smell. Green marks point to food, red to danger'},
 guide:{key:'New animal! Stay near it to learn its habits. G opens the field guide',touch:'New animal! Stay near it to learn its habits. GUIDE shows what you know'},
 marks:{key:'Marks over animals: green is food, grey is too tough for your jaws, red is danger',touch:'Marks over animals: green is food, grey is too tough for your jaws, red is danger'},
 eat:{key:'Swim into drifting scraps to eat them',touch:'Swim into drifting scraps to eat them'},
 bite:{key:'Press Z or SPACE to bite. Prey leaves meat',touch:'Tap BITE to attack. Prey leaves meat',tap:'Hold a finger on a creature to bite it. Prey leaves meat'},
 evo:{key:'You can evolve! Press E',touch:'You can evolve! Tap EVOLVE'},
 dash:{key:'Press X or SHIFT for a burst of speed',touch:'Tap DASH for a burst of speed',tap:'Double-tap for a burst of speed'},
 pounce:{key:'Bite just after a dash to POUNCE: twice the bite',touch:'Tap BITE just after DASH to POUNCE: twice the bite',tap:'Double-tap a creature to dash in and POUNCE: twice the bite'},
 pounceLand:{key:'Bite while jumping to POUNCE: twice the bite',touch:'Tap BITE while jumping to POUNCE: twice the bite',tap:'Double-tap a creature to jump and POUNCE: twice the bite'},
 jump:{key:'On land, X or SHIFT jumps',touch:'On land, tap JUMP',tap:'On land, double-tap to jump'},
 heal:{key:'Hurt? Eating meat heals you',touch:'Hurt? Eating meat heals you'},
 starve:{key:'Out of energy! Eat to recover',touch:'Out of energy! Eat to recover'},
 dry:{key:'Your skin is drying out. Find water!',touch:'Your skin is drying out. Find water!'},
 goal:{key:'Head right to reach the next age',touch:'Head right to reach the next age'},
 dead:{key:'Dead water! Rise above it to breathe',touch:'Dead water! Rise above it to breathe'},
 cold:{key:'Cold water saps energy. Keep eating',touch:'Cold water saps energy. Keep eating'},
 coldsv:{key:'Too cold! Dive down into the deep warm water',touch:'Too cold! Dive down into the deep warm water'},
 land:{key:'In air your skin dries (H2 bar). Dip into pools to soak',touch:'In air your skin dries (H2 bar). Dip into pools to soak'}
};
function hint(k,force){const sv=G.save;if(G.tut)return;if(!sv||(!force&&sv.hints[k]))return;if(G.hintCur&&G.hintCur.k===k)return;if(G.hintCur&&!force&&G.hintCur.t>1.5)return;sv.hints[k]=1;G.hintCur={k,t:6.5};}
// a boss is on screen and still fighting: hold back labels and tips that would cover it
function bossFight(){return!!(G.boss&&G.bossSeen&&!G.boss.dead&&!G.bossDown);}
function hintDone(k){if(G.hintCur&&G.hintCur.k===k&&G.hintCur.t>1)G.hintCur.t=1;if(G.save)G.save.hints[k]=1;}
function hintText(s,t){if(G.tut)return;G.hintCur={k:'_',t:t||5,s};}
function banner(a,b,t){G.ban={a,b,t:t||3.5,T:t||3.5};}
function part(x,y,vx,vy,t,col,g){if(G.parts.length<220)G.parts.push({x,y,vx,vy,t,col,g:g||0});}
function burst(x,y,col,n){for(let i=0;i<n;i++){const a=rnd()*TAU,s=rnd.r(20,70);part(x,y,cos(a)*s,sin(a)*s,rnd.r(.2,.5),col,0);}}
function splash(x,y){sfx('splash');for(let i=0;i<7;i++)part(x+rnd.r(-5,5),y,rnd.r(-30,30),rnd.r(-70,-20),.5,'#e8fbff',260);}
function pop(x,y,s,col,opt){const o={x,y,s:String(s),col,t:(opt&&opt.t)||.9};if(opt&&opt.sc)o.sc=opt.sc;if(opt&&opt.out)o.out=opt.out;G.pops.push(o);}
// A zone with rise climbs from r0 up to rmin as you get further into the stage (the dead water of a survival
// chapter). It follows the furthest point you have reached, never a clock, and is at its highest by 70% of the way.
function zoneTop(q){if(!q.rise)return q.r0;const p0=q.p0!==undefined?q.p0:q.c0,p1=q.p1!==undefined?q.p1:q.c0+(q.c1-q.c0)*.7,t=clamp(((G.far||0)-p0)/(p1-p0),0,1);return round(lerp(q.r0,q.rmin,t)*4)/4;}
// cold water that sinks from the surface as you swim: rows r0 down to zoneBot(q)
function zoneBot(q){if(!q.sink)return q.r1;const p0=q.p0!==undefined?q.p0:q.c0,p1=q.p1!==undefined?q.p1:q.c1,t=clamp(((G.far||0)-p0)/(p1-p0),0,1);return round(lerp(q.r0,q.rmax,t)*4)/4;}
G.inDead=(x,y)=>{const zs=G.st.def.zones;if(!zs)return false;const c=x/T,r=y/T;for(const q of zs)if(q.t==='dead'&&c>=q.c0&&c<=q.c1&&r>=zoneTop(q)&&r<=q.r1)return true;return false;};
function startStage(i,keep){const def=STAGES[i];G.stageIdx=i;G.hatch=null;G.earT=0;MUS.tier=0;const st=G.st=stageCache[def.id]||(stageCache[def.id]=buildStage(def));
  G.far=0;G.coldT=0;G.ents=[];G.meats=[];G.parts=[];G.pops=[];G.respawns=[];G.scraps=[];G.boss=null;G.bossSeen=false;G.bossDown=false;G.fall=null;G.lastSwim=null;G.evoMo=null;G.vic=null;G.slow=0;G.flashT=0;G.hitstop=0;layReset();G.stageT=0;G.fire=null;st.tide=0;G.hintCur=null;G.gateT=0;G.watch={};G.tut=null;G.killBy={};G.clinks={};G.deathTip=null;G.slip=false;G.side=null;G.crossSeen=false;G.bossSee=false;G.guardT=0;G.guardTold=false;G.pounceHinted=false;G.stageDeaths=0;G.bossFoodT=6;G.bossStarveT=0;G.guardBumps=0;G.feedHintT=0;
  for(const s of def.spawns){const sp=SPECIES[s[0]];for(let k=0;k<s[3];k++){const p=spawnPoint(st,sp,s[1],s[2]);if(p)spawnEnemy(s[0],p.x,p.y,{id:s[0],c0:s[1],c1:s[2]});}}
  if(def.boss){const b=def.boss,sp=SPECIES[b.sp];let y=b.r*T;if(sp.boss.gnd)y=groundBelow(st,b.c*T,0)-sp.h/2;G.boss=spawnEnemy(b.sp,b.c*T,y,null);G.bossDef=b;}
  for(let k=0;k<(def.scraps||0);k++)G.scraps.push(newScrap(st,true));
  for(const b of def.bonus||[])for(let k=0;k<b[2];k++){const c=rnd.i(b[0],b[1]);G.meats.push({x:c*T,y:st.floor[c]*T-4,vx:0,vy:0,ep:6+(def.lv!==undefined?def.lv:i)*3,size:1,t:1e9,roast:false,bob:rnd()*6});}
  if(def.fire)G.fire={x:0,on:false,done:false};
  const P=G.P=newPlayer();refreshPlayer();P.hp=G.S.hp;P.en=G.S.emax*(def.startEn||1);placePlayer(-1);
  drylandsStart(def);
  G.state='play';banner(def.n,def.per+', '+def.ma,4.5);music(def.music);G.save.stage=i;
  // a new player's first stage, or "How to play" from the title: the hands-on tutorial
  if(i===0&&!G.bot&&(G.save.tut||G.tutWant)){tutStart();G.ban=null;}G.tutWant=false;
  if(i===0){hint('move');}if(i===5&&G.S.dry>0)hint('land');drawPadButtons();}
function newScrap(st,any){for(let i=0;i<30;i++){const c=rnd.i(2,st.w-3),fy=st.floor[c]*T,wt=st.wt[c];if(fy<wt+24)continue;
    const x=c*T+rnd.r(0,8);if(!any&&abs(x-G.P.x)<W*.7)continue;const y=rnd.r(max(wt+8,fy-90),fy-5);if(solidAt(st,x,y))continue;
    if(st.def.zones&&st.def.zones.some(q=>q.t==='cold'&&c>=q.c0)&&rnd()<.75)continue;return{x,y,ph:rnd()*TAU,k:rnd.i(0,2)};}
  return{x:-99,y:-99,ph:0,k:0};}
function placePlayer(cp){const st=G.st,P=G.P,c=cp>=0?(G.cpCol!=null?G.cpCol:st.def.cps[cp]):(st.def.start||5),fy=st.floor[c]*T,wt=st.wt[c];tapReset();
  P.x=c*T+4;P.y=fy>wt+18?max(wt+14,fy-38):fy-P.h/2-1;P.vx=P.vy=0;
  for(let i=0;i<30&&boxSolid(st,P.x,P.y,P.w,P.h);i++)P.y-=4;
  P.inWater=isWater(st,P.x,P.y);P.wasWater=P.inWater;G.cam.x=clamp(P.x-W/2,0,max(0,st.pw-W));G.cam.y=clamp(P.y-H/2,0,max(0,st.ph-H));}
function gateNeeds(){const S=G.S,o=[];if(!hasForm(G.save.build,5))o.push('the Fishapod form');if(S.lung<1)o.push('Working lungs');return o;}
function computeZone(){const z={cold:false,dead:false,fx:0,fy:0,fire:false,rain:false},P=G.P,c=P.x/T,r=P.y/T,zs=G.st.def.zones;
  if(zs)for(const q of zs){if(c<q.c0||c>q.c1)continue;if(q.t==='cold'){if(!q.sink||r<=zoneBot(q)){z.cold=true;hint(G.st.def.survival?'coldsv':'cold');}}else if(r>=zoneTop(q)&&r<=q.r1){
    if(q.t==='dead'&&P.inWater){z.dead=true;if(G.S.lung<1)hint('dead');}if(q.t==='cur'&&P.inWater){z.fx+=q.fx;z.fy+=q.fy;}}}
  if(G.fire&&G.fire.on&&!P.inWater&&P.x<G.fire.x&&P.x>G.fire.x-72)z.fire=true;
  heatZone(z);G.zone=z;}
function eatMeat(m){const P=G.P,S=G.S,sv=G.save;sv.ep+=m.ep;sv.total+=m.ep;P.en=min(S.emax,P.en+m.ep*1.6+6);P.hp=min(S.hp,P.hp+max(1,m.ep*.3));
  pop(m.x,m.y-6,'+'+m.ep,'#b8f070');sfx('eat');P.biteT=max(P.biteT,.1);hintDone('eat');tutEvent('meat');tutEvent('eat');}
function updateWorld(){const P=G.P,st=G.st,dt=DT,def=st.def;G.stageT+=dt;G.far=max(G.far||0,P.x/T);
  if(def.tide)st.tide=def.tide.amp*sin(G.stageT*TAU/def.tide.per);
  if(G.lastSwim){updateLastSwim(dt);return;}
  if(G.evoMo){updateEvoMoment(dt);return;}
  computeZone();updatePlayer();if(G.state!=='play')return;
  if(doomedHere()&&P.hp<=max(1,G.S.hp*.25)){startLastSwim();return;}
  const cx=G.cam.x;
  for(const e of G.ents){if(e.dead)continue;if(e.x<cx-W*.8&&e.sp.ai!=='boss'||e.x>cx+W*1.8&&e.sp.ai!=='boss')continue;updateEnemy(e);
    if(!G.save.seen[e.id]&&abs(e.x-P.x)<W*.45&&abs(e.y-P.y)<H*.5&&!e.hidden){G.save.seen[e.id]=1;G.newSeen=(G.newSeen||0)+1;G.newT=G.time;G.lastStudy=e.id;if(!bossFight())pop(e.x,e.y-e.h/2-10,'New: '+e.sp.n,'#c8f4ff');sfx('guide');}
    // watching: time spent near an animal fills in the habits part of its field-guide entry
    if(!e.dead&&!e.hidden&&!(studyOf(e.id)&1)&&abs(e.x-P.x)<84&&abs(e.y-P.y)<60){const w=G.watch;if(w['_'+e.id]!==G.tick){w['_'+e.id]=G.tick;w[e.id]=(w[e.id]||0)+dt;if(w[e.id]>=STUDY_WATCH)studyGain(e,1);}}}
  if(G.ents.length&&(G.tick%120)===0)G.ents=G.ents.filter(e=>!e.dead);
  // respawn groups off-screen so stages can be replayed and grazed
  for(let i=G.respawns.length-1;i>=0;i--){const r=G.respawns[i];r.t-=dt;if(r.t>0)continue;const g=r.grp,sp=SPECIES[g.id],p=spawnPoint(st,sp,g.c0,g.c1);
    const minD=min(W*.6,max(64,(g.c1-g.c0)*T*.42));
    if(p&&abs(p.x-P.x)>minD){spawnEnemy(g.id,p.x,p.y,g);G.respawns.splice(i,1);}else r.t=3;}
  // meat
  for(let i=G.meats.length-1;i>=0;i--){const m=G.meats[i];m.t-=dt;const wet=isWater(st,m.x,m.y);
    if(wet){m.vx*=.94;m.vy=approach(m.vy,8,60*dt);}else m.vy=min(200,m.vy+GRAV*.7*dt);
    const nx=m.x+m.vx*dt,ny=m.y+m.vy*dt;if(solidAt(st,nx,m.y))m.vx=0;else m.x=nx;if(solidAt(st,m.x,ny+3)){m.vy=0;m.vx*=.8;}else m.y=ny;
    if(abs(P.x-m.x)<P.w/2+7&&abs(P.y-m.y)<P.h/2+7){eatMeat(m);G.meats.splice(i,1);continue;}
    if(m.t<=0)G.meats.splice(i,1);}
  for(const s of G.scraps){s.ph+=dt;if(abs(P.x-s.x)<P.w/2+5&&abs(P.y-(s.y+sin(s.ph)*2))<P.h/2+5){const sv=G.save;sv.ep+=1;sv.total+=1;P.en=min(G.S.emax,P.en+7);P.hp=min(G.S.hp,P.hp+.5);
      pop(s.x,s.y-5,'+1','#b8f070');sfx('eat');hintDone('eat');Object.assign(s,newScrap(st,false));tutEvent('eat');}
    else if(!G.save.hints.eat&&abs(P.x-s.x)<60&&G.stageT>4)hint('eat');}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=.96;if(p.t<=0)G.parts.splice(i,1);}
  for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t-=dt;p.y-=14*dt;if(p.t<=0)G.pops.splice(i,1);}
  if(G.fire)updateFire();
  if(G.flashT>0)G.flashT-=dt;
  // the victory screen opens here, so nothing below (menu keys, the exit) may run on that tick
  if(G.fall){updateFall(dt);if(G.state!=='play')return;}
  if(G.tut)tutUpdate(dt);
  // nudges (held back while the hands-on tutorial is running)
  if(G.stageIdx===0){if(G.stageT>7&&!G.S.sight)hint('blind');if(!G.save.hints.bite&&G.stageT>10)for(const e of G.ents)if(!e.dead&&!e.hidden&&abs(e.x-P.x)<46&&abs(e.y-P.y)<36){hint('bite');break;}
    if(G.stageT>70)hint('goal');if(GRADES[G.save.build.g].lvl>=1&&G.stageT>20)hint('dash');}
  else if(!G.tut&&!G.pounceHinted&&G.stageT>25&&!bossFight()&&!(G.hintCur&&G.hintCur.t>1.5)){
    const k=!P.inWater&&G.S.jump>0?'pounceLand':'pounce';
    if((k==='pounceLand'||G.save.hints.dash)&&!G.save.hints[k]){G.pounceHinted=true;G.hintCur={k,t:6.5};}}
  if(!G.bot){if(!G.save.hints.guide&&G.newSeen>0)hint('guide');
    if(!G.save.hints.marks)for(const e of G.ents)if(!e.dead&&!e.hidden&&abs(e.x-P.x)<40&&abs(e.y-P.y)<34){hint('marks');break;}}
  if((G.tick%30)===0){G.canEvo=anyAffordable();if(G.canEvo)hint('evo');}
  // checkpoints, gate, exit
  updateEggs(dt);drylandsUpdate(dt);
  if(def.gate==='land'&&P.x>(def.exit-64)*T){const need=gateNeeds();if(need.length){G.gateT-=dt;if(G.gateT<=0){G.gateT=7;if(!reachable(G.save.build,5)){hintText(plural(GRADES[G.save.build.g].n)+' never grew legs. Your lineage stays in the water: on the map, the SEA route goes on from the reef.',7);}else{G.evoGo={id:hasForm(G.save.build,5)?'lungs':'g5',at:G.time};hintText('To leave the water you need: '+need.join(' and ')+'. '+(Input.mode==='touch'?'Tap EVOLVE':'Press E')+' to see how.',7);}}}}
  guardUpdate(dt);bossFoodUpdate(dt);
  if(P.x>def.exit*T&&!G.fall){if(def.gate==='land'&&gateNeeds().length){P.x=def.exit*T;P.vx=-40;}else if(guardOn()){P.x=def.exit*T;P.vx=-40;if(G.guardT<=0){G.guardBumps=(G.guardBumps||0)+1;if(G.guardBumps>=2&&G.feedHintT<=0&&!G.bot&&!G.tut)guardFeedHint();else guardHint();}}else stageClear();}
  // camera
  const cam=G.cam,tx=P.x-W/2+P.face*W*.1,ty=P.y-H*(P.inWater?.5:.58);
  cam.x=clamp(lerp(cam.x,tx,.09),0,max(0,st.pw-W));cam.y=clamp(lerp(cam.y,ty,.09),0,max(0,st.ph-H));if(cam.shake>0)cam.shake=max(0,cam.shake-20*dt);
  if(G.hintCur){G.hintCur.t-=dt;if(G.hintCur.t<=0)G.hintCur=null;}if(G.ban){G.ban.t-=dt;if(G.ban.t<=0)G.ban=null;}
  if(take('evo'))openEvolve('play');else if(take('pause'))openPause();
  if(take('guide'))openGuide('play');
}
function affordable(){const b=G.save.build,ep=G.save.ep,o=[];for(const g of childrenOf(b.g))if(optState(b,g,ep)==='ok')o.push(g.id);for(const t of TRAITS)if(optState(b,t,ep)==='ok')o.push(t.id);
  if(!G.bot)for(const id in QUIZ)if(quizReady(optById(id)))o.push('q:'+id);return o;}
// only nag about options that became affordable since the menu was last looked at
function anyAffordable(){const seen=G.seenOk||{};return affordable().some(id=>!seen[id]);}
const PEN_CAP=40;
function pauseKey(){return Input.mode==='touch'?'II':'P';}
function easierStageText(){return'Having a tough time? Pause ('+pauseKey()+') and go back to the map to gather points in an easier stage.';}
function killPlayer(by){const P=G.P,sv=G.save;if(doomedHere()){P.hp=max(1,P.hp);startLastSwim();return;}nudgeDeath(by);G.stageDeaths=(G.stageDeaths||0)+1;P.dead=true;P.hp=0;G.pen=min(round(PEN_CAP*G.S.pen/.15),floor(sv.ep*G.S.pen));sv.ep-=G.pen;sv.deaths++;G.state='dead';G.deadT=0;sfx('die');burst(P.x,P.y,'#ffffff',16);G.cam.shake=8;saveGame();}
function respawn(){const S=G.S;const P=G.P=newPlayer();refreshPlayer();P.hp=max(1,round(S.hp*S.rhp));P.en=S.emax*.8;P.inv=2.2;placePlayer(G.cp);G.side=null;G.crossSeen=false;
  G.hatch={x:P.x,y:P.y,t:1.3,k:G.clutches[G.cp]?G.clutches[G.cp].k:eggKind()};
  if(G.boss&&!G.boss.dead){const b=G.boss;b.hp=b.mhp;b.x=b.hx;b.y=b.hy;b.st=b.sp.boss.lurk?'lurk':'idle';b.hidden=!!b.sp.boss.lurk;b.vx=b.vy=0;b.t=1;b.heat=undefined;b.flop=0;}G.bossSeen=false;
  if(G.fire&&!G.fire.done){G.fire.on=false;G.fire.warned=false;}
  if(G.stageIdx>0&&G.stageDeaths>=2&&(G.stageDeaths%2)===0&&!G.bot&&!G.tut)hintText(easierStageText(),8);
  G.state='play';music(G.st.def.music);drawPadButtons();}
// the stage graph: which stages a stage opens, and which open it
function nextOf(i){const d=STAGES[i];return d.next||(i+1<STAGES.length?[i+1]:[]);}
function prevOf(i){const o=[];for(let k=0;k<STAGES.length;k++)if(nextOf(k).includes(i))o.push(k);return o;}
// The end of a survival chapter: a body with any lifeline part comes through as it is. Any other comes out one
// size smaller, with half that size step's cost given back, and keeps every other part (John, 9 Dec).
function hasLifeline(rule){const b=G.save.build;return rule.lifeline.some(id=>TR[id]&&traitActive(b,TR[id]));}
function bottleneck(rule){const sv=G.save,b=sv.build,out={lost:[],back:0,safe:false};
  // the lifeline parts this body had, so the cards can say which ones saved it
  out.had=rule.lifeline.filter(id=>TR[id]&&traitActive(b,TR[id]));
  if(out.had.length){out.safe=true;return out;}
  const drop=id=>{if(!b.t[id]||requiredBy(b,id).length)return;delete b.t[id];out.lost.push(TR[id].n);out.back+=refundOf(TR[id]);};
  drop(b.t.sizeL?'sizeL':'sizeM');
  sv.ep+=out.back;refreshPlayer();return out;}
const WARM_S=30;function coldSink(i){const z=STAGES[i].zones;return!!(z&&z.some(q=>q.t==='cold'&&q.sink));}
function stageClear(){const sv=G.save,i=G.stageIdx;if(G.tut)tutDone();sv.cleared[i]=1;const nx=nextOf(i);if(nx.length)sv.stage=nx[0];
  const sur=STAGES[i].survival;G.dieOut=sur&&sur.dieOut?dieOutOf(sv.build):null;if(G.dieOut)sv.dieOut={form:G.dieOut.form,stage:i};G.lost=sur&&!G.dieOut?bottleneck(sur):null;
  // a cold survival chapter crossed with little time in the cold earns a few points
  G.warm=sur&&coldSink(i)?(G.coldT||0)<=WARM_S:undefined;if(G.warm){sv.ep+=20;sv.total+=20;}sfx('clear');saveGame();music(null);
  G.state='clear';G.cardT=0;}
// A guarding boss (stage flag `guard`): the first time through a stage, the way on stays shut until its boss is
// beaten or slipped past. Slipping past means crossing its arena, left to right, without it once seeing you
// (the Cambrian rock shelf has a crack to creep through; camouflage, keeping out of range or behind rock all
// work). Seen on the way? Go back out of the arena to the left and it loses you, then try again. (Dec 2026:
// the playtest found bosses could just be swum past.)
function guardOn(){const def=G.st&&G.st.def;return !!(def&&def.guard&&def.boss&&G.boss&&!G.bossDown&&!G.slip&&!G.save.cleared[G.stageIdx]);}
function guardUpdate(dt){if(G.guardT>0)G.guardT-=dt;const see=G.bossSee;G.bossSee=false;if(!guardOn())return;
  const A=G.st.def.boss,x=G.P.x,n=G.boss.sp.n;
  if(x<A.a0*T-12){G.side='L';G.crossSeen=false;}
  else if(x<=A.a1*T+30){if(see)G.crossSeen=true;}
  else if(G.side==='L'){G.side='R';
    if(!G.crossSeen){G.slip=true;sfx('clear');banner('Slipped past!',n+' never saw you go by',3.2);}
    else guardHint(1);}}
function guardHint(seen){if(G.guardT>0)return;G.guardT=7;G.guardTold=true;const n=G.boss.sp.n,how=G.st.def.boss.sneak||'slip past without it seeing you.';
  hintText(seen||G.side==='R'?'It saw you! Go back left, then '+how:n+' guards the way on. Beat it, or go back left and '+how,7);}
function guardFeedHint(){if(G.bot||G.tut||!G.boss)return;G.feedHintT=40;G.bossStarveT=0;G.guardT=max(G.guardT,7);
  const def=G.st.def,s=G.stageIdx===0?'Low on food here? Swim back left to feed and heal up before taking on '+G.boss.sp.n+'.'
    :def.walk?'Low on food here? Head back left to feed, or pause ('+pauseKey()+') to visit an earlier stage.'
    :'Low on food here? Swim back left to feed, or pause ('+pauseKey()+') to visit an earlier sea.';
  hintText(s,7.5);}
// Near a boss or guarded exit, food slowly returns so a player saving points or trying to heal never starves
// in an empty corner; if they run dry behind a guarding boss, nudge them to head back and feed.
function bossFoodUpdate(dt){const def=G.st&&G.st.def,P=G.P,st=G.st;
  if(!def||!def.boss||def.survival||G.bossDown||G.slip)return;
  if(G.feedHintT>0)G.feedHintT-=dt;
  if(guardOn()&&P.en<=G.S.emax*.15){G.bossStarveT=(G.bossStarveT||0)+dt;
    if(G.bossStarveT>=6&&G.feedHintT<=0&&!bossFight()&&!(G.hintCur&&G.hintCur.t>1.5))guardFeedHint();}
  else G.bossStarveT=max(0,(G.bossStarveT||0)-dt*.5);
  const A=def.boss;if(P.x<(A.a0-45)*T)return;
  G.bossFoodT-=dt*(P.en<G.S.emax*.25?1.5:1);if(G.bossFoodT>0)return;
  G.bossFoodT=def.sea!=null?9:16;
  let nearS=0,nearF=0;
  for(const s of G.scraps)if(s.x>0&&abs(s.x-P.x)<160)nearS++;
  for(const m of G.meats)if(abs(m.x-P.x)<160)nearF++;
  for(const e of G.ents)if(!e.dead&&!e.hidden&&abs(e.x-P.x)<160&&kindOf(e)==='food')nearF++;
  if(G.S.graze>0&&G.plants)for(const p of G.plants)if(p.t<=0&&abs(p.x-P.x)<160)nearF++;
  const pc=floor(P.x/T),right=P.x>A.a1*T;
  const c0=right?max(A.a0,min(A.a1,def.exit-16),pc-22):max(4,A.a0-45,pc-22);
  const c1=right?min(st.w-3,def.exit-1,pc+22):pc<A.a0?min(A.a0-2,pc+18):min(st.w-3,def.exit-2,pc+18);
  if(c1<=c0)return;
  if(def.sea!=null){
    if((nearF===0&&nearS<3)||(nearS<2&&P.en<G.S.emax*.3)){
      for(let i=0;i<24;i++){const c=rnd.i(c0,c1),fy=st.floor[c]*T,wt=st.wt[c];if(fy<wt+24)continue;
        const x=c*T+rnd.r(0,8);if(abs(x-P.x)<(i<14?34:22))continue;
        const y=rnd.r(max(wt+8,fy-90),fy-5);if(solidAt(st,x,y)||(G.S.lung<1&&G.inDead(x,y)))continue;
        const sc={x,y,ph:rnd()*TAU,k:rnd.i(0,2)};
        if(G.scraps.length>=max(10,def.scraps||0)){let far=G.scraps[0],fd=-1;for(const q of G.scraps){const d=abs(q.x-P.x);if(d>fd){fd=d;far=q;}}Object.assign(far,sc);}
        else G.scraps.push(sc);
        break;}}
    if(nearF===0){for(let i=G.respawns.length-1;i>=0;i--){const r=G.respawns[i],g=r.grp,sp=SPECIES[g.id];
      if(r.t>8||sp.dmg||sp.shell||g.c1<c0-20||g.c0>c1+10)continue;
      const p=spawnPoint(st,sp,max(g.c0,c0-10),min(g.c1,c1));
      if(p&&abs(p.x-P.x)>64){spawnEnemy(g.id,p.x,p.y,g);G.respawns.splice(i,1);break;}}}
  }else if(nearF===0){
    const row=def.spawns.find(s=>!SPECIES[s[0]].dmg&&!SPECIES[s[0]].shell&&SPECIES[s[0]].ai==='crawl');
    if(row){const id=row[0],sp=SPECIES[id];let cnt=0;for(const e of G.ents)if(!e.dead&&e.id===id&&abs(e.x-P.x)<240)cnt++;
      if(cnt<2)for(let i=0;i<12;i++){const p=spawnPoint(st,sp,c0,c1);if(p&&abs(p.x-P.x)>=36){
        const ri=G.respawns.findIndex(r=>r.grp.id===id);
        const grp=ri>=0?G.respawns.splice(ri,1)[0].grp:null;
        spawnEnemy(id,p.x,p.y,grp);break;}}}}}
// once the way round has been told, mark where it starts (drawn over the darkness, like the tutorial's marks)
function guardDraw(){const h=G.st.def.boss&&G.st.def.boss.hole;if(!h||!G.guardTold||!guardOn()||G.state!=='play')return;
  const cam=G.cam,x=h[0]*T,y=h[1]*T,rise=min(22,max(8,y-waterTop(G.st,x)-1));
  for(let k=0;k<3;k++){const t=(G.time*.7+k/3)%1,bx=round(x-cam.x+sin(k*2+G.time*3)*2),by=round(y-cam.y-t*rise);if(bx>0&&bx<W&&by>0&&by<H){ctx.fillStyle='rgba(255,246,176,'+(1-t).toFixed(2)+')';ctx.fillRect(bx,by,2,2);}}
  tutMark(x,y,7,30);}
// ---------- drawing ----------
// cold water: faint pale streaks that drift slowly sideways and wobble, like the shimmer where cold and warm water meet
// (not falling flakes: snow does not fall under the sea)
function coldShimmer(a,b,y0,y1){if(b<=a||y1-y0<4)return;ctx.fillStyle='#eef8ff';
  for(let k=0;k<9;k++){const yy=y0+((k*53)%max(1,y1-y0))+sin(G.time*.5+k)*3,len=24+(k*13)%30,xx=((k*97+G.time*(5+k%3)*(k&1?1:-1)-G.cam.x*.2)%(W+60)+W+60)%(W+60)-30;
    if(xx+len<a||xx>b)continue;ctx.globalAlpha=.14+.08*sin(G.time*1.3+k);const x0=max(a,xx),x1=min(b,xx+len);
    for(let x=x0;x<x1;x+=2)ctx.fillRect(round(x),round(yy+sin(x*.15+G.time*2)*1.5),2,1);}
  ctx.globalAlpha=1;}
let visionHole=null;
function drawWorld(){const st=G.st,cam=G.cam,P=G.P,def=st.def;
  const shx=cam.shake>0?round(rnd.r(-1,1)*min(3,cam.shake)):0,shy=cam.shake>0?round(rnd.r(-1,1)*min(3,cam.shake)):0;
  const ox=cam.x,oy=cam.y;cam.x=round(cam.x)+shx;cam.y=round(cam.y)+shy;
  drawBG(st,cam,G.time);drawTerrain(st,cam);drawLight(st,cam,G.time);
  // checkpoints and exit
  if(def.nest){const x=def.exit*T-cam.x;if(x>-40&&x<W+40){const s=ITEM.nest;blit(s,x+8,st.floor[def.exit]*T-cam.y-s.h/2+2);blit(ITEM.arrow,x-14+sin(G.time*4)*2,st.floor[def.exit]*T-cam.y-34);}}
  else{const x=def.exit*T-cam.x;if(x>-20&&x<W+30){const fy=min(st.floor[min(st.w-1,def.exit)]*T,P.y+60)-cam.y;const ay=clamp(P.y-cam.y-24,20,fy-16);blit(ITEM.arrow,x+sin(G.time*4)*2,ay);if(guardOn())txt('GUARDED',x+4,ay-12,'#ffb0a0',1,'#401010');
    ctx.fillStyle='#fff6b0';for(let k=0;k<8;k++){const yy=((k*31+G.time*40)%max(40,fy))|0;ctx.fillRect(round(x+sin(k*2+G.time*2)*5),fy-yy,1,2);}}}
  for(const s of G.scraps){const x=s.x-cam.x,y=s.y+sin(s.ph)*2-cam.y;if(x>-6&&x<W+6&&y>-6&&y<H+6)blit(ITEM.scrap[s.k],x,y);}
  for(const m of G.meats){const x=m.x-cam.x,y=m.y-cam.y+sin(G.time*3+m.bob);if(x<-10||x>W+10)continue;if(m.t<4&&((G.tick>>2)&1))continue;blit((m.roast?ITEM.roast:ITEM.meat)[m.size],x,y);}
  drawPlants();
  for(const e of G.ents)if(!e.dead)drawEnemy(e);
  drawEggs();
  drawStudyBars();drawKindMarks();
  drawPlayer();drawPant();
  if(Lay.tap&&G.state==='play')drawTapMarks();
  drawPools(st,cam,G.time);drawCaves(st,cam,G.time);
  // zones
  if(def.zones)for(const q of def.zones){const x0=q.c0*T-cam.x,x1=(q.c1+1)*T-cam.x;if(x1<0||x0>W)continue;
    if(q.t==='dead'){const y0=zoneTop(q)*T-cam.y,y1=(q.r1+1)*T-cam.y;ctx.fillStyle='rgba(120,36,140,.5)';ctx.fillRect(x0,y0,x1-x0,y1-y0);
      ctx.fillStyle='rgba(190,150,220,.5)';for(let k=0;k<26;k++){const px=x0+((k*53+floor(G.time*4)*7)%(x1-x0)),py=y0+((k*29)%(max(1,y1-y0)));if(px>=0&&px<W)ctx.fillRect(round(px),round(py-(G.time*6+k*5)%8),1,1);}
      ctx.fillStyle='rgba(210,170,240,.6)';for(let x=max(0,x0);x<min(W,x1);x+=4)ctx.fillRect(x+((floor(G.time*2)+x)&2),y0,2,1);}
    else if(q.t==='cold'&&q.sink){const yb=(zoneBot(q)+1)*T-cam.y,a=max(0,x0),b=min(W,x1);ctx.fillStyle='rgba(210,236,255,.24)';ctx.fillRect(a,0,b-a,max(0,yb));
      ctx.fillStyle='rgba(240,250,255,.22)';for(let x=a;x<b;x+=2)ctx.fillRect(x,round(yb+sin(x*.08+G.time*1.5)*1.5),2,1);
      coldShimmer(a,b,0,yb);}
    else if(q.t==='cold'){ctx.fillStyle='rgba(200,232,255,.16)';ctx.fillRect(max(0,x0),0,min(W,x1)-max(0,x0),H);
      coldShimmer(max(0,x0),min(W,x1),0,H);
      const sy=def.sea*T-cam.y;for(let c=q.c0;c<=q.c1;c+=9){const fx=c*T-cam.x+sin(G.time*.5+c)*4;if(fx>-30&&fx<W)for(let j=0;j<3;j++){ctx.fillStyle=j?'#c8e4f8':'#ffffff';ctx.fillRect(round(fx)+j,sy-2+j*2,22-j*3+(c%4)*3,2);}}}
    else if(q.t==='cur'){ctx.fillStyle='rgba(255,255,255,.35)';const y0=q.r0*T,y1=q.r1*T;for(let k=0;k<14;k++){const wx=q.c0*T+((k*97+G.time*q.fx*3)%((q.c1-q.c0)*T)+((q.c1-q.c0)*T))%((q.c1-q.c0)*T),wy=y0+(k*41)%(y1-y0);
        ctx.fillRect(round(wx-cam.x),round(wy-cam.y),5,1);}}}
  if(G.fire)drawFire();
  drawFG(st,cam,G.time);
  for(const p of G.parts){ctx.fillStyle=p.col;ctx.fillRect(round(p.x-cam.x),round(p.y-cam.y),1,1);}
  drawLayPrompt();
  for(const p of G.pops){const sc=p.sc||1,hw=txtW(p.s,sc)/2+2,px=clamp(p.x-cam.x,hw,W-hw),py=sc>1?max(6,p.y-cam.y):p.y-cam.y;
    if(p.out){for(const o of[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]])txt(p.s,px+o[0],py+o[1],p.out,1,null,sc);txt(p.s,px,py,p.col,1,null,sc);}
    else txt(p.s,px,py,p.col,1,'#101420',sc);}
  // eyeless vision
  if(!G.S.sight){if(!visionHole){const R=46,sz=R*2+16,c=mkCanvas(sz,sz),g=c.getContext('2d');for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){const d=hypot(x-sz/2,y-sz/2);
        if(d>R||(d>R-9&&((x+y)&1))||(d>R-4)){g.fillStyle=(d>R-9&&d<=R-4)?'rgba(6,10,24,.55)':'rgba(6,10,24,.86)';g.fillRect(x,y,1,1);}}visionHole=c;}
    const vx=round(P.x-cam.x-visionHole.width/2),vy=round(P.y-cam.y-visionHole.height/2),vs=visionHole.width;ctx.drawImage(visionHole,vx,vy);
    ctx.fillStyle='rgba(6,10,24,.86)';ctx.fillRect(0,0,W,vy);ctx.fillRect(0,vy+vs,W,H-vy-vs);ctx.fillRect(0,vy,vx,vs);ctx.fillRect(vx+vs,vy,W-vx-vs,vs);drawSmell(38);}
  else if(G.S.sight){// threat markers at the screen edge
    if(G.S.keen)drawKeen();
    for(const e of G.ents){if(e.dead||e.hidden||!e.sp.dmg||e.sp.mood==='shy'||e.sp.ai==='drift')continue;const sx=e.x-cam.x,sy=e.y-cam.y;
      if(sx>=-8&&sx<=W+8)continue;if(abs(e.x-P.x)>W*1.1||abs(sy-H/2)>H)continue;const big=!!e.sp.boss;
      txt(sx<0?IC.l:IC.r,sx<0?2:W-7,clamp(sy,24,H-30),big?'#ff5040':'#ffb040',0,'#200808');}}
  drawFall();drawFlash();   // the falling boss glows through the dark of an eyeless body
  cam.x=ox;cam.y=oy;}
// What an animal is to you right now. Drives the small mark over its head and the smell marks.
//   food: your bite works and it will not fight.  tough: a hard shell your jaws cannot crack (light armour is still food).
//   calm: fights only if bitten.                  danger: it will hurt you.
function kindOf(e){const sp=e.sp,S=G.S;
  const fights=sp.dmg&&(sp.ai==='boss'||sp.ai==='ambush'||sp.ai==='fly'||sp.ai==='drift'||sp.mood==='hunt'||sp.trample||(sp.mood==='terr'&&e.mad>0));
  if(fights){if(sp.ai!=='boss'&&!sp.trample&&sp.dmg<=S.hp*.06&&sp.hp<=S.bite*2)return'food';return'danger';}
  if(sp.mood==='terr')return'calm';
  if(!cracksShells()&&shellOf(e).hard)return'tough';
  return'food';}
const KIND_COL={food:'#70f080',danger:'#ff5a48',tough:'#b8c0d0',calm:'#ffd860'};
// Green arrowhead: food. Red "!": danger. Grey block: too tough for your jaws. Yellow dot: fights only if bitten.
function drawKindMarks(){const cam=G.cam;if(G.state!=='play')return;
  for(const e of G.ents){if(e.dead||e.hidden)continue;const sx=round(e.x-cam.x),sy=round(e.y-cam.y-e.h/2-5);if(sx<-4||sx>W+4||sy<12||sy>H)continue;
    const k=kindOf(e);ctx.fillStyle='#101420';
    if(k==='food'){ctx.fillRect(sx-2,sy-2,5,3);ctx.fillRect(sx-1,sy+1,3,1);ctx.fillStyle=KIND_COL.food;ctx.fillRect(sx-1,sy-1,3,1);ctx.fillRect(sx,sy,1,1);}
    else if(k==='danger'){ctx.fillRect(sx-1,sy-4,3,7);ctx.fillStyle=KIND_COL.danger;ctx.fillRect(sx,sy-3,1,3);ctx.fillRect(sx,sy+1,1,1);}
    else if(k==='tough'){ctx.fillRect(sx-2,sy-3,5,5);ctx.fillStyle=KIND_COL.tough;ctx.fillRect(sx-1,sy-2,3,3);ctx.fillStyle='#101420';ctx.fillRect(sx,sy-1,1,1);}
    else{ctx.fillRect(sx-1,sy-2,4,4);ctx.fillStyle=KIND_COL.calm;ctx.fillRect(sx,sy-1,2,2);}}}
// Smell: before you have eyes, marks on the rim of your senses point at food (green) and danger (red) nearby.
function drawSmell(R){const P=G.P,cam=G.cam,px=P.x-cam.x,py=P.y-cam.y,RANGE=170,food=[],bad=[];if(G.state!=='play')return;
  const add=(L,x,y)=>{const d=hypot(x-P.x,y-P.y);if(d>R&&d<RANGE)L.push([d,x,y]);};
  for(const s of G.scraps)add(food,s.x,s.y);for(const m of G.meats)add(food,m.x,m.y);
  for(const e of G.ents){if(e.dead)continue;const k=kindOf(e);if(k==='danger')add(bad,e.x,e.y);else if(k==='food'&&!e.hidden)add(food,e.x,e.y);}
  const mark=(t,col,big)=>{const a=Math.atan2(t[2]-P.y,t[1]-P.x),x=round(px+cos(a)*R),y=round(py+sin(a)*R),n=(big?4:3)+(((G.tick>>4)&1)&&t[0]<90?1:0),h=n>>1;
    ctx.globalAlpha=.6+.4*(1-t[0]/RANGE);ctx.fillStyle='#101420';ctx.fillRect(x-h-1,y-h-1,n+2,n+2);ctx.fillStyle=col;ctx.fillRect(x-h,y-h,n,n);ctx.globalAlpha=1;};
  food.sort((a,b)=>a[0]-b[0]).slice(0,3).forEach(t=>mark(t,KIND_COL.food,false));
  bad.sort((a,b)=>a[0]-b[0]).slice(0,2).forEach(t=>mark(t,KIND_COL.danger,true));}
// Keen eyes (a mastered bonus): the nearest food beyond the screen is marked at its edge.
function drawKeen(){const P=G.P,cam=G.cam,c=[];if(G.state!=='play')return;
  for(const s of G.scraps)c.push([s.x,s.y]);for(const m of G.meats)c.push([m.x,m.y]);for(const e of G.ents)if(!e.dead&&!e.hidden&&kindOf(e)==='food')c.push([e.x,e.y]);
  let n=0;c.map(t=>[abs(t[0]-P.x),t]).sort((a,b)=>a[0]-b[0]).some(q=>{const t=q[1],sx=t[0]-cam.x,sy=t[1]-cam.y;if(sx>=-4&&sx<=W+4)return false;if(q[0]>W*1.3)return true;
    txt(sx<0?IC.l:IC.r,sx<0?2:W-7,clamp(sy,34,H-40),KIND_COL.food,0,'#082008');return ++n>=2;});}
// A thin bar over an animal while you are close enough to be learning its habits.
function drawStudyBars(){const P=G.P,cam=G.cam,w=G.watch||{};if(G.state!=='play'||G.bot)return;
  for(const e of G.ents){if(e.dead||e.hidden||(studyOf(e.id)&1))continue;const p=w[e.id]||0;if(p<.25||abs(e.x-P.x)>=84||abs(e.y-P.y)>=60)continue;
    const bw=max(8,min(20,e.w)),x=round(e.x-cam.x-bw/2),y=round(e.y-cam.y-e.h/2-13);
    ctx.fillStyle='rgba(16,20,32,.8)';ctx.fillRect(x-1,y-1,bw+2,3);ctx.fillStyle='#7adcf4';ctx.fillRect(x,y,ceil(bw*min(1,p/STUDY_WATCH)),1);}}
// Tap scheme feedback: a small cross where you are heading, corner brackets on the creature you are hunting,
// and a growing bar under a creature while a hold is being recognised.
function drawTapMarks(){const tp=Input.tap,cam=G.cam;
  if(tp.lock&&!tp.lock.dead){const e=tp.lock,x=round(e.x-cam.x),y=round(e.y-cam.y),hw=ceil(e.w/2)+3,hh=ceil(e.h/2)+3;
    ctx.fillStyle=((G.tick>>3)&1)?'#ffffff':'#ffd040';
    for(const sx of[-1,1])for(const sy of[-1,1]){const cx=x+sx*hw,cy=y+sy*hh;ctx.fillRect(sx>0?cx-2:cx,cy,3,1);ctx.fillRect(cx,sy>0?cy-2:cy,1,3);}}
  else if(tp.has){const x=round(tp.tx-cam.x),y=round(tp.ty-cam.y);ctx.fillStyle=tp.down?'rgba(255,255,255,.9)':'rgba(255,255,255,.5)';
    ctx.fillRect(x-3,y,2,1);ctx.fillRect(x+2,y,2,1);ctx.fillRect(x,y-3,1,2);ctx.fillRect(x,y+2,1,2);
    if(tp.down&&tp.overE&&!tp.overE.dead&&tp.overT>.05){const e=tp.overE,w=max(6,e.w),bx=round(e.x-cam.x-w/2),by=round(e.y-cam.y+e.h/2+3);
      ctx.fillStyle='rgba(16,20,32,.8)';ctx.fillRect(bx-1,by-1,w+2,3);ctx.fillStyle='#ffd040';ctx.fillRect(bx,by,ceil(w*min(1,tp.overT/.28)),1);}}}
function hbar(x,y,w,f,col,bg,lab,blink){txt(lab,x,y-1,blink&&((G.tick>>3)&1)?'#ff6050':'#ffffff',0,'#101420');const lw=max(15,txtW(lab)+3),bx=x+lw;w-=lw-15;
  ctx.fillStyle='#101420';ctx.fillRect(bx-1,y-1,w+2,7);ctx.fillStyle=bg;ctx.fillRect(bx,y,w,5);ctx.fillStyle=col;ctx.fillRect(bx,y,ceil(w*clamp(f,0,1)),5);
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(bx,y,ceil(w*clamp(f,0,1)),1);}
function drawHUD(){const P=G.P,S=G.S,sv=G.save,bw=min(64,round(W*.2));
  hbar(4,4,bw,P.hp/S.hp,'#f0503c','#501820','HP',P.hp<S.hp*.3);hbar(4,13,bw,P.en/S.emax,'#f4cc3c','#4c3c10','EN',P.en<S.emax*.15);
  if(P.breath<99.5)hbar(4,22,bw,P.breath/100,'#7adcf4','#103c50','O2',P.breath<25);
  else if(S.land&&S.dry>0&&(P.moist<99.5||!P.inWater))hbar(4,22,bw,P.moist/100,'#5c9cf4','#102850','H2',P.moist<25);
  // the sun building up on you in the dry season (full: you pant)
  if(G.st.def.heat&&P.sun>.01){const y=P.breath<99.5||(S.land&&S.dry>0&&(P.moist<99.5||!P.inWater))?31:22;hbar(4,y,bw,P.sun,P.pant?'#ff7a30':'#ffc040','#4a2a10','SUN',P.pant);}
  // survival chapter: show whether your body has a lifeline, lit while it is helping you
  const sr=G.st.def.survival;if(sr){const own=sr.lifeline.filter(id=>TR[id]&&traitActive(sv.build,TR[id])).map(id=>TR[id].n),y=P.breath<99.5?31:22,
    lit=own.length&&((G.zone.dead&&S.lung>0)||(G.zone.cold&&own.length));const dd=sr.dieOut&&dieOutOf(sv.build);if(dd)txt('THE LAST '+dd.n.toUpperCase(),4,y,'#c8a0a8',0,'#101420');else txt(own.length?'LIFELINE: '+own[0]:'NO LIFELINE',4,y,own.length?(lit&&((G.tick>>3)&1)?'#ffffff':'#90f0a0'):'#c8a0a8',0,'#101420');}
  const ex=W-4-Lay.hudR;txt(IC.ep+' '+sv.ep,ex,4,'#ffe070',2,'#402800');
  if(G.canEvo&&((G.tick>>4)&1))txt(Input.mode==='touch'?'EVOLVE!':'E: EVOLVE!',ex,14,'#90f090',2,'#103010');
  drawGuideNote(ex,23);
  if(G.savedT>0){ctx.globalAlpha=clamp(G.savedT*1.5,0,1);txt(G.saveOk?'saved':'NOT SAVED: this browser blocks storage',4,H-10,G.saveOk?'#90f090':'#ff8070',0,'#101420');ctx.globalAlpha=1;}
  if(G.boss&&G.bossSeen&&!G.boss.dead){const b=G.boss,w=min(140,W-80),x=round(W/2-w/2),y=H-12,fl=b.flop>0;
    txt(fl?b.sp.n+' is cooling off: BITE!':b.sp.n,W/2,y-10,fl?(((G.tick>>3)&1)?'#fff070':'#ffffff'):'#ffd0c0',1,'#200808');
    ctx.fillStyle='#101420';ctx.fillRect(x-1,y-1,w+2,6);ctx.fillStyle='#401018';ctx.fillRect(x,y,w,4);ctx.fillStyle='#e8402c';ctx.fillRect(x,y,ceil(w*max(0,b.hp)/b.mhp),4);
    // a sun-warmed boss: how warm it is (it flops to cool off when this is full)
    if(b.sp.boss.warm){const hy=y+5;txt('SUN',x-3,hy-2,'#ffc070',2,'#200808');ctx.fillStyle='#101420';ctx.fillRect(x-1,hy,w+2,4);ctx.fillStyle='#3a2010';ctx.fillRect(x,hy+1,w,2);
      ctx.fillStyle=mixHex('#c8783a','#ff5a2a',b.heat||0);ctx.fillRect(x,hy+1,ceil(w*(b.heat||0)),2);}}
  if(G.ban){const b=G.ban,a=min(1,b.t*2,(b.T-b.t)*3);ctx.globalAlpha=clamp(a,0,1);const y=round(H*.26);ctx.fillStyle='rgba(8,12,28,.6)';ctx.fillRect(0,y-6,W,34);
    txt(b.a,W/2,y,'#fff6d0',1,'#201408',txtW(b.a,2)<W-10?2:1);txt(b.b,W/2,y+18,'#bfe8ff',1,'#101420');ctx.globalAlpha=1;}
  if(G.hintCur&&G.state==='play'){const h=G.hintCur,hs=HINTS[h.k]||{},s=h.s||(Lay.tap&&hs.tap)||hs[Input.mode==='touch'?'touch':'key'],L=wrapTxt(s,W-24),y=H-(G.boss&&G.bossSeen&&!G.boss.dead?40:22)-(L.length-1)*9;
    ctx.globalAlpha=clamp(h.t*2,0,1);ctx.fillStyle='rgba(8,12,28,.72)';ctx.fillRect(0,y-3,W,L.length*9+5);L.forEach((l,i)=>txt(l,W/2,y+i*9,'#fff6b0',1));ctx.globalAlpha=1;}
  if(P.hp<S.hp*.3&&((G.tick>>4)&1)){ctx.fillStyle='rgba(255,40,30,.25)';ctx.fillRect(0,0,W,2);ctx.fillRect(0,H-2,W,2);ctx.fillRect(0,0,2,H);ctx.fillRect(W-2,0,2,H);}
  drawTut();guardDraw();
  if(Input.mode==='key'&&sv.playT<90&&!G.hintCur&&!G.tut)txt('Z bite   X '+(P.inWater?'dash':'jump')+'   E evolve   P pause',W-4,H-10,'rgba(255,255,255,.55)',2);}
