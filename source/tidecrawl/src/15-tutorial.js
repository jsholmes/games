// Hands-on tutorial: the first minutes of a new player's game in the Cambrian shallows.
// Every step waits until the player has done the thing with their own hands, in whichever controls they are using.
// G.tut is null when no tutorial is running. A new player's save carries tut:1 until it is finished or skipped.
const TUT_STEPS=['move','eat','bite','meat','dash','evo','end'];
const TUT_TXT={
 move:{h:'SWIM',key:'Swim with the ARROW KEYS or W A S D. Go to the flashing marker.',
  touch:'Push the stick to swim. Go to the flashing marker.',tap:'Touch the water where you want to go. Swim to the flashing marker.'},
 eat:{h:'EAT',key:'Swim into the drifting scrap to eat it. Food gives you points and energy.'},
 bite:{h:'BITE',key:'An animal! Swim up to it and press Z or SPACE to bite. Keep biting until it drops meat.',
  touch:'An animal! Swim up to it and press the red BITE button. Keep biting until it drops meat.',
  tap:'An animal! Hold your finger on it. You swim over and keep biting until it drops meat.'},
 meat:{h:'EAT THE MEAT',key:'Swim into the meat. Meat is worth more points than scraps, and it heals you.'},
 dash:{h:'DASH',key:'Press X or SHIFT for a burst of speed. Use it to catch food and to get away.',
  touch:'Press the blue DASH button for a burst of speed. Use it to catch food and to get away.',
  tap:'Double-tap the water for a burst of speed that way. Use it to catch food and to get away.'},
 evo:{h:'EVOLVE',key:'You have points to spend! Press E, choose a body part you can afford, then press Z to grow it.',
  touch:'You have points to spend! Press the green EVOLVE button, choose a body part you can afford, then tap EVOLVE under it.'},
 end:{h:'WELL DONE',key:'That is all you need. Swim right to reach the next age. P pauses: the field guide and saving are there.',
  touch:'That is all you need. Swim right to reach the next age. The II button pauses: the field guide and saving are there.'}};
function tutIs(k){return!!G.tut&&TUT_STEPS[G.tut.i]===k;}
// Nothing hurts during the lesson itself. It is not a shield for the rest of the stage: it stops at the last card
// and beyond the first stretch of sea floor.
function tutSafe(){return!!G.tut&&TUT_STEPS[G.tut.i]!=='end'&&G.P.x<120*T;}
// A free spot in open water near the player, preferring the way they are facing.
function tutSpot(dx,dy){const P=G.P,st=G.st;
  for(const m of[P.face,-P.face,P.face*.6,-P.face*.6,P.face*1.5])for(const up of[0,-10,10,-20,20,-32]){const x=clamp(P.x+dx*m,16,st.pw-16),y=P.y+dy+up;
    if(isWater(st,x,y)&&!solidAt(st,x,y)&&!solidAt(st,x,y+6)&&!solidAt(st,x,y-6)&&!solidAt(st,x-6,y)&&!solidAt(st,x+6,y))return{x,y};}
  return{x:P.x,y:P.y};}
function tutStart(){G.tut={i:0,t:0,tx:0,ty:0,prey:null,good:0};G.P.face=1;const p=tutSpot(84,-4);G.tut.tx=p.x;G.tut.ty=p.y;}
// The meat often drops right into your mouth, so its step stays up long enough to read before the lesson goes on.
const MEAT_READ=4;
function tutEvent(k){if(!tutIs(k))return;if(k==='meat'&&G.tut.t<MEAT_READ){G.tut.ate=1;return;}tutNext();}
function tutNext(){const tu=G.tut,P=G.P,sv=G.save;tu.i++;tu.t=0;tu.ate=0;tu.good=1.2;sfx('cp');pop(P.x,P.y-14,'Good!','#90f090');
  if(TUT_STEPS[tu.i]==='evo'){
    // the first purchase must be within reach, once per player
    if(!sv.tutBonus){sv.tutBonus=1;const need=max(0,15-sv.ep);if(need){sv.ep+=need;sv.total+=need;pop(P.x,P.y-26,'+'+need+' points to get you started','#ffe070');}}
    G.seenOk={};G.canEvo=anyAffordable();}}
function tutUpdate(dt){const tu=G.tut,P=G.P,S=G.S,st=G.st,k=TUT_STEPS[tu.i];tu.t+=dt;if(tu.good>0)tu.good-=dt;
  P.en=max(P.en,S.emax*.5);   // nobody starves during the lesson
  if(k==='move'){if(hypot(P.x-tu.tx,P.y-tu.ty)<16)tutNext();}
  else if(k==='eat'){let near=null,bd=1e9;for(const s of G.scraps){const d=hypot(s.x-P.x,s.y-P.y);if(d<bd){bd=d;near=s;}}
    if(!near){near={x:0,y:0,ph:0,k:0};G.scraps.push(near);bd=1e9;}
    if(bd>80){const p=tutSpot(46,-2);near.x=p.x;near.y=p.y;}
    tu.tx=near.x;tu.ty=near.y;}
  else if(k==='bite'){let e=tu.prey;
    if(!e||e.dead||hypot(e.x-P.x,e.y-P.y)>170){   // a slow, harmless animal on the sea floor just ahead
      if(e&&!e.dead)e.dead=true;
      const sp=SPECIES.halluci;let c=clamp(round((P.x+P.face*60)/T),3,st.w-4);if(st.floor[c]*T<st.wt[c]+12)c=clamp(round((P.x-P.face*60)/T),3,st.w-4);
      e=tu.prey=spawnEnemy('halluci',c*T+4,st.floor[c]*T-sp.h/2,null);}
    tu.tx=e.x;tu.ty=e.y;}
  else if(k==='meat'&&tu.ate){if(tu.t>=MEAT_READ)tutNext();}
  else if(k==='meat'){let near=null,bd=1e9;for(const m of G.meats){const d=hypot(m.x-P.x,m.y-P.y);if(d<bd){bd=d;near=m;}}
    if(!near||bd>150){const p=tutSpot(34,-4);G.meats.push(near={x:p.x,y:p.y,vx:0,vy:0,ep:3,size:0,t:26,roast:false,bob:0});}
    near.t=max(near.t,8);tu.tx=near.x;tu.ty=near.y;}
  else if(k==='end'){if(tu.t>11)tutDone();}}
function tutDone(skipped){const sv=G.save;G.tut=null;sv.tut=0;sv.hints.tutDone=1;for(const k of['move','eat','bite','dash','evo'])sv.hints[k]=1;saveGame(true);
  if(skipped)hintText('Tutorial skipped. "How to play" on the title screen brings it back.',6);}
// Which on-screen button the current step is asking for (stick scheme and the EVOLVE button).
function tutBtn(){if(!G.tut||G.state!=='play')return'';const k=TUT_STEPS[G.tut.i];return k==='evo'?'bE':Lay.tap?'':k==='bite'?'bA':k==='dash'?'bB':'';}
// A marker drawn over everything, so it shows even in the dark before you have eyes.
function tutMark(wx,wy,box,minY){const cam=G.cam,sx=round(wx-cam.x),sy=round(wy-cam.y),b=(G.tick>>3)&1,col=b?'#ffffff':'#ffd040';
  if(sx<6||sx>W-6||sy<minY||sy>H-6){txt(sx<6?IC.l:sx>W-6?IC.r:sy<minY?IC.u:IC.d,clamp(sx-2,3,W-9),clamp(sy,minY,H-12),col,0,'#402800');return;}
  const r=box+b;ctx.fillStyle='#402800';
  for(const ax of[-1,1])for(const ay of[-1,1]){const cx=sx+ax*r,cy=sy+ay*r;ctx.fillRect((ax>0?cx-2:cx)-1,cy-1,5,3);ctx.fillRect(cx-1,(ay>0?cy-2:cy)-1,3,5);}
  ctx.fillStyle=col;
  for(const ax of[-1,1])for(const ay of[-1,1]){const cx=sx+ax*r,cy=sy+ay*r;ctx.fillRect(ax>0?cx-2:cx,cy,3,1);ctx.fillRect(cx,ay>0?cy-2:cy,1,3);}
  if(sy-r-11>=minY)txt(IC.d,sx-2,sy-r-10+b,'#ffd040',0,'#402800');}
// (hidden during the evolution moment, whose words go in the same place)
function drawTut(){const tu=G.tut;if(!tu||G.state!=='play'||G.evoMo)return;const k=TUT_STEPS[tu.i],tx=TUT_TXT[k],n=TUT_STEPS.length-1;
  const s=tu.ate?'You ate it! Meat is worth more points than scraps, and it heals you.':(Lay.tap&&tx.tap)||(Input.mode==='touch'&&tx.touch)||tx.key,L=wrapTxt(s,W-20);
  // below the health bars, and below the on-screen buttons where they overlap the top of the picture
  const y0=max(30,Lay.touch&&Lay.hudR?ceil(54/Lay.px)+2:0),h=L.length*9+17;
  ctx.fillStyle='rgba(8,12,28,.86)';ctx.fillRect(3,y0,W-6,h);ctx.fillStyle=tu.good>0?'#90f090':'#fff6b0';ctx.fillRect(3,y0,W-6,1);ctx.fillRect(3,y0+h-1,W-6,1);
  txt(k==='end'?tx.h:'HOW TO PLAY '+(tu.i+1)+' OF '+n+': '+tx.h,W/2,y0+4,tu.good>0?'#90f090':'#ffd860',1,'#402800');
  L.forEach((l,i)=>txt(l,W/2,y0+14+i*9,'#ffffff',1));
  const minY=y0+h+5;
  if(k==='move')tutMark(tu.tx,tu.ty,8,minY);else if(k==='eat'||(k==='meat'&&!tu.ate))tutMark(tu.tx,tu.ty,6,minY);
  else if(k==='bite'&&tu.prey&&!tu.prey.dead)tutMark(tu.prey.x,tu.prey.y,ceil(max(tu.prey.w,tu.prey.h)/2)+3,minY);}
