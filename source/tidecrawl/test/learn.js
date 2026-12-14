// Study-based field guide, bonus questions, visible saving, smell and food marks.
// node test/shot.js desk test/learn.js   (also phone, land)
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const key=async k=>{await page.keyboard.press(k);await wait(120);};
  if(size.touch){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:size.w/2,y:8,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(150);}
  else{await key('ArrowUp');}
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.hints={};g.start(0);});await wait(500);

  // ---- smell marks before eyes ----
  await ev(()=>{const g=window.__game,G=g.G,P=G.P;const e=G.ents.find(e=>!e.dead&&e.sp.ai==='crawl');P.x=e.x-90;P.y=e.y-20;G.cam.x=Math.max(0,P.x-g.view().W/2);G.scraps[0].x=P.x+70;G.scraps[0].y=P.y-30;});
  await wait(400);await shot(name+'-smell');
  ok('no eyes at the start',await ev(()=>!window.__game.G.S.sight));

  // ---- watching fills in habits ----
  const t0=await ev(()=>{const g=window.__game,G=g.G,P=G.P;G.save.build.t.tailfold=1;G.save.build.t.eyes=1;g.start(0);
    const e=G.ents.filter(e=>!e.dead&&e.sp.ai==='crawl'&&e.id==='halluci')[0]||G.ents.find(e=>!e.dead&&e.sp.ai==='crawl');
    P.x=e.x-60;P.y=e.y-18;P.vx=P.vy=0;G.cam.x=Math.max(0,P.x-g.view().W/2);window.__e=e;return{id:e.id,ep:G.save.ep,study:(G.save.study||{})[e.id]|0};});
  await ev(()=>{const g=window.__game;for(let i=0;i<120;i++){const P=g.G.P,e=window.__e;P.x=e.x-60;P.y=e.y-18;P.vx=P.vy=0;g.fast(1);}});
  await wait(150);await shot(name+'-watching');
  let mid=await ev(()=>{const G=window.__game.G;return{w:+(G.watch[window.__e.id]||0).toFixed(2),study:(G.save.study||{})[window.__e.id]|0};});
  ok('watch time builds up while you stay near',mid.w>1.5&&mid.w<3&&!(mid.study&1),mid);
  await ev(()=>{const g=window.__game;for(let i=0;i<150;i++){const P=g.G.P,e=window.__e;P.x=e.x-60;P.y=e.y-18;P.vx=P.vy=0;g.fast(1);}});
  let a=await ev(()=>{const G=window.__game.G;return{study:G.save.study[window.__e.id]|0,ep:G.save.ep,newSeen:G.newSeen,pops:G.pops.map(p=>p.s)};});
  ok('habits learned after about four seconds, with a reward',(a.study&1)===1&&a.ep>=t0.ep+2&&a.newSeen>0,a);

  // ---- tasting gives the tip ----
  await ev(()=>{const g=window.__game,G=g.G,P=G.P,e=window.__e;P.x=e.x-(P.w/2+e.w/2);P.y=e.y;P.face=1;P.vx=P.vy=0;window.__held({bite:1});g.fast(30);window.__held({});});
  // The newest first taste owns the hint line. A second animal caught in the same bite (about one run in ten, when one
  // has wandered into reach) is tasted too and its tip replaces this one's, so either tip on screen is correct.
  a=await ev(()=>{const g=window.__game,G=g.G,id=window.__e.id,h=G.hintCur&&G.hintCur.s,line=k=>{const o=G.ents.find(o=>o.id===k);return o?o.sp.n+': '+g.TIPS[k]:null;};
    return{study:G.save.study[id]|0,hint:h,mine:h===line(id),other:Object.keys(G.save.study).some(k=>k!==id&&(G.save.study[k]&2)&&h===line(k)),name:window.__e.sp.n};});
  ok('first bite teaches the tip and shows a tip on screen',a.study===3&&(a.mine||a.other),a);
  await wait(200);await shot(name+'-tip');

  // ---- food and danger marks ----
  const kinds=await ev(()=>{const g=window.__game,G=g.G;const o={};for(const e of G.ents)if(!e.dead){const k=g.kindOf(e);(o[k]=o[k]||{})[e.sp.n]=1;}const r={};for(const k in o)r[k]=Object.keys(o[k]);return r;});
  ok('animals are sorted into food, tough and danger',kinds.food&&kinds.food.includes('Marrella')&&kinds.tough&&kinds.tough.includes('Wiwaxia')&&!kinds.tough.includes('Olenoides')&&kinds.danger&&kinds.danger.includes('Opabinia'),kinds);
  const crush=await ev(()=>{const g=window.__game,G=g.G;G.S.pierce=.7;const e=G.ents.find(e=>!e.dead&&e.id==='wiwaxia');const k=g.kindOf(e);G.S.pierce=0;return k;});
  ok('crushing jaws turn armoured prey into food',crush==='food',crush);
  await ev(()=>{const g=window.__game,G=g.G,P=G.P;const e=G.ents.find(e=>!e.dead&&e.id==='opabinia')||G.ents.find(e=>!e.dead&&e.sp.mood==='hunt');if(e){P.x=e.x-70;P.y=e.y-10;G.cam.x=Math.max(0,P.x-g.view().W/2);}g.G.hintCur=null;});
  await wait(300);await shot(name+'-marks');

  // ---- field guide entry ----
  await ev(()=>{window.__game.G.lastStudy=window.__e.id;window.__game.Input.press.guide=1;});await wait(400);await shot(name+'-guide');
  ok('the guide opens on what you just learned',await ev(()=>window.__game.state())==='guide');
  await ev(()=>{const g=window.__game;g.G.state='play';});await wait(200);

  // ---- bonus question: asked on evolving, right answer masters it ----
  await ev(()=>{const g=window.__game;g.grant(400);g.G.save.total+=0;});
  const hp0=await ev(()=>window.__game.G.S.hp);
  let r=await ev(()=>window.__game.buy('g1'));ok('bought Jawless fish',r==='ok',r);
  await ev(()=>{window.__game.evo(0,1);});await wait(250);await shot(name+'-evolve-bonus');
  if(size.touch){await ev(()=>{/* press the action through the same path a key would take */});}
  const press=async()=>{if(size.touch){await ev(()=>{const I=window.__game.Input;I.press.ok=1;});await wait(160);}else await key('Enter');};
  const nav=async d=>{if(size.touch){await ev(d=>{window.__held(d==='down'?{down:1}:{up:1});},d);await wait(120);await ev(()=>window.__held({}));await wait(120);}else{const k=d==='down'?'ArrowDown':'ArrowUp';await page.keyboard.down(k);await wait(90);await page.keyboard.up(k);await wait(160);}};
  await press();
  let q=await ev(()=>{const Q=window.__game.EV.quiz;return Q?{id:Q.id,order:Q.order,sel:Q.sel,picked:Q.picked}:null;});
  ok('BONUS QUESTION opens the question for the current form',!!q&&q.id==='g1'&&q.picked===-1,q);
  await wait(150);await shot(name+'-quiz');
  if(q){const want=q.order.indexOf(0);for(let i=0;i<want;i++)await nav('down');await press();}
  let s=await ev(()=>{const g=window.__game,G=g.G;return{quiz:G.save.quiz.g1,hp:G.S.hp,picked:g.EV.quiz&&g.EV.quiz.picked,right:g.EV.quiz&&g.EV.quiz.right};});
  ok('right answer masters it',s.quiz===1&&s.right===true,s);
  ok('mastery is a real, permanent stat bonus',s.hp>=Math.round(16*1.12)-1&&s.hp>hp0,{hp0,hp:s.hp});
  await wait(450);await shot(name+'-quiz-right');await press();
  ok('question closes',await ev(()=>window.__game.EV.quiz===null));
  // wrong answer: nothing lost, retry after eating more
  r=await ev(()=>window.__game.buy('gills'));ok('bought gill arches',r==='ok',r);
  await ev(()=>{window.__game.evo(8,0);});await wait(250);await press();
  q=await ev(()=>{const Q=window.__game.EV.quiz;return Q?{id:Q.id,order:Q.order}:null;});
  ok('question offered for an owned trait',!!q&&q.id==='gills',q);
  if(q){const wrong=q.order.findIndex(v=>v!==0);for(let i=0;i<wrong;i++)await nav('down');const ep=await ev(()=>window.__game.G.save.ep);await press();
    s=await ev(()=>{const g=window.__game,G=g.G;return{quiz:G.save.quiz.gills,ep:G.save.ep,emax:G.S.emax};});
    ok('wrong answer costs nothing',s.quiz===2&&s.ep===ep,s);await wait(450);await shot(name+'-quiz-wrong');await press();
    let lab=await ev(()=>{const g=window.__game;return{ready:!!g.QUIZ.gills&&g.G.save.quiz.gills===2&&g.G.save.total<(g.G.save.quizAt.gills+30)};});
    ok('no instant retry',lab.ready,lab);
    await ev(()=>{window.__game.grant(30);});await wait(200);await press();
    q=await ev(()=>{const Q=window.__game.EV.quiz;return Q?{id:Q.id,order:Q.order}:null;});
    ok('retry offered after earning more points',!!q&&q.id==='gills',q);
    if(q){const want=q.order.indexOf(0);for(let i=0;i<want;i++)await nav('down');await press();
      s=await ev(()=>({quiz:window.__game.G.save.quiz.gills,emax:window.__game.G.S.emax}));ok('retry can master it',s.quiz===1&&s.emax>=Math.round(100*1.25*1.15)-1,s);await wait(450);await press();}}
  // buying through the menu asks the question straight away
  await ev(()=>{const g=window.__game;g.grant(300);g.evo(2,1);});await wait(250);
  const before=await ev(()=>({own:!!window.__game.G.save.build.t.shield}));await press();
  s=await ev(()=>{const g=window.__game;return{own:!!g.G.save.build.t.shield,quiz:g.EV.quiz&&g.EV.quiz.id};});
  ok('evolving a trait in the menu brings up its bonus question',!before.own&&s.own&&s.quiz==='shield',s);
  await press();await wait(450);await press();
  await ev(()=>{const g=window.__game;g.EV.quiz=null;g.G.state='play';});await wait(300);

  // ---- saving is visible and honest ----
  if(size.touch){await ev(()=>{window.__game.Input.press.pause=1;});}else await key('p');await wait(300);
  ok('pause opens',await ev(()=>window.__game.state())==='pause');
  await nav('down');await nav('down');await nav('down');await press();await wait(120);await shot(name+'-pause-saved');
  s=await ev(()=>{const g=window.__game;let stored=null;try{stored=JSON.parse(localStorage.getItem('tidecrawl.slot0.v1'));}catch(e){}return{saveOk:g.G.saveOk,stored:stored&&{quiz:stored.quiz,study:Object.keys(stored.study||{}).length,g:stored.build.g}};});
  ok('Save game writes the save, including questions and study',s.saveOk===true&&s.stored&&s.stored.quiz.g1===1&&s.stored.study>0&&s.stored.g===1,s);
  const bad=await ev(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('blocked');};const r=window.__game.saveGame(false);Storage.prototype.setItem=o;return{r,ok:window.__game.G.saveOk,t:window.__game.G.savedT};});
  ok('a blocked browser is reported, not hidden',bad.r===false&&bad.ok===false&&bad.t>3,bad);
  await ev(()=>{window.__game.G.state='play';});await wait(400);await shot(name+'-notsaved');
  ok('good save restores the flag',await ev(()=>window.__game.saveGame(true))===true);
  // reload: Continue keeps mastery and study
  await page.reload();await wait(700);
  s=await ev(()=>{const G=window.__game.G;return{state:G.state,g:G.save.build.g,quiz:G.save.quiz,study:Object.keys(G.save.study).length,hp:G.S.hp,storeOk:G.storeOk};});
  ok('after a reload the save is back, with mastery applied',s.g===1&&s.quiz.g1===1&&s.study>0&&s.hp>=17&&s.storeOk===true,s);
  await wait(300);await shot(name+'-title-saved');

  // ---- GUIDE button on touch ----
  if(size.touch){const cdp=await page.context().newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:size.w/2,y:8,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(150);
    await ev(()=>{window.__game.start(0);});await wait(600);const R=await ev(()=>window.__game.rects());
    const gap=(a,b)=>Math.max(0,Math.max(a.x-(b.x+b.w),b.x-(a.x+a.w)),Math.max(a.y-(b.y+b.h),b.y-(a.y+a.h)));
    ok('GUIDE button shown beside EVOLVE, not overlapping',R.bG.shown&&gap(R.bG,R.bE)>=4&&gap(R.bG,R.bP)>=4&&gap(R.bG,R.bA)>=100,R);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:R.bG.x+R.bG.w/2,y:R.bG.y+R.bG.h/2,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);
    ok('GUIDE button opens the field guide',await ev(()=>window.__game.state())==='guide');await shot(name+'-guide-touch');
    await ev(()=>{window.__game.G.state='play';});await wait(600);await shot(name+'-play-buttons');}
  console.log(out.join('\n'));
};
