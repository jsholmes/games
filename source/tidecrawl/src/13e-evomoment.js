// The evolution moment (playtest, 15 Dec 2026). Buying a part used to swap your body in a flash while the menu was
// still open, as if one animal changed itself. Now, when you go back to swimming after evolving, your animal lays
// eggs, the screen says how long it took, and the new body hatches. It lasts about three seconds, the world waits
// for it, and a bite or dash press skips the rest once the egg is down.
const EVO_T=3;
function startEvoMoment(names){const P=G.P;if(!names.length||G.lastSwim||P.dead)return;
  G.evoMo={t:0,names:names.slice(0,3),more:max(0,names.length-3),x:P.x,y:P.y,k:eggKind()};P.inv=max(P.inv,EVO_T+.5);P.morph=0;sfx('open');}
function updateEvoMoment(dt){const M=G.evoMo,P=G.P;const was=M.t;M.t+=dt;P.vx*=.8;P.vy*=.8;
  if(M.t>.8&&(take('bite')||take('dash')))M.t=max(M.t,EVO_T-.5);
  if(was<EVO_T-.7&&M.t>=EVO_T-.7){burst(M.x,M.y,M.k===1?'#ffd23a':'#fbf8ee',14);sfx('grade');P.morph=1;G.cam.shake=2;}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.t<=0)G.parts.splice(i,1);}
  if(M.t>=EVO_T){G.evoMo=null;P.inv=max(P.inv,.6);}}
// true while the egg hides the player (the new body is drawn once it hatches)
function evoHides(){const M=G.evoMo;return!!(M&&M.t>.35&&M.t<EVO_T-.7);}
function drawEvoEgg(){const M=G.evoMo;if(!M||M.t<.35||M.t>=EVO_T-.7)return;const cam=G.cam,eg=ITEM.eggs[M.k];
  const wob=M.t>EVO_T-1.3?((G.tick>>2)&1?1:-1):0;blit(eg,M.x-cam.x+wob,M.y-cam.y);}
function drawEvoMoment(){const M=G.evoMo;if(!M)return;const mid=M.t>.9&&M.t<EVO_T-.7;
  dim(mid?.82:min(.35,M.t*.5));if(M.t<.9)return;
  const y0=round(H*.24),mini=W<240;
  if(mid){txt('Many generations later...',W/2,y0,'#fff2c0',1,'#101420');
    const what=M.names.join(', ')+(M.more?' and '+M.more+' more':'');
    let y=y0+12;for(const l of wrapTxt('Each new egg grew a little more like this: '+what+'.',W-(mini?16:40))){txt(l,W/2,y,'#d8e8ff',1,'#101420');y+=9;}}
  else txt('Your line has changed!',W/2,y0,'#c8ffd0',1,'#101420');}
