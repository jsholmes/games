// The evolve menu says how to get a locked thing: steps, jumping to a step, BACK, scrolling, SHOW ME.
// node test/shot.js desk test/needs.js
module.exports=async(page,{shot,name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  await page.keyboard.press('ArrowUp');await wait(150);
  const at=()=>ev(()=>{const g=window.__game,E=g.EV;return{state:g.G.state,tab:E.tab,sel:E.sel,hist:E.hist.slice(),need:Object.keys(E.need),scroll:Math.round(E.scroll),g:g.G.save.build.g,ep:g.G.save.ep};});
  // a bony fish with 400 points looks at Fishapod (FORM tab, row 5)
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.grant(2000);for(const id of['tailfold','eyes','g1','gills','g2','teeth','g3'])g.buy(id);g.G.save.ep=400;g.map(3);g.evo(0,5);});
  await wait(400);let a=await at();
  ok('Fishapod is locked and the GUTS tab is marked',a.state==='evolve'&&a.need.includes('guts')&&a.need.includes('form'),a);
  await shot(name+'-needs-1-fishapod');
  // Z goes to the first missing step; a quick second Z must not buy it
  await page.keyboard.press('z');await wait(90);await page.keyboard.press('z');await wait(300);a=await at();
  ok('Z jumps to Lobe-finned fish and remembers where it came from',a.tab===0&&a.sel===4&&a.hist.length===1&&a.hist[0]==='g5',a);
  ok('the quick second press did not buy it',a.g===3&&a.ep===400,a);
  await page.keyboard.press('Backspace');await wait(300);a=await at();
  ok('BACK returns to Fishapod and keeps the menu open',a.state==='evolve'&&a.sel===5&&a.hist.length===0,a);
  await page.keyboard.press('Backspace');await wait(300);a=await at();
  ok('BACK again closes the menu',a.state==='map',a);
  await ev(()=>{window.__game.evo(0,5);});await wait(600);await page.keyboard.press('Enter');await wait(300);a=await at();
  ok('Enter jumps to the step and the menu stays open',a.state==='evolve'&&a.sel===4&&a.hist[0]==='g5',a);
  await page.keyboard.press('Backspace');await wait(200);await page.keyboard.press('Backspace');await wait(300);
  // a wheel turn during play must not scroll the menu opened afterwards
  await ev(()=>{const g=window.__game;g.start(0);});await wait(500);await page.mouse.wheel(0,600);await wait(200);
  await ev(()=>{const g=window.__game;g.map(3);g.evo(0,8);});await wait(400);a=await at();
  ok('an old wheel turn from play does not scroll the menu',a.scroll===0,a);
  await page.keyboard.press('Backspace');await wait(300);
  // First amniote lists the whole chain, and the panel scrolls with ]
  await ev(()=>{window.__game.evo(0,8);});await wait(400);a=await at();
  ok('First amniote marks SKIN and EGGS',a.need.includes('skin')&&a.need.includes('eggs'),a);
  await page.keyboard.down(']');await wait(600);await page.keyboard.up(']');a=await at();
  ok('] scrolls the panel down',a.scroll>10,a);
  await shot(name+'-needs-2-amniote-scrolled');
  await page.keyboard.down('[');await wait(900);await page.keyboard.up('[');a=await at();
  ok('[ scrolls it back up',a.scroll===0,a);
  // clicking a step row jumps to that step (Thicker skin is the second row of the list)
  const pos=await ev(()=>{const g=window.__game,v=g.view(),r=g.rects().c,W=v.W,H=v.H,LW=Math.min(150,Math.floor(W*.44)),dx=LW+4,pvh=H>=200?34:26;
    const y=30+pvh+5+27+10+24+6;return{x:r.x+(dx+30)/W*r.w,y:r.y+y/H*r.h};});
  await page.mouse.click(pos.x,pos.y);await wait(300);a=await at();
  ok('clicking the Thicker skin step opens it in the SKIN tab',a.tab===7&&a.hist[0]==='g8',a);
  await page.keyboard.press('Backspace');await wait(200);await page.keyboard.press('Backspace');await wait(300);
  // the map: a level waiting on a body plan offers SHOW ME
  await ev(()=>{const g=window.__game;g.unlock(8);g.map(8);});await wait(300);
  await page.keyboard.press('z');await wait(400);a=await at();
  ok('SHOW ME on the locked last level opens First amniote',a.state==='evolve'&&a.tab===0&&a.sel===8,a);
  console.log(out.join('\n'));
};
