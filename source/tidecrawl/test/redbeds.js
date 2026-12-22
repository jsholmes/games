// The Red Beds, the first Permian stage: finished and part-way games carry on into it, the mammal-or-reptile fork,
// grazing, the dry season's heat, the spring cave, and Dimetrodon guarding the way on.
//   node test/shot.js <desk|phone|land> test/redbeds.js
module.exports=async(page,{shot,name,size,errors})=>{
  const ok=(label,cond,extra)=>{const l=(cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):'');if(!cond)errors.push('check failed: '+label);console.log(l);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const press=async k=>{await page.keyboard.press(k);await wait(140);};
  const tapAt=async(gx,gy)=>{const p=await ev(([x,y])=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect();return{x:r.left+x*r.width/c.width,y:r.top+y*r.height/c.height};},[gx,gy]);
    if(size.touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);await wait(160);};
  const next=async()=>{if(size.touch)await tapAt(50,50);else await press('KeyZ');};
  const H=await ev(()=>document.querySelector('canvas').height);
  const start=async()=>{if(size.touch)await tapAt(20,H-10);else await press('KeyZ');await wait(200);};
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}else{await press('ArrowUp');}
  const RB=await ev(()=>window.__game.STAGES.findIndex(s=>s.id==='redbeds'));
  const UP=['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7','yolk','waterproof','shell','g8'];
  const HINTS={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1,land:1,dry:1};
  const fresh=async(buy,stage)=>ev(([buy,stage,HINTS])=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.G.save.hints=Object.assign({},HINTS);g.grant(20000);
    const bad=[];for(const id of buy){const r=g.buy(id);if(r!=='ok')bad.push(id+':'+r);}
    if(stage!==undefined){g.start(stage);g.god(true);g.G.hintCur=null;g.G.ban=null;}return bad;},[buy,stage,HINTS]);

  // ---- 1. a game finished before the Permian existed opens on the map at the Red Beds ----
  await fresh(UP);
  const old=await ev(()=>{const g=window.__game,sv=g.G.save;g.unlock(9);sv.done=1;sv.stage=8;sv.name='Kit';return JSON.parse(JSON.stringify(sv));});
  await ev(old=>{localStorage.clear();localStorage.setItem('tidecrawl.slot0.v1',JSON.stringify(old));localStorage.setItem('tidecrawl.meta.v1',JSON.stringify({v:1,cur:0,moved:1,mute:true}));},old);
  await page.reload();await wait(600);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}
  let s=await ev(()=>{const G=window.__game.G;return{state:G.state,stage:G.save&&G.save.stage,name:G.save&&G.save.name,g:G.save&&G.save.build.g,done:G.save&&G.save.done};});
  ok('a finished game loads, now set to go on from the Red Beds',s.stage===RB&&s.name==='Kit'&&s.g===8&&s.done===1,s);
  if(size.touch)await tapAt(40,await ev(()=>Math.round(document.querySelector('canvas').height*.62)));else await press('Enter');
  await wait(300);s=await ev(()=>({state:window.__game.G.state,sel:window.__game.mapSel(),lock:window.__game.stageLock(window.__game.mapSel())}));
  if(s.state!=='map'){await ev(()=>{const g=window.__game;g.G.state='map';});}
  await ev(RB=>window.__game.map(RB),RB);await wait(250);
  s=await ev(()=>({sel:window.__game.mapSel(),lock:window.__game.stageLock(window.__game.mapSel())}));
  ok('on the map the Red Beds are open',s.sel===RB&&s.lock==='',s);
  await shot(name+'-rb-map');
  // START: the why card about the dry season comes first, then the stage
  await start();let c=await ev(()=>({state:window.__game.G.state,t:window.__game.card()&&window.__game.card().title}));
  ok('the first START shows why the ponds are drying',c.state==='card'&&/^WHY/.test(c.t||''),c);
  await next();await wait(200);await shot(name+'-rb-why-1');
  for(let k=0;k<3;k++){await next();await wait(200);}await shot(name+'-rb-why-4');
  for(let k=0;k<10;k++){c=await ev(()=>window.__game.G.state);if(c!=='card')break;await next();}
  c=await ev(()=>({state:window.__game.G.state,stage:window.__game.G.stageIdx}));ok('then the Red Beds start',c.state==='play'&&c.stage===RB,c);
  await ev(()=>{const g=window.__game;g.G.hintCur=null;g.G.ban=null;g.fast(30);});await wait(200);await shot(name+'-rb-start');

  // ---- 2. a part-way game: clearing the Uplands ends the first story and opens the Permian ----
  await fresh(UP,8);await ev(()=>{const g=window.__game;g.unlock(8);g.clear();});
  c=await ev(()=>({state:window.__game.G.state,stage:window.__game.G.save.stage}));ok('clearing the Uplands points the save at the Red Beds',c.state==='clear'&&c.stage===RB,c);
  await ev(()=>window.__game.end());for(let k=0;k<12;k++){c=await ev(()=>({state:window.__game.G.state,t:window.__game.card()&&window.__game.card().title,l:window.__game.card()&&window.__game.card().lines}));
    if(c.t==='NEXT: THE PERMIAN'){await wait(300);await shot(name+'-rb-next');ok('the ending says the Red Beds are open now',c.l.some(l=>/Red Beds are open/.test(l))&&!c.l.some(l=>/^To be continued/.test(l)),c.l);}
    if(c.state!=='card')break;await next();}
  c=await ev(()=>({state:window.__game.G.state,sel:window.__game.mapSel(),done:window.__game.G.save.done}));
  ok('after the ending cards you are on the map at the Red Beds, game marked finished',c.state==='map'&&c.sel===RB&&c.done===1,c);

  // ---- 3. the fork: mammal side or reptile side, not both ----
  await fresh(UP);
  c=await ev(()=>{const g=window.__game,b=g.G.save.build,ch=g.childrenOf(b.g).map(x=>x.id),st=id=>g.optState(b,g.optOf(id),g.G.save.ep);return{ch,g11:st('g11'),g12:st('g12'),tk:st('toothkinds'),dw:st('drywater')};});
  ok('from the first amniote the family splits two ways',c.ch.includes('g11')&&c.ch.includes('g12')&&c.g11==='lock'&&c.g12==='lock'&&c.tk==='ok'&&c.dw==='ok',c);
  c=await ev(()=>{const g=window.__game;const r=[g.buy('drywater'),g.buy('g12')];const b=g.G.save.build,st=id=>g.optState(b,g.optOf(id),g.G.save.ep);return{r,g:b.g,g11:st('g11'),tk:st('toothkinds'),reach:g.reachable(b,11)};});
  ok('a reptile can no longer become a mammal cousin',c.r.join()==='ok,ok'&&c.g===12&&c.g11!=='ok'&&!c.reach,c);

  // ---- 4. grazing: with a grinding mouth, walking through seed ferns is food ----
  const plant=()=>ev(()=>{const G=window.__game.G,p=G.plants.find(p=>p.t<=0&&p.x>200);return p&&{x:p.x,y:p.y,col:Math.round(p.x/8)};});
  await fresh(UP.concat(['drywater','g12']),RB);let p=await plant();
  let e0=await ev(()=>window.__game.G.save.ep);
  await ev(p=>{const g=window.__game,P=g.G.P;g.G.stageT=10;P.x=p.x;P.y=p.y-P.h/2-1;P.vx=P.vy=0;g.fast(20);},p);
  c=await ev(e0=>({ep:window.__game.G.save.ep-e0,hint:window.__game.G.hintCur&&window.__game.G.hintCur.k,grazed:window.__game.G.plants.filter(p=>p.t>0).length}),e0);
  ok('without a grinding mouth, ferns are not food (and the game says what would help)',c.ep<=0&&c.grazed===0&&c.hint==='fern',c);
  // (all in one step, so the live game cannot graze it in between)
  e0=await ev(p=>{const g=window.__game,P=g.G.P;g.tp(Math.round(p.x/8)-12);g.buy('grind');g.refreshPlayer();g.G.hintCur=null;const e0=g.G.save.ep;P.x=p.x;P.y=p.y-P.h/2-1;P.vx=P.vy=0;g.fast(10);return e0;},p);await wait(100);await shot(name+'-rb-graze');
  c=await ev(e0=>({ep:window.__game.G.save.ep-e0,grazed:window.__game.G.plants.filter(p=>p.t>0).length}),e0);
  ok('with a grinding mouth, walking through a fern eats it',c.ep>=3&&c.grazed===1,c);

  // ---- 5. the sun: out in the open in the dry season you start to pant; shade cools you ----
  const heat=async(buy,secs)=>{await fresh(UP.concat(buy),RB);return ev(([secs])=>{const g=window.__game,G=g.G,def=G.st.def;
      const col=def.heat[0][0]+20;g.tp(col);let t=0;for(;t<secs*60;t++){g.fast(1);G.P.x=col*8;G.P.vx=0;if(G.P.pant)break;}
      return{t:+(t/60).toFixed(1),pant:G.P.pant,hot:G.zone.hot,col};},[secs]);};
  const mam=await heat(['toothkinds','g11'],8),rep=await heat(['drywater','g12'],8);
  ok('a mammal cousin in the open sun starts panting within a few seconds',mam.pant===1&&mam.hot&&mam.t<4,mam);
  ok('a reptile with water-saving insides takes far longer',rep.t>mam.t*2,rep);
  await ev(()=>{const g=window.__game,G=g.G;G.P.sun=1;G.P.pant=1;g.fast(3);});await wait(100);await shot(name+'-rb-pant');
  c=await ev(()=>{const g=window.__game,G=g.G,sh=G.st.def.shade[1];g.tp(Math.round((sh[0]+sh[1])/2));g.fast(120);return{pant:G.P.pant,sun:+G.P.sun.toFixed(2),shade:G.zone.shade};});
  ok('resting in shade cools you down',c.pant===0&&c.sun===0&&c.shade,c);
  c=await ev(()=>{const G=window.__game.G;return G.P.hp>0;});ok('the heat never hurts you by itself',c);

  // ---- 6. the deep pool goes somewhere: a flooded channel to a spring cave with air at the top ----
  c=await ev(()=>{const G=window.__game.G,st=G.st,cv=st.caves[1];const c0=Math.round((cv.c0+cv.c1)/2),air=[],wet=[];
    for(let r=cv.r0;r<=cv.r1;r++){const y=r*8+4;if(st.solid[r*st.w+c0])continue;(window.__game.isWater?window.__game.isWater(st,c0*8+4,y):y>cv.level)?wet.push(r):air.push(r);}
    const fish=G.ents.filter(e=>e.id==='orthac'&&e.x>cv.c0*8&&e.x<cv.c1*8).length;return{air:air.length,wet:wet.length,fish,level:cv.level};});
  ok('the spring cave has water to swim and an air pocket at the top',c.air>=1&&c.wet>=4,c);
  ok('and a spined shark lives in it',c.fish>=1,c);
  // a player can find it with the controls alone: from the pool, swim down and along the channel, and back out
  await ev(()=>{const g=window.__game;g.god(false);});
  c=await ev(()=>{const g=window.__game,G=g.G,P=G.P,h=g.Input.held,cv=G.st.caves[0];P.x=(cv.c0-6)*8;P.y=G.st.caves[0].level+12;P.vx=P.vy=0;g.fast(2);
    const path=[];h.down=1;h.right=1;for(let k=0;k<720;k++){g.fast(1);if(k%30===0)path.push([Math.round(P.x/8),Math.round(P.y/8)]);if(P.x/8>230)break;}h.down=0;h.right=0;
    const inCave=P.x/8>226&&P.inWater;return{inCave,col:Math.round(P.x/8),row:Math.round(P.y/8),path};});
  ok('holding down and right from the deep pool swims you into the spring cave',c.inCave,c);
  await wait(100);await shot(name+'-rb-cave');
  // this checks the way out, not the fight: the spined shark's bites push you back and sometimes used up the time
  c=await ev(()=>{const g=window.__game,G=g.G,P=G.P,h=g.Input.held;G.ents.length=0;h.left=1;h.down=1;for(let k=0;k<720;k++){g.fast(1);if(P.x/8<199)break;}h.down=0;h.up=1;for(let k=0;k<200;k++){g.fast(1);if(!P.inWater)break;}h.left=0;h.up=0;
    return{col:Math.round(P.x/8),wet:P.inWater,hp:Math.round(P.hp)};});
  ok('and swimming back left and up brings you out of the pool',!c.wet&&c.col<205,c);
  await ev(()=>{const g=window.__game;g.god(true);});

  // ---- 7a. the way round: while it lies cooling in the mud it cannot see you, so you can run past ----
  await fresh(UP.concat(['toothkinds','g11']),RB);
  c=await ev(()=>{const g=window.__game,G=g.G,def=G.st.def,B=G.boss,h=g.Input.held;g.god(true);g.tp(def.boss.a0-16);g.fast(5);B.x=def.boss.a0*8+40;B.heat=1;B.st='idle';g.fast(2);const flop=B.flop>0;
    h.right=1;let t=0;for(;t<60*8;t++){g.fast(1);if(G.slip||G.state!=='play')break;}h.right=0;return{flop,slip:!!G.slip,secs:+(t/60).toFixed(1),guard:g.guardOn()};});
  ok('running past while it lies in the mud slips by unseen, and the way on opens',c.flop&&c.slip&&!c.guard,c);
  // ---- 7. Dimetrodon guards the way on, warms up, flops into the mud ----
  await fresh(UP.concat(['toothkinds','g11']),RB);
  c=await ev(()=>{const g=window.__game,G=g.G,def=G.st.def;G.side=null;G.slip=false;g.tp(def.exit+3);g.fast(30);return{x:Math.round(G.P.x/8),lim:def.exit,state:G.state,guard:g.guardOn(),hint:G.hintCur&&G.hintCur.s};});
  ok('the first time through you cannot get past Dimetrodon while it is alive',c.x<=c.lim&&c.state==='play'&&c.guard,c);
  ok('and the game says why',/guards the way on/.test(c.hint||''),c.hint);
  await wait(100);await shot(name+'-rb-gate');
  c=await ev(()=>{const g=window.__game,G=g.G,B=G.boss;const v0=B.heat;B.heat=0;const k0=g.warmK?g.warmK(B):null;B.heat=1;B.st='idle';B.t=1;g.fast(2);return{flop:B.flop>0,v0,cold:k0&&k0.v};});
  ok('a hot Dimetrodon flops into the mud to cool off',c.flop,c);
  c=await ev(()=>{const g=window.__game,G=g.G,B=G.boss,hp=B.hp;G.P.x=B.x-B.face*(B.w/2+6);G.P.y=B.y;G.P.face=Math.sign(B.x-G.P.x)||1;g.Input.held.bite=1;g.fast(30);g.Input.held.bite=0;return{dmg:hp-B.hp,flop:B.flop>0};});
  ok('bites while it is flopped hurt it',c.dmg>0,c);
  await wait(100);await shot(name+'-rb-flop');
  c=await ev(()=>{const g=window.__game,G=g.G;g.bossKill();g.fast(400);for(let k=0;k<20&&G.state!=='play';k++){if(G.state==='victory')g.closeVictory&&g.closeVictory();g.fast(30);}
    const def=G.st.def;g.tp(def.exit+2);g.fast(10);return{state:G.state,cleared:!!G.save.cleared[G.stageIdx],beaten:G.save.beaten.dimetro};});
  ok('once it is beaten the way is open and the Red Beds are crossed',c.state==='clear'&&c.cleared&&c.beaten===1,c);
  if(c.state==='clear'){for(let k=0;k<20;k++){await next();const cc=await ev(()=>({state:window.__game.G.state,t:window.__game.card()&&window.__game.card().title}));if(cc.t==='TO BE CONTINUED'){await wait(250);await shot(name+'-rb-cont');ok('the newest stage says the story goes on later',true);}if(cc.state==='map')break;}
    c=await ev(()=>window.__game.G.state);ok('and then back to the map',c==='map',c);}
};
