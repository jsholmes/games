// Boss victories. Beating a boss is a big moment, so it gets one (John, Dec 2026: "the defeated thing went away fast").
//  1. The fall: time slows, the screen flashes, the boss shudders, rolls belly-up and sinks (or slumps, on land)
//     in a shower of sparks for about two seconds, then bursts into its feast.
//  2. The first time you beat each boss: a victory screen with gold rays, the boss drawn big, a trophy,
//     a line about what you beat and a fanfare. Beating it again later shows the fall and a banner only.
const VICTORY={
 anomalo:'You beat the biggest hunter of the Cambrian seas!',
 camero:'You beat the giant shelled hunter of the Ordovician!',
 ptery:'You beat a sea scorpion as long as a grown-up is tall!',
 dunk:'You beat the armoured giant of the Devonian seas!',
 hyneria:'You beat the great river hunter of the Devonian!',
 pulmono:'You beat a scorpion longer than your arm!',
 protero:'You beat the big lurking hunter of the coal swamps!',
 dimetro:'You beat the sail-back! It was no dinosaur: it is closer to people than to lizards. In the game its sail heats it up; real scientists still argue about what the sail was for.'};
const FALL_T=2.3,FEAST_AT=1.75,VIC_WAIT=1.2;
let TROPHY=null;
function trophySpr(){if(TROPHY)return TROPHY;const S=new Spr(26,28),gold=M('#f0c040');
  S.cols(5,20,x=>{const u=(x-12.5)/8;return[3,3+round(11*Math.sqrt(max(0,1-u*u)))];}).fill(gold);      // cup
  S.rect(4,2,18,2).fill(M('#ffe080'));                                                            // rim
  S.ell(3,8,3,4).fill(gold);S.ell(23,8,3,4).fill(gold);S.ell(3,8,1.2,2).cut();S.ell(23,8,1.2,2).cut(); // handles
  S.rect(11,15,4,5).fill(gold);S.rect(8,20,10,2).fill(gold);S.rect(6,22,14,4).fill(M('#a8743c'));  // stem and base
  S.px(9,6,'#fffbe0').px(9,7,'#fffbe0').px(10,5,'#fffbe0');                                       // shine
  return TROPHY=S.finish();}
// a little gold cup for the field guide, 7 by 8
function miniCup(x,y){ctx.fillStyle='#f0c040';ctx.fillRect(x,y,7,1);ctx.fillRect(x+1,y+1,5,3);ctx.fillRect(x+2,y+4,3,1);ctx.fillRect(x+3,y+5,1,1);ctx.fillRect(x+1,y+6,5,2);
  ctx.fillStyle='#fff6c0';ctx.fillRect(x+2,y+1,1,2);}
// called from killEnemy when the boss's health runs out
function bossFall(e,first){const sp=e.sp,P=G.P;
  G.fall={id:e.id,x:e.x,y:e.y,face:e.face,y0:e.y,t:0,first,ep:sp.ep,gnd:!!(sp.boss.gnd||sp.ai==='walk'),fed:false,spark:0,ring:0};
  G.slow=.9;G.flashT=.3;G.cam.shake=10;G.hitstop=.12;G.ban=null;G.hintCur=null;P.inv=max(P.inv,FALL_T+1);
  sfx('bossdown');music(null);}
function updateFall(dt){const f=G.fall;if(!f)return;f.t+=dt;const st=G.st;
  if(f.t>.35&&f.t<FEAST_AT){if(f.gnd)f.y=min(f.y+dt*5,f.y0+5);else if(isWater(st,f.x,f.y+10)&&!solidAt(st,f.x,f.y+12))f.y+=dt*16;}
  f.spark-=dt;if(f.t<FEAST_AT&&f.spark<=0){f.spark=.09;const s=sprOf(f.id)[0][0];
    for(let k=0;k<3;k++)part(f.x+rnd.r(-s.w*.45,s.w*.45),f.y+rnd.r(-s.h*.4,s.h*.4),rnd.r(-20,20),rnd.r(-40,-10),rnd.r(.4,.8),rnd()<.5?'#ffe070':'#ffffff',0);}
  if(!f.fed&&f.t>=FEAST_AT){f.fed=true;G.cam.shake=max(G.cam.shake,6);sfx('hit');burst(f.x,f.y,'#ffffff',16);burst(f.x,f.y,'#ffe070',14);burst(f.x,f.y,'#ffd0b0',10);
    const n=6;let left=f.ep;for(let i=0;i<n;i++){const v=i===n-1?left:max(1,round(f.ep/n));left-=v;dropMeat(f.x+rnd.r(-12,12),f.y+rnd.r(-3,3),v,2,false);}}
  if(f.t>=FALL_T){G.fall=null;const sp=SPECIES[f.id];
    if(f.first&&!G.bot){G.vic={id:f.id,t:0};G.state='victory';sfx('fanfare');}
    else{sfx('clear');banner(sp.n+' defeated','A feast drifts free',3);music(G.st.def.music);}}}
function drawFall(){const f=G.fall;if(!f)return;const cam=G.cam,s=sprOf(f.id)[0][0],x=round(f.x-cam.x),y=round(f.y-cam.y),t=f.t;
  // a shock ring spreading from the boss
  if(t<.7){const r=8+t*120;ctx.fillStyle='rgba(255,240,180,'+(.9-t*1.2).toFixed(2)+')';for(let k=0;k<48;k++){const a=k/48*TAU;ctx.fillRect(round(x+cos(a)*r),round(y+sin(a)*r*.6),2,2);}}
  const a=t<FEAST_AT-.25?1:max(0,1-(t-(FEAST_AT-.25))/.35);if(a<=0)return;
  const roll=f.gnd?0:clamp((t-.3)/.5,0,1),shk=t<1.3?round(sin(t*60)*2):0,white=t<.6?((G.tick>>2)&1)===1:t>FEAST_AT-.45||((G.tick>>3)&3)===0;
  ctx.fillStyle='rgba(255,224,120,'+(.28*a).toFixed(2)+')';ctx.beginPath();ctx.ellipse(x,y,s.w*.6+4,s.h*.8+4,0,0,TAU);ctx.fill();   // a gold glow
  ctx.save();ctx.globalAlpha=a;ctx.translate(x+shk,y);
  if(f.gnd)ctx.rotate(clamp((t-.3)/.6,0,1)*.18*f.face);else ctx.scale(1,1-2*roll);   // belly-up in water, a slump on land
  ctx.drawImage(white?whiteOf(s,f.face<0):(f.face<0?s.cf:s.c),-round(s.w/2),-round(s.h/2));ctx.restore();ctx.globalAlpha=1;}
function drawFlash(){if(G.flashT>0){ctx.fillStyle='rgba(255,250,230,'+min(.85,G.flashT*3).toFixed(2)+')';ctx.fillRect(0,0,W,H);}}
// ---- the victory screen ----
function closeVictory(){G.vic=null;G.state='play';music(G.st.def.music);banner('A feast drifts free','Eat it up!',2.5);drawPadButtons();}
function drawVictory(dt){uiBegin(dt);const v=G.vic,sp=SPECIES[v.id];v.t+=dt;const t=v.t;
  drawWorld();dim(min(.72,t*1.6));
  // stacked top to bottom: heading, the boss (as big as the room left allows), the words, the button
  const head='BOSS DEFEATED!',hs=txtW(head,3)<W-8?3:txtW(head,2)<W-8?2:1,hy=H<220?8:round(H*.06),ns=txtW(sp.n,2)<W-8?2:1,
    lines=wrapTxt(VICTORY[v.id]||'You beat it!',W-24),textH=ns*7+6+lines.length*9+3+11+9,textY=H-24-textH,
    top=hy+hs*7+(H<220?3:6),room=max(20,textY-6-top),s=sprOf(v.id)[0],fr=s[floor(t*4)%s.length],
    k=max(1,min(5,floor(min(W*.66/fr.w,room*.92/fr.h)))),pw=fr.w*k,ph=fr.h*k,cx=round(W/2),cy=round(top+room/2),small=H<200;
  // gold rays turning slowly behind the boss
  const R=max(W,H);ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.25);ctx.globalAlpha=min(.55,t*.8);ctx.fillStyle='#ffd860';
  for(let i=0;i<12;i++){const a0=i/12*TAU,a1=a0+TAU/24;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(cos(a0)*R,sin(a0)*R);ctx.lineTo(cos(a1)*R,sin(a1)*R);ctx.fill();}
  ctx.restore();ctx.globalAlpha=1;
  ctx.fillStyle='rgba(255,236,160,.35)';ctx.beginPath();ctx.ellipse(cx,cy,pw*.62+6,ph*.75+6,0,0,TAU);ctx.fill();
  // confetti
  for(let i=0;i<40;i++){const px=(i*73+sin(t*1.3+i)*14)%W,py=((i*41)+t*(22+i%5*6))%(H+10)-5;ctx.fillStyle=['#ffe070','#ff8a70','#90f090','#9fd8ff','#ffffff'][i%5];ctx.fillRect(round((px+W)%W),round(py),2,(i&1)+1);}
  // the boss, big, popping in
  const pop=t<.35?t/.35:1+.06*sin(min(1,(t-.35)*4)*PI),bw=round(pw*pop),bh=round(ph*pop),by=cy+round(sin(t*2)*2);
  ctx.drawImage(fr.c,round(cx-bw/2),round(by-bh/2),bw,bh);
  // the trophy beside the boss
  const tr=trophySpr(),tk=small?1:2,tx=round(min(W-tr.w*tk/2-6,cx+pw/2+tr.w*tk*.4)),ty=round(cy+ph/2-tr.h*tk*.2);
  if(t>.5){const b=t<.8?(t-.5)/.3:1;ctx.globalAlpha=b;ctx.drawImage(tr.c,round(tx-tr.w*tk/2),round(ty-tr.h*tk/2-(1-b)*20),tr.w*tk,tr.h*tk);ctx.globalAlpha=1;}
  // words
  txt(head,W/2,hy,((G.tick>>3)&1)?'#fff6b0':'#ffd040',1,'#402010',hs);
  let y=textY;if(t>.4)txt(sp.n,W/2,y,'#ffffff',1,'#201408',ns);y+=ns*7+6;
  if(t>.7){for(const l of lines){txt(l,W/2,y,'#bfe8ff',1,'#101420');y+=9;}
    y+=3;txt('Size: '+sp.size,W/2,y,'#a8b8d0',1);y+=11;
    txt('Trophy added to your field guide',W/2,y,'#ffe070',1,'#302000');}
  const ready=t>VIC_WAIT,bw2=min(120,W-40),go=button(W/2-bw2/2,H-20,bw2,16,ready?'HOORAY!':'...',ready,ready?'#2f8a5c':'#2a2e3c',!ready);
  if(ready&&(go||UI.ok||(UI.click&&!go)))closeVictory();}
