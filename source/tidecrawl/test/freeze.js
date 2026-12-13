// The Great Freeze: the end-Ordovician survival chapter between the Ordovician Open Sea and the Silurian Reef.
// node test/shot.js desk test/freeze.js   and   node test/shot.js phone test/freeze.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,10);await wait(200);}
  // map: the freeze sits between the Ordovician and the Silurian, and locks the Silurian until it is crossed
  let r=await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;const fz=g.STAGES.findIndex(d=>d.id==='freeze');
    const a=g.stageLock(fz),b=g.stageLock(2);g.unlock(2);G.save.cleared[fz]=0;const c=g.stageLock(fz),d=g.stageLock(2);
    return{fz,next1:g.nextOf(1),nextF:g.nextOf(fz),prev2:g.prevOf(2),a,b,c,d};});
  const fz=r.fz;
  ok('the Ordovician leads to the freeze, and the freeze to the Silurian',r.next1[0]===fz&&r.nextF[0]===2&&r.prev2[0]===fz,r);
  ok('the Silurian stays locked until the freeze is crossed',!!r.d&&!r.c,r);
  await ev(fz=>{const g=window.__game;g.map(fz);},fz);await wait(500);await shot(name+'-freeze-map');
  // an old save that already crossed the Silurian keeps it open
  r=await ev(()=>{const g=window.__game,G=g.G;G.save.cleared[2]=1;return g.stageLock(2);});
  ok('an old save that cleared the Silurian keeps it open',!r||r==='',r);
  // the cold sinks with distance, not with time
  r=await ev(fz=>{const g=window.__game,G=g.G;G.save.build={g:1,t:{tailfold:1,eyes:1}};G.save.cleared=[1,1];g.start(fz);
    const q=G.st.def.zones[0],b0=g.zoneBot(q);g.fast(600);const b1=g.zoneBot(q);G.far=330;const b2=g.zoneBot(q);
    G.P.x=120*8;G.P.y=10*8;g.fast(1);const coldTop=G.zone.cold;G.P.y=34*8;g.fast(1);const coldDeep=G.zone.cold;
    return{b0,b1,b2,coldTop,coldDeep,boss:!!G.boss};},fz);
  ok('the cold does not sink while you wait',r.b0===r.b1,r);
  ok('it sinks as you swim on',r.b2>r.b0+20,r);
  ok('near the surface is cold, the deep pocket is warm',r.coldTop&&!r.coldDeep,r);
  ok('no boss in a survival chapter',!r.boss,r);
  await wait(300);await shot(name+'-freeze-cold');
  // lifelines: slow metabolism or huge clutches keep the body; otherwise one size step is lost
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.t={tailfold:1,eyes:1,sizeM:1};G.save.ep=0;const L=g.bottleneck(G.st.def.survival);return{L,t:Object.keys(b.t),ep:G.save.ep};});
  ok('with no lifeline, one size step is lost, half refunded',!r.L.safe&&!r.t.includes('sizeM')&&r.ep===30,r);
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.t={tailfold:1,eyes:1,sizeM:1,clutch:1};const L=g.bottleneck(G.st.def.survival);return{L,t:Object.keys(b.t)};});
  ok('huge clutches are a lifeline',r.L.safe&&r.t.includes('sizeM'),r);
  // holding right with no lifeline: the cold costs energy, and the run is not free
  r=await ev(async fz=>{const g=window.__game,G=g.G;G.save.build={g:1,t:{tailfold:1,eyes:1}};g.start(fz);G.save.deaths=0;let t=0;
    while(G.state==='play'&&t<60*120){g.Input.held.right=true;g.fast(1);t++;}g.Input.held.right=false;return{state:G.state,deaths:G.save.deaths,secs:Math.round(t/60)};},fz);
  ok('holding right through the cold is not free',r.state!=='clear'||r.deaths>0,r);
  // starving in the cold can kill in a survival chapter
  r=await ev(fz=>{const g=window.__game,G=g.G;G.save.build={g:1,t:{tailfold:1,eyes:1}};g.start(fz);G.save.deaths=0;
    let t=0;while(G.state==='play'&&t<60*90){G.P.x=150*8;G.P.y=10*8;G.P.vx=G.P.vy=0;G.P.en=0;g.fast(1);t++;}return{state:G.state,deaths:G.save.deaths,secs:Math.round(t/60)};},fz);
  ok('starving in the cold is deadly',r.deaths===1&&r.secs<60,r);
  await ev(()=>{const g=window.__game;if(g.G.state!=='play')g.start(g.G.stageIdx);});
  // swimming low and fast earns the warm bonus; idling up in the cold does not
  r=await ev(fz=>{const g=window.__game,G=g.G;G.save.build={g:1,t:{tailfold:1,eyes:1,slowmet:1}};g.start(fz);G.coldT=12;const ep=G.save.ep;G.P.x=(G.st.def.exit+1)*8;g.fast(5);
    const a={warm:G.warm,gain:G.save.ep-ep};g.start(fz);G.coldT=45;const ep2=G.save.ep;G.P.x=(G.st.def.exit+1)*8;g.fast(5);return{a,b:{warm:G.warm,gain:G.save.ep-ep2}};},fz);
  ok('a warm crossing earns 20 points, a cold one none',r.a.warm===true&&r.a.gain===20&&r.b.warm===false&&r.b.gain===0,r);
  // clear: survivors card, then the map pointing at the Silurian
  r=await ev(fz=>{const g=window.__game,G=g.G;G.save.build={g:1,t:{tailfold:1,eyes:1,slowmet:1}};g.start(fz);G.P.x=(G.st.def.exit+1)*8;g.fast(5);return G.state;},fz);
  ok('reaching the far side clears the stage',r==='clear',r);
  await wait(1700);
  const tap=async()=>{if(size.touch){await page.touchscreen.tap(size.w/2,size.h>size.w?size.h*.25:size.h/2);}else await page.keyboard.press('z');await wait(400);};
  await tap();r=await ev(()=>window.__game.card());
  ok('a card says why you came through, naming your lifeline and how long you spent in the cold',r&&r.title==='WHY YOU CAME THROUGH'&&/Slow metabolism: /.test(JSON.stringify(r))&&/in the cold water/.test(JSON.stringify(r)),r);
  ok('it does not list what else would have saved you',!/Huge clutches|would have/.test(JSON.stringify(r)),r);
  await wait(6000);await shot(name+'-freeze-why');
  for(let k=0;k<6;k++){const c=await ev(()=>window.__game.card());if(!c||c.title!=='WHY YOU CAME THROUGH')break;await tap();}
  r=await ev(()=>window.__game.card());ok('then who died out, with a picture for each group',r&&r.title==='WHO DIED OUT'&&r.pics===6,r);
  await wait(6000);await shot(name+'-freeze-gone');
  for(let k=0;k<6;k++){const c=await ev(()=>window.__game.card());if(!c||c.title!=='WHO DIED OUT')break;await tap();}
  r=await ev(()=>window.__game.card());ok('then who made it, with pictures',r&&r.title==='WHO MADE IT'&&r.pics===5,r);
  await wait(6000);await shot(name+'-freeze-made');
  for(let k=0;k<6;k++){if(await ev(()=>window.__game.G.state)!=='card')break;await tap();}
  r=await ev(()=>{const G=window.__game.G;return{st:G.state,stage:G.save.stage};});
  ok('then the map, pointing at the Silurian Reef',r.st==='map'&&r.stage===2,r);
  // both lifelines, and none (shrinking): the first card says so
  r=await ev(()=>{const g=window.__game,G=g.G,fz=g.STAGES.findIndex(d=>d.id==='freeze'),def=g.STAGES[fz],out={};
    G.save.build={g:1,t:{tailfold:1,eyes:1,slowmet:1,clutch:1}};G.lost=g.bottleneck(def.survival);G.warm=undefined;g.survivalCards(def);out.both=g.card();
    G.save.build={g:1,t:{tailfold:1,eyes:1,sizeM:1}};g.refreshPlayer();G.lost=g.bottleneck(def.survival);g.survivalCards(def);out.none=g.card();return out;});
  ok('with both lifelines the card names both',r.both.title==='WHY YOU CAME THROUGH'&&/Slow metabolism: /.test(JSON.stringify(r.both))&&/Huge clutches: /.test(JSON.stringify(r.both)),r.both);
  ok('with none the card says why you shrank, and lists no parts',r.none.title==='WHY YOU SHRANK'&&!/Slow metabolism|Huge clutches/.test(JSON.stringify(r.none)),r.none);
  await wait(6000);await shot(name+'-freeze-shrank');
  console.log(out.join('\n'));
};
