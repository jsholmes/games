// Cards resist mashing (playtest 2): a quick run of presses must not skip a card before it can be read.
// CARDWAIT=1 node test/shot.js desk test/cards.js
module.exports=async(page,{shot,name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  await page.keyboard.press('ArrowUp');await wait(150);
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.start(0);G.state='map';g.whyCard(g.STAGES.findIndex(s=>s.event&&s.event.why),()=>{window.__game.G.state='map';});});
  await wait(100);
  for(let i=0;i<6;i++){await page.keyboard.press('z');await wait(60);}
  let r=await ev(()=>({state:window.__game.G.state,card:window.__game.card()}));
  ok('six quick presses do not skip the card',r.state==='card',r.state);
  await shot(name+'-card-wait');
  // after reading for a while, one press goes on
  let n=0;while(n<12){await wait(1500);await page.keyboard.press('z');await wait(150);n++;r=await ev(()=>window.__game.G.state);if(r!=='card')break;}
  ok('reading and pressing goes through the card',r!=='card',{r,n});
  // mashing Z after a buy must not answer the bonus question by accident
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;G.save.ep=200;g.start(0);g.evo(2,0);});await wait(300);
  for(let i=0;i<6;i++){await page.keyboard.press('z');await wait(60);}
  r=await ev(()=>{const G=window.__game.G;return{owned:!!G.save.build.t.eyes,quiz:G.save.quiz&&G.save.quiz.eyes,open:!!window.__game.G&&G.state};});
  ok('mashing Z buys the part but does not answer its question',r.owned&&!r.quiz,r);
  console.log(out.join('\n'));
};
