// Geometry check: every body size can swim under the bridges and climb out again, and can mount the bridge from the water.
module.exports=async(page)=>{
  for(const [stage,cols] of [[6,[302,330,366]],[7,[314,332,360,378]]]) for(const size of ['S','M','L']){
    const r=await page.evaluate(([stage,cols,size])=>{const g=window.__game,G=g.G;g.scale(0);g.newGame();g.grant(99999);g.unlock(9);
      for(const id of['tailfold','eyes','g1','gills','g2','teeth','g3','pouch','g4','lungs','g5','thickskin','g6','g7','yolk','waterproof','shell','g8'])g.buy(id);
      if(size!=='S')g.buy('sizeM');if(size==='L')g.buy('sizeL');
      g.start(stage);g.god(true);G.ents.length=0;G.boss=null;const st=G.st,P=G.P,out=[];
      const held=window.__held;
      for(const c of cols){ // drop into the water at column c, deep, then swim right holding right+up and see whether we get out
        P.x=c*8;P.y=st.floor[c]*8-P.h/2-2;P.vx=P.vy=0;let ok=false;const p=st.pools.find(q=>c>=q.c0&&c<=q.c1),goal=(p.c1+3)*8;
        for(let i=0;i<60*40;i++){held({right:1,up:P.inWater?1:0});g.fast(1);if(P.x>goal){ok=true;break;}}
        out.push(c+':'+(ok?'out':'STUCK@'+Math.round(P.x/8)));}
      // mount the first bridge from the left end water surface
      const p=st.pools[st.pools.length-2];P.x=(p.c0+4)*8;P.y=p.level+4;P.vx=P.vy=0;let on=false;const rim=Math.round((p.level-2)/8);
      for(let i=0;i<60*20;i++){held({right:1,up:P.inWater?1:0});g.fast(1);if(!P.inWater&&P.onGround&&P.y<rim*8&&st.solid[rim*st.w+Math.floor(P.x/8)]===3){on=true;break;}}
      out.push('mount:'+(on?'ok':'FAIL@'+Math.round(P.x/8)));held({});return out.join(' ');},[stage,cols,size]);
    console.log('stage',stage+1,'size',size,r);}
};
