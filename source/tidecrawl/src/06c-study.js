// Field-guide study. An entry fills in as you study the animal:
//   seen    -> its name, date, size and what it looked like
//   watched -> its habits (stay near it for STUDY_WATCH seconds)
//   tasted  -> a tip for dealing with it (bite it, or get bitten)
// Each discovery pays a few points and shows on screen, so paying attention to the animals is worth it.
const STUDY_WATCH=4;
// Tips are true to the game's rules as well as to the animal.
const TIPS={
 marrella:'It darts away when you come close. Use a dash to catch it.',
 halluci:'Slow and soft-bodied: an easy first meal.',
 trilo:'It curls into an armoured ball when bitten. Wait for it to uncurl, then bite again.',
 wiwaxia:'Its scales blunt weak bites. Crushing plates crack armour like this.',
 haikou:'Quick and wary. Come at it with a dash.',
 jelly:'Its sting only hurts if you touch it. Bite at full reach and do not bump into it.',
 opabinia:'It flashes before it lunges. Slip aside, then bite while it backs away.',
 ottoia:'A puff of sand means it is about to strike. Swim high over the sea bed, or bite it while it is stretched out.',
 anomalo:'It shakes before it charges. Dodge up or down, then bite while it rests: it is hurt more then.',
 conodont:'Fast and nervous. Dash at it, or leave it be.',
 astraspis:'Bony armour: sharp teeth skid off it. Crushing plates get through.',
 sacabam:'Harmless and slow, but armoured. Crushing plates crack its shield.',
 isotelus:'A big trilobite that curls up when bitten. Plenty of meat if you can crack it.',
 ortho:'It jets straight at you, then drifts back. Bite it as it backs away.',
 megalo:'It flashes, then lunges with its spiny limbs. Keep moving and bite after the lunge.',
 camero:'Its shell shrugs off bites. Only the head end is soft: stay above or below its lunge, then bite the head while it rests.',
 atele:'A bottom-hugger with a bony head. Easy to catch, slow to crack.',
 climatius:'Very fast. Corner it against the reef, or dash.',
 eurypt:'A quick hunter. It flashes before it lunges: turn aside, then strike back.',
 ptery:'Fast, with armour in front. Get behind it, or bite just after it charges.',
 bothrio:'Box armour stops most bites. Bring crushing plates, or patience.',
 cocco:'Armoured and aggressive. Fight it only with good armour or a big bite.',
 clado:'It is faster than you. Do not try to outrun it: get rock between you so it loses sight of you, or stand and fight.',
 ammon:'Slow, with a shell. An easy meal if your bite can crack it.',
 dipterus:'It flees early. Dash to catch it in open water.',
 cheiro:'Too quick to chase far. Surprise it with a dash.',
 dunk:'Its armoured head shrugs off bites. Stay above or below its charge, then bite from behind while it rests.',
 eusthen:'A strong hunter of the shallows. Bite just after its lunge.',
 hyneria:'The river giant. You do not have to fight it. If you do, strike while it rests.',
 tiktaalik:'Peaceful unless bitten. Leave it alone and it will leave you alone.',
 springtail:'It springs away from danger. Pounce quickly.',
 milli:'Slow, lightly armoured and harmless: good eating on land.',
 trigo:'A small hunter that lunges along the ground. Jump over it, or bite first.',
 scorp:'Its lunge is short. Step back, then bite.',
 acantho:'It lives in the pools and ignores you unless bitten.',
 ichthyo:'It minds its own business unless bitten. If you anger it, it can follow you into the water.',
 roach:'Quick on its feet. Catch it against a ledge.',
 arthro:'It will not hunt you, but it tramples whatever is in front of it. Stay behind it or jump clear.',
 pederpes:'A relative of yours. Leave it alone unless you are ready for a fight.',
 crassi:'It only hunts in water. Stay on the bank and it cannot reach you.',
 pulmono:'It charges along the ground. Jump over the charge, then bite from behind while it rests.',
 mega:'It swoops from above, then climbs away. Duck into a pool: it will not follow you under water.',
 eryops:'Slow but powerful, in water or out of it. Outwalk it, or bite just after its lunge.',
 protero:'It lies hidden in the water until you are close. A hearing bone or a lateral line warns you. Strike while it rests.',
 hylo:'Small and quick. This is what your own line is about to become.'
};
function factsOf(sp){const g=sp.g||'',i=g.indexOf('. ');return i<0?[g,'']:[g.slice(0,i+1),g.slice(i+2)];}
function habitOf(sp){const ai=sp.ai;
  if(ai==='drift')return'It drifts with the water and stings on touch.';
  if(ai==='ambush')return'It waits buried in the sea bed and strikes upward.';
  if(ai==='fly')return'It patrols the air and dives on prey below.';
  if(ai==='boss')return'The top hunter here. It gives a warning, charges, then rests.';
  if(sp.mood==='hunt')return'It hunts on sight.';
  if(sp.mood==='terr')return'It leaves you alone unless you bite it.';
  if(sp.mood==='shy')return'It flees when something big comes close.';
  return sp.trample?'It ignores you, but it will not stop for you.':'It ignores you and keeps feeding.';}
function studyOf(id){const s=G.save.study;return s?(s[id]|0):0;}
// bit 1 = watched, bit 2 = tasted. Returns true when this was new.
function studyGain(e,bit){const sv=G.save,id=e.id;if(!SPECIES[id]||G.bot)return false;if(!sv.study)sv.study={};const cur=sv.study[id]|0;if(cur&bit)return false;
  sv.study[id]=cur|bit;sv.seen[id]=1;const r=2+G.stageIdx;sv.ep+=r;sv.total+=r;G.newSeen=(G.newSeen||0)+1;G.newT=G.time;G.lastStudy=id;sfx('guide');
  if(bit===1)pop(e.x,e.y-e.h/2-10,'Habits learned +'+r,'#c8f4ff');
  else{pop(e.x,e.y-e.h/2-10,'Tip learned +'+r,'#b8f070');if(TIPS[id]&&!bossFight())hintText(e.sp.n+': '+TIPS[id],7);}
  return true;}
