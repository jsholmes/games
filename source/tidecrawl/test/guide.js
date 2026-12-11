// Field guide: things learned since the last look are marked NEW, and both halves scroll smoothly.
// node test/shot.js desk test/guide.js   (also phone, land)
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const cdp=size.touch?await page.context().newCDPSession(page):null;
  const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p.x,y:p.y,id:1,radiusX:8,radiusY:8,force:1}))});
  if(size.touch){await touch('touchStart',[{x:size.w/2,y:8}]);await touch('touchEnd',[]);await wait(150);}else{await page.keyboard.press('ArrowUp');await wait(120);}
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.hints={};g.G.state='map';});await wait(300);

  // ---- old saves start with nothing new ----
  const mig=await ev(()=>{const g=window.__game,o=JSON.parse(JSON.stringify(g.G.save));delete o.gseen;o.seen.trilo=1;o.study={trilo:3};const s=g.parseSave(JSON.stringify(o));return{gseen:s.gseen};});
  ok('a save from before NEW marks loads with what it already knew marked as looked at',mig.gseen&&mig.gseen.trilo===7&&mig.gseen.g0===4,mig);

  // ---- a first look, then learn some things ----
  await ev(()=>{const g=window.__game;g.Input.press.guide=1;});await wait(300);
  await ev(()=>{const g=window.__game;g.Input.press.back=1;});await wait(300);
  const n0=await ev(()=>window.__game.guideNewCount());
  ok('nothing is new straight after a look',n0===0,n0);
  await ev(()=>{const G=window.__game.G,sv=G.save;sv.seen.marrella=1;sv.study.marrella=1;sv.seen.halluci=1;sv.study.halluci=3;sv.seen.trilo=1;G.lastStudy='halluci';});
  const n1=await ev(()=>window.__game.guideNewCount());
  ok('three animals learned since the last look count as new',n1===3,n1);
  await ev(()=>{window.__game.Input.press.guide=1;});await wait(400);await shot(name+'-guide-new');
  let s=await ev(()=>{const g=window.__game,L=g.guideList();return{state:g.state(),sel:L[g.GD.sel].id,left:g.guideNewCount(),fresh:g.GD.fresh};});
  ok('the guide opens on what was learned last, and looking at it uses up its NEW',s.state==='guide'&&s.sel==='halluci'&&s.left===2&&s.fresh.halluci===7,s);
  // N (or tapping the NEW count) jumps to the next new entry
  if(size.touch){await ev(()=>{window.__game.Input.press.next=1;});}else await page.keyboard.press('KeyN');await wait(250);
  s=await ev(()=>{const g=window.__game,L=g.guideList();return{sel:L[g.GD.sel].id,left:g.guideNewCount()};});
  ok('next new jumps to another new entry',['marrella','trilo'].includes(s.sel)&&s.left===1,s);
  await shot(name+'-guide-next');
  // study more of a known animal: only the new line is marked
  await ev(()=>{const g=window.__game;g.Input.press.back=1;});await wait(250);
  await ev(()=>{const G=window.__game.G;G.save.study.marrella=3;G.lastStudy='marrella';window.__game.Input.press.guide=1;});await wait(400);
  s=await ev(()=>{const g=window.__game,L=g.guideList();return{sel:L[g.GD.sel].id,fresh:g.GD.fresh.marrella};});
  ok('a new tip on a known animal is marked by itself',s.sel==='marrella'&&s.fresh===2,s);
  await shot(name+'-guide-tip');
  await ev(()=>{const g=window.__game;g.Input.press.back=1;});await wait(250);
  const saved=await ev(()=>window.__game.G.save.gseen.marrella);
  ok('what was looked at is kept in the save',saved===7,saved);

  // ---- smooth scrolling of the list ----
  await ev(()=>{const G=window.__game.G;for(const e of window.__game.guideList())G.save.seen[e.id]=1;window.__game.Input.press.guide=1;});await wait(400);
  await ev(()=>{const g=window.__game;g.GD.sel=0;g.GD.l=g.GD.lt=0;});await wait(100);
  const P=await ev(()=>{const L=window.__game.Lay,V=window.__game.view();const f=(x,y)=>({x:L.cx+x/V.W*L.cw,y:L.cy+y/V.H*L.ch});return{list:f(30,V.H*.6),listTop:f(30,V.H*.3),text:f(V.W*.7,V.H*.8)};});
  const samples=[];
  if(size.touch){await touch('touchStart',[P.list]);for(let i=1;i<=8;i++){await touch('touchMove',[{x:P.list.x,y:P.list.y-i*14}]);await wait(16);samples.push(await ev(()=>window.__game.GD.l));}
    const atLift=samples[samples.length-1];await touch('touchEnd',[]);await wait(250);const after=await ev(()=>window.__game.GD.l);
    ok('the list follows the finger a little at a time',samples.every((v,i)=>i===0||v>=samples[i-1])&&new Set(samples.map(Math.round)).size>=5,samples);
    ok('a flick keeps it coasting after the finger lifts',after>atLift+3,{atLift,after});
    // flick again, then hold a finger still: the list stops at once, and that touch picks nothing
    await ev(()=>{window.__game.GD.l=window.__game.GD.lt=0;});await touch('touchStart',[P.list]);for(let i=1;i<=8;i++){await touch('touchMove',[{x:P.list.x,y:P.list.y-i*14}]);await wait(16);}await touch('touchEnd',[]);await wait(30);
    const s0=await ev(()=>window.__game.GD.sel);await touch('touchStart',[P.listTop]);await wait(60);const h1=await ev(()=>window.__game.GD.l);await wait(250);const h2=await ev(()=>window.__game.GD.l);await touch('touchEnd',[]);await wait(120);
    const s1=await ev(()=>window.__game.GD.sel);
    ok('a finger on a coasting list stops it without picking a row',Math.abs(h2-h1)<0.5&&s1===s0,{h1,h2,s0,s1});}
  else{await page.mouse.move(P.list.x,P.list.y);await page.mouse.wheel(0,300);for(let i=0;i<8;i++){await wait(20);samples.push(await ev(()=>window.__game.GD.l));}
    ok('a mouse wheel glides the list rather than jumping',samples[0]<samples[samples.length-1]&&new Set(samples.map(Math.round)).size>=4,samples);}
  const sel=await ev(()=>window.__game.GD.sel);ok('scrolling does not change the chosen entry',sel===0,sel);
  await wait(400);await shot(name+'-guide-scrolled');
  // tapping a row picks it
  const tapAt=await ev(()=>{const g=window.__game,L=g.Lay,V=g.view(),GL=g.guideList(),off=g.GD.l;const e=GL.find(e=>e.ry-off>20&&e.ry-off<V.H-40);const y=18+e.ry-off+5;return{x:L.cx+30/V.W*L.cw,y:L.cy+y/V.H*L.ch,id:e.id};});if(size.touch){await touch('touchStart',[tapAt]);await touch('touchEnd',[]);}else await page.mouse.click(tapAt.x,tapAt.y);await wait(200);
  const sel2=await ev(()=>window.__game.guideList()[window.__game.GD.sel].id);ok('a tap on a row picks it',sel2===tapAt.id,{sel2,tapAt});
  ok('species are grouped under era headings, oldest first',await ev(()=>{const R=window.__game.guideRows().filter(r=>!r.e);return R.length>=8&&R[0].t==='YOUR BODY PLANS'&&R[1].t==='CAMBRIAN';}));
  // ---- the entry text scrolls too ----
  await ev(()=>{const g=window.__game,L=g.guideList();g.GD.sel=L.findIndex(e=>e.id==='g9');g.GD.lt=-1;});await wait(300);
  const d0=await ev(()=>window.__game.GD.d),lBefore=await ev(()=>window.__game.GD.l);
  if(size.touch){await touch('touchStart',[P.text]);for(let i=1;i<=6;i++){await touch('touchMove',[{x:P.text.x,y:P.text.y-i*10}]);await wait(16);}await touch('touchEnd',[]);}
  else{await page.mouse.move(P.text.x,P.text.y);await page.mouse.wheel(0,200);}
  await wait(500);const d1=await ev(()=>({d:window.__game.GD.d,l:window.__game.GD.l,dm:window.__game.GD.dm}));
  // a tall phone fits the whole entry, so there is nothing to scroll there
  ok('long entry text scrolls where you scroll, and only there',d1.dm===0?d1.d===0:d1.d>d0&&d1.l===lBefore,{d0,d1,lBefore});
  await shot(name+'-guide-text-scrolled');
  // ---- a narrow desktop window still shows the NEW count, and N still jumps ----
  if(!size.touch){await page.setViewportSize({width:1024,height:768});await wait(300);
    await ev(()=>{const g=window.__game,sv=g.G.save;sv.gseen={};g.GD.sel=0;});await wait(200);
    const before=await ev(()=>({W:window.__game.view().W,sel:window.__game.GD.sel,n:window.__game.guideNewCount()}));
    await page.keyboard.press('KeyN');await wait(250);const after=await ev(()=>window.__game.GD.sel);
    ok('N jumps to the next new entry on a narrow window too',before.n>0&&after!==before.sel,{before,after});
    await shot(name+'-guide-narrow');await page.setViewportSize({width:size.w,height:size.h});}
  console.log(out.join('\n'));
};
