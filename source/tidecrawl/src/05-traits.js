// Evolution data: grades (body plans) and traits. All rules live in these tables.
// Cost tiers: 1 = tweak, 2 = new structure, 3 = new body plan. Cost grows with the size of the change.
const GRADES=[
 {id:'g0',n:'Early chordate',like:'like Pikaia',hp:10,bite:2,swim:50,walk:4,jump:0,up:.45,w:15,h:6,c:0,req:[],
  plus:'A soft sliver of muscle with a stiff rod along the back.',minus:''},
 {id:'g1',from:0,n:'Jawless fish',like:'like Haikouichthys',hp:16,bite:3,swim:62,walk:4,jump:0,up:.55,w:17,h:7,c:70,req:['tailfold','eyes'],
  plus:'A true head: skull, brain and gills. Tougher, faster, better bite.',minus:'A bigger, busier body needs more food.'},
 {id:'g2',from:1,n:'Jawed fish',like:'like Entelognathus',hp:24,bite:7,swim:72,walk:4,jump:0,up:.65,w:17,h:8,c:140,req:['gills'],
  plus:'The front gill arches become hinged jaws. Paired fins steer. Bite doubles.',minus:'Jaws replace the rasping mouth. Hungrier.'},
 {id:'g3',from:2,n:'Bony fish',like:'like Guiyu',hp:32,bite:10,swim:80,walk:4,jump:0,up:.75,w:19,h:9,c:220,req:[],
  plus:'A skeleton of true bone: stronger and faster. The gut can now grow an air pouch.',minus:'Bone is costly to build and carry: more food.'},
 {id:'g4',from:3,n:'Lobe-finned fish',like:'like Eusthenopteron',hp:40,bite:12,swim:78,walk:9,jump:0,up:.85,w:21,h:9,c:320,req:[],
  plus:'Fleshy fins with bones inside. They can push off the bottom.',minus:'Stout fins: a touch slower in open water.'},
 {id:'g5',from:4,land:1,n:'Fishapod',like:'like Tiktaalik',hp:50,bite:14,swim:68,walk:28,jump:72,up:.95,w:23,h:8,c:440,req:['pouch'],
  plus:'Flat head, a neck, and wrists. You can haul out and prop yourself up on mud.',minus:'Slower swimmer. In air your skin dries out.'},
 {id:'g6',from:5,land:1,n:'Early tetrapod',like:'like Ichthyostega',hp:60,bite:16,swim:58,walk:46,jump:114,up:1.05,w:25,h:9,c:560,req:['lungs'],
  plus:'Fins become limbs with digits. You walk on land.',minus:'Limbs drag in water. Still must stay damp and breed in water.'},
 {id:'g7',from:6,land:1,n:'Amphibian-grade walker',like:'like Pederpes',hp:70,bite:19,swim:50,walk:60,jump:150,up:1.15,w:25,h:10,c:680,req:[],
  plus:'Strong limbs and spine lift the belly clear of the ground. Faster, jumps higher.',minus:'Tail fin and lateral line are lost. Poorer swimmer.'},
 {id:'g8',from:7,land:1,n:'First amniote',like:'like Hylonomus',hp:76,bite:22,swim:40,walk:78,jump:172,up:1.15,w:23,h:8,c:660,req:['waterproof','shell'],
  plus:'Lays shelled eggs on dry land. Free of the water at last.',minus:'A land animal now: a weak swimmer.'},
 // ---- side branch: placoderms (armoured jawed fish). They died out at the end of the Devonian (see DIEOUT) ----
 {id:'g9',from:2,art:2,n:'Armoured fish',like:'like Coccosteus',hp:34,bite:10,swim:66,walk:4,jump:0,up:.75,w:19,h:9,c:220,req:['shield'],armor:.12,
  look:{shield:1,plates:1,body:'#9a8a74'},
  plus:'A box of bone around head and chest, and a hinged neck that swings the head up to bite. Tough and hard-hitting.',
  minus:'A heavy box to push through the water. A side branch: no air pouch, no lungs, no legs.'},
 {id:'g10',from:9,art:3,n:'Giant armoured fish',like:'like Dunkleosteus',hp:58,bite:17,swim:64,walk:4,jump:0,up:1.05,w:27,h:11,c:360,req:['jawmus'],armor:.2,
  look:{shield:1,plates:1,crush:1,body:'#7a746c',szM:1.35},
  plus:'Huge, with bony jaw blades that sharpen themselves as they close. Little can hurt you.',
  minus:'Needs huge amounts of food, and is far too big to hide.'},
 // ---- the Permian fork (wave 3): the mammal side and the reptile side split from the first amniotes ----
 {id:'g11',from:8,art:8,land:1,n:'Early mammal cousin',like:'like Haptodus',hp:84,bite:25,swim:38,walk:82,jump:176,up:1.22,w:25,h:9,c:960,req:['toothkinds'],
  look:{fen:1,fang:1,body:'#b8643c',len:30,ht:8},
  plus:'A big opening behind each eye anchors strong jaw muscles, and your teeth come in kinds. The mammal side of the family.',
  minus:'A busy body: more food. Leads to mammals, never to reptiles.'},
 {id:'g12',from:8,art:8,land:1,n:'Early reptile',like:'like Captorhinus',hp:80,bite:22,swim:40,walk:88,jump:182,up:1.02,w:23,h:8,c:960,req:['drywater'],
  look:{rept:1,body:'#8a7a3a',len:28,ht:7},
  plus:'Light and quick, and thrifty with food and water. The reptile side of the family.',
  minus:'A smaller bite. Leads to reptiles and birds, never to mammals.'}
];
const REGIONS=[{id:'form',n:'FORM'},{id:'jaws',n:'JAWS'},{id:'head',n:'HEAD'},{id:'body',n:'BODY'},{id:'back',n:'BACK'},
 {id:'limbs',n:'LIMB'},{id:'tail',n:'TAIL'},{id:'skin',n:'SKIN'},{id:'guts',n:'GUTS'},{id:'eggs',n:'EGGS'}];
const REGION_LONG={form:'Body plan',jaws:'Jaws',head:'Head',body:'Body',back:'Back',limbs:'Fins and limbs',tail:'Tail',skin:'Skin',guts:'Insides',eggs:'Eggs'};
const TIER_NAME=['','TWEAK','NEW STRUCTURE','NEW BODY PLAN'];
// m: stat mods. Keys ending in M multiply, others add. gx: last grade that can keep the part.
const TRAITS=[
 // jaws
 {id:'rasp',r:'jaws',n:'Rasping mouth',c:25,tier:1,g:1,gx:1,ex:'mouth',m:{bite:2,bcd:.04},
  plus:'Bite +2. Horny tooth-points scrape flesh.',minus:'Slow to chew. Replaced when jaws evolve.'},
 {id:'teeth',r:'jaws',n:'Sharp teeth',c:60,tier:2,g:2,ex:'mouth',m:{bite:4,bcdM:.9,up:.04},
  plus:'Bite +4 and quicker bites.',minus:'Slicing teeth skid off armoured prey. A little more food.'},
 {id:'crush',r:'jaws',n:'Crushing plates',c:70,tier:2,g:2,ex:'mouth',m:{bite:3,pierce:.7,bcd:.14},
  plus:'Bite +3. Cracks hard shells that other bites bounce off.',minus:'Heavy jaws: slower bites.'},
 {id:'jawmus',r:'jaws',n:'Strong jaw muscles',c:80,tier:2,g:2,m:{biteM:1.3,up:.12},
  plus:'Bite +30%.',minus:'Big muscles burn energy: more food.'},
 {id:'tongue',r:'jaws',n:'Fleshy tongue',c:90,tier:2,g:7,m:{reachLand:10,biteWaterM:.9},
  plus:'A thick, moving tongue pulls food into your mouth on land: your bite reaches farther there.',minus:'Useless underwater: bite -10% there.'},
 // head
 {id:'eyes',r:'head',n:'Eyes',c:20,tier:2,g:0,m:{sight:1,up:.03},
  plus:'You can see: the darkness lifts and threats are marked.',minus:'Eyes and nerves are hungry tissue.'},
 {id:'shield',r:'head',n:'Bony head shield',c:70,tier:2,g:1,gx:4,m:{armor:.18,swimM:.93,up:.06},
  plus:'Damage taken -18%.',minus:'Swim speed -7%. More food. Lost when you leave the water.'},
 {id:'ears',r:'head',n:'Ground-feeling bone',c:80,tier:2,g:6,m:{hear:1,up:.03},
  plus:'A bone that once braced the gills now carries tremors to your inner ear. Sense lurking ambushers and swooping hunters on land.',minus:'A little more food.'},
 // body
 {id:'stream',r:'body',n:'Streamlined shape',c:40,tier:1,g:1,gx:4,m:{swimM:1.08,dashMul:.12,hpM:.92},
  plus:'Swim +8%, stronger dash.',minus:'A slimmer body: health -8%. No use on land.'},
 {id:'sizeM',r:'body',n:'Bigger body',c:60,tier:2,g:1,m:{hpM:1.3,biteM:1.15,upM:1.25,accM:.85,noticeM:1.15,size:1},
  plus:'Health +30%, bite +15%.',minus:'Food +25%, slower turns, seen from farther away.'},
 {id:'sizeL',r:'body',n:'Giant body',c:130,tier:2,g:3,req:['sizeM'],m:{hpM:1.27,biteM:1.17,upM:1.28,accM:.82,noticeM:1.17,size:1},
  plus:'Health and bite up again (+65% / +35% in all).',minus:'Food +60% in all, sluggish turns, cannot fit narrow tunnels or hide.'},
 // back
 {id:'dorsal',r:'back',n:'Dorsal fin',c:35,tier:1,g:1,gx:4,m:{accM:1.25,swimM:.98},
  plus:'Steadier: turn and stop 25% faster.',minus:'A little drag. Lost when you leave the water.'},
 {id:'spines',r:'back',n:'Fin spines',c:70,tier:2,g:2,gx:4,req:['dorsal'],m:{thorns:.5,armor:.05,swimM:.94},
  plus:'Whatever bites you gets hurt. Damage taken -5%.',minus:'Swim speed -6%. Lost when you leave the water.'},
 {id:'backbone',r:'back',n:'Interlocking spine',c:90,tier:2,g:6,m:{walkM:1.15,jumpM:1.12,swimM:.9},
  plus:'Walk +15%, jump +12%. The back carries your weight.',minus:'A stiff back: swim -10%.'},
 // limbs
 {id:'pecs',r:'limbs',n:'Broad pectoral fins',c:45,tier:1,g:2,gx:4,m:{accM:1.2,dashCdM:.85,swimM:.97},
  plus:'Turn 20% faster, dash again sooner.',minus:'A little drag.'},
 {id:'limbs',r:'limbs',n:'Sturdy limbs',c:100,tier:2,g:6,m:{walkM:1.2,jumpM:1.15,swimM:.9,up:.06},
  plus:'Walk +20%, jump +15%.',minus:'Swim -10%. More food.'},
 {id:'webbed',r:'limbs',n:'Webbed feet',c:50,tier:1,g:6,m:{swimM:1.18,walkM:.93},
  plus:'Swim +18%.',minus:'Walk -7%.'},
 // tail
 {id:'tailfold',r:'tail',n:'Tail fin fold',c:15,tier:1,g:0,m:{swimM:1.12,up:.02},
  plus:'Swim speed +12%.',minus:'A touch more food.'},
 {id:'forktail',r:'tail',n:'Forked tail',c:60,tier:2,g:1,gx:6,req:['tailfold'],ex:'tail',m:{swimM:1.14,dashMul:.25,accM:.85,up:.06},
  plus:'Swim +14%, much stronger dash. Built for open water.',minus:'Wide turns. More food. Lost by true land walkers.'},
 {id:'paddletail',r:'tail',n:'Paddle tail',c:60,tier:2,g:1,gx:6,req:['tailfold'],ex:'tail',m:{accM:1.3,dashCdM:.7,swimM:.95},
  plus:'Turn 30% faster, dash far more often. Built for reefs.',minus:'Top speed -5%. Lost by true land walkers.'},
 {id:'fattail',r:'tail',n:'Fat-storing tail',c:70,tier:2,g:6,m:{emaxM:1.4,walkM:.94},
  plus:'Energy reserve +40%: go longer between meals.',minus:'Walk -6%.'},
 // skin
 {id:'scales',r:'skin',n:'Scales',c:70,tier:2,g:2,ex:'armour',m:{armor:.14,swimM:.96},
  plus:'Damage taken -14%.',minus:'Swim speed -4%.'},
 {id:'plates',r:'skin',n:'Bony armour plates',c:110,tier:2,g:1,gx:4,ex:'armour',m:{armor:.32,swimM:.86,accM:.85,up:.1},
  plus:'Damage taken -32%.',minus:'Swim -14%, slow turns, more food. Too heavy for land.'},
 {id:'camo',r:'skin',n:'Camouflage',c:50,tier:1,g:1,lose:[10],m:{camo:1},
  plus:'Hunters notice you from 35% less far.',minus:'Fails while you dash, and a giant body cannot hide.'},
 {id:'thickskin',r:'skin',n:'Thicker skin',c:80,tier:2,g:5,m:{dryM:.5,up:.05},
  plus:'On land you stay moist twice as long.',minus:'Less breathing through the skin: more food.'},
 {id:'waterproof',r:'skin',n:'Waterproof scaly skin',c:160,tier:2,g:7,req:['thickskin'],m:{dryM:0,armor:.08,up:.1,swimM:.95},
  plus:'Your skin never dries out. Damage taken -8%.',minus:'No skin breathing at all: lungs work harder. Swim -5%.'},
 // insides
 {id:'gills',r:'guts',n:'Sturdy gill arches',c:40,tier:2,g:1,m:{emaxM:1.25,accM:.95},
  plus:'Energy reserve +25%. The arches jaws will one day form from.',minus:'A heavier head: turns -5%.'},
 {id:'pouch',r:'guts',n:'Gut air pouch',c:80,tier:2,g:3,m:{lung:.6,up:.05},
  plus:'A simple lung. Breath lasts far longer in dead water or air.',minus:'Upkeep: a little more food.'},
 {id:'lungs',r:'guts',n:'Working lungs',c:140,tier:2,g:4,req:['pouch'],m:{lung:.4,up:.07},
  plus:'Breathe air freely. Dead water cannot harm you.',minus:'Upkeep: more food.'},
 {id:'latline',r:'guts',n:'Lateral line',c:40,tier:2,g:1,gx:6,m:{sense:1,up:.03},
  plus:'Feel movement in water: reveals buried ambushers.',minus:'Works only in water. A little more food.'},
 {id:'slowmet',r:'guts',n:'Slow metabolism',c:40,tier:1,g:0,ex:'met',m:{upM:.7,speedM:.92,dashCdM:1.25},
  plus:'Food needed -30%.',minus:'Speed -8%, dash recovers slowly.'},
 {id:'fastmet',r:'guts',n:'Fast metabolism',c:80,tier:1,g:1,ex:'met',m:{speedM:1.12,dashCdM:.75,regenM:1.6,upM:1.45},
  plus:'Speed +12%, quick dashes, faster healing.',minus:'Food needed +45%.'},
 // eggs
 {id:'clutch',r:'eggs',n:'Huge clutches',c:50,tier:1,g:0,ex:'egg',m:{pen:-.07,rhp:-.2},
  plus:'Thousands of tiny eggs: death costs only 8% of your points.',minus:'Small hatchlings: you return at 60% health.'},
 {id:'yolk',r:'eggs',n:'Large yolky eggs',c:60,tier:1,g:0,ex:'egg',m:{rhp:.2,hpM:1.08,up:.05},
  plus:'Well-fed hatchlings: return at full health. Health +8%.',minus:'Eggs are costly to make: more food.'},
 {id:'shell',r:'eggs',n:'Shelled egg',c:170,tier:2,g:7,req:['yolk'],m:{landEgg:1,up:.08},
  plus:'An egg with its own pond inside. You can breed on dry land.',minus:'Each egg is a big investment: more food.'},
 // ---- Permian parts (wave 3). Tooth kinds leads to the mammal side, Water-saving insides to the reptile side. ----
 {id:'toothkinds',r:'jaws',n:'Tooth kinds',c:120,tier:2,g:8,req:['teeth'],lose:[12],m:{bite:3,biteM:1.1,up:.06},
  plus:'Nippers at the front, fangs, then cheek teeth: a better bite on every kind of food.',minus:'More food. Reptiles never grow it.'},
 {id:'drywater',r:'guts',n:'Water-saving insides',c:110,tier:2,g:8,req:['waterproof'],lose:[11],m:{heatM:.4,up:.04},
  plus:'Your body wastes almost no water, so the hot sun takes far longer to wear you out.',minus:'Making dry waste costs energy: a little more food. Mammals never grow it.'},
 {id:'grind',r:'jaws',n:'Grinding mouth',c:70,tier:2,g:8,m:{graze:1,biteM:.92},
  plus:'Seed ferns become food. Walk through them to eat.',minus:'Bite on animals -8%.'},
 {id:'rowteeth',r:'jaws',n:'Rows of teeth',c:90,tier:2,g:12,m:{bite:2,pierce:.6,bcd:.08},
  plus:'Several rows of blunt teeth, like Captorhinus: bite +2, and they crack hard shells.',minus:'Crushing takes time: slower bites.'}
];
const TR={};for(const t of TRAITS)TR[t.id]=t;
// ---- body plans form a tree ----
// GRADES[i].from is the parent body plan (an index), so a lineage can split into branches. A build's
// form b.g is an index into GRADES. Helpers below never assume the indexes run in one line.
// Parts that a body plan cannot keep: t.lose lists body plans that drop the part (it is lost when your
// form is one of them or descends from one). The older t.gx ("last grade that keeps it") becomes
// lose:[gx+1] on the main line.
for(let i=0;i<GRADES.length;i++){const g=GRADES[i];g.i=i;g.lvl=g.from===undefined?0:GRADES[g.from].lvl+1;
  if(g.art===undefined)g.art=i;if(g.land===undefined&&g.from!==undefined)g.land=GRADES[g.from].land||0;}
for(const t of TRAITS){if(!t.lose)t.lose=t.gx!==undefined?[t.gx+1]:[];if(!t.from)t.from=t.req||[];}
function newBuild(){return{g:0,t:{}};}
function isGradeId(id){return /^g\d+$/.test(id);}
function gradeOf(id){return GRADES[+id.slice(1)];}
function optOf(id){return isGradeId(id)?gradeOf(id):TR[id];}
// the chain of body plans from the start to form gi, oldest first
function lineOf(gi){const out=[];for(let i=gi;i!==undefined;i=GRADES[i].from)out.unshift(i);return out;}
// is body plan gi your form now or one of your ancestors?
function hasForm(b,gi){for(let i=b.g;i!==undefined;i=GRADES[i].from)if(i===gi)return true;return false;}
function childrenOf(gi){return GRADES.filter(g=>g.from===gi);}
function nameOf(id){return optOf(id).n;}
function traitLost(b,t){for(const gi of t.lose)if(hasForm(b,gi))return true;return false;}
function traitActive(b,t){return b.t[t.id]&&!traitLost(b,t);}
function calcStats(b){const g=GRADES[b.g];
  const s={hp:g.hp,bite:g.bite,swim:g.swim,walk:g.walk,jump:g.jump,up:g.up,armor:g.armor||0,acc:1,bcd:.38,emax:100,notice:1,dashCd:.9,dashMul:1,
    regen:1,lung:0,dry:1,thorns:0,pierce:0,pen:.15,rhp:.8,size:0,speed:1,sight:0,sense:0,hear:0,reachLand:0,biteWater:1,landEgg:0,camo:0,keen:0,reachB:0,graze:0,heat:1};
  for(const t of TRAITS){if(!traitActive(b,t))continue;for(const k in t.m){
    if(k[k.length-1]==='M')s[k.slice(0,-1)]*=t.m[k];else s[k]+=t.m[k];}}
  // mastered innovations (bonus questions answered correctly, 05b-quiz.js)
  let mm=[];try{mm=masteryMods(b);}catch(e){}
  for(const m of mm)for(const k in m){if(k[k.length-1]==='M')s[k.slice(0,-1)]*=m[k];else s[k]+=m[k];}
  if(g.lvl>=1)s.sight=1;
  s.swim*=s.speed;s.walk*=s.speed;s.armor=min(.6,s.armor);s.hp=round(s.hp);s.lung=min(1,s.lung);
  s.bite=round(s.bite*10)/10;s.emax=round(s.emax);
  const sm=[1,1.25,1.5][s.size];s.w=round(g.w*sm);s.h=s.size===2?17:round(g.h*(s.size?1.3:1));
  s.reach=6+s.w*.2+s.reachB;s.pen=max(.02,s.pen);s.land=!!g.land;s.grade=b.g;s.lvl=g.lvl;
  return s;}
// What stops an option from being bought. Returns list of human-readable needs (empty = available).
function needsOf(b,o){const out=[];
  if(isGradeId(o.id)){if(o.from!==undefined&&o.from!==b.g&&!hasForm(b,o.i)){const line=lineOf(o.from);
      for(const i of line)if(!hasForm(b,i)){out.push(GRADES[i].n+' form');break;}}
    for(const r of o.req)if(!b.t[r])out.push(TR[r].n);return out;}
  if(!hasForm(b,o.g))out.push(GRADES[o.g].n+' form');
  for(const r of o.from)if(!b.t[r])out.push(TR[r].n);
  return out;}
// too late: a part your body plan has dropped, or a body plan on a branch your lineage did not take,
// or one whose line has died out in this save (G.save.gone)
function isGone(gi){const gone=(typeof G!=='undefined'&&G.save&&G.save.gone)||{};return lineOf(gi).some(i=>gone[i]);}
function reachable(b,gi){return hasForm(b,gi)||(lineOf(gi).includes(b.g)&&!isGone(gi));}
function plural(n){return /fish$/.test(n)?n+'es':n+'s';}
// Why an option is 'late', in words.
function lateWhy(b,o){if(isGradeId(o.id))return isGone(o.i)?'This line died out.':'Your lineage took another branch.';
  if(traitLost(b,o))return'This body plan cannot grow it.';
  return'Only '+plural(GRADES[o.g].n.toLowerCase())+' and their descendants grow it. Your lineage took another branch.';}
// ---- dying out ----
// When your form is on a line that really died out, a stage with dieOut set ends that line: you choose one of
// a few cousins that survived, and every point you spent comes back (a free respec).
const DIEOUT=[
 {form:9,n:'placoderms',when:'about 359 million years ago',
  why:'The armoured fishes could not cope when the seas lost their oxygen and the climate swung cold at the end of the Devonian. Not one placoderm swims today.',
  cousins:[
   {g:1,t:['rasp'],note:'Jawless fishes slipped through. Lampreys and hagfish are still here today.'},
   {g:3,t:['pouch'],note:'Bony fish with an air pouch filled the seas the armoured fishes left empty.'},
   {g:4,t:['pouch','lungs'],note:'Lobe-finned fish gulped air through the bad times. Their kin walked onto land.'}]}];
function dieOutOf(b){return DIEOUT.find(d=>hasForm(b,d.form))||null;}
// every point spent on the body you have now: its line of body plans and the parts you own
function spentOn(b){let c=0;for(const i of lineOf(b.g))c+=GRADES[i].c;for(const id in b.t)if(TR[id])c+=TR[id].c;return c;}
// a body of form gi with the parts it needs (and the parts those need), plus extra parts
function bodyFor(gi,extra){const b={g:gi,t:{}};const add=id=>{if(b.t[id])return;for(const r of TR[id].from)add(r);b.t[id]=1;};
  for(const i of lineOf(gi))for(const r of GRADES[i].req)add(r);for(const id of extra||[])add(id);return b;}
// Cousin c built from the points spent on the old body: its extra parts are left off, last one first, until it fits,
// so a bigger cousin is not a free gift (playtest 3). The body plan itself always stays, whatever it is worth, so
// every cousin can be chosen. Returns the body, its worth, the points left over and the extras kept and left off.
function cousinFor(c,spent){const t=c.t.slice(),off=[];let b=bodyFor(c.g,t);while(t.length&&spentOn(b)>spent){off.unshift(t.pop());b=bodyFor(c.g,t);}
  const body=spentOn(b);return{c,b,body,back:max(0,spent-body),kept:t,off};}
// Turn the build into cousin c of die-out row d. Returns the points given back.
function becomeCousin(d,c){const sv=G.save,o=cousinFor(c,spentOn(sv.build)),nb=o.b,back=o.back;
  sv.build=nb;sv.ep+=back;sv.gone=sv.gone||{};sv.gone[d.form]=1;sv.dieOut=null;for(const i of lineOf(nb.g))sv.seen[GRADES[i].id]=1;refreshPlayer();return back;}
function tooLate(b,o){if(isGradeId(o.id))return!reachable(b,o.i);return traitLost(b,o)||!reachable(b,o.g);}
// The steps still between the player and option o, in the order to do them: the form before it, then each
// part with the parts it is built on first. Rows: {id,n,tab,cost,done,then} (then = built on the row above).
function needRows(b,o){const rows=[],seen={};
  const form=gi=>{const g=GRADES[gi];rows.push({id:g.id,n:g.n+' form',tab:'form',cost:netCost(b,g),done:hasForm(b,gi),then:false});};
  const part=(id,then)=>{if(seen[id])return;seen[id]=1;const t=TR[id],done=!!b.t[id];let sub=false;
    if(!done)for(const r of t.from)if(!b.t[r]){part(r,false);sub=true;}
    rows.push({id,n:t.n,tab:t.r,cost:netCost(b,t),done,then:sub});};
  if(isGradeId(o.id)){if(o.from!==undefined)form(o.from);for(const r of o.req)part(r,false);}
  else{if(o.g>0)form(o.g);for(const r of o.from)part(r,false);}
  return rows;}
function requiredBy(b,id){// owned things that depend on trait id
  const out=[];for(const t of TRAITS)if(b.t[t.id]&&t.from.includes(id))out.push(t.n);
  for(const i of lineOf(b.g))if(GRADES[i].req.includes(id))out.push(GRADES[i].n);
  return out;}
function swapOut(b,o){// traits removed (half refunded) when buying o
  const out=[];
  if(isGradeId(o.id)){const nb={g:o.i,t:b.t};for(const t of TRAITS)if(b.t[t.id]&&!traitLost(b,t)&&traitLost(nb,t))out.push(t);return out;}
  if(o.ex)for(const t of TRAITS)if(t.ex===o.ex&&t.id!==o.id&&b.t[t.id])out.push(t);
  return out;}
function refundOf(t){return floor(t.c/2);}
function netCost(b,o){let c=o.c;for(const t of swapOut(b,o))c-=refundOf(t);return c;}
// state: 'own','cur' (current grade),'ok','poor','lock','late','blocked'
function optState(b,o,ep){const isG=isGradeId(o.id);
  if(isG){if(o.i===b.g)return'cur';if(hasForm(b,o.i))return'own';if(tooLate(b,o))return'late';}
  else{if(b.t[o.id])return'own';if(tooLate(b,o))return'late';}
  if(needsOf(b,o).length)return'lock';
  if(!isG)for(const t of swapOut(b,o))if(requiredBy(b,t.id).length)return'blocked';
  return ep>=netCost(b,o)?'ok':'poor';}
function applyBuy(b,o){for(const t of swapOut(b,o))delete b.t[t.id];
  if(isGradeId(o.id))b.g=o.i;else b.t[o.id]=1;}
function canRegress(b,o){return!isGradeId(o.id)&&b.t[o.id]&&requiredBy(b,o.id).length===0;}
// The FORM tab lists your own line, then every body plan you could still become (nearest first).
// Branches your lineage did not take are left out.
// Body plans that branch off your line but are closed to you are listed last, greyed, with the reason.
function optionsOf(region){if(region!=='form')return TRAITS.filter(t=>t.r===region);
  const b=G.save.build,line=lineOf(b.g),rest=GRADES.filter(g=>!hasForm(b,g.i)).sort((x,y)=>x.ord-y.ord);
  return line.map(i=>GRADES[i]).concat(rest.filter(g=>reachable(b,g.i)),rest.filter(g=>!reachable(b,g.i)));}
// tree order: each branch is listed in one piece, main line first
{let k=0;const walk=i=>{GRADES[i].ord=k++;for(const c of childrenOf(i))walk(c.i);};walk(0);}
// the other body plans that branch from the same parent as o
function siblingsOf(o){return o.from===undefined?[]:childrenOf(o.from).filter(g=>g!==o);}
