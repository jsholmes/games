// Spawning grounds: you lay your eggs there, and if you fall, a sibling hatches from them.
// Stop on an empty spawning ground for a moment (or bite there) and your animal lays a clutch of its own kind of egg.
// G.cp is the last spawning ground holding your eggs (-1: none yet, so you hatch back at the start of the stage),
// G.cpCol the column of that clutch. Run past one without laying and your last clutch stays where you come back.
// reach: how close (sideways) counts as on it; show: how far off the prompt and arrow appear
const LAY={reach:22,above:80,still:.55,show:110};
// 0 jelly eggs, 1 big yolky eggs, 2 shelled eggs, 3 a heap of tiny eggs (Huge clutches)
function eggKind(){const t=G.save.build.t;return G.S.landEgg?2:t.yolk?1:t.clutch?3:0;}
// the kind laid at a column: with no dry land anywhere near (a sea stage replayed), shelled eggs can't be laid,
// so an animal that has them lays big yolky eggs in the water instead
function eggKindAt(col){const k=eggKind();return k===2&&!dryCol(G.st,col)?1:k;}
function layReset(){G.cp=-1;G.cpCol=null;G.clutches={};G.layStill=0;G.layPass={};}
function dryCol(st,x){return x>0&&x<st.w-1&&[x-1,x,x+1].every(k=>st.floor[k]*T<st.wt[k]-4);}
// Where this body lays at spawning ground i. Jelly eggs dry out, so the grounds sit under water;
// shelled eggs would drown there, so they go on the nearest dry bank instead.
function laySpot(i){const st=G.st,c=st.def.cps[i];if(!G.S.landEgg||dryCol(st,c))return c;
  for(let d=1;d<16;d++)for(const s of[1,-1])if(dryCol(st,c+s*d))return c+s*d;return c;}
function layY(col){return G.st.floor[col]*T-5;}
// is the player close enough to lay at this column?
function layNear(col){const P=G.P,fy=G.st.floor[col]*T;return abs(P.x-(col*T))<LAY.reach&&P.y>fy-LAY.above&&P.y<fy+4;}
const LAY_TXT=[
  'Eggs laid! Jelly eggs dry out in the air, so they go in the water. If you fall, a sibling hatches from them.',
  'Eggs laid! A few big eggs packed with yolk: your young hatch strong. If you fall, a sibling hatches from them.',
  'Eggs laid on dry land! Each shell holds its own little pond, so these eggs need no water. If you fall, a sibling hatches from them.',
  'Eggs laid! Thousands of tiny eggs: most get eaten, but a few always make it. If you fall, a sibling hatches from them.'];
function layEggs(i,col){const P=G.P,k=eggKindAt(col),ex=col*T,ey=layY(col);
  G.cp=i;G.cpCol=col;G.clutches[i]={col,k,t0:G.time};G.layStill=0;
  const c=k===1?'#ffe070':k===2?'#f4f0e0':'#c8ecf4';
  for(let n=0;n<8;n++)part(P.x-P.face*P.w*.3,P.y+P.h*.25,(ex-P.x)*2+rnd.r(-20,20),(ey-P.y)*2+rnd.r(-10,10),.45,c,0);
  sfx('lay');pop(ex,ey-12,'Eggs laid!','#fff6c0');
  const sv=G.save;if(!G.bot&&!sv.hints['egg'+k]){sv.hints['egg'+k]=1;hintText(LAY_TXT[k],8);}
  nudgeCheckpoint();}
// the spawning ground you are heading for: the first one ahead of your last clutch, close by
function layNext(){const st=G.st,P=G.P;for(let i=G.cp+1;i<st.def.cps.length;i++){const col=laySpot(i);if(abs(P.x-col*T)<LAY.show)return{i,col};}return null;}
function updateEggs(dt){const P=G.P,st=G.st,sv=G.save;if(P.dead)return;
  const nx=layNext();
  if(nx&&layNear(nx.col)&&!G.hatch){const a=axis(),still=!a.x&&!a.y&&!(Lay.tap&&Input.tap.has)&&hypot(P.vx,P.vy)<30;
    G.layStill=still?G.layStill+dt:0;if(Input.held.bite||G.layStill>=LAY.still)layEggs(nx.i,nx.col);}
  else G.layStill=0;
  // ran past one without laying: say so gently, the first couple of times ever
  for(let i=G.cp+1;i<st.def.cps.length;i++){if(G.layPass[i])continue;const col=laySpot(i);
    if(P.x>(col+14)*T&&!layNext()){G.layPass[i]=1;const n=sv.hints.eggSkip|0;if(n<2&&!G.bot){sv.hints.eggSkip=n+1;
      hintText('You passed a spawning ground without laying eggs. If you fall, you hatch back '+(G.cp>=0?'at your last clutch.':'at the start.'),7);}}}}
function drawEggs(){const st=G.st,cam=G.cam,P=G.P;
  for(const i in G.clutches){const c=G.clutches[i],x=c.col*T-cam.x;if(x<-20||x>W+20)continue;
    ctx.globalAlpha=clamp((G.time-c.t0)/.4,0,1);blit(ITEM.eggs[c.k],x,layY(c.col)-cam.y);ctx.globalAlpha=1;}
  // empty spawning grounds ahead: a softly breathing ring on the ground, with sparkles rising from it
  for(let i=G.cp+1;i<st.def.cps.length;i++){const col=laySpot(i),x=round(col*T-cam.x),y=round(layY(col)-cam.y+3);if(x<-24||x>W+24)continue;
    const a=.75+.25*sin(G.time*2.6+i);ctx.globalAlpha=a;ctx.fillStyle='#ffe060';
    for(let k=0;k<36;k++){const t=k/36*TAU,px=round(x+cos(t)*13),py=round(y+sin(t)*4);if(((k+(G.tick>>3))%4)!==0)ctx.fillRect(px,py,2,1);}
    for(let j=0;j<4;j++){const u=(G.time*.7+j/4+i*.37)%1;ctx.globalAlpha=a*(1-u);ctx.fillRect(x+round(sin(G.time*2+j*2.1+i)*9),round(y-2-u*22),1,2);}
    ctx.globalAlpha=1;}
  // a bobbing arrow over the one you are heading for
  const nx=P&&!P.dead&&G.state==='play'&&layNext();
  if(nx&&!layNear(nx.col)){const x=round(nx.col*T-cam.x),y=round(layY(nx.col)-cam.y-16+sin(G.time*5)*2);ctx.fillStyle='#ffe060';
    for(let r=0;r<4;r++)ctx.fillRect(x-3+r,y+r,7-r*2,1);ctx.fillRect(x-1,y-4,3,4);}
}
// the prompt over the spawning ground you are near (drawn on top of the water)
function drawLayPrompt(){const st=G.st,cam=G.cam,P=G.P;
  const nx=P&&!P.dead&&G.state==='play'&&!bossFight()&&layNext();if(!nx)return;
  const fy=st.floor[nx.col]*T,near=layNear(nx.col),high=P.y<=fy-LAY.above;
  const s=high&&P.inWater?'Swim down to lay eggs':!near?'Go to the ring to lay eggs':Input.held.bite||G.layStill>0?'Laying...':'Stop here to lay eggs';
  // over the ring, or over your head once you are close to it (so it never covers you), kept clear of the key legend
  let x=nx.col*T-cam.x,y=layY(nx.col)-cam.y-26;if(abs(P.y-cam.y-y)<26||high){x=P.x-cam.x;y=P.y-cam.y-P.h/2-14;}
  const hw=txtW(s)/2+2;txt(s,clamp(x,hw,W-hw),clamp(y,12,H-34),'#fff6c0',1,'#101420');}
