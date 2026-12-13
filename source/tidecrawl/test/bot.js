// Full bot playthrough: honest inputs, no grants. SEED env picks the random seed.
module.exports=async(page,{shot,name,errors})=>{
  const seed=+(process.env.SEED||1);
  await page.evaluate(([seed,process_live])=>{const g=window.__game;g.scale(process_live?1:0);g.seed(seed);g.newGame();g.bot(true);g.G.state='map';},[seed,!!process.env.LIVE]);
  const t0=Date.now();let last=null,max=+(process.env.MAXMIN||150);
  for(let i=0;i<400;i++){const r=await page.evaluate(()=>window.__game.run(6000));last=r;if(r.end||r.mins>max)break;}
  console.log('seed',seed,(last.log||[]).join(' | '));delete last.log;
  console.log('final',JSON.stringify(last),'wall',((Date.now()-t0)/1000).toFixed(1)+'s');
  // a bot that gets stuck or runs out of time has not shown that the game can be finished
  if(!last||!last.done)errors.push('check failed: the bot did not reach the ending (seed '+seed+', '+(last?Math.round(last.mins):'?')+' game minutes)');
  // and finished games carry on into the Permian: the bot crosses the newest stage too
  if(!last||!last.end)errors.push('check failed: the bot did not cross the newest stage after the ending (seed '+seed+')');
  if(process.env.DBG){const r=await page.evaluate(()=>{const g=window.__game,G=g.G,P=G.P,S=G.S;g.run(120);return {x:Math.round(P.x),y:Math.round(P.y),col:Math.round(P.x/8),hp:P.hp,maxhp:S.hp,en:Math.round(P.en),moist:Math.round(P.moist),inW:P.inWater,onG:P.onGround,bot:JSON.stringify(G.botS),held:Object.keys(window.Input_dbg()).join(','),
      near:G.ents.filter(e=>!e.dead&&Math.abs(e.x-P.x)<160).map(e=>e.id+':'+Math.round(e.x-P.x)+','+Math.round(e.y-P.y)+(e.hidden?'h':'')).join(' '),meats:G.meats.length,cp:G.cp,alive:G.ents.filter(e=>!e.dead).length};});console.log(JSON.stringify(r));await shot('dbg');}
};
