// Bonus questions: "How did it really happen?" One question per big innovation.
// The question comes up when you evolve the thing. A right answer MASTERS it: a permanent bonus that cannot be bought
// with points. A wrong answer costs nothing, shows the real answer, and can be tried again after eating a little more.
// Nothing on the main path is locked behind a question; only the mastered versions are.
// In each entry the first answer is the right one; the order shown is shuffled per lineage.
// m: stat mods in the same form as traits (keys ending in M multiply, others add).
const QUIZ_RETRY=30;   // points you must earn before trying a missed question again
const QUIZ={
 eyes:{q:'Many animals evolved eyes in the Cambrian seas. Why were eyes such an advantage?',
  a:['You can find food and spot hunters from far away','They help you smell food','They keep you warm'],
  why:'Once some animals could see, others that could not were easy to catch or easy to lose. Sight spread fast.',
  m:{keen:1},bonus:'Keen eyes: food beyond the screen is marked at its edge.'},
 g1:{q:'The first fishes had a skull, eyes and gills. What did they not have yet?',
  a:['Jaws','A brain','A heart'],
  why:'For tens of millions of years fishes had no jaws. They sucked, scraped or filtered their food.',
  m:{hpM:1.12},bonus:'Sturdy skull: health +12%.'},
 gills:{q:'What do gill arches do in a fish?',
  a:['They hold the gills open so water can flow over them','They help the fish taste','They are the fish\'s ears'],
  why:'Gill arches are hoops of gristle or bone behind the mouth. One day the front pair will find another use.',
  m:{emaxM:1.15},bonus:'Efficient gills: energy reserve +15%.'},
 shield:{q:'Where did bone first appear in the history of fishes?',
  a:['As armour plates in the skin','Inside the fins','In the backbone'],
  why:'The earliest bone was on the outside: shields and scales on jawless fishes. Bony skeletons inside came later.',
  m:{armor:.06},bonus:'Thicker shield: damage taken -6% more.'},
 g2:{q:'Jaws evolved from a body part that fishes already had. Which one?',
  a:['The front gill arches','The teeth','The skull'],
  why:'The front pair of gill arches hinged forward and became the upper and lower jaws.',
  m:{biteM:1.15},bonus:'Strong hinge: bite +15%.'},
 latline:{q:'What does the lateral line of a fish sense?',
  a:['Movement and pressure in the water','Heat','Taste'],
  why:'A row of tiny sensors along each side feels the ripples made by anything moving nearby.',
  m:{sense:1},bonus:'Fine-tuned: you feel buried hunters from much farther away.'},
 g3:{q:'Bone had begun as armour on the skin. What new thing did the bony fishes do with it?',
  a:['Grew it inside the body, as a skeleton','Grew a shell like a turtle\'s','Turned it back into cartilage'],
  why:'Their inner skeleton of soft cartilage turned to hard, strong bone. Sharks went the other way: their skeletons are cartilage. Most fishes alive today are bony fishes.',
  m:{hpM:1.1,swimM:1.04},bonus:'Dense bone: health +10%, swim +4%.'},
 pouch:{q:'Lungs first appeared in fishes. What were they for?',
  a:['Gulping air when the water ran low on oxygen','Floating up and down','Smelling'],
  why:'Warm, still water holds little oxygen. A pouch off the gut let a fish swallow air at the surface. Floating came later, when the pouch became a swim bladder.',
  m:{lung:.15},bonus:'Bigger pouch: your breath lasts longer still.'},
 g4:{q:'What is inside a lobe fin that an ordinary fish fin does not have?',
  a:['Bones and muscles','Fat','Scales'],
  why:'One bone, then two, then many: the same pattern as the bones in your own arm.',
  m:{accM:1.15},bonus:'Muscular fins: turn and stop 15% faster.'},
 g9:{q:'A 380-million-year-old armoured fish found in Australia held a surprise inside it. What was it?',
  a:['An unborn baby, still joined to its mother','A swallowed shark','A pair of working lungs'],
  why:'The fossil is called Materpiscis, "mother fish". Some placoderms gave birth to live young, long before any reptile or mammal did.',
  m:{hpM:1.1},bonus:'Live young: health +10%.'},
 g10:{q:'Dunkleosteus had no teeth. What did it bite with?',
  a:['Blades of bone on its jaws that rubbed each other sharp','Rows of shark teeth','A beak like a parrot'],
  why:'Its jaw plates ground against each other as they closed, so the edges stayed sharp. It could snap its jaws open in a fiftieth of a second.',
  m:{bite:2},bonus:'Self-sharpening blades: bite +2.'},
 lungs:{q:'In most fishes alive today, the air pouch turned into something else. What?',
  a:['A swim bladder that keeps them afloat','A second stomach','A second heart'],
  why:'Lungs came first. The swim bladder that lets modern fishes hover in the water evolved from them.',
  m:{regenM:1.3},bonus:'Rich blood: you heal 30% faster.'},
 g5:{q:'Tiktaalik could do something the earlier fishes in its family could not. What?',
  a:['Turn its head: it had a neck','Walk about on dry land','Lay eggs'],
  why:'In fishes the skull is joined to the shoulders. Tiktaalik lost that link, so its head could move on its own. It could prop itself up in the shallows, but it could not really walk on land.',
  m:{reachB:3},bonus:'Supple neck: your bite reaches farther.'},
 g6:{q:'Acanthostega was one of the first animals with fingers. How many did it have on each hand?',
  a:['Eight','Five','Two'],
  why:'The earliest limbs had six, seven or eight digits. Five became the usual number later.',
  m:{walkM:1.12},bonus:'Sure-footed: walk +12%.'},
 limbs:{q:'Where did legs with toes first evolve?',
  a:['In the water, among weedy shallows','On dry land','Up in the trees'],
  why:'The first legs were paddles for pushing through weeds and shallows. Walking on land came afterwards.',
  m:{jumpM:1.12},bonus:'Springy legs: jump +12%.'},
 g7:{q:'Why did the early four-legged animals still have to go back to the water?',
  a:['Their soft eggs would dry out on land','They could not breathe air','They needed to drink a lot'],
  why:'Like frog spawn, their eggs had no shell and had to be laid in water.',
  m:{hpM:1.1,walkM:1.05},bonus:'Strong frame: health +10%, walk +5%.'},
 waterproof:{q:'What does waterproof, scaly skin protect a land animal from?',
  a:['Drying out','Getting cold','Being heard by hunters'],
  why:'Skin sealed with tough keratin keeps the water inside the body, so the animal can live far from a pond.',
  m:{armor:.05},bonus:'Tough scales: damage taken -5% more.'},
 shell:{q:'Why can a shelled egg be laid on dry land?',
  a:['It holds its own water and food inside','It is too hard to break','It can float'],
  why:'Inside the shell, thin membranes wrap the embryo in fluid: a private pond.',
  m:{pen:-.05},bonus:'Safe nest: dying costs 5% less of your points.'},
 g8:{q:'Which animals alive today descend from the first amniotes, people included?',
  a:['Reptiles, birds and mammals','Frogs and newts','Sharks and rays'],
  why:'Every reptile, bird and mammal, people included, descends from those small egg-layers.',
  m:{hpM:1.1,biteM:1.1},bonus:'Fully adapted: health and bite +10%.'},
 // the Permian fork: the mammal side and the reptile side of the family
 g11:{q:'Dimetrodon had a sail on its back. Was it a dinosaur?',
  a:['No: it is on the mammal side of the family, closer to you than to any dinosaur','Yes: an early kind of dinosaur','No: it was a big lizard'],
  why:'Dimetrodon lived 40 million years before the first dinosaurs. The opening behind its eye and its teeth of different kinds put it on the line that leads to mammals.',
  m:{biteM:1.1},bonus:'Strong jaw muscles: bite +10%.'},
 toothkinds:{q:'Your teeth come in kinds: cutting teeth at the front, pointed fangs, and wide grinders at the back. Why is that useful?',
  a:['Each kind does a different job: biting, stabbing, chewing','They grow back faster','They keep the mouth cool'],
  why:'Most fish and reptile teeth are all alike. Teeth of different kinds let mammals and their cousins cut and chew food, so they get more out of each meal.',
  m:{up:-.04},bonus:'Good chewing: you use 4% less food.'},
 g12:{q:'Which animals alive today come from the reptile side of the family?',
  a:['Lizards, snakes, turtles, crocodiles and birds','Frogs and salamanders','Cats, dogs and people'],
  why:'Birds are reptiles too: they come from dinosaurs, which come from this side. Frogs are amphibians, and cats, dogs and people are on the mammal side.',
  m:{walkM:1.08},bonus:'Quick legs: walking +8%.'},
 drywater:{q:'How do reptiles and birds save water when they get rid of waste?',
  a:['They make it into a white paste instead of watery pee','They never get rid of waste','They sweat it out'],
  why:'Kidneys that turn waste into a paste, called uric acid, lose very little water. That is the white part of bird droppings.',
  m:{heatM:.85},bonus:'Cool head: the sun builds up 15% more slowly.'},
 grind:{q:'Plants are hard to eat. What helps a plant-eater get food out of leaves?',
  a:['Teeth that grind, and a long gut where tiny microbes break the leaves down','Sharp fangs','A sticky tongue'],
  why:'Leaves are tough and slow to digest. Plant-eaters chew or grind them, and microbes in a big gut do the rest. Edaphosaurus had rows of crushing teeth on its palate.',
  m:{emaxM:1.1},bonus:'Big belly: energy reserve +10%.'}
};
function optById(id){return optOf(id);}
function quizState(id){try{return(G.save.quiz&&G.save.quiz[id])|0;}catch(e){return 0;}}
function quizWon(o){return!!QUIZ[o.id]&&quizState(o.id)===1;}
// does this build have the thing the question is about?
function ownsOpt(b,id){return isGradeId(id)?(gradeOf(id).lvl>0&&hasForm(b,gradeOf(id).i)):!!b.t[id];}
// a question can be asked now: you own the thing, have not mastered it, and are not waiting after a miss
function quizReady(o){if(!QUIZ[o.id])return false;const sv=G.save,st=quizState(o.id);if(st===1||!ownsOpt(sv.build,o.id))return false;
  return st!==2||sv.total>=((sv.quizAt&&sv.quizAt[o.id])||0)+QUIZ_RETRY;}
// stable shuffle per question and per lineage, so the right answer is not always in the same place
function quizOrder(id){const o=[0,1,2];let h=((G.save.seed||7)+quizState(id)*977)>>>0;for(let i=0;i<id.length;i++)h=(Math.imul(h,31)+id.charCodeAt(i))>>>0;
  for(let i=2;i>0;i--){h=(Math.imul(h,1103515245)+12345)>>>0;const j=(h>>>9)%(i+1),t=o[i];o[i]=o[j];o[j]=t;}return o;}
// mastered bonuses for a build, applied by calcStats
function masteryMods(b){const out=[];for(const id in QUIZ){if(quizState(id)!==1||!ownsOpt(b,id))continue;if(!isGradeId(id)&&!traitActive(b,TR[id]))continue;out.push(QUIZ[id].m);}return out;}
