// Beating a boss: the boss falls in slow motion and bursts into its feast, then (the first time only) a victory
// screen with the boss drawn big, a trophy and a fanfare. A quick press cannot skip it.   node test/shot.js desk test/victory.js
module.exports=async(page,{shot,name,errors})=>{
  const g=f=>page.evaluate(f),wait=ms=>page.waitForTimeout(ms);
  await page.mouse.click(10,10);await wait(300);
  for(const stage of (process.env.STAGES||'0,6').split(',').map(Number)){
    await g(`__game.newGame();__game.unlock(${stage});__game.start(${stage});__game.god(true)`);await wait(300);
    const id=await g('__game.G.boss.id');
    await g(`(()=>{const b=__game.G.boss;b.hidden=false;b.st='idle';__game.tp(Math.round(b.x/8)-5);__game.G.bossSeen=true;})()`);await wait(600);
    const inView=await g(`(()=>{const b=__game.G.boss,c=__game.G.cam,v=__game.view();return b.x>c.x&&b.x<c.x+v.W&&b.y>c.y&&b.y<c.y+v.H;})()`);
    if(!inView)errors.push(id+': the boss is not on screen for the fall screenshots');
    await g('__game.bossKill()');
    let f=await g('__game.fall()');if(!f)errors.push(id+': no fall after the boss was beaten');
    if(await g('__game.state()')!=='play')errors.push(id+': the game should keep running while the boss falls');
    await wait(250);await shot('victory-'+name+'-'+id+'-1-hit');
    await wait(700);await shot('victory-'+name+'-'+id+'-2-fall');
    // wait for the victory screen (slow motion makes the fall take a little longer than 2.3 s of game time)
    let st='';for(let i=0;i<40&&st!=='victory';i++){await wait(100);st=await g('__game.state()');}
    if(st!=='victory'){errors.push(id+': no victory screen, state '+st);continue;}
    if(!(await g(`__game.G.meats.length`)))errors.push(id+': the feast did not drop');
    // mashing the bite key right away does not skip it
    await page.keyboard.press('z');await wait(150);await page.keyboard.press('Enter');await wait(100);
    if(await g('__game.state()')!=='victory')errors.push(id+': a quick press skipped the victory screen');
    await wait(1400);await shot('victory-'+name+'-'+id+'-3-card');
    await page.keyboard.press('Enter');await wait(200);
    if(await g('__game.state()')!=='play')errors.push(id+': the victory screen did not close');
    if(!(await g(`__game.G.save.beaten['${id}']`)))errors.push(id+': not recorded as beaten');
    const tune=(await g('__game.audio()')).tune;console.log(id,'music after',tune);
    // beating it again (a replay) shows the fall and a banner, not the screen again
    await g(`__game.start(${stage})`);await wait(200);await g('__game.bossKill()');
    for(let i=0;i<35;i++){await wait(100);if(!(await g('__game.fall()')))break;}
    if(await g('__game.state()')!=='play')errors.push(id+': the victory screen showed again on a replay');
    const ban=await g('__game.G.ban&&__game.G.ban.a');if(!ban||!/defeated/.test(ban))errors.push(id+': no banner on a replay: '+ban);
  }
  // a menu key pressed on the very tick the fall ends must not swallow the victory screen
  await g(`__game.newGame();__game.start(0);__game.god(true)`);await wait(200);await g('__game.bossKill()');
  await g(`__game.G.hitstop=0;__game.G.fall.t=2.29;__game.Input.press.evo=1;__game.Input.press.pause=1;__game.fast(1)`);
  const st=await g('__game.state()');if(st!=='victory')errors.push('a key pressed as the fall ended skipped the victory screen: '+st);
};
