// "Why is this happening?": the first time into a stage with an event, a card of questions and answers comes first.
// It shows once per player; WHY? on the map (or Y) brings it back. node test/shot.js <desk|phone|land|mini> test/why.js
module.exports=async(page,{shot,name,size,errors})=>{let r0;
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const tapAt=async(gx,gy)=>{const p=await ev(([x,y])=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect();return{x:r.left+x*r.width/c.width,y:r.top+y*r.height/c.height};},[gx,gy]);
    if(size.touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);};
  const next=async()=>{if(size.touch)await tapAt(50,50);else{await page.keyboard.press('KeyZ');}await wait(120);};
  if(!size.touch){await page.keyboard.press('ArrowUp');await wait(150);}
  const st=await ev(()=>window.__game.STAGES.map((d,i)=>({i,id:d.id,why:d.event&&d.event.why&&d.event.why.length})).filter(d=>d.why));
  ok('every stage with an event has why answers',st.length===await ev(()=>window.__game.STAGES.filter(d=>d.event).length),st);
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.unlock(3);g.map(3);});await wait(300);
  await shot(name+'-why-map');
  // START on the Devonian Reef: the why card comes first
  const W=await ev(()=>window.__game.G&&document.querySelector('canvas').width),H=await ev(()=>document.querySelector('canvas').height);
  if(size.touch)await tapAt(20,H-10);else await page.keyboard.press('KeyZ');await wait(300);
  let c=await ev(()=>({card:window.__game.card(),state:window.__game.G.state}));
  ok('starting the reef shows the why card first',c.state==='card'&&/^WHY/.test(c.card.title),c.card&&c.card.title);
  await next();await wait(200);await shot(name+'-why-card-1');
  r0=await ev(()=>{const c=window.__game.cardObj();return{pages:c.pages.length,q:c.pageQ,art:c.art};});
  ok('one question per page, each with its own picture',r0.pages===4&&r0.q.join()==='0,1,2,3'&&r0.art==='why',r0);
  for(let k=0;k<12;k++){c=await ev(()=>({state:window.__game.G.state,t:window.__game.card()&&window.__game.card().title}));if(c.state!=='card')break;await next();await wait(150);if(k===0){await next();await wait(150);await shot(name+'-why-card-2');}}
  c=await ev(()=>({state:window.__game.G.state,stage:window.__game.G.stageIdx,seen:window.__game.G.save.why}));
  ok('after the card the stage starts',c.state==='play'&&c.stage===3,c);
  ok('it is remembered in the save',c.seen&&c.seen.devreef===1,c.seen);
  // second time: straight in
  await ev(()=>window.__game.map(3));await wait(200);
  if(size.touch)await tapAt(20,H-10);else await page.keyboard.press('KeyZ');await wait(300);
  c=await ev(()=>window.__game.G.state);ok('the second time, START goes straight in',c==='play',c);
  // WHY? on the map brings it back, and returns to the map
  await ev(()=>window.__game.map(3));await wait(200);
  if(size.touch)await tapAt(W/2,Math.round(H*.3)+22+30);else await page.keyboard.press('KeyY');await wait(300);
  c=await ev(()=>({card:window.__game.card(),state:window.__game.G.state}));
  ok('WHY? on the map opens the card again',c.state==='card'&&/^WHY/.test(c.card.title),c);
  for(let k=0;k<12;k++){if(await ev(()=>window.__game.G.state)!=='card')break;await next();await wait(150);}
  c=await ev(()=>window.__game.G.state);ok('and it goes back to the map',c==='map',c);
  // a land stage too
  await ev(()=>{const g=window.__game;g.unlock(6);g.map(6);});await wait(300);await shot(name+'-why-map-land');
  if(size.touch)await tapAt(W/2,Math.round(H*.3)+22+30);else await page.keyboard.press('KeyY');await wait(300);await next();await wait(200);await shot(name+'-why-card-land');
  console.log(out.join('\n'));};
