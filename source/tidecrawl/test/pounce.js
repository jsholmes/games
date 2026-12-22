// Progression & combat feel (issues #151, #152, #159):
// - Pounce: TAP double-tap on a creature locks & dashes/jumps in; land jump-pounce reaches down +10 px ONLY
//   during a jump pounce; bigger dark-outlined POUNCE! sits clear of "Tip learned"; sea-only pounce hint repeats
//   on later stages until the first pounce.
// - Deep Swamp: death loss capped at 40 EP (21 with Huge clutches); black-pool bridge gaps jumpable by g7;
//   repeated deaths nudge the player toward an earlier stage.
// - Guarded exits: food slowly returns near guarded/boss exits across Cambrian, Ordovician, Devonian Reef and
//   Red Beds; starving behind a guarding boss gives a gentle hint; Ordovician has no trap checkpoint past
//   Cameroceras and marks its surface sneak lane once told.
// Run: node test/shot.js desk test/pounce.js   and   node test/shot.js phone test/pounce.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{const l=(cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):'');out.push(l);console.log(l);if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const cdp=size.touch?await page.context().newCDPSession(page):null;
  const touch=async(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p.x,y:p.y,id:p.id||i+1,radiusX:8,radiusY:8,force:1}))});
  const tap=async(x,y,ms)=>{await touch('touchStart',[{x,y}]);await wait(ms||45);await touch('touchEnd',[]);};
  const toCss=(wx,wy)=>ev(([wx,wy])=>{const g=window.__game,G=g.G,L=g.Lay,v=g.view();return{x:L.cx+(wx-G.cam.x)/v.W*L.cw,y:L.cy+(wy-G.cam.y)/v.H*L.ch};},[wx,wy]);
  if(size.touch){await tap(size.w/2,10);await wait(200);}else{await page.keyboard.press('ArrowUp');await wait(150);}

  // ---- 1. Land jump-pounce reach ONLY applies during an airborne jump pounce, and POUNCE! clears "Tip learned" ----
  const landBuild=['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7'];
  let r=await ev((buy)=>{
    const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.grant(9000);for(const id of buy)g.buy(id);
    g.unlock(8);g.start(7);g.god(true);G.ents.length=0;G.pops.length=0;G.ban=null;G.hintCur=null;
    const P=G.P,st=G.st,col=40,fy=st.floor[col]*8;
    const run=(lunge,air,clearStudy)=>{
      G.ents.length=0;G.pops.length=0;G.hitstop=0;if(clearStudy)G.save.study={};
      const foe=g.spawnEnemy('roach',col*8+20,fy-2.5,null);foe.hp=foe.mhp=999;foe.vx=foe.vy=0;
      P.x=col*8+6;P.y=foe.y-(P.h+foe.h)/2-9; // 9 px clear vertically: beyond normal +4, inside jump-pounce +14
      P.vx=P.vy=0;P.face=1;P.inWater=false;P.onGround=!air;P.biteCd=0;P.biteT=0;P.lunge=lunge;
      g.Input.press.bite=1;g.fast(1);
      const pPop=G.pops.find(p=>p.s==='POUNCE!'),tPop=G.pops.find(p=>/Tip learned/.test(p.s));
      return{dmg:999-foe.hp,jp:!!P.jumpPounce,pPop:pPop&&{y:Math.round(pPop.y),sc:pPop.sc,out:pPop.out},tPop:tPop&&{y:Math.round(tPop.y)}};
    };
    const ordinaryGround=run(5,false,false);
    const fallingNoJump=run(5,true,false);
    const jumpPounce=run(.2,true,true);
    // verify ordinary bite on ground at normal height still hits at 1x (not 2x)
    G.ents.length=0;G.hitstop=0;const foe2=g.spawnEnemy('roach',col*8+20,fy-2.5,null);foe2.hp=foe2.mhp=999;
    P.x=col*8+6;P.y=fy-P.h/2;P.vx=P.vy=0;P.face=1;P.inWater=false;P.onGround=true;P.biteCd=0;P.biteT=0;P.lunge=5;
    g.Input.press.bite=1;g.fast(1);const plainDmg=999-foe2.hp;
    return{ordinaryGround,fallingNoJump,jumpPounce,plainDmg};
  },landBuild);
  ok('ordinary ground bite does not get extra downward reach',r.ordinaryGround.dmg===0&&!r.ordinaryGround.jp,r.ordinaryGround);
  ok('falling without a jump does not get extra downward reach',r.fallingNoJump.dmg===0&&!r.fallingNoJump.jp,r.fallingNoJump);
  ok('jump pounce reaches down onto prey for 2x damage',Math.abs(r.jumpPounce.dmg-r.plainDmg*2)<=1&&r.jumpPounce.jp,r);
  ok('POUNCE! is bigger, outlined, and clears "Tip learned"',!!r.jumpPounce.pPop&&r.jumpPounce.pPop.sc===2&&!!r.jumpPounce.pPop.out&&(!r.jumpPounce.tPop||r.jumpPounce.pPop.y<=r.jumpPounce.tPop.y-14),r.jumpPounce);
  // screenshot POUNCE! + Tip learned on land
  await ev(()=>{const g=window.__game,G=g.G,P=G.P,st=G.st,col=40,fy=st.floor[col]*8;G.ents.length=0;G.pops.length=0;G.save.study={};G.hitstop=0;
    const foe=g.spawnEnemy('roach',col*8+20,fy-2.5,null);foe.hp=foe.mhp=999;P.x=col*8+6;P.y=foe.y-(P.h+foe.h)/2-9;P.vx=P.vy=0;P.face=1;P.inWater=false;P.onGround=false;P.biteCd=0;P.lunge=.2;
    G.cam.x=Math.max(0,P.x-g.view().W/2);G.cam.y=Math.max(0,P.y-g.view().H*.58);g.Input.press.bite=1;g.fast(1);});
  await wait(80);await shot(name+'-pounce-pop');

  // ---- 2. Pounce hint: sea-only wording in the sea, repeats on later stage until first pounce ----
  r=await ev(()=>{
    const g=window.__game,G=g.G;g.newGame();G.save.tut=0;G.save.hints={move:1,eat:1,bite:1,dash:1,guide:1,marks:1,evo:1,blind:1};
    g.unlock(4);g.start(1);g.god(true);G.ents.length=0;G.ban=null;G.hintCur=null;
    G.stageT=26;g.fast(2);const ordHint=G.hintCur&&G.hintCur.k;
    // move to Silurian without having pounced yet: hint must reappear!
    g.start(2);g.god(true);G.ents.length=0;G.ban=null;G.hintCur=null;G.stageT=26;g.fast(2);
    const silHint=G.hintCur&&G.hintCur.k;
    // land a sea pounce, then move to Devonian Reef: sea pounce hint should stop
    const foe=g.spawnEnemy('conodont',G.P.x+G.P.w/2+5,G.P.y,null);foe.hp=foe.mhp=999;G.P.face=1;G.P.biteCd=0;G.P.lunge=.05;g.Input.press.bite=1;g.fast(1);
    g.start(3);g.god(true);G.ents.length=0;G.ban=null;G.hintCur=null;G.stageT=26;g.fast(2);
    const devHint=G.hintCur&&G.hintCur.k;
    // also verify sea-only wording (no "jump") vs land wording (mentions jumping)
    const seaTxt=(g.Lay.tap&&G.hintCur)||null;
    g.newGame();G.save.tut=0;G.save.hints={move:1,eat:1,bite:1,dash:1,guide:1,marks:1,evo:1,blind:1};
    g.unlock(8);g.grant(9000);for(const id of['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7'])g.buy(id);
    g.start(7);g.god(true);G.ents.length=0;G.ban=null;G.hintCur=null;G.P.x=36*8;G.P.y=G.st.floor[36]*8-G.P.h/2;G.P.inWater=false;G.P.onGround=true;G.stageT=26;g.fast(2);
    const landHint=G.hintCur&&G.hintCur.k;
    return{ordHint,silHint,devHint,landHint,pounced:true};
  });
  ok('sea pounce hint shows in Ordovician, repeats in Silurian until first pounce, and uses land hint on land',r.ordHint==='pounce'&&r.silHint==='pounce'&&!r.devHint&&r.landHint==='pounceLand',r);

  // ---- 3. TAP mode double-tap on a creature (touch sizes) ----
  if(size.touch){
    // 3a. Sea: double-tap on creature locks at once, dashes in, and pounces
    await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.setCtl('tap');g.grant(2000);for(const id of['tailfold','eyes','g1'])g.buy(id);
      g.start(1);g.god(true);G.ents.length=0;G.pops.length=0;G.ban=null;G.hintCur=null;
      const P=G.P;P.x=180;P.y=120;P.vx=P.vy=0;P.en=G.S.emax;P.dashCd=0;G.cam.x=Math.max(0,P.x-g.view().W/2);G.cam.y=Math.max(0,P.y-g.view().H/2);
      const foe=g.spawnEnemy('sacabam',P.x+42,P.y,null);foe.hp=foe.mhp=999;foe.vx=foe.vy=0;window.__tpFoe=foe;});
    await wait(120);
    const fc=await ev(()=>{const e=window.__tpFoe;return{x:e.x,y:e.y};});
    const pt=await toCss(fc.x,fc.y);
    await tap(pt.x,pt.y,35);await wait(70);await tap(pt.x,pt.y,40);
    let pouncedSea=false,dmgSea=0;
    for(let i=0;i<20;i++){await wait(60);const q=await ev(()=>{const G=window.__game.G,e=window.__tpFoe;return{dmg:999-e.hp,pop:G.pops.some(p=>p.s==='POUNCE!'),lock:!!window.__game.Input.tap.lock};});
      dmgSea=q.dmg;if(q.pop){pouncedSea=true;break;}}
    ok('TAP sea: double-tapping a creature locks, dashes in, and pounces',pouncedSea&&dmgSea>0,{pouncedSea,dmgSea});

    // 3b. Land: double-tap on a ground roach jumps and pounces onto it
    await ev((buy)=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.setCtl('tap');g.grant(9000);for(const id of buy)g.buy(id);
      g.unlock(8);g.start(7);g.god(true);G.ents.length=0;G.pops.length=0;G.ban=null;G.hintCur=null;
      const P=G.P,st=G.st,col=34,fy=st.floor[col]*8;P.x=col*8;P.y=fy-P.h/2;P.vx=P.vy=0;P.onGround=true;P.inWater=false;P.face=1;
      const foe=g.spawnEnemy('roach',P.x+32,fy-2.5,null);foe.hp=foe.mhp=999;foe.vx=foe.vy=0;foe.sp=Object.assign({},foe.sp,{spd:0});window.__tpLand=foe;
      G.cam.x=Math.max(0,P.x-g.view().W/2);G.cam.y=Math.max(0,P.y-g.view().H*.58);},landBuild);
    await wait(120);
    const fl=await ev(()=>{const e=window.__tpLand;return{x:e.x,y:e.y};});
    const ptl=await toCss(fl.x,fl.y);
    await tap(ptl.x,ptl.y,35);await wait(70);await tap(ptl.x,ptl.y,40);
    let pouncedLand=false,dmgLand=0;
    for(let i=0;i<24;i++){await wait(60);const q=await ev(()=>{const G=window.__game.G,e=window.__tpLand;return{dmg:999-e.hp,pop:G.pops.some(p=>p.s==='POUNCE!')};});
      dmgLand=q.dmg;if(q.pop){pouncedLand=true;break;}}
    ok('TAP land: double-tapping a creature jumps and pounces onto it',pouncedLand&&dmgLand>0,{pouncedLand,dmgLand});
    await ev(()=>window.__game.setCtl('pad'));
  }

  // ---- 4. Death EP penalty cap (40 normal, 21 Huge clutches) + easier-stage hint ----
  r=await ev((buy)=>{
    const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.setCtl('pad');g.grant(9000);for(const id of buy)g.buy(id);
    g.unlock(8);g.start(7);G.save.ep=600;g.kill();const penHigh=G.pen,epAfter=G.save.ep;
    g.respawn();G.save.ep=100;g.kill();const penLow=G.pen;
    // 2nd death in Deep Swamp: respawn shows easier-stage hint
    g.respawn();const respawnHint=G.hintCur&&G.hintCur.s;
    // Huge clutches cap
    g.newGame();G.save.tut=0;g.grant(9000);g.buy('clutch');g.start(1);G.save.ep=600;g.kill();const penClutch=G.pen;
    return{penHigh,epAfter,penLow,penClutch,respawnHint};
  },landBuild);
  ok('death loss is capped at 40 EP (normal) and stays 15% below the cap',r.penHigh===40&&r.epAfter===560&&r.penLow===15,r);
  ok('Huge clutches scales the cap down to 21 EP',r.penClutch===21,r);
  ok('repeated deaths in a later stage nudge the player toward an easier stage',/easier stage/i.test(r.respawnHint||''),r.respawnHint);
  // screenshot the death screen with the easier-stage note (2nd death without a boss/animal guide tip)
  await ev((buy)=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.grant(9000);for(const id of buy)g.buy(id);
    g.unlock(8);g.start(7);G.save.ep=520;g.kill();g.respawn();G.save.ep=520;g.kill();G.deadT=2;},landBuild);
  await wait(120);await shot(name+'-deep-death-hint');

  // ---- 5. Deep Swamp black pool: g7 jumps Gap 2 cleanly without dipping in ----
  r=await ev((buy)=>{
    const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.setCtl('pad');g.grant(9000);for(const id of buy)g.buy(id);
    g.unlock(8);g.start(7);g.god(true);G.ents.length=0;
    const P=G.P,rim=23;P.x=332*8;P.y=rim*8-P.h/2;P.vx=0;P.vy=0;P.onGround=true;P.inWater=false;
    let jumped=false,dipped=false,landed=false;window.__held({right:1});
    for(let k=0;k<180;k++){
      if(!jumped&&P.x>=341*8-8){g.Input.press.dash=1;jumped=true;}
      g.fast(1);if(P.inWater)dipped=true;
      if(jumped&&!P.inWater&&P.onGround&&P.x>=345*8){landed=true;break;}
    }
    window.__held({});return{landed,dipped,endCol:+(P.x/8).toFixed(1)};
  },landBuild);
  ok('g7 jumps the Deep Swamp black-pool bridge gap cleanly (even 8 px early)',r.landed&&!r.dipped,r);

  // ---- 6. Starving behind a guarded/boss exit: food returns, gentle hint, Ordovician cp + sneak marker ----
  r=await ev(()=>{
    const g=window.__game,G=g.G;
    const checkReturn=(stageIdx,col)=>{
      g.newGame();G.save.tut=0;g.grant(20000);
      if(stageIdx===11)for(const id of['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7','yolk','waterproof','shell','g8'])g.buy(id);
      g.unlock(stageIdx);G.save.cleared[stageIdx]=0;g.start(stageIdx);g.god(true);G.hintCur=null;
      g.tp(col);G.P.vx=G.P.vy=0;G.P.en=0;
      // wipe all food & scraps near player so corner is completely bare
      for(const s of G.scraps){s.x=24;s.y=80;}
      G.meats.length=0;
      for(const e of G.ents)if(e!==G.boss&&Math.abs(e.x-G.P.x)<200)e.dead=true;
      let feedHint=null;
      for(let k=0;k<22;k++){g.fast(60);if(G.hintCur&&G.hintCur.s&&/back left|feed/i.test(G.hintCur.s))feedHint=G.hintCur.s;}
      const nearS=G.scraps.filter(s=>Math.abs(s.x-G.P.x)<180).length;
      const nearF=G.ents.filter(e=>!e.dead&&!e.hidden&&e!==G.boss&&Math.abs(e.x-G.P.x)<180&&g.kindOf(e)==='food').length;
      return{nearS,nearF,guard:g.guardOn(),hint:feedHint};
    };
    const cam=checkReturn(0,390);
    const ord=checkReturn(1,390);
    const dev=checkReturn(3,414);
    const rb=checkReturn(11,452);
    const ordDef=g.STAGES[1];
    return{cam,ord,dev,rb,ordCps:ordDef.cps,ordHole:ordDef.boss.hole,ordA0:ordDef.boss.a0};
  });
  ok('food slowly returns near Cambrian guarded exit',r.cam.nearS+r.cam.nearF>=1&&r.cam.guard,r.cam);
  ok('food slowly returns near Ordovician guarded exit (and nudges to go back to feed)',r.ord.nearS+r.ord.nearF>=1&&r.ord.guard&&/back left|feed/i.test(r.ord.hint||''),r.ord);
  ok('food slowly returns near Devonian Reef boss exit',r.dev.nearS+r.dev.nearF>=1,r.dev);
  ok('food slowly returns near Red Beds guarded exit',r.rb.nearS+r.rb.nearF>=1&&r.rb.guard,r.rb);
  ok('Ordovician has no checkpoint past Cameroceras and marks its surface sneak lane',r.ordCps.every(c=>c<r.ordA0)&&Array.isArray(r.ordHole)&&r.ordHole[1]<=7,{cps:r.ordCps,hole:r.ordHole});

  // screenshot Ordovician surface-sneak marker after guardTold
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.unlock(1);G.save.cleared[1]=0;g.start(1);g.god(true);
    G.guardTold=true;G.ban=null;g.tp(226);G.P.y=8*8;G.cam.x=Math.max(0,G.P.x-g.view().W/2);G.cam.y=0;});
  await wait(120);await shot(name+'-ord-sneak-mark');
};
