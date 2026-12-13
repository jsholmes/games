// A boss guards the way on (Cambrian and Ordovician, the first time through): the exit stays shut until the boss is
// beaten or slipped past without it seeing you. Being seen and going back out of its reach lets you try again.
// A stage you have crossed before stays open.   node test/shot.js desk test/guard.js
module.exports=async(page,{shot,name,errors})=>{
  const g=f=>page.evaluate(f),wait=ms=>page.waitForTimeout(ms);
  await page.mouse.click(10,10);await wait(300);
  // swim from just left of the arena to `toCol`, held right, keeping to a row (null: wherever the swim goes)
  const swim=(toCol,row,down)=>g(`(()=>{const G=__game.G,P=G.P;const row=${JSON.stringify(row)};
    for(let k=0;k<4000&&P.x<${toCol}*8;k++){__held({right:1,up:row!==null&&P.y>row*8+6?1:0,down:${down?1:0}&&row!==null&&P.y<row*8+2?1:0});__game.fast(1);if(G.state!=='play')break;}
    __held({});return{x:P.x/8,state:G.state,slip:G.slip,seen:G.crossSeen,guard:__game.guardOn(),hint:G.hintCur&&G.hintCur.s,ban:G.ban&&G.ban.a};})()`);
  const begin=s=>g(`__game.newGame();__game.unlock(${s});__game.G.save.cleared[${s}]=0;__game.start(${s});__game.god(true);__game.G.state='play';__game.G.hintCur=null`);
  for(const s of [0,1]){
    // 1. swum straight past: seen, so the exit stays shut and says why
    await begin(s);
    const def=await g(`(()=>{__game.tp(__game.G.st.def.boss.a0-12);const d=__game.G.st.def;return{a0:d.boss.a0,a1:d.boss.a1,exit:d.exit,boss:__game.G.boss.sp.n};})()`);
    let r=await swim(def.a1+8,null);
    if(r.slip||!r.seen)errors.push(s+': swimming straight past should be seen '+JSON.stringify(r));
    if(!r.hint||!/It saw you/.test(r.hint))errors.push(s+': no "It saw you" line after being seen: '+r.hint);
    r=await swim(def.exit+3,null);
    if(r.state!=='play'||r.x>def.exit+.5)errors.push(s+': a guarded exit let the player through '+JSON.stringify(r));
    await wait(400);await shot('guard-'+name+'-'+s+'-1-shut');
    // 2. go back left out of its reach, then slip past unseen (Cambrian: the crack under the shelf; Ordovician: near the surface)
    await g(`__game.tp(${def.a0}-14)`);await g('__game.fast(2)');
    if(await g('__game.G.side')!=='L')errors.push(s+': going back left did not reset the crossing');
    const row=s===0?await g(`(()=>{const st=__game.G.st;for(let r=st.h-1;r>0;r--)if(!st.solid[r*st.w+330])return r;})()`):6;
    if(s===0)await g(`__game.G.P.y=${row}*8+4`);else await g(`__game.G.P.y=${row}*8+4`);
    r=await swim(def.a1+8,row,s===0);
    if(!r.slip)errors.push(s+': slipping past unseen did not count '+JSON.stringify(r));
    if(r.ban!=='Slipped past!')errors.push(s+': no "Slipped past" banner: '+r.ban);
    await wait(300);await shot('guard-'+name+'-'+s+'-2-slipped');
    r=await swim(def.exit+3,null);
    if(r.state!=='clear')errors.push(s+': the exit did not open after slipping past '+JSON.stringify(r));
    // 2b. seen, then hatched again at the spawning ground just before the arena: the next try starts fresh
    if(s===1){await begin(s);await g(`__game.tp(${def.a0}-12)`);await swim(def.a1+8,null);
      await g(`(()=>{const G=__game.G;G.cp=G.st.def.cps.indexOf(228);G.cpCol=228;G.clutches[G.cp]={col:228,k:__game.eggKind(),t0:G.time};__game.respawn();G.state='play';G.P.y=6*8+4;})()`);
      r=await swim(def.a1+8,6);if(!r.slip)errors.push('1: a try after hatching by the arena did not start fresh '+JSON.stringify(r));}
    // 3. beaten: the exit opens
    await begin(s);await g(`__game.bossKill()`);
    for(let i=0;i<40;i++){await wait(100);const st=await g('__game.state()');if(st==='victory'){await page.keyboard.press('Enter');await wait(1600);await page.keyboard.press('Enter');}if(!(await g('__game.fall()'))&&st==='play')break;}
    if(await g('__game.guardOn()'))errors.push(s+': still guarded after the boss was beaten');
    await g(`__game.tp(${def.exit}-4)`);r=await swim(def.exit+3,null);
    if(r.state!=='clear')errors.push(s+': the exit did not open after beating the boss '+JSON.stringify(r));
    // 4. a stage crossed before stays open
    await g(`__game.newGame();__game.unlock(${s+1});__game.start(${s});__game.god(true);__game.G.state='play'`);
    if(await g('__game.guardOn()'))errors.push(s+': a stage crossed before is guarded again');
  }
};
