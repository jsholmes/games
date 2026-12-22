// The placoderm side branch: Armoured fish, then Giant armoured fish. Their line dies out at the end of The Dying Seas:
// you are told plainly, choose one of three surviving cousins, and every point you spent comes back.
// node test/shot.js desk test/placo.js   and   node test/shot.js phone test/placo.js
module.exports=async(page,{shot,name,size,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  if(size.touch){await page.touchscreen.tap(size.w/2,10);await wait(200);}
  // 1. growing the branch
  let r=await ev(()=>{const g=window.__game,G=g.G;g.newGame();G.save.tut=0;g.grant(3000);
    const log=[];for(const id of['tailfold','eyes','g1','gills','g2','shield','g9'])log.push(id+':'+g.buy(id));
    const b=G.save.build,st=id=>g.optState(b,g.optOf(id),G.save.ep);
    return{log,g:b.g,forms:g.childrenOf(2).map(x=>x.id),armor:G.S.armor,pouch:st('pouch'),why:g.lateWhy(b,g.optOf('pouch')),g3:st('g3'),fishapod:g.reachable(b,5),
      jaw:st('jawmus'),g10:st('g10')};});
  ok('Jawed fish can become Bony fish or Armoured fish',r.forms.includes('g3')&&r.forms.includes('g9'),r.forms);
  ok('buying the Armoured fish form works',r.g===9&&r.log.every(x=>x.endsWith(':ok')),r.log);
  ok('an Armoured fish starts with built-in armour',r.armor>=.12,r.armor);
  ok('the air pouch is not possible, and says why',r.pouch==='late'&&/bony fishes/.test(r.why),r);
  ok('Bony fish and Fishapod are off this branch',r.g3==='late'&&!r.fishapod,r);
  ok('Giant armoured fish needs Strong jaw muscles first',r.g10==='lock'&&r.jaw==='ok',r);
  r=await ev(()=>{const g=window.__game,G=g.G;g.buy('camo');const sw=g.optState(G.save.build,g.optOf('g10'),9999);return{camo:G.S.camo};});
  ok('an Armoured fish can still use camouflage',r.camo>0,r);
  r=await ev(()=>{const g=window.__game,G=g.G;const a=g.buy('jawmus'),b=g.buy('g10');return{a,b,g:G.save.build.g,hp:G.S.hp,armor:G.S.armor};});
  ok('Giant armoured fish can be bought',r.a==='ok'&&r.b==='ok'&&r.g===10&&r.armor>=.2,r);
  r=await ev(()=>{const g=window.__game,G=g.G;return{camo:G.S.camo,has:!!G.save.build.t.camo};});
  ok('the giant is too big to hide: camouflage is given up',!r.camo&&!r.has,r);
  await ev(()=>{const g=window.__game;g.unlock(4);g.map(3);g.evo(0,4);});await wait(500);await shot(name+'-placo-evolve');
  await ev(()=>{const g=window.__game;g.map(9);});await page.keyboard.press('Backspace');await wait(200);
  // 2. the estuary exit explains that this line stays in the water
  r=await ev(()=>{const g=window.__game,G=g.G;g.start(4);g.god(true);G.P.x=(G.st.def.exit-20)*8;G.P.y=G.st.wt[G.st.def.exit-20]+30;G.gateT=0;g.fast(3);return{hint:G.hintTxt||(G.hint&&G.hint.t)||'',state:G.state};});
  const hint=await ev(()=>JSON.stringify(window.__game.G).match(/never grew legs[^"]*/)?.[0]||'');
  ok('at the river mouth exit, the game says this lineage stays in the water',/never grew legs/.test(hint),hint);
  await wait(300);await shot(name+'-placo-gate');
  // 3. clearing The Dying Seas as a placoderm: the die-out
  r=await ev(()=>{const g=window.__game,G=g.G;g.god(false);G.save.ep=40;g.start(9);G.P.x=(G.st.def.exit+1)*8;g.fast(5);const swim=!!G.lastSwim;for(let k=0;k<600&&G.state==='play';k++)g.fast(1);return{state:G.state,swim,deaths:G.save.deaths,spent:g.spentOn(G.save.build)};});
  const spent=r.spent;ok('reaching the far side shows the last swim, then clears the stage',r.swim&&r.state==='clear'&&r.deaths===0,r);
  await wait(1700);
  const tap=async()=>{if(size.touch){await page.touchscreen.tap(size.w/2,size.h>size.w?size.h*.25:size.h/2);}else await page.keyboard.press('z');await wait(400);};
  await tap();r=await ev(()=>window.__game.card());
  ok('the first card says plainly that your line died out',r&&r.title==='YOUR LINE DIED OUT',r);
  await wait(2500);await shot(name+'-placo-diedout');
  // closing the page on these cards: the save remembers, and the map shows them again
  r=await ev(()=>{const g=window.__game,G=g.G,pend=JSON.parse(JSON.stringify(G.save.dieOut||null));G.dieOut=null;g.map(4);return pend;});
  ok('the save remembers a die-out still to choose',r&&r.form===9&&r.stage===9,r);
  await wait(300);r=await ev(()=>window.__game.card());
  ok('the map shows the die-out cards again',r&&r.title==='YOUR LINE DIED OUT',r);
  await wait(2500);
  for(let k=0;k<6&&(await ev(()=>{const c=window.__game.card();return c&&c.title}))==="YOUR LINE DIED OUT";k++)await tap();r=await ev(()=>window.__game.card());
  ok('then a choice of three cousins, none picked yet',r&&r.title==='CHOOSE A COUSIN'&&r.n===3&&r.sel===-1,r);
  // mashing must not pick a cousin
  for(let k=0;k<8;k++)await tap();await wait(1600);for(let k=0;k<4;k++)await tap();
  r=await ev(()=>window.__game.card());ok('mashing does not choose a cousin',r&&r.title==='CHOOSE A COUSIN',r);
  await wait(800);await shot(name+'-placo-cousins');
  if(size.touch){const p=await ev(()=>{const g=window.__game,L=g.Lay,v=g.view(),cw=Math.floor((v.W-8)/3);return{x:L.cx+(4+2*cw+cw/2)/v.W*L.cw,y:L.cy+(v.H*.56*.5)/v.H*L.ch};});
    await page.touchscreen.tap(p.x,p.y);await wait(300);}
  else{for(let k=0;k<3;k++){await page.keyboard.down('ArrowRight');await wait(120);await page.keyboard.up('ArrowRight');await wait(150);}}
  r=await ev(()=>window.__game.card());ok('moving right selects the lobe-finned fish',r&&r.sel===2,r);await wait(1000);
  await shot(name+'-placo-cousin-pick');
  if(size.touch){const p=await ev(()=>{const g=window.__game,L=g.Lay,v=g.view();return{x:L.cx+(v.W/2)/v.W*L.cw,y:L.cy+(v.H-12)/v.H*L.ch};});await page.touchscreen.tap(p.x,p.y);}
  else await page.keyboard.press('z');
  await wait(400);
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;return{card:g.card(),g:b.g,t:Object.keys(b.t),ep:G.save.ep,gone:G.save.gone,spent:g.spentOn(b),
    placo:g.reachable(b,9),fish:g.reachable(b,5)};});
  ok('you become a lobe-finned fish with as much of its body as your points cover: an air pouch, lungs still to grow',r.g===4&&r.t.includes('pouch')&&!r.t.includes('lungs')&&r.spent<=spent,r);
  ok('points spent come back, less the cousin body (free respec)',r.ep===40+Math.max(0,spent-r.spent),{ep:r.ep,before:spent,now:r.spent});
  ok('the placoderm line is marked as gone and cannot be chosen again',r.gone&&r.gone[9]&&!r.placo,r);
  ok('nothing is left pending',!(await ev(()=>window.__game.G.save.dieOut)));
  ok('the new lineage can reach the Fishapod',r.fish,r);
  ok('a FRESH START card follows',r.card&&r.card.title==='A FRESH START',r.card);
  await wait(2500);await shot(name+'-placo-fresh');
  for(let k=0;k<10;k++){if(await ev(()=>window.__game.G.state)!=='card')break;await tap();}
  r=await ev(()=>{const G=window.__game.G;return{st:G.state,stage:G.save.stage};});
  ok('then back to the map at the river mouth',r.st==='map'&&r.stage===4,r);
  // cousins are built from the points spent, so a bigger one is not a free gift (issue #153)
  r=await ev(()=>{const g=window.__game,cs=g.DIEOUT[0].cousins,at=n=>cs.map(c=>{const o=g.cousinFor(c,n);return{body:o.body,back:o.back,t:o.kept.join('+'),off:o.off.join('+')};});return{small:at(575),mid:at(910),big:at(1200)};});
  ok('with few points a cousin leaves its extra parts to grow later',r.small[1].off==='pouch'&&r.small[1].body===505&&r.small[1].back===70&&r.small[2].off==='pouch+lungs'&&r.small[0].off==='',r.small);
  ok('with more points it keeps what they cover',r.mid[2].t==='pouch'&&r.mid[2].off==='lungs'&&r.mid[2].back===5,r.mid);
  ok('with plenty of points the body is whole and the rest comes back',r.big[2].t==='pouch+lungs'&&r.big[2].back===155,r.big);
  // 4. a fresh jawless start: the Armoured fish form stays gone
  r=await ev(()=>{const g=window.__game,G=g.G,b=G.save.build;b.g=2;b.t={tailfold:1,eyes:1,gills:1,shield:1};return{s:g.optState(b,g.optOf('g9'),999),why:g.lateWhy(b,g.optOf('g9'))};});
  ok('a died-out form says so',r.s==='late'&&/died out/.test(r.why),r);
  console.log(out.join('\n'));
};
