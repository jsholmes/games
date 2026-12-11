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
  // a boss win: boss song, then silence for the fall and the fanfare, then the stage song where it was
  let w0=await g('__game.audio()');for(let i=0;i<30&&w0.pos===0;i++){await wait(500);w0=await g('__game.audio()');}
  await g(`__game.music('boss')`);await wait(500);await g(`__game.music(null)`);await wait(400);await g(`__game.music('swamp')`);await wait(300);
  const v=await g('__game.audio()');if(!w0.pos||v.pos!==w0.pos)errors.push('after a boss win the swamp song did not pick up where it was ('+w0.pos+' then '+v.pos+')');
  // leaving a boss fight for the map, then starting a stage with the same song, starts that song afresh
  await g(`__game.music('boss')`);await wait(400);await g(`__game.music('title')`);await wait(400);
  await g(`__game.newGame();__game.start(6)`);await wait(400);const f=await g('__game.audio()');
  if(f.order!=='I A')errors.push('after leaving a boss for the map, the next stage did not start its song afresh: '+f.order);
  // the first sea's song grows with each evolution: the original tune alone, then one small step per evolution
  await g(`__game.newGame();__game.start(0)`);await wait(600);let s=await g('__game.audio()');console.log('no evolutions',JSON.stringify(s));
  if(s.order!=='O')errors.push('before evolving, expected only the original tune, got '+s.order);
  await g(`__game.grant(500);__game.buy('tailfold')`);await wait(11500); // one pass of the tune is about 10 s
  s=await g('__game.audio()');console.log('one evolution',JSON.stringify(s));
  if(s.tier!==1||s.order!=='O O+'||s.pos!==1)errors.push('after one evolution, expected the tune with drums to be playing, got '+JSON.stringify(s));
};
// the first sea's song grows with each evolution: original tune only, then the new parts join in
