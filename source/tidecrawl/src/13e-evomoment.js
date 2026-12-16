// The evolution moment (playtest, 15 Dec 2026). Buying a part used to swap your body in a flash while the menu was
// still open, as if one animal changed itself. Now, when you go back to swimming after evolving, your animal lays
// an egg, the screen says how long it took, and the new body hatches. It lasts about three seconds (less for a
// small part), the world waits for it, and a bite, dash or tap skips the rest once the egg is down.
const EVO_T=3,EVO_SHORT=1.8;
function startEvoMoment(names,big){const P=G.P;if(!names.length||G.lastSwim||P.dead)return;
  G.evoMo={t:0,end:big?EVO_T:EVO_SHORT,names:names.slice(0,3),more:max(0,names.length-3),x:P.x,y:P.y,k:eggKind()};
  P.morph=0;G.ban=null;G.pops.length=0;sfx('open');}
// presses made while the world waits must not fire afterwards (menus, pause, guide)
function dropPresses(){for(const k of['evo','pause','guide','why','bite','dash'])take(k);if(Input.tap)Input.tap.has=false;}
function updateEvoMoment(dt){const M=G.evoMo,P=G.P,hatchAt=M.end-.7;const was=M.t;M.t+=dt;P.vx*=.8;P.vy*=.8;
  const skip=M.t>.8&&M.t<hatchAt&&(take('bite')||take('dash')||(Lay.tap&&Input.tap&&Input.tap.has));
  dropPresses();if(skip)M.t=hatchAt;
  if(was<hatchAt&&M.t>=hatchAt){burst(M.x,M.y,M.k===1?'#ffd23a':'#fbf8ee',14);sfx('grade');P.morph=1;G.cam.shake=2;}
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.t<=0)G.parts.splice(i,1);}
  if(M.t>=M.end){G.evoMo=null;P.inv=max(P.inv,.6);}}
// true while the egg hides the player (the new body is drawn once it hatches)
function evoHides(){const M=G.evoMo;return!!(M&&M.t>.35&&M.t<M.end-.7);}
function drawEvoEgg(){const M=G.evoMo;if(!M||!evoHides())return;const cam=G.cam,eg=ITEM.eggs[M.k];
  const wob=M.t>M.end-1.3?((G.tick>>2)&1?1:-1):0;blit(eg,M.x-cam.x+wob,M.y-cam.y);}
function drawEvoMoment(){const M=G.evoMo;if(!M)return;const mid=M.t>.9&&M.t<M.end-.7;
  dim(mid?.6:min(.35,M.t*.5));drawEvoEgg();if(M.t<.9&&M.end>EVO_SHORT)return;
  const y0=round(H*.24),mini=W<240;
  if(M.t<M.end-.7){txt('Many generations later...',W/2,y0,'#fff2c0',1,'#101420');
    const what=M.names.join(', ')+(M.more?' and '+M.more+' more':'');
    let y=y0+12;for(const l of wrapTxt('Generation after generation, babies were born with: '+what+'.',W-(mini?16:40))){txt(l,W/2,y,'#d8e8ff',1,'#101420');y+=9;}
    if(M.t>.8&&((G.tick>>4)&1))txt(Input.mode==='touch'?'tap to skip':'Z: skip',W-6,H-10,'#90f090',2);}
  else txt('Your line has changed!',W/2,y0,'#c8ffd0',1,'#101420');}
