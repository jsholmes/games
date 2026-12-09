// Tap control scheme: touch to move, double-tap to dash or jump, hold on a creature to bite; plus where EVOLVE sits.
// Run on touch sizes: node test/shot.js phone test/tap.js   and   node test/shot.js land test/tap.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);
  const wait=ms=>page.waitForTimeout(ms);
  const cdp=await page.context().newCDPSession(page);
  const touch=async(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p.x,y:p.y,id:p.id||i+1,radiusX:8,radiusY:8,force:1}))});
  const down=async(x,y)=>touch('touchStart',[{x,y}]);const move=async(x,y)=>touch('touchMove',[{x,y}]);const up=async()=>touch('touchEnd',[]);
  const tap=async(x,y,ms)=>{await down(x,y);await wait(ms||60);await up();};
  const st=()=>ev(()=>{const g=window.__game,G=g.G,P=G.P,tp=g.Input.tap;return{state:G.state,ctl:G.save.ctl,x:P?+P.x.toFixed(1):0,y:P?+P.y.toFixed(1):0,vx:P?+P.vx.toFixed(1):0,vy:P?+P.vy.toFixed(1):0,
    dashT:P?P.dashT:0,dashCd:P?+P.dashCd.toFixed(2):0,onGround:P&&P.onGround,inWater:P&&P.inWater,ep:G.save.ep,has:tp.has,down:tp.down,lock:tp.lock?tp.lock.sp.n:null,tx:+tp.tx.toFixed(1),ty:+tp.ty.toFixed(1),
    cam:{x:+G.cam.x.toFixed(1),y:+G.cam.y.toFixed(1)},lay:{tap:g.Lay.tap,tapp:g.Lay.tapp,split:g.Lay.split,hudR:g.Lay.hudR},view:g.view()};});
  // world position -> CSS pixel on the page
  const toCss=(wx,wy)=>ev(([wx,wy])=>{const g=window.__game,G=g.G,L=g.Lay,v=g.view();return{x:L.cx+(wx-G.cam.x)/v.W*L.cw,y:L.cy+(wy-G.cam.y)/v.H*L.ch};},[wx,wy]);
  const uiCss=(ix,iy)=>ev(([ix,iy])=>{const g=window.__game,L=g.Lay,v=g.view();return{x:L.cx+ix/v.W*L.cw,y:L.cy+iy/v.H*L.ch};},[ix,iy]);

  // ---- 1. stick scheme first: EVOLVE must sit at the top of the screen, away from BITE and DASH ----
  await tap(size.w/2,10);await wait(200);
  await ev(()=>{const g=window.__game;g.newGame();g.start(0);});await wait(500);
  let r=await ev(()=>window.__game.rects());
  const gap=(a,b)=>Math.max(0,Math.max(a.x-(b.x+b.w),b.x-(a.x+a.w)),Math.max(a.y-(b.y+b.h),b.y-(a.y+a.h)));
  ok('stick: all pad controls shown',r.stk.shown&&r.bA.shown&&r.bB.shown&&r.bE.shown&&r.bP.shown,r);
  ok('stick: EVOLVE far from BITE',gap(r.bE,r.bA)>=120,gap(r.bE,r.bA));
  ok('stick: EVOLVE far from DASH',gap(r.bE,r.bB)>=120,gap(r.bE,r.bB));
  ok('stick: EVOLVE near the top of the screen',r.bE.y<r.c.y+r.c.h*0.3,{evoY:r.bE.y,canvas:r.c});
  await shot(name+'-stick-play');
  // EVOLVE works where it now sits
  await tap(r.bE.x+r.bE.w/2,r.bE.y+r.bE.h/2);await wait(300);
  ok('stick: EVOLVE button opens the menu',(await st()).state==='evolve');
  await shot(name+'-stick-evolve');
  r=await ev(()=>window.__game.rects());
  ok('stick: menu controls',size.h>size.w?(r.bA.shown&&r.bE.shown):(!r.bA.shown&&!r.bE.shown),r);
  await ev(()=>{window.__game.G.state='play';});await wait(700);

  // ---- 2. switch to the tap scheme from the pause menu ----
  r=await ev(()=>window.__game.rects());await tap(r.bP.x+r.bP.w/2,r.bP.y+r.bP.h/2);await wait(300);
  ok('pause opens',(await st()).state==='pause');
  await shot(name+'-pause-stick');
  // the Controls row is the 6th of 7
  const row=async(i)=>{const v=(await st()).view,n=6,y0=Math.round(v.H*.19),bh=v.H<200?15:19;return uiCss(v.W/2,y0+i*(bh+3)+bh/2);};
  // Controls opens the screen that explains both schemes; tapping a card chooses it and returns to the pause menu
  const pickCtl=async(i)=>{const v=(await st()).view,wide=v.W>=300,cw=wide?Math.floor((v.W-18)/2):v.W-12,ch=wide?v.H-54:Math.floor((v.H-54)/2)-2;
    const q=await uiCss(wide?6+i*(cw+6)+cw/2:6+cw/2,wide?19+ch/2:19+i*(ch+4)+ch/2);await tap(q.x,q.y);await wait(400);};
  let p=await row(5);await tap(p.x,p.y);await wait(400);
  ok('Controls row opens the chooser',(await st()).state==='ctl',(await st()).state);await shot(name+'-controls');
  await pickCtl(0);ok('choosing returns to the pause menu',(await st()).state==='pause',(await st()).state);
  let s=await st();ok('Controls row switches to Tap',s.ctl==='tap'&&s.lay.tap&&!s.lay.split,s.lay);
  await shot(name+'-pause-tap');
  r=await ev(()=>window.__game.rects());
  if(size.h>size.w)ok('tap portrait menu: stick and OK/BACK shown under the screen',r.stk.shown&&r.bA.shown&&r.bB.shown&&r.stk.y>r.c.y+r.c.h,r);
  else ok('tap landscape menu: pad hidden',!r.stk.shown&&!r.bA.shown,r);
  p=await row(0);await tap(p.x,p.y);await wait(700);
  s=await st();ok('resume into play',s.state==='play');
  r=await ev(()=>window.__game.rects());
  ok('tap play: no stick, BITE or DASH',!r.stk.shown&&!r.bA.shown&&!r.bB.shown,r);
  ok('tap play: EVOLVE and pause shown',r.bE.shown&&r.bP.shown,r);
  await shot(name+'-tap-play-hint');

  // ---- 3. touch where you want to go ----
  await ev(()=>{const g=window.__game;g.G.save.build.t.tailfold=1;g.G.save.build.t.eyes=1;g.start(0);});await wait(600);
  let a=await st();let t=await toCss(a.x+70,a.y-20);
  await tap(t.x,t.y);await wait(120);let b=await st();
  ok('tap sets a destination',b.has&&Math.abs(b.tx-(a.x+70))<8&&Math.abs(b.ty-(a.y-20))<8,{from:[a.x,a.y],target:[b.tx,b.ty]});
  await shot(name+'-tap-moving');
  await wait(2600);b=await st();
  ok('creature swims to the touched spot and stops',Math.abs(b.x-(a.x+70))<10&&Math.abs(b.y-(a.y-20))<10&&!b.has,{at:[b.x,b.y],want:[a.x+70,a.y-20],has:b.has});
  // hold and drag: follows the finger
  a=await st();t=await toCss(a.x-50,a.y+25);await down(t.x,t.y);await wait(700);let c=await st();
  ok('holding steers toward the finger',c.x<a.x-8&&c.down,{dx:c.x-a.x});
  t=await toCss(c.x+10,c.y-40);await move(t.x,t.y);await wait(700);let d=await st();
  ok('dragging re-aims',d.y<c.y-6,{dy:d.y-c.y});await up();await wait(200);

  // ---- 4. double-tap to dash ----
  a=await st();t=await toCss(a.x+90,a.y);
  await tap(t.x,t.y,40);await wait(90);await down(t.x,t.y);await wait(50);b=await st();await up();
  ok('double-tap dashes toward the spot',b.dashCd>0.3&&b.vx>60,{dashCd:b.dashCd,vx:b.vx});
  await wait(900);
  // two slow taps do not dash
  a=await st();t=await toCss(a.x+60,a.y);await tap(t.x,t.y,40);await wait(520);await down(t.x,t.y);await wait(50);b=await st();await up();
  ok('slow second tap does not dash',b.dashCd<=0.05,{dashCd:b.dashCd});await wait(600);

  // ---- 5. hold on a creature to bite it ----
  // put a slow, harmless crawler close by, then rest a finger on it
  const prey=await ev(()=>{const g=window.__game,G=g.G,P=G.P;g.grant(0);const e=G.ents.filter(e=>!e.dead&&!e.hidden&&e.sp.ai==='crawl').sort((a,b)=>Math.abs(a.x-P.x)-Math.abs(b.x-P.x))[0];
    if(!e)return null;P.x=e.x-46;P.y=e.y-14;P.vx=P.vy=0;G.cam.x=Math.max(0,P.x-g.view().W/2);g.Input.tap.has=false;window.__prey=e;return{n:e.sp.n,x:e.x,y:e.y,hp:e.hp};});
  ok('found a crawler to hunt',!!prey,prey);
  if(prey){await wait(250);const pe=await ev(()=>{const e=window.__prey;return{x:e.x,y:e.y};});t=await toCss(pe.x,pe.y);
    const ep0=(await st()).ep;
    await down(t.x,t.y);await wait(150);b=await st();ok('a short touch on a creature is not yet a bite order',b.lock===null,b.lock);
    await wait(350);b=await st();ok('holding locks on to it',b.lock===prey.n,b.lock);
    await shot(name+'-tap-lock');
    let dead=false,hp=prey.hp;for(let i=0;i<40&&!dead;i++){await wait(250);const q=await ev(()=>{const e=window.__prey;return{dead:e.dead,hp:e.hp};});dead=q.dead;hp=q.hp;}
    ok('held finger bites it to death',dead,{hpLeft:hp,startHp:prey.hp});
    await wait(1200);await up();b=await st();ok('meat was eaten for points',b.ep>ep0,{ep0,ep:b.ep});
    // a quick tap on a creature only moves you there
    const prey2=await ev(()=>{const g=window.__game,G=g.G,P=G.P;const e=G.ents.filter(e=>!e.dead&&!e.hidden&&e.sp.ai==='crawl').sort((a,b)=>Math.abs(a.x-P.x)-Math.abs(b.x-P.x))[0];if(!e)return null;P.x=e.x-40;P.y=e.y-12;P.vx=P.vy=0;G.cam.x=Math.max(0,P.x-g.view().W/2);window.__prey2=e;return{x:e.x,y:e.y,hp:e.hp};});
    if(prey2){await wait(250);const pe2=await ev(()=>{const e=window.__prey2;return{x:e.x,y:e.y};});t=await toCss(pe2.x,pe2.y);await tap(t.x,t.y,60);await wait(1500);
      const q=await ev(()=>{const e=window.__prey2;return{dead:e.dead,hp:e.hp};});ok('a quick tap on a creature does not bite it',!q.dead&&q.hp===prey2.hp,q);}
  }

  // ---- 6. EVOLVE and pause in the tap scheme ----
  await ev(()=>{window.__game.grant(300);});await wait(700);
  r=await ev(()=>window.__game.rects());
  ok('tap: EVOLVE near the top',r.bE.y+r.bE.h<=r.c.y+r.c.h*0.3,r.bE);
  await shot(name+'-tap-play');
  await tap(r.bE.x+r.bE.w/2,r.bE.y+r.bE.h/2);await wait(300);
  ok('tap: EVOLVE button opens the menu',(await st()).state==='evolve');
  await shot(name+'-tap-evolve');
  // direct taps work in the menu: BACK at the top right
  s=await st();p=await uiCss(s.view.W-16,7);await tap(p.x,p.y);await wait(300);
  ok('tap: BACK closes the menu',(await st()).state==='play',(await st()).state);

  // ---- 7. land: walk to a touched spot, hop ledges, double-tap to jump ----
  await ev(()=>{const g=window.__game,b=g.G.save.build;b.g=6;Object.assign(b.t,{tailfold:1,eyes:1,gills:1,pouch:1,lungs:1});g.unlock(9);g.start(5);});await wait(900);
  a=await st();
  // find dry ground ahead to stand on
  const spot=await ev(()=>{const g=window.__game,G=g.G,st=G.st,P=G.P;for(let c=Math.floor(P.x/8)+2;c<st.w-4;c++){const fy=st.floor[c]*8;if(fy<st.wt[c]+2){let okc=true;for(let k=0;k<12;k++)if(st.floor[c+k]*8>=st.wt[c+k]+2){okc=false;break;}if(okc)return{c,x:c*8+4,y:fy};}}return null;});
  ok('found dry ground',!!spot,spot);
  if(spot){await ev(sp=>{const g=window.__game,G=g.G,P=G.P;P.x=sp.x;P.y=sp.y-P.h/2-1;P.vx=P.vy=0;G.cam.x=Math.max(0,P.x-g.view().W/2);g.Input.tap.has=false;},spot);await wait(600);
    a=await st();ok('standing on land',!a.inWater&&a.onGround,{inWater:a.inWater,onGround:a.onGround});
    t=await toCss(a.x+60,a.y);await tap(t.x,t.y);await wait(1500);b=await st();
    ok('walks toward the touched spot on land',b.x>a.x+25,{dx:b.x-a.x});
    await shot(name+'-tap-land');
    a=await st();t=await toCss(a.x+40,a.y-20);await tap(t.x,t.y,40);await wait(90);await down(t.x,t.y);await wait(70);b=await st();await up();
    ok('double-tap jumps on land',b.vy<-20||!b.onGround,{vy:b.vy,onGround:b.onGround});await wait(800);}

  // ---- 8. the preference is saved, and switching back restores the stick ----
  const saved=await ev(()=>{try{return JSON.parse(localStorage.getItem('tidecrawl.slot0.v1')).ctl;}catch(e){return'ERR '+e.message;}});
  ok('preference saved',saved==='tap',saved);
  r=await ev(()=>window.__game.rects());await tap(r.bP.x+r.bP.w/2,r.bP.y+r.bP.h/2);await wait(300);
  p=await row(5);await tap(p.x,p.y);await wait(400);await pickCtl(1);s=await st();
  ok('switching back gives the stick scheme',s.ctl==='pad'&&!s.lay.tap&&s.lay.split===(size.h>size.w),s.lay);
  await ev(()=>{window.__game.G.state='play';});await wait(700);
  r=await ev(()=>window.__game.rects());ok('stick controls are back',r.stk.shown&&r.bA.shown&&r.bB.shown,r);
  console.log(out.join('\n'));
};
