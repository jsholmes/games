// Pictures of light and heavy armour for the pull request and for John (not a test).
// node test/shot.js <desk|phone|land> test/armorshots.js
module.exports=async(page,{shot,name,size,errors})=>{
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}else{await page.keyboard.press('ArrowUp');await wait(150);}
  const begin=id=>ev(id=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;
    G.save.hints={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1,egg0:1,eggSkip:2,why:1,shell:1};
    G.save.build.t.tailfold=1;G.save.build.t.eyes=1;g.start(g.STAGES.findIndex(s=>s.id===id));g.god(true);G.ban=null;},id);
  const near=(id,dx,o)=>ev(([id,dx,o])=>{const g=window.__game,G=g.G,P=G.P;const e=G.ents.find(e=>!e.dead&&e.id===id);
    e.st='idle';e.t=9;e.face=1;P.x=e.x+dx;P.y=e.y-(o&&o.up||0);P.face=dx<0?1:-1;P.vx=P.vy=0;for(let i=0;i<20;i++){P.x=e.x+dx;P.y=e.y-(o&&o.up||0);P.vx=P.vy=0;g.fast(1);}G.ban=null;G.hintCur=null;window.__e=e;return e.x;},[id,dx,o]);
  // 1. Wiwaxia: a bite bounces, a grey mark
  await begin('cambrian');await near('wiwaxia',-14);
  await ev(()=>{const g=window.__game,G=g.G;G.pops.length=0;g.hitEnemy(window.__e,6);G.hintCur=null;g.fast(6);G.hintCur=null;});await wait(120);await shot(name+'-show-bounce');
  // 2. Isotelus molting: the empty shell behind, the soft pale animal walking off
  await begin('ordovician');await near('isotelus',-50,{up:14});
  await ev(()=>{const g=window.__game,G=g.G,e=window.__e;e.moltT=0;e.face=1;for(let i=0;i<260;i++){G.P.vx=G.P.vy=0;g.fast(1);}G.hintCur=null;G.pops.length=0;});await wait(120);await shot(name+'-show-molt');console.log(JSON.stringify(await ev(()=>{const e=window.__e,c=window.__game.G.cam;return{x:e.x-c.x,y:e.y-c.y,sx:e.shed&&e.shed.x-c.x,soft:e.soft};})));
  // 3. Bothriolepis: bitten from behind
  await begin('devreef');await near('bothrio',-16);
  await ev(()=>{const g=window.__game,G=g.G;G.pops.length=0;g.hitEnemy(window.__e,6);G.hintCur=null;g.fast(6);G.hintCur=null;});await wait(120);await shot(name+'-show-tail');
  // 4. the guide page for Isotelus
  await ev(()=>{const g=window.__game,G=g.G;G.save.seen.isotelus=1;G.save.study.isotelus=3;G.save.study.wiwaxia=3;G.save.seen.wiwaxia=1;G.save.seen.bothrio=1;});
  await ev(()=>{window.__game.Input.press.guide=1;});await wait(400);
  await ev(()=>{const g=window.__game,L=g.guideList();g.GD.sel=L.findIndex(e=>e.id==='isotelus');});await wait(400);await shot(name+'-show-guide');
  await ev(()=>{window.__game.Input.press.back=1;});await wait(300);
  // 5. the evolve card for Crushing plates
  await ev(()=>{const g=window.__game,G=g.G;G.save.build.g=2;G.save.build.t.gills=1;G.save.ep=500;g.refreshPlayer&&g.refreshPlayer();g.openEvolve();g.evoGoto('crush');});await wait(400);
  await shot(name+'-show-evolve');
};
