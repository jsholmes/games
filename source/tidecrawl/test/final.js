// Required screenshots for one size: title, play in each era, evolution menu, ending.
module.exports=async(page,{shot,name,size})=>{
  const ev=(f,a)=>page.evaluate(f,a);
  const tap=async()=>{if(size.touch)await page.touchscreen.tap(size.w/2,size.touch&&size.h>size.w?size.h*0.12:size.h*0.3);else await page.keyboard.press('Enter');await page.waitForTimeout(250);};
  if(size.touch){await page.touchscreen.tap(4,4);await page.waitForTimeout(250);}
  await shot(name+'-1-title');
  await ev(()=>{const g=window.__game;g.newGame();g.grant(900);for(const id of['tailfold','eyes','g1','gills','sizeM','g2','teeth','dorsal','forktail','scales'])g.buy(id);g.unlock(4);g.start(2);g.seed(7);g.tp(150);g.G.ban=null;});
  await page.waitForTimeout(1500);await shot(name+'-2-ocean');
  await ev(()=>{window.__game.evo(6,2);});await page.waitForTimeout(500);await shot(name+'-3-evolve');
  await ev(()=>{const g=window.__game;g.G.state='map';g.grant(3000);for(const id of['g3','pouch','g4','lungs','g5','thickskin','g6','ears'])g.buy(id);g.unlock(6);g.start(6);g.tp(96);g.G.ban=null;});
  await page.waitForTimeout(1500);await shot(name+'-4-land');
  await ev(()=>{window.__game.evo(0,7);});await page.waitForTimeout(500);await shot(name+'-5-evolve-land');
  await ev(()=>{const g=window.__game;g.G.state='map';g.end();});await page.waitForTimeout(600);await tap();await tap();await page.waitForTimeout(4500);await shot(name+'-6-ending');
  console.log(JSON.stringify(await ev(()=>window.__game.view())));
};
