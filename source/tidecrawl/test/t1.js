module.exports=async(page,{shot,name})=>{
  await shot(name+'-title');
  await page.evaluate(()=>{const g=window.__game;g.newGame();g.start(0);});
  await page.waitForTimeout(1500);
  await shot(name+'-s1-start');
  await page.evaluate(()=>{const g=window.__game;g.grant(60);g.buy('eyes');g.buy('tailfold');g.tp(60);});
  await page.waitForTimeout(800);
  await shot(name+'-s1-eyes');
  console.log(JSON.stringify(await page.evaluate(()=>({v:window.__game.view(),st:window.__game.state(),ents:window.__game.G.ents.length,hp:window.__game.G.P.hp}))));
};
