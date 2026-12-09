module.exports=async(page,{shot})=>{
  await page.evaluate(()=>{const g=window.__game;g.seed(3);g.newGame();g.bot(true);g.G.state='map';});
  for(let i=0;i<80;i++){const r=await page.evaluate(()=>window.__game.run(6000));if(r.mins>45)break;}
  for(let k=0;k<6;k++){const r=await page.evaluate(()=>{const g=window.__game,G=g.G,P=G.P,st=G.st;g.run(7);
    const c=Math.floor(P.x/8),r0=Math.floor(P.y/8);let grid='';for(let r=r0-2;r<=r0+3;r++){for(let cc=c-3;cc<=c+6;cc++)grid+=st.solid[r*st.w+cc]?'#':(r*8>=st.wt[cc]?'~':'.');grid+='/';}
    return {x:P.x.toFixed(1),y:P.y.toFixed(1),vx:P.vx.toFixed(1),vy:P.vy.toFixed(1),inW:P.inWater,held:Object.keys(window.Input_dbg()).join(','),w:P.w,h:P.h,grid,zone:JSON.stringify(G.zone),bot:JSON.stringify(G.botS),slow:P.slow,dash:P.dashT};});
    console.log(JSON.stringify(r));}
};
