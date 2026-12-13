// The sea route: the map forks after the Devonian Reef, the Dying Seas survival chapter, and its bottleneck.
// node test/shot.js <desk|phone|land> test/sea.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(!size.touch){await page.keyboard.press('ArrowUp');await wait(150);}
  const SEA=await ev(()=>window.__game.STAGES.findIndex(d=>d.id==='dying'));
  ok('the Dying Seas stage exists',SEA>8,SEA);
  // map: locked until the Devonian Reef is crossed, then both forks open
  let r=await ev(SEA=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.unlock(3);return{sea:g.stageLock(SEA),est:g.stageLock(4)};},SEA);
  ok('both forks locked before the reef is crossed',!!r.sea&&!!r.est,r);
  r=await ev(SEA=>{const g=window.__game,G=g.G;g.unlock(4);return{sea:g.stageLock(SEA),est:g.stageLock(4),next:g.nextOf(3),prev:g.prevOf(SEA)};},SEA);
  ok('after the reef both the river mouth and the open sea are open',!r.sea&&!r.est&&r.next.length===2&&r.prev[0]===3,r);
  await ev(SEA=>{window.__game.map(SEA);},SEA);await wait(300);await shot(name+'-sea-map');
  // keys: up and down move between the two forks
  if(!size.touch){await ev(()=>window.__game.map(4));await wait(150);const hold=async k=>{await page.keyboard.down(k);await wait(150);await page.keyboard.up(k);await wait(120);};
    await hold('ArrowUp');
    r=await ev(()=>window.__game.mapSel());ok('up on the river mouth picks the open sea',r===SEA,r);
    await hold('ArrowDown');r=await ev(()=>window.__game.mapSel());ok('down goes back to the river mouth',r===4,r);}
  // the stage: dead water rises over time but never covers the high banks
  r=await ev(SEA=>{const g=window.__game,G=g.G;G.save.build.t.tailfold=1;G.save.build.t.eyes=1;g.start(SEA);const q=G.st.def.zones[1],a=g.zoneTop(q);
    G.stageT=900;const t=g.zoneTop(q);G.far=110;const m=g.zoneTop(q);G.far=400;const b=g.zoneTop(q);G.far=0;G.stageT=0;return{a,t,m,b,rmin:q.rmin,boss:!!G.boss,cps:G.st.def.cps.map(c=>G.st.floor[c]),dry:G.st.def.cps.every(c=>G.st.def.zones.every(z=>c<z.c0||c>z.c1||G.st.floor[c]<=z.rmin))};},SEA);
  ok('dead water starts at the bottom and does not rise with time alone',r.a>=37&&r.t===r.a,r);
  ok('it rises as you get further, to its limit',r.m<r.a&&r.m>r.rmin&&r.b===r.rmin,r);
  ok('no boss in a survival chapter',!r.boss,r);
  ok('every spawning ground stays clear of the dead water',r.dry,r);
  await wait(300);await shot(name+'-sea-start');
  await ev(()=>{const G=window.__game.G;G.far=190;});await wait(300);await shot(name+'-sea-risen');
  // bottleneck: a big armoured body with no lifeline comes out one size smaller, half that step refunded
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.g=3;b.t={tailfold:1,eyes:1,gills:1,plates:1,sizeM:1,sizeL:1};G.save.ep=0;
    const L=g.bottleneck(G.st.def.survival);return{L,t:Object.keys(b.t),ep:G.save.ep};});
  ok('without a lifeline, a giant shrinks one step and keeps every other part',!r.L.safe&&r.t.includes('sizeM')&&!r.t.includes('sizeL')&&r.t.includes('plates')&&r.ep===65,r);
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.t={tailfold:1,eyes:1,gills:1,plates:1,sizeM:1,pouch:1};G.save.ep=0;
    const L=g.bottleneck(G.st.def.survival);return{L,t:Object.keys(b.t),ep:G.save.ep};});
  ok('an air pouch is a lifeline: nothing is lost',r.L.safe&&r.t.includes('plates')&&r.t.includes('sizeM')&&r.ep===0,r);
  // crossing: survivors card, then to be continued, then the map with the river mouth picked
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.t={tailfold:1,eyes:1,gills:1,plates:1};G.P.x=(G.st.def.exit+1)*8;g.fast(5);return G.state;});
  ok('reaching the far side clears the stage',r==='clear',r);
  await wait(1700);await shot(name+'-sea-clear');
  const tap=async()=>{if(size.touch){await page.touchscreen.tap(size.w/2,size.h>size.w?size.h*.25:size.h/2);}else await page.keyboard.press('z');await wait(400);};
  await tap();r=await ev(()=>({st:window.__game.G.state}));
  ok('a survivors card follows',r.st==='card',r);await wait(1500);await shot(name+'-sea-survivors');
  for(let k=0;k<8;k++){const c=await ev(()=>window.__game.card());if(!c||c.title==='WHO DIED OUT')break;await tap();}
  r=await ev(()=>window.__game.card());ok('then who died out: the placoderms',r&&r.title==='WHO DIED OUT'&&/placoderm/.test(JSON.stringify(r))&&r.pics===5,r);
  await wait(2500);await shot(name+'-sea-gone');
  for(let k=0;k<8;k++){const c=await ev(()=>window.__game.card());if(!c||c.title==='WHO MADE IT')break;await tap();}
  r=await ev(()=>window.__game.card());ok('then who made it: sharks and lungfish among them',r&&r.title==='WHO MADE IT'&&r.pics===5,r);
  await wait(2500);await shot(name+'-sea-made');
  for(let k=0;k<8;k++){const c=await ev(()=>window.__game.card());if(!c||c.title==='TO BE CONTINUED')break;await tap();}
  await wait(1500);await shot(name+'-sea-continued');
  for(let k=0;k<8;k++){if(await ev(()=>window.__game.G.state)!=='card')break;await tap();}
  r=await ev(()=>{const G=window.__game.G;return{st:G.state,stage:G.save.stage,cl:G.save.cleared.length};});
  ok('then the map, pointing at the river mouth',r.st==='map'&&r.stage===4,r);
  // TAP: after the finger lifts, a fish swimming at a tall wall towards a spot beyond it climbs all the way over
  if(size.touch){
    await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.setCtl('tap');g.G.save.build.g=4;g.start(9);});await wait(600);
    r=await ev(async()=>{const g=window.__game,G=g.G,P=G.P,tp=g.Input.tap,T=8;
      P.x=112*T;P.y=32*T;P.vx=P.vy=0;P.breath=100;P.en=100;
      Object.assign(tp,{down:false,has:true,lock:null,tx:200*T,ty:32*T,best:1e9,stall:0,blockT:0});
      for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,100));P.breath=100;}
      return{tap:g.Lay.tap,col:Math.round(P.x/T),has:tp.has};});
    ok('tap: the fish climbs over the wall after the finger lifts',r.tap&&r.col>125,r);
    await ev(()=>window.__game.setCtl('pad'));
  }
  console.log(out.join('\n'));
};
