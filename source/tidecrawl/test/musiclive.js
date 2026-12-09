// The music player in the running game: each stage plays its own song, the song moves on through its
// sections, and the stage song picks up again after a boss.  node test/shot.js desk test/musiclive.js
module.exports=async(page,{errors})=>{
  const g=f=>page.evaluate(f),wait=ms=>page.waitForTimeout(ms);
  await page.mouse.click(10,10);await wait(300);
  const want={0:'tide',2:'ocean',3:'reef',5:'land',6:'swamp'};
  for(const i in want){await g(`__game.newGame();__game.start(${i})`);await wait(1500);const a=await g('__game.audio()');
    console.log('stage',i,JSON.stringify(a));if(a.tune!==want[i])errors.push('stage '+i+' plays '+a.tune+', expected '+want[i]);}
  const a0=await g('__game.audio()');await wait(1500);const a1=await g('__game.audio()');
  if(a0.ctx!=='running')errors.push('audio is '+a0.ctx);
  if(a1.pos===a0.pos&&a1.step===a0.step)errors.push('music did not move on');
  await g(`__game.music('boss')`);await wait(800);const b=await g('__game.audio()');if(b.tune!=='boss')errors.push('boss song did not start');
  await g(`__game.music('swamp')`);await wait(400);const c=await g('__game.audio()');console.log('after boss',JSON.stringify(c));
  if(c.pos!==a1.pos)errors.push('swamp song did not pick up where it was ('+a1.pos+' then '+c.pos+')');
};
