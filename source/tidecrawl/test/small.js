// Small screens and leftover screen fixes (issues #157, #160, #161, #162).
// node test/shot.js mini test/small.js   (also phone, ipadl and desk)
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const shown=id=>ev(id=>getComputedStyle(document.getElementById(id)).display!=='none'&&document.getElementById(id).getBoundingClientRect().width>0,id);
  if(size.touch){await page.touchscreen.tap(size.w/2,10);await wait(700);}
  const split=await ev(()=>window.__game.view().split);
  // EVOLVE does nothing on the title screen, so it is not there
  if(size.touch)ok('no EVOLVE button on the title screen',!(await shown('bE')));
  // the evolve menu: tab labels have room, and no name is cut short on any tab
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.grant(3000);for(const id of['tailfold','eyes','g1','gills','g2'])g.buy(id);g.map(0);});await wait(700);
  if(split)ok('EVOLVE is there on the map',await shown('bE'));
  const cut=[];let tabs=null;
  for(let t=0;t<10;t++){await ev(t=>window.__game.evo(t,0),t);await wait(70);
    const r=await ev(()=>{const g=window.__game;return{w:g.EV.tabW,txt:Math.max(...g.REGIONS.map(r=>g.txtW(r.n))),cut:g.EV.names.filter(n=>/\.$/.test(n))};});tabs=r;cut.push(...r.cut);}
  ok('tab labels do not touch',tabs.w-tabs.txt>=6,tabs);
  ok('no name in any list is cut short',cut.length===0,cut);
  // every tab can be reached by touch, the second row too
  if(size.touch){const miss=[];for(let t=0;t<10;t++){
      const p=await ev(t=>{const g=window.__game,L=g.Lay,v=g.view(),tw=g.EV.tabW,per=Math.min(10,Math.floor((v.W-4)/tw)),x0=Math.round((v.W-tw*per)/2);
        return{x:L.cx+(x0+(t%per+.5)*tw)/v.W*L.cw,y:L.cy+(15+Math.floor(t/per)*14+6)/v.H*L.ch};},t);
      await page.touchscreen.tap(p.x,p.y);await wait(120);const at=await ev(()=>window.__game.EV.tab);if(at!==t)miss.push([t,at]);}
    ok('every tab opens when tapped',miss.length===0,miss);}
  await ev(()=>window.__game.evo(0,7));await wait(150);await shot(name+'-small-evolve');
  // the cousin cards hold their longest words
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.grant(3000);g.unlock(9);for(const id of['tailfold','eyes','g1','gills','g2','shield','g9'])g.buy(id);G.save.dieOut={form:9,stage:9};g.map(4);});await wait(300);
  for(let k=0;k<20;k++){if(await ev(()=>{const c=window.__game.card();return c&&c.n>0;}))break;await ev(()=>{window.__game.Input.press.ok=1;});await wait(120);}
  await wait(200);ok('the words fit on the cousin cards',await ev(()=>window.__game.cardObj().fits===true));await shot(name+'-small-cousins');
  // turning the screen while reading keeps your place
  await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.whyCard(3,()=>{g.G.state='map';});g.cardObj().onePer=false;});await wait(200);
  const at=()=>ev(()=>{const c=window.__game.cardObj();return{pi:c.pi,n:c.pages.length,from:c.pageQ[c.pi],to:c.pageQ[c.pi]+c.pages[c.pi].length,pt:c.pt,done:c.doneAt!==undefined,w:c.pagesW};});
  for(let k=0;k<12;k++){if((await at()).pi>=1)break;await ev(()=>{window.__game.Input.press.ok=1;});await wait(120);}
  await ev(()=>{window.__game.cardObj().tt=999;});await wait(700);const a=await at();
  ok('on page two of a card',a.pi>=1&&a.done,a);
  await page.setViewportSize(size.w>size.h?{width:Math.round(size.h*.6),height:size.h}:{width:size.h,height:size.w});await wait(300);const b=await at();
  ok('after turning, the line you were on is still showing',b.w!==a.w&&b.from<=a.from&&b.to>a.from,{a,b});
  ok('and the reading wait does not start again',b.pt>a.pt,{a:a.pt,b:b.pt});
  await page.setViewportSize({width:size.w,height:size.h});await wait(300);const c=await at();
  ok('turning back shows the same page as before',c.pi===a.pi,{a,c});
  // the tutorial's meat step can be read even when the meat lands in your mouth
  await ev(()=>{const g=window.__game,G=g.G;g.newGame();g.tutOn();G.tut.i=3;G.tut.t=0;G.meats.push({x:G.P.x,y:G.P.y,vx:0,vy:0,ep:3,size:0,t:26,roast:false,bob:0});g.fast(30);});
  let s=await ev(()=>({step:window.__game.tutStep(),ate:window.__game.G.tut.ate}));ok('meat eaten at once: the step stays up to be read',s.step==='meat'&&s.ate===1,s);
  await wait(100);await shot(name+'-small-meat');
  await ev(()=>window.__game.fast(260));s=await ev(()=>window.__game.tutStep());ok('then the lesson goes on by itself',s==='dash',s);
  console.log(out.join('\n'));
};
