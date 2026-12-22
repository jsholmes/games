// The last of a line that history ends (playtest, 15 Dec 2026). An armoured fish in the Dying Seas used to fade at
// 1 HP for over a minute, die, lose points, and only then learn that its whole line had died out. Now, once it is
// badly hurt (or would die), it stops fighting, sinks for a few seconds while the screen says what is happening,
// and the die-out cards follow at once. No points are lost: nothing the player did could have saved it.
// Swimming well leads here too (playtest 3): just past the last bank (`survival.last`) the last swim starts by itself,
// so every player sees it and being bitten is not the only way to it.
const LAST_T=3.6;
function doomedHere(){const s=G.st&&G.st.def&&G.st.def.survival;return!!(s&&s.dieOut&&G.save&&dieOutOf(G.save.build))&&!G.tut;}
function lastFar(){const s=G.st.def.survival;return G.P.x>=(s.last||G.st.def.exit)*T;}
function lastSwimDue(){return doomedHere()&&(G.P.hp<=max(1,G.S.hp*.25)||lastFar());}
function startLastSwim(){if(G.lastSwim)return;const P=G.P;G.lastSwim={t:0,far:lastFar(),sy:P.y-G.cam.y};tapReset();P.inv=99;P.biteT=0;G.hintCur=null;G.ban=null;sfx('die');music(null);}
function updateLastSwim(dt){const L=G.lastSwim,P=G.P,st=G.st;L.t+=dt;P.vx*=.9;P.vy=0;
  if(isWater(st,P.x,P.y+4)&&!solidAt(st,P.x,P.y+P.h/2+2))P.y+=dt*9;P.anim=(P.anim||0)+dt*max(.3,1.5-L.t*.4);
  if((G.tick%9)===0)part(P.x+rnd.r(-3,3),P.y-2,rnd.r(-3,3),-16,1.2,'#d8f6ff',-6);
  dropPresses();for(let i=G.pops.length-1;i>=0;i--){const p=G.pops[i];p.t-=dt;p.y-=14*dt;if(p.t<=0)G.pops.splice(i,1);}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.t<=0)G.parts.splice(i,1);}
  if(L.t>=LAST_T){G.lastSwim=null;stageClear();}}
function drawLastSwim(){const L=G.lastSwim;if(!L)return;dim(min(.5,L.t*.2));const d=dieOutOf(G.save.build);if(!d||L.t<.5)return;
  // the words keep clear of the sinking fish: below it when it is high on the screen, above it when it is low
  let y=round(L.sy<H*.5?min(H-44,max(H*.6,L.sy+44)):H*.22);txt('THE SEAS ARE CHANGING',W/2,y,'#fff2c0',1,'#101420');y+=12;for(const l of wrapTxt((L.far?'You swam past the very last bank. But the water has no oxygen left, and no ':'The water is losing its oxygen. No ')+d.n.replace(/s$/,'')+' could survive this. It is not your fault.',W-40)){txt(l,W/2,y,'#d8e8ff',1,'#101420');y+=9;}}
