// Laying eggs at spawning grounds: stop there (or bite) to lay a clutch of your own kind of egg; a sibling
// hatches from your last clutch; running past one says so; shelled eggs go on dry land.
//   node test/shot.js <desk|phone|land> test/eggs.js
module.exports=async(page,{shot,name,size,errors})=>{
  const ok=(label,cond,extra)=>{const l=(cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):'');if(!cond)errors.push('check failed: '+label);console.log(l);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await wait(150);}else{await page.keyboard.press('ArrowUp');await wait(150);}
  const fresh=async(stage,buy)=>ev(([stage,buy])=>{const g=window.__game;g.newGame();g.G.save.tut=0;
    g.G.save.hints={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1};g.grant(9000);for(const id of buy)g.buy(id);
    g.start(g.STAGES.findIndex(s=>s.id===stage));g.god(true);g.G.hintCur=null;g.G.ban=null;},[stage,buy]);
  const st=()=>ev(()=>{const g=window.__game,G=g.G,P=G.P,c=G.clutches;return{cp:G.cp,col:G.cpCol,k:Object.values(c).map(x=>x.k),hint:G.hintCur&&G.hintCur.s,px:P.x,py:P.y,wet:P.inWater,cps:G.st.def.cps};});
  const FISH=['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3'];

  // ---- 1. stop on a spawning ground to lay ----
  await fresh('silurian',FISH);let s=await st();const c0=s.cps[0];
  await ev(c=>{const g=window.__game;g.tp(c-3);g.fast(2);},c0);await wait(200);await shot(name+'-eggs-prompt');
  await ev(c=>{const g=window.__game;g.tp(c);g.G.P.x-=19;g.fast(10);},c0);s=await st();
  ok('a moment on the spawning ground is not enough yet',s.cp===-1,s);
  await ev(()=>window.__game.fast(30));s=await st();
  ok('staying still there (even just touching the ring) lays a clutch of jelly eggs',s.cp===0&&s.col===c0&&s.k.join()==='0',s);
  ok('the first clutch explains what eggs are for',/jelly eggs/i.test(s.hint||'')&&/sibling hatches/i.test(s.hint||''),s.hint);
  await ev(()=>window.__game.fast(20));await wait(200);await shot(name+'-eggs-laid');
  // ---- 2. run past the next one ----
  await ev(c=>{const g=window.__game;g.G.hintCur=null;g.tp(c+16);g.fast(3);},s.cps[1]);s=await st();
  ok('running past a spawning ground keeps the old clutch',s.cp===0,s);
  ok('and says so gently',/passed a spawning ground/i.test(s.hint||''),s.hint);
  // ---- 3. a sibling hatches from the last clutch ----
  await ev(()=>{const g=window.__game;g.kill();});await wait(900);await shot(name+'-eggs-dead');
  const dead=await ev(()=>window.__game.G.state);
  await ev(()=>window.__game.respawn());await wait(300);
  s=await st();ok('after a fall you hatch back at your clutch',dead==='dead'&&Math.abs(s.px-c0*8)<12,{dead,px:s.px,want:c0*8});
  // ---- 4. biting there lays straight away; Huge clutches lay a heap of tiny eggs ----
  await fresh('silurian',FISH.concat(['clutch']));
  await ev(c=>{const g=window.__game;g.tp(c);g.G.P.vy=0;g.Input.held.bite=1;g.fast(2);g.Input.held.bite=0;},c0);s=await st();
  ok('biting on a spawning ground lays at once, tiny eggs for Huge clutches',s.cp===0&&s.k.join()==='3',s);
  // ---- 5. shelled eggs go on dry land, next to the pool ----
  await fresh('flats',['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','g6','yolk','g7','shell']);
  s=await st();const spot=await ev(()=>window.__game.laySpot(0));
  const dry=await ev(c=>{const st=window.__game.G.st;return st.floor[c]*8<st.wt[c];},spot);
  ok('shelled eggs have a spawning spot on the dry bank',spot!==s.cps[0]&&dry,{spot,cp:s.cps[0]});
  await ev(c=>{const g=window.__game;g.tp(c);g.fast(50);},spot);s=await st();
  ok('and are laid there',s.cp===0&&s.col===spot&&s.k.join()==='2',s);
  ok('with their own explanation',/dry land/i.test(s.hint||''),s.hint);
  await ev(()=>window.__game.fast(20));await wait(200);await shot(name+'-eggs-shell');
  await ev(()=>{const g=window.__game;g.kill();g.respawn();g.fast(5);});await wait(300);
  s=await st();ok('and you hatch on the bank, out of the water',Math.abs(s.px-spot*8)<12&&!s.wet,s);
  // ---- 6. a shelled-egg animal back in an open sea stage has no dry bank: big yolky eggs in the water, never "dry land" ----
  await fresh('silurian',['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','g6','yolk','g7','shell']);
  await ev(c=>{const g=window.__game;g.G.save.hints.egg1=0;g.tp(c);g.fast(50);},c0);s=await st();
  ok('with no dry land near, a shelled-egg animal lays yolky eggs in the water',s.cp===0&&s.k.join()==='1'&&!/dry land/i.test(s.hint||''),s);
};
