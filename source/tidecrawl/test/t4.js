// Era gate, era card, ending cards via real key presses; then real-time perf with the bot.
module.exports=async(page,{shot,name,size})=>{
  const ev=(f,a)=>page.evaluate(f,a);
  const key=async(k,ms)=>{await page.keyboard.press(k);await page.waitForTimeout(ms||250);};
  await ev(()=>{const g=window.__game;g.newGame();g.grant(5000);for(const id of['tailfold','eyes','g1','gills','g2','teeth','g3','g4'])g.buy(id);g.unlock(4);g.start(4);g.tp(424);g.G.P.x=426*8+20;});
  await page.waitForTimeout(1500);
  console.log('gate without lungs/fishapod ->',JSON.stringify(await ev(()=>({state:window.__game.state(),hint:window.__game.G.hintCur&&window.__game.G.hintCur.s,x:Math.round(window.__game.G.P.x/8),breath:Math.round(window.__game.G.P.breath),hp:window.__game.G.P.hp}))));
  await shot(name+'-gate');
  await ev(()=>{const g=window.__game;for(const id of['pouch','lungs','g5'])g.buy(id);g.tp(410);});
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(7000);await page.keyboard.up('ArrowRight');
  console.log('with lungs+fishapod ->',JSON.stringify(await ev(()=>({state:window.__game.state(),x:Math.round(window.__game.G.P.x/8)}))));
  await page.waitForTimeout(1600);await key('Enter',600);
  console.log('after clear ->',await ev(()=>window.__game.state()));
  await page.waitForTimeout(2500);await shot(name+'-landcard');
  await key('Enter');await key('Enter',500);
  console.log('after land card ->',JSON.stringify(await ev(()=>({state:window.__game.state(),cleared:window.__game.G.save.cleared}))));
  await shot(name+'-map-land');
  // ending: go to last stage as an amniote and walk to the nest
  await ev(()=>{const g=window.__game;g.grant(9000);for(const id of['thickskin','g6','g7','yolk','waterproof','shell','g8'])g.buy(id);g.unlock(8);g.start(8);g.tp(336);});
  await page.waitForTimeout(600);await shot(name+'-s9-nest');
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(2500);await page.keyboard.up('ArrowRight');
  console.log('at nest ->',await ev(()=>window.__game.state()));
  await page.waitForTimeout(1600);await key('Enter',500);console.log('->',await ev(()=>window.__game.state()));
  await key('Enter',300);await key('Enter',300);await page.waitForTimeout(5000);await shot(name+'-ending');
  await key('Enter',300);await key('Enter',400);
  console.log('after ending ->',JSON.stringify(await ev(()=>({state:window.__game.state(),done:window.__game.G.save.done}))));
  // perf: bot plays in real time
  await ev(()=>{const g=window.__game;g.newGame();g.grant(600);for(const id of['tailfold','eyes','g1','gills','g2','teeth'])g.buy(id);g.unlock(3);g.start(2);g.bot(true);g.perf();});
  await page.waitForTimeout(12000);
  console.log('perf',JSON.stringify(await ev(()=>window.__game.perf())));
};
