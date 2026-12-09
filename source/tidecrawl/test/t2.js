module.exports=async(page,{shot,name,size})=>{
  const tap=async(x,y)=>{if(size.touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);};
  if(size.touch){await tap(size.w/2,size.h*0.2);await page.waitForTimeout(300);}
  await shot(name+'-title');
  await page.evaluate(()=>{const g=window.__game;g.newGame();g.start(0);});
  await page.waitForTimeout(1200);
  await shot(name+'-s1-blind');
  await page.evaluate(()=>{const g=window.__game;g.grant(400);g.buy('eyes');g.buy('tailfold');g.tp(60);});
  await page.waitForTimeout(600);
  await page.evaluate(()=>{window.__game.openEvolve();});
  await page.waitForTimeout(400);
  await shot(name+'-evolve1');
  await page.evaluate(()=>{const g=window.__game;g.buy('g1');g.buy('sizeM');g.buy('shield');g.buy('forktail');});
  await page.waitForTimeout(400);
  await shot(name+'-evolve2');
  console.log(JSON.stringify(await page.evaluate(()=>({v:window.__game.view(),st:window.__game.state()}))));
};
