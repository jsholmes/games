// Nudges toward the field guide (John, Dec 2026). A player who never opens the guide misses the tips that would help
// them, so the game points at it now and then: kindly, and again later if they still have not looked. Every nudge
// goes quiet once they open the guide, and comes back slowly if pages pile up unread again.
//   1. The GUIDE button carries a yellow dot while there are unread pages, and glows softly once they have waited a while.
//   2. Stuck: something keeps killing you, or your bites keep bouncing off its armour. The guide has its tip.
//   3. Beaten by a boss: its guide page says how to win, with a button on the death screen.
//   4. A wrong bonus-question answer: peek at the guide page that holds the answer, then try again.
//   5. Unread pages piling up: now and then a quiet line at a spawning ground (a calm moment, never mid-fight).
// G.save.nudge: at = play time of the last guide visit, n = reminders since then, last = play time of the last one.
const NUDGE={first:150,quiet:300,gap:[120,240,480,900]};
// Wrong answer to a bonus question: the guide page whose text holds the answer. Questions not listed here (or
// whose page is not found yet) keep the old ending, which shows the answer.
const QUIZ_PAGE={g1:'g1',shield:'g3',gills:'g2',g2:'g2',g3:'g3',lungs:'g3',g4:'g4',g9:'g9',g10:'g10',g5:'g5',g6:'g6',limbs:'g6',g7:'g7',waterproof:'g8',shell:'g8',g8:'g8',
 g11:'g11',toothkinds:'g11',g12:'g12',drywater:'g12',grind:'edapho'};
// How to beat each boss, step by step, on its guide page once you have met its bite (or it has met yours).
const BOSS_HOW={
 anomalo:['Watch for the shake: it is about to charge.','Swim up or down, out of its path.','Bite it while it rests after the charge. Bites hurt it more then.','Or slip past unseen: creep through the crack under the rock shelf.'],
 camero:['Its long shell shrugs off bites. Only the head end is soft.','When it flashes, get above or below it.','After the lunge it rests: bite the head end.','Or slip past unseen: it hunts down low, so keep up near the surface.'],
 ptery:['Its front is armoured. Keep out of the way of its charge.','When it stops to rest, swim round behind it.','Bite from behind, then back away before it turns.'],
 dunk:['It flashes before it charges. Get above or below it.','After the charge it rests for a moment.','Bite it from behind, not on its armoured head.'],
 hyneria:['You do not have to beat it to go on.','If you fight, wait for its lunge to miss.','Strike while it rests, then get clear.'],
 pulmono:['It flashes, then charges along the ground.','Jump right over the charge.','Land behind it and bite while it rests.'],
 protero:['It hides in the water until you are close. A ground-feeling bone or a lateral line warns you with a !','When it bursts out, get clear of the lunge.','Strike while it rests.'],
 dimetro:['It flashes, then charges. Jump over it, and bite while it rests.','Watch its sail: as it glows red, Dimetrodon gets faster.','When it is too hot it flops into the mud to cool off. Bites hurt it twice as much then.']};
function nudgeSv(){const sv=G.save;if(!sv.nudge)sv.nudge={};return sv.nudge;}
function guideUnread(){if(!G.save||!G.save.gseen)return 0;if(G.gnT!==G.tick){G.gnT=G.tick;G.gn=guideNewCount();}return G.gn;}
// play time since the guide was last opened, and how long counts as "a while"
function nudgeIdle(){const n=nudgeSv();return G.save.playT-(n.at||0);}
function nudgeWait(){return nudgeSv().at===undefined?NUDGE.first:NUDGE.quiet;}
// the GUIDE button glows when pages have waited unread for a while
function nudgeGlow(){return!G.bot&&guideUnread()>0&&nudgeIdle()>=nudgeWait();}
// a spoken reminder may go out: quiet for a while since the last visit, and spaced further apart each time
function nudgeReady(){const n=nudgeSv(),c=n.n||0;return!G.bot&&!G.tut&&nudgeIdle()>=nudgeWait()&&(!c||G.save.playT-(n.last||0)>=NUDGE.gap[min(c-1,NUDGE.gap.length-1)]);}
function nudgeSent(){const n=nudgeSv();n.n=(n.n||0)+1;n.last=G.save.playT;}
function nudgeOpened(){const n=nudgeSv();n.at=G.save.playT;n.n=0;}
function guideKey(){return Input.mode==='key'?'Press G':'Tap GUIDE';}
// at a spawning ground: unread pages, and nobody has looked for a while
function nudgeCheckpoint(){const k=guideUnread();if(!k||G.hintCur||!nudgeReady())return;
  const L=[k+' new page'+(k>1?'s':'')+' in your field guide. '+guideKey()+' for a look.',
    'Curious about what you just met? Your field guide knows. '+guideKey()+'.',
    'Your field guide has tips for staying alive: '+k+' new. '+guideKey()+'.'];
  hintText(L[(nudgeSv().n||0)%L.length],7);nudgeSent();}
// Something keeps beating you (G.killBy counts deaths to each animal since you last read its page). A boss gets its
// note from the first loss, anything else from the second; then every other loss, until the page is read.
function nudgeDeath(by){G.deathTip=null;if(!by||G.bot||G.tut||!SPECIES[by])return;const k=G.killBy||(G.killBy={});k[by]=(k[by]|0)+1;
  const need=SPECIES[by].boss?1:2,c=k[by];if(c>=need&&(c-need)%2===0&&(studyOf(by)&2))G.deathTip=by;}
// your bites keep bouncing off its armour
function nudgeClink(e){if(G.bot||G.tut||e.sp.boss)return;const k=G.clinks||(G.clinks={}),c=k[e.id]=(k[e.id]|0)+1;
  if(c===4||c>4&&(c-4)%10===0){if(G.hintCur&&G.hintCur.t>1.5)return;hintText('Too tough for your jaws! The field guide has a tip on '+e.sp.n+'. '+guideKey()+'.',7);G.guideFocus=e.id;G.focusT=G.time;}}
// reading an animal's page settles what pointed at it
function nudgeRead(id){if(G.killBy)G.killBy[id]=0;if(G.clinks&&G.clinks[id])G.clinks[id]=0;}
// the yellow dot on a GUIDE button, at its top-right corner
function guideDot(x,y){ctx.fillStyle='#101420';ctx.fillRect(x-1,y-1,6,6);ctx.fillStyle='#ffd040';ctx.fillRect(x,y,4,4);ctx.fillStyle='#fff6c0';ctx.fillRect(x,y,2,1);}
// keyboard players: "G GUIDE" with a count of unread pages under the points, softly pulsing when it glows
function drawGuideNote(x,y){const n=guideUnread();if(!n||Input.mode==='touch'||G.tut)return;
  const fresh=G.newSeen>0&&G.time-(G.newT||0)<15,glow=nudgeGlow(),tag=String(n),tw=txtW(tag)+4;
  ctx.globalAlpha=fresh?(((G.tick>>5)&1)?1:.35):glow?.6+.4*sin(G.time*3):.55;
  ctx.fillStyle='#ffd040';ctx.fillRect(x-tw,y-1,tw,9);txt(tag,x-tw+2,y,'#3a2000');
  txt('G: GUIDE',x-tw-3,y,fresh||glow?'#bfe6ff':'#9fb4d0',2,'#102030');ctx.globalAlpha=1;}
// the death screen's note: the guide has a tip on what beat you
function drawDeathTip(y){const id=G.deathTip;if(!id||G.deadT<1.6)return false;const sp=SPECIES[id],boss=!!sp.boss;
  const L=wrapTxt(boss?'Beaten by '+sp.n+'. Its page in your field guide shows how to win.':sp.n+' keeps getting you. Your field guide has a tip for it.',W-24);
  L.forEach((l,i)=>txt(l,W/2,y+i*9,'#ffe8a0',1,'#201408'));y+=L.length*9+3;
  const lab=(Input.mode==='key'?'G: ':'')+(boss?'HOW TO WIN':'READ THE TIP'),bw=txtW(lab)+16;
  return button(W/2-bw/2,y,bw,15,lab,true,'#7a5cc8')||take('guide');}
function deathToGuide(){const id=G.deathTip;G.deathTip=null;respawn();G.guideFocus=id;G.focusT=G.time;openGuide('play');}
