// Pressing OK quickly after a purchase must not give the new part straight back.
// node test/shot.js desk test/mash.js
module.exports=async(page,{shot,name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  await page.keyboard.press('ArrowUp');await wait(150);
  // a new game with points to spend, the evolve menu on the TAIL tab, Tail fin fold selected
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;G.save.ep=200;g.start(0);
    const tab=g.REGIONS?g.REGIONS.findIndex(r=>r.id==='tail'):6;g.evo(tab,0);});
  await wait(300);
  const opts=await ev(()=>{const G=window.__game.G;return{state:G.state,owned:!!G.save.build.t.tailfold,ep:G.save.ep};});
  ok('evolve menu is open on Tail fin fold, not yet owned',opts.state==='evolve'&&!opts.owned,opts);
  // buy with Z, then press it twice more quickly, as a child would
  for(let i=0;i<3;i++){await page.keyboard.press('z');await wait(90);}
  let a=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.tailfold,ep:G.save.ep};});
  ok('mashing OK after buying keeps the new part and gives nothing back',a.owned&&a.ep===185,a);
  await shot(name+'-after-mash');
  // however long you wait, the button under the cursor stays OWNED until you look at something else (issue #162)
  await wait(1700);
  for(let i=0;i<2;i++){await page.keyboard.press('z');await wait(600);}
  a=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.tailfold,ep:G.save.ep};});
  ok('waiting does not turn the button you just pressed into GIVE UP',a.owned&&a.ep===185,a);
  // look at another part and come back: a quick double press on GIVE UP does not count as SURE?
  await page.keyboard.press('ArrowDown',{delay:60});await wait(250);await page.keyboard.press('ArrowUp',{delay:60});await wait(250);
  await page.keyboard.press('z');await wait(90);await page.keyboard.press('z');await wait(150);
  a=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.tailfold,ep:G.save.ep};});
  ok('a quick double press on GIVE UP keeps the part',a.owned&&a.ep===185,a);
  // a deliberate second press does give it up
  await wait(500);await page.keyboard.press('z');await wait(200);
  a=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.tailfold,ep:G.save.ep};});
  ok('two deliberate presses later can still give it up',!a.owned,a);
  console.log(out.join('\n'));
};
