// Foreground plants belong to a place in the world, not to the screen: on every stage, swim (or climb) from the top of
// the level down to the floor. At the floor each foreground plant on screen stands just in front of the floor line;
// higher up they drop away below (or out of view) instead of riding along at the bottom of the screen.
//   node test/shot.js <desk|phone|land> test/layers.js
module.exports=async(page,{shot,name,size,errors})=>{
  const ok=(label,cond,extra)=>{console.log((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const ev=(fn,arg)=>page.evaluate(fn,arg);
  if(size.touch){await page.touchscreen.tap(size.w/2,8);await page.waitForTimeout(150);}else{await page.keyboard.press('ArrowUp');}
  const n=await ev(()=>{const g=window.__game;g.newGame();g.G.save.tut=0;g.G.save.hints={guide:1,move:1,blind:1,marks:1,eat:1,bite:1,evo:1,dash:1,goal:1,heal:1,land:1,dry:1};g.grant(20000);
    for(const id of['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7','yolk','waterproof','shell','g8'])g.buy(id);return g.STAGES.length;});
  for(let i=0;i<n;i++){
    const id=await ev(i=>{const g=window.__game;g.start(i);g.god(true);g.G.hintCur=null;g.G.ban=null;return g.STAGES[i].id;},i);
    const res={};
    for(const where of['floor','top']){
      res[where]=await ev(where=>{const g=window.__game,G=g.G,st=G.st,P=G.P,T=8;
        // a column in the middle of the level, on the deepest open floor near there (not on top of a tower)
        let c=Math.floor(st.w*.45);for(let k=Math.floor(st.w*.4);k<st.w*.55;k++)if(st.floor[k]>st.floor[c])c=k;const fy=st.floor[c]*T;
        const y=where==='top'?(st.def.sea!=null?st.def.sea*T+12:Math.max(20,fy-200)):fy-P.h/2-2;
        for(let k=0;k<150;k++){P.x=c*T;P.y=y;P.vx=0;P.vy=0;P.hp=P.maxHp||P.hp;g.fast(1);G.state='play';}
        return{camY:Math.round(G.cam.y),H:g.view().H,pf:Math.round(fy-G.cam.y),feet:g.fgFeet()};},where);
      await shot(name+'-layers-'+id+'-'+where);}
    const f=res.floor,t=res.top;
    if(!f.feet.length){console.log('---- '+id+': no short foreground plants here');continue;}
    ok(id+': at the floor, foreground plants stand just in front of their floor line',f.feet.every(p=>p.foot-p.floor>=4&&p.foot-p.floor<=13),{you:f.pf,feet:f.feet.map(p=>[p.floor,p.foot])});
    const up=f.camY-t.camY;
    // the camera only moved up, so the same plants are on screen: each one went down by as much as the camera went up
    const moved=t.feet.map(p=>{const q=f.feet.find(q=>q.x===p.x&&q.h===p.h);return q?p.foot-q.foot:null;}).filter(d=>d!==null);
    ok(id+': swimming up, the plants stay on the floor and drop away below you',up<20||(t.feet.every(p=>p.foot-p.floor>=4&&p.foot-p.floor<=13)&&moved.every(d=>Math.abs(d-up)<=1)),{up,moved});
  }
};
