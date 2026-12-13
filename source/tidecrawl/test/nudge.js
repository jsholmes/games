// Nudges toward the field guide: a dot and a soft glow on GUIDE, a reminder at spawning grounds that backs off,
// a death-screen tip for what keeps beating you (bosses from the first loss), and "peek in the guide" after a wrong
// bonus answer.   node test/shot.js <desk|phone|land> test/nudge.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);console.log(out[out.length-1]);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const press=k=>ev(k=>{window.__game.Input.press[k]=1;},k);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}else{await page.keyboard.press('ArrowUp');await wait(150);}
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.G.save.hints={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1,egg0:1,eggSkip:2};g.start(0);g.god(true);});await wait(300);

  // ---- 1. the dot and the glow ----
  await press('guide');await wait(300);await press('back');await wait(300);
  let s=await ev(()=>{const g=window.__game;return{n:g.guideUnread(),glow:g.nudgeGlow()};});
  ok('straight after a look nothing glows',!s.glow,s);const n0=s.n;
  await ev(()=>{const sv=window.__game.G.save;sv.seen.marrella=1;sv.study.marrella=1;sv.seen.halluci=1;sv.seen.trilo=1;});await wait(200);
  s=await ev(()=>{const g=window.__game;return{n:g.guideUnread(),glow:g.nudgeGlow()};});
  ok('unread pages are counted, but they do not glow straight away',s.n>=3&&!s.glow,s);
  await ev(()=>{const g=window.__game;g.G.save.playT=g.nudgeSv().at+310;});await wait(1200);
  s=await ev(()=>{const g=window.__game;return{glow:g.nudgeGlow(),cls:document.getElementById('bG').classList.contains('glow')};});
  ok('after a while unread, the guide glows',s.glow&&(!size.touch||s.cls),s);
  await shot(name+'-nudge-glow');

  // ---- 2. a reminder at a spawning ground, then spaced out ----
  const cps=await ev(()=>window.__game.G.st.def.cps);
  await ev(c=>{const g=window.__game;g.G.hintCur=null;g.tp(c+1);g.fast(40);},cps[0]);
  s=await ev(()=>{const h=window.__game.G.hintCur;return{s:h&&h.s,n:window.__game.nudgeSv().n};});
  ok('reaching a spawning ground with unread pages gives a gentle reminder',/field guide/i.test(s.s||'')&&s.n===1,s);
  await wait(300);await shot(name+'-nudge-reminder');
  await ev(c=>{const g=window.__game;g.G.hintCur=null;g.tp(c+1);g.fast(40);},cps[1]);
  s=await ev(()=>{const h=window.__game.G.hintCur;return{s:h&&h.s,n:window.__game.nudgeSv().n};});
  ok('the next spawning ground soon after stays quiet',!s.s&&s.n===1,s);
  await ev(()=>{window.__game.G.save.playT+=130;});
  await ev(()=>{const g=window.__game;g.G.cp=0;g.G.hintCur=null;g.tp(g.G.st.def.cps[1]+1);g.fast(40);});
  s=await ev(()=>{const h=window.__game.G.hintCur;return{s:h&&h.s,n:window.__game.nudgeSv().n};});
  ok('a couple of minutes later it comes back once, with the gap growing',/field guide/i.test(s.s||'')&&s.n===2,s);

  // ---- 3. opening the guide quiets everything ----
  await press('guide');await wait(300);
  s=await ev(()=>{const g=window.__game;return{state:g.state(),at:g.nudgeSv().at,playT:g.G.save.playT,n:g.nudgeSv().n};});
  ok('opening the guide resets the reminders',s.state==='guide'&&s.at===s.playT&&s.n===0,s);
  await press('back');await wait(300);
  s=await ev(()=>{const g=window.__game;g.G.save.seen.wiwaxia=1;return{glow:g.nudgeGlow(),n:g.guideUnread()};});
  ok('right after a look there is no glow, even with something new',!s.glow&&s.n>0,s);
  await ev(()=>{window.__game.G.save.playT+=320;});
  s=await ev(()=>window.__game.nudgeGlow());ok('a few minutes later it glows again',s===true,s);

  // ---- 4. beaten by a boss: its page shows how to win ----
  await ev(()=>{const g=window.__game;g.hurt(g.G.boss);});await wait(2200);
  s=await ev(()=>({state:window.__game.state(),tip:window.__game.G.deathTip}));
  ok('losing to a boss offers its guide page at once',s.state==='dead'&&s.tip==='anomalo',s);
  await shot(name+'-nudge-boss-death');
  await press('guide');await wait(400);
  s=await ev(()=>{const g=window.__game;return{state:g.state(),sel:g.guideList()[g.GD.sel].id,ret:g.GD.ret,kb:g.G.killBy.anomalo};});
  ok('the button opens the guide on that boss, back to play after',s.state==='guide'&&s.sel==='anomalo'&&s.ret==='play'&&s.kb===0,s);
  await shot(name+'-nudge-boss-page');
  await press('back');await wait(300);
  ok('closing the guide carries on playing',await ev(()=>window.__game.state())==='play');

  // ---- 5. an ordinary animal: from the second loss ----
  const foe=await ev(()=>{const G=window.__game.G,e=G.ents.find(e=>!e.dead&&e.sp.dmg&&!e.sp.boss);window.__foe=e;return e&&e.id;});
  await ev(()=>{window.__game.god(true);window.__game.hurt(window.__foe);});await wait(1900);
  s=await ev(()=>window.__game.G.deathTip);ok('one loss to an ordinary animal: no note yet',s===null,{foe,s});
  await ev(()=>{window.__game.G.deadT=99;});await wait(300);
  await ev(()=>{window.__game.hurt(window.__foe);});await wait(1900);
  s=await ev(()=>window.__game.G.deathTip);ok('the second loss to the same animal points at its tip',s===foe,{foe,s});
  await shot(name+'-nudge-animal-death');
  await ev(()=>{window.__game.G.deadT=99;});await wait(300);

  // ---- 6. a wrong bonus answer: just show me, or peek and try again ----
  const miss=async()=>{const w=await ev(()=>window.__game.EV.quiz.order.findIndex(a=>a!==0));await ev(i=>{window.__game.EV.quiz.sel=i;window.__game.Input.press.ok=1;},w);await wait(700);};
  s=await ev(()=>{const g=window.__game;g.grant(900);return[g.buy('tailfold'),g.buy('eyes'),g.buy('g1')];});ok('a jawless fish can be bought',s.join()==='ok,ok,ok',s);
  await ev(()=>{const g=window.__game;g.openEvolve();g.openQuiz('g1');});await wait(300);await miss();
  s=await ev(()=>({q:window.__game.EV.quiz,page:window.__game.quizPage('g1')}));
  ok('a wrong answer offers the guide page that holds the answer',s.q&&s.q.picked>=0&&!s.q.right&&!s.q.reveal&&s.page==='g1',s);
  await shot(name+'-nudge-quiz-miss');
  await ev(()=>{window.__game.EV.quiz.sel2=1;window.__game.Input.press.ok=1;});await wait(400);
  s=await ev(()=>({state:window.__game.state(),reveal:window.__game.EV.quiz&&window.__game.EV.quiz.reveal}));
  ok('JUST SHOW ME shows the answer as before',s.state==='evolve'&&s.reveal===true,s);
  await shot(name+'-nudge-quiz-shown');
  await ev(()=>{const g=window.__game;g.EV.quiz=null;g.G.save.quiz.g1=0;g.openQuiz('g1');});await wait(300);await miss();
  await press('ok');await wait(400);
  s=await ev(()=>{const g=window.__game;return{state:g.state(),sel:g.guideList()[g.GD.sel].id};});
  ok('peeking opens the guide on that page',s.state==='guide'&&s.sel==='g1',s);
  await shot(name+'-nudge-quiz-page');
  await press('back');await wait(400);
  s=await ev(()=>{const g=window.__game;return{state:g.state(),q:g.EV.quiz};});
  ok('closing the guide comes back to the question for another try',s.state==='evolve'&&s.q&&s.q.peeked&&s.q.picked<0,s);
  await shot(name+'-nudge-quiz-retry');
  const right=await ev(()=>window.__game.EV.quiz.order.indexOf(0));
  await ev(i=>{window.__game.EV.quiz.sel=i;window.__game.Input.press.ok=1;},right);await wait(500);
  s=await ev(()=>({right:window.__game.EV.quiz&&window.__game.EV.quiz.right,st:window.__game.G.save.quiz.g1}));
  ok('the second try can master it',s.right&&s.st===1,s);
};
