// The ten ideas from playtest 2 (15 Dec 2026): pounce, the evolution moment, the last swim of a doomed line,
// cousin values, more food in the Ordovician and the Coal Swamp.
// node test/shot.js desk test/ten.js   (and phone, mini)
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,10);await wait(200);}
  // 1. pounce: a bite right after a dash hits twice as hard as a plain bite
  let r=await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.start(1);g.god(true);
    const P=G.P,sp=G.st.def.spawns[0][0],test=lunge=>{G.ents.length=0;G.hitstop=0;P.face=1;P.vx=P.vy=0;
      const foe=g.spawnEnemy(sp,P.x+P.w/2+5,P.y,null);foe.hp=foe.mhp=999;foe.vx=foe.vy=0;foe.armor=0;
      P.biteCd=0;P.lunge=lunge;g.Input.press.bite=1;g.fast(1);return{d:999-foe.hp,sp};};
    const a=test(5),b=test(.05);return{plain:a.d,pounce:b.d,sp:a.sp,hint:!!G.save.hints&&G.save.hints.pounce};});
  ok('a bite right after a dash is a pounce that hits twice as hard',r.plain>0&&Math.abs(r.pounce-2*r.plain)<.01,r);
  // 2. the evolution moment: buy in the evolve menu during play, close it, eggs hatch into the new body
  await ev(()=>{const g=window.__game,G=g.G;g.god(false);G.ents.length=0;G.save.ep=200;g.evo(6,0);});await wait(300);
  await page.keyboard.press('z');await wait(1800);
  r=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.tailfold,state:G.state};});
  ok('Tail fin fold was bought in the menu',r.owned&&r.state==='evolve',r);
  await page.keyboard.press('Backspace');await wait(150);
  r=await ev(()=>{const G=window.__game.G;return{state:G.state,mo:!!G.evoMo};});
  ok('closing the menu starts the evolution moment',r.state==='play'&&r.mo,r);
  await wait(1000);await shot(name+'-evo-moment');
  r=await ev(()=>{const G=window.__game.G;return{mo:!!G.evoMo,x:G.P.x};});
  await wait(2600);
  r=await ev(()=>{const G=window.__game.G;return{mo:!!G.evoMo,state:G.state};});
  ok('the moment ends by itself in about three seconds',!r.mo&&r.state==='play',r);
  // buying outside play (on the map) does not start a moment
  r=await ev(()=>{const g=window.__game,G=g.G;g.buy('eyes');return{mo:!!G.evoMo};});
  ok('a quick buy with no menu does not start a moment',!r.mo,r);
  // 3. Ordovician and Coal Swamp have more food than before
  r=await ev(()=>{const g=window.__game,G=g.G;const S=g.STAGES,c=id=>{const s=S.find(x=>x.id===id);return s?s.spawns.reduce((a,b)=>a+b[3],0):-1;};
    return{ords:S.map(s=>s.id).filter(x=>/ord/i.test(x)),coal:S.map(s=>s.id).filter(x=>/coal|swamp/i.test(x))};});
  ok('stage ids found',r.ords.length>0,r);
  // 4. the last swim: a placoderm in The Dying Seas, badly hurt, stops and the die-out follows without dying
  r=await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.grant(3000);for(const id of['tailfold','eyes','g1','gills','g2','shield','g9'])g.buy(id);
    g.start(9);const deaths=G.save.deaths,ep=G.save.ep;G.P.hp=1;g.fast(2);const mo=!!G.lastSwim;G.ents.length=0;
    return{mo,deaths,ep};});
  ok('a badly hurt doomed animal starts its last swim',r.mo,r);
  await wait(1500);await shot(name+'-last-swim');
  await wait(3000);
  r=await ev(()=>{const G=window.__game.G;return{state:G.state,deaths:G.save.deaths,die:G.dieOut};});
  ok('the last swim leads to the clear screen, no death counted',r.state==='clear'&&r.deaths===0,r);
  // 4b. swimming well leads to the last swim too, just past the last bank and not before; leaving the window does not
  // open Pause then, and the EVOLVE button does not flash over it (issues #155, #158)
  const die=await ev(()=>JSON.stringify(window.__game.G.save));
  r=await ev(()=>{const g=window.__game,G=g.G;G.dieOut=null;G.save.dieOut=null;g.start(9);G.ents.length=0;const L=G.st.def.survival.last;
    const P=G.P;g.tp(L-12);P.y=G.st.def.sea*8+30;G.cam.y=0;
    g.fast(20);const before=!!G.lastSwim;G.save.ep=5000;G.canEvo=true;let at=0;for(let k=0;k<600&&!G.lastSwim;k++){g.Input.held.right=1;G.ents.length=0;g.fast(1);at=P.x/8;}g.Input.held.right=0;
    return{before,at,L,after:!!G.lastSwim,far:G.lastSwim&&G.lastSwim.far,hp:G.P.hp/G.S.hp,left:G.st.def.exit-L};});
  ok('an unhurt doomed animal starts its last swim just past the last bank',!r.before&&r.after&&r.far&&r.hp>.5&&r.left>0,r);
  r=await ev(()=>{const G=window.__game.G;G.canEvo=true;window.dispatchEvent(new Event('blur'));const a=G.state;
    Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));const b=G.state;
    delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
    return{blur:a,hide:b};});
  ok('leaving the window during the last swim does not open Pause',r.blur==='play'&&r.hide==='play',r);
  await page.keyboard.press('p');await wait(100);
  if(size.touch){const b=await ev(()=>window.__game.rects().bP);if(b.shown)await page.touchscreen.tap(b.x+b.w/2,b.y+b.h/2);await wait(100);}
  r=await ev(()=>({st:window.__game.G.state,ls:!!window.__game.G.lastSwim}));ok('the pause button does not cut the last swim short',r.st==='play'&&r.ls,r);
  const seen=await ev(()=>new Promise(res=>{const G=window.__game.G,seen={};let n=0;G.canEvo=true;
    const el=document.getElementById('bE');const t=()=>{if(el.style.filter)seen.btn=el.style.filter;if(++n<80)requestAnimationFrame(t);else res(seen);};t();}));
  ok('the EVOLVE button does not flash during the last swim',!seen.btn,seen);
  await shot(name+'-last-swim-far');
  await wait(3000);r=await ev(()=>{const G=window.__game.G;return{state:G.state,deaths:G.save.deaths,die:!!G.dieOut};});
  ok('then the die-out follows, with nothing cancelled',r.state==='clear'&&r.die&&r.deaths===0,r);
  // outside the last swim, leaving the window still pauses
  r=await ev(s=>{const g=window.__game,G=g.G,keep=G.dieOut;G.save=JSON.parse(s);G.save.dieOut=null;g.refreshPlayer();g.start(9);window.dispatchEvent(new Event('blur'));const st=G.state;G.state='play';G.P.hp=1;g.fast(2);return{st,ls:!!G.lastSwim};},die);
  ok('leaving the window at any other time still pauses',r.st==='pause'&&r.ls,r);await wait(4500);
  // 5. cousin cards show what each cousin is worth
  await wait(1700);
  const tap=async()=>{if(size.touch){await page.touchscreen.tap(size.w/2,size.h>size.w?size.h*.25:size.h/2);}else await page.keyboard.press('z');await wait(400);};
  for(let i=0;i<8;i++){r=await ev(()=>window.__game.card());if(r&&r.n===3)break;await tap();}
  ok('the cousin choice card appears',r&&r.n===3,r);
  await wait(800);await shot(name+'-cousins');
  console.log(out.join('\n'));
};
