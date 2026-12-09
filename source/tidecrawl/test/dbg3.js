module.exports=async(page,{shot})=>{
  await page.evaluate(()=>{const g=window.__game;g.seed(3);g.newGame();g.grant(9000);for(const id of['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6'])g.buy(id);g.G.save.ep=200;g.unlock(4);g.start(4);g.tp(236);g.G.P.en=0;g.G.P.hp=19;g.G.cp=1;g.bot(true);});
  for(let k=0;k<10;k++){const r=await page.evaluate(()=>{const g=window.__game,G=g.G,P=G.P,st=G.st;g.run(240);
    return {x:P.x.toFixed(1),y:P.y.toFixed(1),vx:P.vx.toFixed(1),vy:P.vy.toFixed(1),inW:P.inWater,onG:P.onGround,held:Object.keys(window.Input_dbg()).join(','),en:Math.round(P.en),hp:Math.round(P.hp),bot:JSON.stringify(G.botS).slice(0,150),st:G.state,stage:G.stageIdx,ep:G.save.ep};});
    console.log(JSON.stringify(r));}
  await shot('dbg3');
};
