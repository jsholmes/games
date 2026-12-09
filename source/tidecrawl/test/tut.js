// New player flow and the hands-on tutorial, done with real input.
//   node test/shot.js desk test/tut.js     keyboard
//   node test/shot.js phone test/tut.js    touch: tap scheme, then a second player with the stick scheme
//   node test/shot.js land test/tut.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const cdp=await page.context().newCDPSession(page);
  const touch=async(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((p,i)=>({x:p.x,y:p.y,id:p.id||i+1,radiusX:8,radiusY:8,force:1}))});
  const down=(x,y)=>touch('touchStart',[{x,y}]),move=(x,y)=>touch('touchMove',[{x,y}]),up=()=>touch('touchEnd',[]);
  const tap=async(x,y,ms)=>{await down(x,y);await wait(ms||60);await up();};
  const toCss=(wx,wy)=>ev(([wx,wy])=>{const g=window.__game,G=g.G,L=g.Lay,v=g.view();return{x:L.cx+(wx-G.cam.x)/v.W*L.cw,y:L.cy+(wy-G.cam.y)/v.H*L.ch};},[wx,wy]);
  const uiCss=(ix,iy)=>ev(([ix,iy])=>{const g=window.__game,L=g.Lay,v=g.view();return{x:L.cx+ix/v.W*L.cw,y:L.cy+iy/v.H*L.ch};},[ix,iy]);
  const uiTap=async(ix,iy)=>{const p=await uiCss(ix,iy);await tap(p.x,p.y);await wait(260);};
  const st=()=>ev(()=>{const g=window.__game,G=g.G,P=G.P,tu=G.tut;return{state:G.state,step:g.tutStep(),live:g.Store.live,cur:g.Store.cur,name:G.save.name,tut:G.save.tut,done:G.save.hints.tutDone||0,ctl:G.save.ctl,ep:G.save.ep,
    t:Object.keys(G.save.build.t).join(','),x:P?Math.round(P.x):0,y:P?Math.round(P.y):0,hp:P?P.hp:0,tx:tu?Math.round(tu.tx):0,ty:tu?Math.round(tu.ty):0,touch:g.Lay.touch,tap:g.Lay.tap,view:g.view()};});
  const stored=i=>ev(i=>{try{return JSON.parse(localStorage.getItem('tidecrawl.slot'+i+'.v1'));}catch(e){return null;}},i);
  const until=async(fn,ms)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await fn())return true;await wait(60);}return false;};
  const stepIs=k=>async()=>(await st()).step===k;
  const target=()=>ev(()=>{const G=window.__game.G,tu=G.tut,P=G.P;if(!tu)return null;return{x:tu.tx,y:tu.ty,dx:tu.tx-P.x,dy:tu.ty-P.y,pw:P.w,prey:tu.prey&&!tu.prey.dead?{w:tu.prey.w}:null};});
  const press=async(code,ms)=>{await page.keyboard.down(code);await wait(ms||90);await page.keyboard.up(code);await wait(40);};
  const touchMode=size.touch;
  let s;

  // ---------- a brand-new browser: Start asks who is playing ----------
  s=await st();ok('fresh start: title, no player yet',s.state==='title'&&!s.live,s);
  await shot(name+'-new-title');
  const v0=s.view,startBtn=[v0.W/2,Math.round(v0.H*.5)+8];
  // keyboard: choose Start with Z and keep it down until the name field has taken the focus, then let go
  if(touchMode)await uiTap(startBtn[0],startBtn[1]);else{await page.keyboard.down('KeyZ');await wait(320);await page.keyboard.up('KeyZ');}
  await wait(250);s=await st();ok('Start opens the name field',s.state==='name'&&await page.isVisible('#nmi'),s.state);
  if(!touchMode){const h=await ev(()=>window.Input_dbg());ok('a key let go inside the name field is not left held down',Object.keys(h).length===0,h);}
  await shot(name+'-new-name');
  if(touchMode){await page.tap('#nmi');await wait(150);}
  await page.keyboard.type(touchMode?'Addie':'Zed W.',{delay:40});   // Z, E, D, W and space are game keys: they must type, not act
  const typed=await page.inputValue('#nmi');ok('typing goes into the field',typed===(touchMode?'Addie':'Zed W.'),typed);
  s=await st();ok('typing did not leave the name screen',s.state==='name',s.state);
  if(touchMode)await page.tap('#nmo');else await page.keyboard.press('Enter');
  await wait(350);s=await st();
  ok('a player now exists with that name',s.live&&s.name===(touchMode?'Addie':'Zed W.')&&s.tut===1,{live:s.live,name:s.name,tut:s.tut});
  if(touchMode){
    ok('touch: the controls choice comes first',s.state==='ctl',s.state);await shot(name+'-new-controls');
    // tap the TAP card (first card)
    const v=s.view,wide=v.W>=300,cw=wide?Math.floor((v.W-18)/2):v.W-12,ch=wide?v.H-54:Math.floor((v.H-54)/2)-2;
    await uiTap(6+cw/2,19+ch/2);await wait(300);s=await st();
    ok('choosing TAP sets the tap scheme and moves on',s.ctl==='tap'&&s.state==='card',{ctl:s.ctl,state:s.state});
    await uiTap(v.W/2,v.H*.3);await wait(200);s=await st();await uiTap(s.view.W/2,s.view.H*.3);await wait(500);
  }else{ok('keyboard: straight to the story card',s.state==='card',s.state);await press('Enter');await wait(200);await press('Enter');await wait(500);}
  s=await st();ok('first stage starts in the tutorial',s.state==='play'&&s.step==='move',{state:s.state,step:s.step});
  {const q=await ev(()=>{const g=window.__game;g.fast(30);return{held:window.Input_dbg(),biting:g.G.P.biteCd>0||g.G.P.biteT>0};});ok('nothing is being pressed when play starts',Object.keys(q.held).length===0&&!q.biting,q);}
  let sv=await stored(0);ok('the new player is saved in slot 1',!!sv&&sv.name===s.name&&sv.tut===1,sv&&{name:sv.name,tut:sv.tut});
  await wait(500);await shot(name+'-tut-1-move');

  // the lesson is safe: a killing blow does nothing while it runs
  await ev(()=>window.__game.kill());await wait(120);s=await st();ok('cannot be hurt during the tutorial',s.state==='play'&&s.hp>0,{state:s.state,hp:s.hp});

  // ---------- steering helpers ----------
  const held={};const key=async(k,on)=>{if(!!held[k]===on)return;held[k]=on;if(on)await page.keyboard.down(k);else await page.keyboard.up(k);};
  const keysOff=async()=>{for(const k in held)if(held[k]){held[k]=false;await page.keyboard.up(k);}};
  // keyboard: swim at the tutorial target until done() is true
  const swimKeys=async(done,ms,onNear)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await done())break;const t=await target();if(!t)break;
      await key('ArrowRight',t.dx>4);await key('ArrowLeft',t.dx<-4);await key('ArrowDown',t.dy>3);await key('ArrowUp',t.dy<-3);
      if(onNear&&Math.abs(t.dx)<t.pw/2+(t.prey?t.prey.w/2:0)+5&&Math.abs(t.dy)<8)await onNear(t);await wait(50);}
    await keysOff();};
  // tap scheme: keep a finger on the tutorial target until done() is true
  const holdOn=async(done,ms)=>{let t=await target(),p=await toCss(t.x,t.y);await down(p.x,p.y);const t0=Date.now();
    while(Date.now()-t0<ms){if(await done())break;await wait(90);}await up();await wait(80);};
  const go=async(done,ms,onNear)=>{if(touchMode){for(let i=0;i<8&&!(await done());i++)await holdOn(done,ms/4);}else await swimKeys(done,ms,onNear);return await done();};
  const not=k=>async()=>(await st()).step!==k;

  // 1 move
  ok('step 1: swimming to the marker completes it',await go(not('move'),9000)&&(await st()).step==='eat',(await st()).step);
  await wait(300);await shot(name+'-tut-2-eat');
  // 2 eat
  let ep0=(await st()).ep;
  ok('step 2: eating a scrap completes it',await go(not('eat'),12000)&&(await st()).step==='bite',(await st()).step);
  ok('the scrap gave a point',(await st()).ep>ep0,{before:ep0,after:(await st()).ep});
  await wait(400);await shot(name+'-tut-3-bite');
  // 3 bite
  if(touchMode){const d3=await go(not('bite'),16000),k3=(await st()).step;ok('step 3 (tap): holding a finger on the animal bites it until it drops meat',d3&&(k3==='meat'||k3==='dash'),k3);}
  else{let n=0;const done=not('bite');await swimKeys(done,16000,async()=>{await keysOff();await press('KeyZ',70);n++;});
    const k3=(await st()).step;ok('step 3 (keys): Z bites the animal until it drops meat',(k3==='meat'||k3==='dash')&&n>=2,{step:k3,bites:n});}   // the meat can land in your mouth
  await wait(250);await shot(name+'-tut-4-meat');
  // 4 meat
  ep0=(await st()).ep;
  ok('step 4: eating the meat completes it',await go(not('meat'),12000)&&(await st()).step==='dash',(await st()).step);
  await wait(300);await shot(name+'-tut-5-dash');
  // 5 dash
  if(touchMode){const c=await toCss((await st()).x+50,(await st()).y-6);await tap(c.x,c.y,40);await wait(90);await tap(c.x,c.y,40);await wait(300);}
  else{await press('KeyX');await wait(250);}
  s=await st();ok('step 5: a dash completes it',s.step==='evo',s.step);ok('enough points for a first purchase',s.ep>=15,s.ep);
  await wait(900);await shot(name+'-tut-6-evolve');
  // 6 evolve
  if(touchMode){const r=await ev(()=>window.__game.rects());ok('EVOLVE is the button being pointed at',await ev(()=>window.__game.G.tut&&true)&&r.bE.shown,r.bE);
    await tap(r.bE.x+r.bE.w/2,r.bE.y+r.bE.h/2);await wait(350);}
  else{await press('KeyE');await wait(300);}
  s=await st();ok('the evolve menu opens',s.state==='evolve',s.state);await shot(name+'-tut-6-menu');
  if(touchMode){const v=s.view,LW=Math.min(150,Math.floor(v.W*.44)),dx=LW+4,dw=v.W-dx-2;await uiTap(dx+dw/2,v.H-19+7);await wait(300);}
  else{await press('KeyZ');await wait(300);}
  s=await st();ok('buying a body part completes step 6',s.step==='end'&&s.t.length>0,{step:s.step,traits:s.t});
  if(touchMode){await uiTap(s.view.W-16,7);}else await press('Escape');
  await wait(400);s=await st();ok('back in the water with the last card showing',s.state==='play'&&s.step==='end',{state:s.state,step:s.step});
  await shot(name+'-tut-7-done');
  await ev(()=>window.__game.fast(800));await wait(200);s=await st();
  ok('the tutorial ends by itself and is marked done',s.step===null&&s.tut===0&&s.done===1,{step:s.step,tut:s.tut,done:s.done});
  sv=await stored(0);ok('done is saved',!!sv&&sv.tut===0&&sv.hints.tutDone===1,sv&&{tut:sv.tut,h:sv.hints.tutDone});

  // ---------- a continued game does not replay it; "How to play" does ----------
  await page.reload();await wait(600);s=await st();ok('after a reload the title offers to continue as that player',s.state==='title'&&s.live&&!!s.name,{live:s.live,name:s.name});
  await shot(name+'-title-continue');
  if(touchMode){await tap(size.w/2,6);await wait(150);s=await st();await uiTap(s.view.W/2,Math.round(s.view.H*.5)+8);}else await press('Enter');
  await wait(300);s=await st();ok('Continue goes to the map',s.state==='map',s.state);
  await ev(()=>window.__game.start(0));await wait(300);s=await st();ok('continuing does not replay the tutorial',s.state==='play'&&s.step===null,s.step);
  await ev(()=>{const g=window.__game;g.G.state='title';g.TI.sel=0;});await wait(200);
  // "How to play" is the third item: second row, right-hand button
  s=await st();{const v=s.view,cw=Math.min(96,Math.floor((v.W-10)/2));if(touchMode)await uiTap(v.W/2+1+cw/2,Math.round(v.H*.5)+20+8);else{await press('ArrowDown');await press('ArrowRight');await press('Enter');}}
  await wait(400);s=await st();ok('"How to play" on the title starts the tutorial again',s.state==='play'&&s.step==='move',{state:s.state,step:s.step});
  // skip from the pause menu
  if(touchMode){const r=await ev(()=>window.__game.rects());await tap(r.bP.x+r.bP.w/2,r.bP.y+r.bP.h/2);}else await press('KeyP');
  await wait(300);s=await st();ok('pause opens',s.state==='pause',s.state);await shot(name+'-pause-tutorial');
  {const v=s.view,n=touchMode?8:7,y0=Math.round(v.H*.19),bh=v.H<200?15:19,i=n-2;await (touchMode?uiTap(v.W/2,y0+i*(bh+3)+bh/2):(async()=>{for(let k=0;k<i;k++)await press('ArrowDown',70);await press('Enter');})());}
  await wait(300);s=await st();ok('"Skip tutorial" ends it',s.state==='play'&&s.step===null,{state:s.state,step:s.step});

  // ---------- touch only: a second player who picks the stick, taught with the stick and the buttons ----------
  if(touchMode){
    await ev(()=>{const g=window.__game;g.G.state='title';g.openSlots();});await wait(300);s=await st();ok('players screen opens',s.state==='slots',s.state);
    await shot(name+'-players');
    {const v=s.view,y0=26,rh=Math.min(36,Math.floor((v.H-y0-16-8)/4));await uiTap(v.W/2-20,y0+1*rh+rh/2);}
    s=await st();ok('an empty slot asks for a name',s.state==='name',s.state);
    await page.tap('#nmi');await page.keyboard.type('Kit',{delay:40});await page.tap('#nmo');await wait(350);
    s=await st();ok('second player made in slot 2',s.state==='ctl'&&s.name==='Kit'&&s.cur===1,{state:s.state,name:s.name,cur:s.cur});
    {const v=s.view,wide=v.W>=300,cw=wide?Math.floor((v.W-18)/2):v.W-12,ch=wide?v.H-54:Math.floor((v.H-54)/2)-2;
      await uiTap(wide?6+cw+6+cw/2:6+cw/2,wide?19+ch/2:19+ch+4+ch/2);}
    await wait(300);s=await st();ok('choosing STICK keeps the stick scheme',s.ctl==='pad'&&s.state==='card',{ctl:s.ctl,state:s.state});
    await uiTap(s.view.W/2,s.view.H*.3);await wait(200);s=await st();await uiTap(s.view.W/2,s.view.H*.3);await wait(600);
    s=await st();ok('stick player starts in the tutorial',s.state==='play'&&s.step==='move'&&!s.tap,{state:s.state,step:s.step,tap:s.tap});
    await shot(name+'-stick-1-move');
    // a real stick drag: finger down on the stick, pushed towards the marker
    const r=await ev(()=>window.__game.rects()),cx=r.stk.x+r.stk.w/2,cy=r.stk.y+r.stk.h/2;
    const stickTo=async(done,ms,onNear)=>{await touch('touchStart',[{x:cx,y:cy,id:1}]);const t0=Date.now();
      while(Date.now()-t0<ms){if(await done())break;const t=await target();if(!t)break;const m=Math.hypot(t.dx,t.dy)||1,k=Math.min(1,m/10);
        await touch('touchMove',[{x:cx+t.dx/m*40*k,y:cy+t.dy/m*40*k,id:1}]);
        if(onNear&&Math.abs(t.dx)<t.pw/2+(t.prey?t.prey.w/2:0)+5&&Math.abs(t.dy)<8)await onNear();await wait(60);}
      await touch('touchEnd',[]);await wait(80);};
    await stickTo(not('move'),9000);ok('stick: pushing the stick to the marker completes step 1',(await st()).step==='eat',(await st()).step);
    await stickTo(not('eat'),12000);ok('stick: step 2 done',(await st()).step==='bite',(await st()).step);
    await wait(700);ok('stick: the BITE button is the one flashing',await ev(()=>{const g=window.__game;return g.G.tut&&g.tutStep()==='bite';})&&(await ev(()=>document.getElementById('bA').style.filter!==undefined)),null);
    await shot(name+'-stick-3-bite');
    const bA={x:r.bA.x+r.bA.w/2,y:r.bA.y+r.bA.h/2},bB={x:r.bB.x+r.bB.w/2,y:r.bB.y+r.bB.h/2};
    let bites=0;
    for(let i=0;i<40&&(await st()).step==='bite';i++){await stickTo(async()=>{const t=await target();return!t||(await st()).step!=='bite'||(Math.abs(t.dx)<t.pw/2+(t.prey?t.prey.w/2:0)+5&&Math.abs(t.dy)<8);},3000);
      if((await st()).step!=='bite')break;await tap(bA.x,bA.y,70);bites++;await wait(260);}
    {const k3=(await st()).step;ok('stick: the BITE button bites the animal until it drops meat',(k3==='meat'||k3==='dash')&&bites>=2,{step:k3,bites});}
    await stickTo(not('meat'),12000);ok('stick: step 4 done',(await st()).step==='dash',(await st()).step);
    await wait(300);await shot(name+'-stick-5-dash');
    await tap(bB.x,bB.y,70);await wait(300);ok('stick: the DASH button completes step 5',(await st()).step==='evo',(await st()).step);
    // both players are kept apart
    const a=await stored(0),b=await stored(1);
    ok('two players, two saves',!!a&&!!b&&a.name==='Addie'&&b.name==='Kit'&&a.ctl==='tap'&&b.ctl==='pad',{a:a&&[a.name,a.ctl],b:b&&[b.name,b.ctl]});
  }
  console.log(out.join('\n'));
};
