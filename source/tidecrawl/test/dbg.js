module.exports=async(page,{shot,name})=>{
  await page.evaluate(()=>{const g=window.__game;g.newGame();g.bot(true);g.G.state='map';});
  for(let i=0;i<16;i++){await page.evaluate(()=>window.__game.run(6000));}
  for(let i=0;i<3;i++){
    const r=await page.evaluate(()=>{const g=window.__game,r=g.run(200),G=g.G,P=G.P,S=G.S;return {x:Math.round(P.x),y:Math.round(P.y),col:Math.round(P.x/8),vx:Math.round(P.vx),vy:Math.round(P.vy),hp:P.hp,maxhp:S.hp,en:Math.round(P.en),breath:P.breath,inW:P.inWater,onG:P.onGround,noDmg:P.noDmg.toFixed(1),bot:JSON.stringify(G.botS),zone:JSON.stringify(G.zone),held:Object.keys(window.Input_dbg()).join(','),boss:G.boss?{x:Math.round(G.boss.x),y:Math.round(G.boss.y),st:G.boss.st,hp:G.boss.hp,dead:G.boss.dead}:null,w:P.w,h:P.h,
      near:G.ents.filter(e=>!e.dead&&Math.abs(e.x-P.x)<150).map(e=>e.id+':'+Math.round(e.x-P.x)+','+Math.round(e.y-P.y)).join(' '),wt:G.st.wt[Math.round(P.x/8)],fl:G.st.floor[Math.round(P.x/8)]*8};});
    console.log(JSON.stringify(r));
  }
  await shot('dbg');
};
