// Real-time soak: bot plays from a new game at 1x speed for SOAK seconds; reports frame times, heap, errors.
module.exports=async(page,{shot,name,size})=>{
  const secs=+(process.env.SOAK||130);
  if(size.touch){await page.touchscreen.tap(5,5);await page.waitForTimeout(200);}
  await page.evaluate(()=>{const g=window.__game;g.seed(11);g.newGame();g.start(0);g.bot(true);g.perf();});
  const mem=()=>page.evaluate(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576*10)/10:null);
  const m0=await mem();
  for(let t=0;t<secs;t+=10){await page.waitForTimeout(10000);
    // keep the run going across deaths / stage clears like a player pressing the button
    await page.evaluate(()=>{const g=window.__game;if(g.state()!=='play')g.run(1);});}
  const r=await page.evaluate(()=>{const g=window.__game,sv=g.G.save;return {perf:g.perf(),state:g.state(),stage:g.G.stageIdx,grade:sv.build.g,total:sv.total,deaths:sv.deaths,ents:g.G.ents.length,parts:g.G.parts.length,meats:g.G.meats.length};});
  console.log(name,'heapMB',m0,'->',await mem(),JSON.stringify(r));
  await shot(name+'-soak-end');
};
