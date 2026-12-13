// Autopilot used only by the test hook (window.__game.bot / run). It plays with the same
// inputs a person has: it steers, bites, eats, buys evolutions and crosses every stage.
const BOT_ORDER=['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7','yolk','waterproof','shell','g8','limbs','backbone','sizeL','toothkinds','g11'];
const BOT_GOAL=[1,2,3,4,5,6,7,8,8,4,2,9];   // by stage index; 9 = The Dying Seas, 10 = The Great Freeze, 11 = Red Beds
function botBuy(){const sv=G.save,b=sv.build;for(const id of BOT_ORDER){const o=optOf(id),s=optState(b,o,sv.ep);
  if(s==='ok'){doBuy(o);return;}if(s==='poor')return;}}
function botStep(){const P=G.P,S=G.S,st=G.st,B=G.botS,h=Input.held,def=st.def,si=G.stageIdx;
  h.left=h.right=h.up=h.down=0;h.bite=0;if(P.dead)return;
  if((G.tick%20)===0)botBuy();
  const ready=GRADES[G.save.build.g].lvl>=BOT_GOAL[si]&&(def.gate!=='land'||!gateNeeds().length);
  let limit=def.exit*T+40;if(!ready)limit=si===4?(def.exit-80)*T:(def.boss&&!G.bossDown?def.boss.a0*T-70:(def.exit-30)*T);
  if(B.dir===undefined)B.dir=1;
  if(!ready){if(P.x>limit-10)B.dir=-1;else if(P.x<max(70,limit-1500))B.dir=1;}else B.dir=1;
  const wet=P.inWater;let tx=P.x+B.dir*80,ty=null,target=null;
  // threats and retreat
  let danger=null,dd=1e9;for(const e of G.ents){if(e.dead||e.hidden||!e.sp.dmg)continue;const d=hypot(e.x-P.x,e.y-P.y);if(d<dd&&d<110){dd=d;danger=e;}}
  if(P.hp<S.hp*.33)B.rest=1;else if(P.hp>S.hp*.75)B.rest=0;
  // food
  let best=1e9;for(const m of G.meats){if(m._ban>G.tick)continue;const d=hypot(m.x-P.x,m.y-P.y);if(d<best&&d<170&&(S.lung>=1||!G.inDead(m.x,m.y))&&los(st,P.x,P.y,m.x,m.y-2)){best=d;target=m;}}
  let prey=null;
  if(!target&&!B.rest){best=1e9;for(const e of G.ents){if(e.dead||e.hidden||e.sp.trample||e._ban>G.tick)continue;if(e.sp.boss&&(!ready||P.hp<S.hp*.5))continue;if(e.sp.ai==='fly'&&abs(e.y-P.y)>26)continue;
      if(e.sp.ai==='drift')continue;if(e.sp.mood==='shy'&&e.sp.spd*1.5>(wet?S.swim:S.walk)&&hypot(e.x-P.x,e.y-P.y)>34)continue;const dx=e.x-P.x,dy=e.y-P.y,d=hypot(dx,dy*1.5);if(abs(dx)>150||abs(dy)>80)continue;if(!ready&&e.x>limit+30)continue;
      const ew=isWater(st,e.x,e.y);if(!wet&&ew&&si<5)continue;if(wet&&!ew&&!S.land)continue;
      if((e.sp.dmg||0)*4>P.hp&&!e.sp.boss)continue;if(d<best&&los(st,P.x,P.y,e.x,e.y-e.h/2+1)){best=d;prey=e;}}}
  if(!target&&(B.rest||!prey||P.en<S.emax*.3)){let bs=null,bd=140;for(const sc of G.scraps){if(sc._ban>G.tick)continue;const d=hypot(sc.x-P.x,sc.y-P.y);if(d<bd&&(ready||sc.x<limit)&&los(st,P.x,P.y,sc.x,sc.y)){bd=d;bs=sc;}}if(bs&&wet)target=bs;}
  if(P.en<=0)B.rest=0;
  {const cur=target||prey;if(cur&&cur===B.tgt){if(++B.tgtT>(cur.sp&&cur.sp.boss?1e9:420)){cur._ban=G.tick+1500;B.tgtT=0;}}else{B.tgt=cur;B.tgtT=0;}}
  if(target){tx=target.x;ty=target.y;}
  else if(prey){const side=sgn(P.x-prey.x)||-1;tx=prey.x+side*(prey.w/2+P.w/2+2);ty=prey.y;
    const reach=S.reach+P.w/2+prey.w/2+3;if(abs(prey.x-P.x)<reach&&abs(prey.y-P.y)<(P.h+prey.h)/2+3){P.face=sgn(prey.x-P.x)||1;h.bite=1;}}
  else if(B.rest&&danger){tx=P.x-sgn(danger.x-P.x)*80;ty=P.y-sgn(danger.y-P.y)*20;}
  else if(B.rest){tx=P.x;ty=P.y;}
  // moisture: head for a pool, soak
  if(S.land&&S.dry>0&&st.pools.length){if(P.moist<42)B.soak=1;if(P.moist>97)B.soak=0;if(B.rest&&!wet&&!danger)B.soak=1;
    if(B.soak){let bp=null,bd=1e9;for(const p of st.pools){const cx=(p.c0+p.c1)/2*T,d=abs(cx-P.x)-(cx>P.x===(B.dir>0)?60:0);if(d<bd){bd=d;bp=p;}}
      if(bp){tx=(bp.c0+bp.c1)/2*T;ty=bp.level+14;if(wet&&abs(tx-P.x)<30)tx=P.x;}}}
  // lay eggs at a spawning ground on the way, as a person would
  if(!target&&!prey&&!B.rest&&!B.soak){const nx=layNext();if(nx){tx=nx.col*T;ty=layY(nx.col)-8;if(layNear(nx.col))h.bite=1;}}
  if(!ready&&P.x>limit+16&&!target){tx=limit-60;ty=null;}
  // a guarding boss keeps the way shut: when ready, go and fight it (unless it is resting up first)
  if(ready&&!target&&!prey&&!B.rest&&P.hp>=S.hp*.5&&guardOn()&&G.boss&&!G.boss.dead&&P.x>G.st.def.boss.a0*T-80){tx=G.boss.x;ty=G.boss.y;}
  if(wet){if(ty===null){let g=1e9;for(let k=0;k<=40;k+=8)g=min(g,groundBelow(st,P.x+B.dir*k,waterTop(st,P.x)+6));ty=max(waterTop(st,P.x)+ (st.pools.length?5:16),g-26);}
    if(G.zone.dead&&S.lung<1)ty=P.y-40;
    // obstacle avoidance: if not getting anywhere, go up for a while
    if((G.tick%40)===0){if(abs(P.x-(B.sx||0))<6&&abs(tx-P.x)>10&&!(B.avoid>0))B.avoid=70;B.sx=P.x;}
    if(B.avoid>0){B.avoid--;ty=P.y-30;if(B.avoid<20)tx=P.x+sgn(tx-P.x)*40;}
    if(tx>P.x+3)h.right=1;else if(tx<P.x-3)h.left=1;if(ty<P.y-2)h.up=1;else if(ty>P.y+2)h.down=1;
  }else{if(tx>P.x+3)h.right=1;else if(tx<P.x-3)h.left=1;
    if(abs(P.x-B.lx)<.3&&abs(tx-P.x)>6)B.stuck++;else B.stuck=0;B.lx=P.x;if(B.stuck>14&&P.onGround){Input.press.dash=1;B.stuck=0;}}
}
function botAdvance(){switch(G.state){
  case'dead':respawn();break;
  case'clear':(G.botLog=G.botLog||[]).push('S'+(G.stageIdx+1)+' cleared at '+(G.save.playT/60).toFixed(1)+'m g'+G.save.build.g+' deaths '+G.save.deaths+' total '+G.save.total);if(STAGES[G.stageIdx].nest)ending();else G.state='map';break;
  case'card':{const nx=CARD.next;CARD=null;nx();break;}
  // the newest stage crossed: the bot's run is over (it stays on the map)
  case'map':{let i=0;while(nextOf(i).length&&G.save.cleared[i])i=nextOf(i)[0];if(G.save.cleared[i]){G.botEnd=1;break;}if(stageLock(i))i=prevOf(i)[0]||0;startStage(i);if(G.botS)G.botS.dir=1;break;}
  case'victory':closeVictory();break;case'evolve':closeEvolve();break;case'pause':case'guide':G.state='play';break;}}
