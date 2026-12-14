// Light and heavy armour: light armour only slows bites; a hard shell (or a curled-up trilobite) stops a bite dead
// until your jaws crack shells; molting arthropods are soft for a while; Bothriolepis' tail is bare.
// node test/shot.js <desk|phone|land> test/armor.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);console.log(out[out.length-1]);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}else{await page.keyboard.press('ArrowUp');await wait(150);}
  const begin=id=>ev(id=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;
    G.save.hints={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1,egg0:1,eggSkip:2,why:1};
    G.save.build.t.tailfold=1;G.save.build.t.eyes=1;g.start(g.STAGES.findIndex(s=>s.id===id));g.god(true);G.whyOff=1;},id);
  // put the player beside an animal (behind=true: on its tail side) and bite it once, straight through hitEnemy
  const bite=(id,o)=>ev(([id,o])=>{const g=window.__game,G=g.G,P=G.P;const e=G.ents.find(e=>!e.dead&&e.id===id);if(!e)return null;
    e.st='idle';e.t=9;if(o.soft!==undefined)e.soft=o.soft;if(o.curl){e.st='curl';e.t=2;}
    const side=o.behind?-e.face:e.face;P.x=e.x+side*(e.w/2+P.w/2);P.y=e.y;P.face=-side;P.vx=P.vy=0;
    G.cam.x=Math.max(0,P.x-g.view().W/2);G.cam.y=Math.max(0,P.y-g.view().H/2);
    const hp=e.hp,kind=g.kindOf(e),sh=g.shellOf(e);g.hitEnemy(e,o.dmg||6);return{hp0:hp,hp:e.hp,kind,hard:sh.hard,pop:G.pops.length?G.pops[G.pops.length-1].s:null,hint:G.hintCur&&G.hintCur.s};},[id,o||{}]);

  // ---- 1. Cambrian: Olenoides has light armour, Wiwaxia a hard shell ----
  await begin('cambrian');await wait(200);
  let r=await bite('trilo');
  ok('light armour: a bite gets through, a little blunted',r&&r.hp<r.hp0&&r.hp0-r.hp<6&&r.kind==='food'&&!r.hard,r);
  r=await bite('trilo',{curl:true,dmg:12});
  ok('a curled-up Olenoides only gets harder to dent: a little still gets through',r&&r.hp<r.hp0&&!r.hard&&r.kind==='food',r);
  r=await bite('wiwaxia');
  ok('a hard shell stops the bite dead, marked grey',r&&r.hp===r.hp0&&r.kind==='tough'&&r.pop==='0',r);
  ok('the first bounce says why (the tip, or the clink line)',/too hard for your jaws|bounce/i.test(r&&r.hint||''),r&&r.hint);
  r=await ev(()=>{const g=window.__game,G=g.G;const e=G.ents.find(e=>!e.dead&&e.id==='wiwaxia');G.hintCur=null;g.hitEnemy(e,6);const a=G.hintCur&&G.hintCur.s;G.hintCur=null;g.hitEnemy(e,6);return{a,b:G.hintCur&&G.hintCur.s,flag:G.save.hints.shell};});
  ok('the clink line comes once, then stays quiet',/too hard for your jaws/i.test(r.a||'')&&!r.b&&r.flag===1,r);
  await wait(250);await shot(name+'-armor-bounce');
  r=await ev(()=>{const g=window.__game,G=g.G;const e=G.ents.find(e=>!e.dead&&e.id==='wiwaxia');G.hintCur=null;for(let i=0;i<2;i++)g.hitEnemy(e,6);return G.hintCur&&G.hintCur.s;});
  ok('bouncing again and again points at the guide',/field guide/i.test(r||''),r);
  r=await ev(()=>{const g=window.__game,G=g.G;const e=G.ents.find(e=>!e.dead&&e.id==='wiwaxia');G.S.pierce=.7;const k=g.kindOf(e),hp=e.hp;g.hitEnemy(e,6);const o={k,hp0:hp,hp:e.hp};G.S.pierce=0;return o;});
  ok('jaws that crack shells turn it into food and the bite gets through',r.k==='food'&&r.hp<r.hp0,r);

  // ---- 2. Ordovician: Isotelus molts and is soft for a while ----
  await begin('ordovician');await wait(200);
  r=await bite('isotelus');
  ok('Isotelus shell: bites bounce',r&&r.hp===r.hp0&&r.kind==='tough',r);
  r=await ev(()=>{const g=window.__game,G=g.G;const e=G.ents.find(e=>!e.dead&&e.id==='isotelus');e.st='idle';G.P.x=e.x-40;G.P.y=e.y-20;G.P.vx=G.P.vy=0;G.cam.x=Math.max(0,e.x-g.view().W/2);e.moltT=0;G.hitstop=0;g.fast(3);window.__iso=e;return{soft:+(e.soft||0).toFixed(1),shed:!!e.shed,kind:g.kindOf(e),pop:G.pops.map(p=>p.s)};});
  ok('when it molts it leaves an empty shell and turns soft',r.soft>5&&r.shed&&r.kind==='food'&&r.pop.includes('molting'),r);
  await wait(250);await shot(name+'-armor-molting');
  r=await bite('isotelus');
  ok('a soft, freshly molted trilobite can be bitten',r&&r.hp<r.hp0,r);
  r=await ev(()=>{const g=window.__game,G=g.G;const e=G.ents.find(e=>!e.dead&&e.id==='isotelus'&&e!==window.__iso&&!(e.soft>0));if(!e)return{skip:1};
    e.st='curl';e.t=2;const hp=e.hp;G.pops.length=0;for(let i=0;i<5;i++)g.hitEnemy(e,6);return{hp0:hp,hp:e.hp,zeros:G.pops.filter(p=>p.s==='0').length};});
  ok('a curled Isotelus is sealed shut, and mashing shows one 0, not a pile',r.skip||r.hp===r.hp0&&r.zeros===1,r);
  r=await ev(()=>{const g=window.__game,G=g.G,e=window.__iso;e.st='idle';for(let i=0;i<Math.ceil(g.MOLT.soft*60)+30;i++){G.P.x=e.x-40;G.P.y=e.y-20;G.P.vx=G.P.vy=0;g.fast(1);}return{soft:e.soft,kind:g.kindOf(e),next:e.moltT>10};});
  ok('the new shell hardens again',r.soft<=0&&r.kind==='tough'&&r.next,r);

  // ---- 3. Devonian Reef: Bothriolepis' bare tail ----
  await begin('devreef');await wait(200);
  r=await bite('bothrio');
  ok('Bothriolepis from the front: the bony box stops the bite',r&&r.hp===r.hp0,r);
  r=await bite('bothrio',{behind:true});
  ok('from behind its bare tail can be bitten',r&&r.hp<r.hp0&&r.kind==='food',r);

  // ---- 4. Coal Swamp: Arthropleura ----
  await begin('coal');await wait(200);
  r=await ev(()=>{const g=window.__game;const s=g.SPECIES.arthro;return{shell:!!s.shell,molt:!!s.molt,why:!!g.SHELL_WHY.arthro};});
  ok('Arthropleura has a hard shell and molts',r.shell&&r.molt&&r.why,r);

  // ---- 5. cracking parts ----
  r=await ev(()=>{const g=window.__game;const t=g.TRAITS.find(t=>t.id==='rowteeth'),c=g.TRAITS.find(t=>t.id==='crush');return{row:t&&t.g===12&&t.m.pierce>=.5,crush:c.m.pierce>=.5};});
  ok('Crushing plates and the reptile Rows of teeth crack shells',r.row&&r.crush,r);

  // ---- 6. the guide page explains the shell ----
  r=await ev(()=>{const g=window.__game,G=g.G;G.save.seen.isotelus=1;G.save.study.isotelus=3;const L=g.guideList();g.GD.sel=L.findIndex(e=>e.id==='isotelus');g.setMode&&0;return g.GD.sel;});
  await ev(()=>{window.__game.Input.press.guide=1;});await wait(400);
  await ev(()=>{const g=window.__game,L=g.guideList();g.GD.sel=L.findIndex(e=>e.id==='isotelus');});await wait(300);
  await shot(name+'-armor-guide');
  ok('the guide opens',await ev(()=>window.__game.state())==='guide');
  await ev(()=>{window.__game.Input.press.back=1;});await wait(300);
  console.log(out.filter(l=>l.startsWith('FAIL')).length?'some checks failed':'all armour checks passed');
};
