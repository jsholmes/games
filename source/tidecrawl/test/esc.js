// Escape (and P, and Enter for Evolve) opens a menu from play and the menu stays open: the same key press must not also close it.
// node test/shot.js desk test/esc.js
module.exports=async(page,{name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;G.save.cleared=[1];g.start(0);});
  for(const [key,want] of [['Escape','pause'],['KeyP','pause'],['Enter','evolve'],['KeyE','evolve']]){let stay=0;
    for(let k=0;k<12;k++){await ev(()=>{const g=window.__game;g.start(0);});await wait(80);await page.keyboard.press(key);await wait(250);
      if(await ev(()=>window.__game.G.state)===want)stay++;}
    ok(key+' opens the '+want+' menu and it stays open (12 tries)',stay===12,{stay});}
  // Enter opens Evolve with plenty of points: the same press must not buy or change anything there
  let r=await ev(()=>{const g=window.__game,G=g.G;G.save.ep=9999;g.start(0);return{ep:G.save.ep,t:Object.keys(G.save.build.t).join(),g:G.save.build.g};});
  await wait(80);await page.keyboard.press('Enter');await wait(400);
  const r2=await ev(()=>{const G=window.__game.G;return{st:G.state,ep:G.save.ep,t:Object.keys(G.save.build.t).join(),g:G.save.build.g};});
  ok('the Enter that opens Evolve does not buy anything',r2.st==='evolve'&&r2.ep===r.ep&&r2.t===r.t&&r2.g===r.g,{r,r2});
  await ev(()=>{const g=window.__game;g.start(0);});await wait(80);await page.keyboard.press('Escape');await wait(250);await page.keyboard.press('Escape');await wait(250);
  ok('a second Escape closes the pause menu again',await ev(()=>window.__game.G.state)==='play');
  console.log(out.join('\n'));};
