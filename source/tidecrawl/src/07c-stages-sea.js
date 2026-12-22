// Stage table (sea route). Added after the land era so the older stage indexes (and saves) do not move.
// next: the stages a cleared stage opens. Stages without it open the one after them in the table.
STAGES[3].next=[4,STAGES.length];   // the Devonian Reef forks: river mouth (land route) or open sea (sea route)
STAGES[8].next=[];
STAGES.push(
{id:'dying',n:'The Dying Seas',per:'Late Devonian',ma:'about 372 to 359 million years ago',era:0,route:'sea',next:[],lv:4,w:460,h:40,sea:4,seed:59,music:'reef',far:'reef',
 tex:{r:'bleach',g:'bleach'},fg:'ghost',fgCol:'#3a4248',mid:'deadwall',midHaze:.5,swim:['fish',2],pal:{sky:['#9aa8b8','#c8d0d8'],water:['#8a8c6c','#585a48','#2c2e2a'],g:['#9a9278','#6e6a5a','#4a4840'],r:['#8a7a6a','#5e544c','#3c3634'],far:'#3e4034'},
 ground:[[0,8],[30,6],[56,26],[84,26],[92,6],[150,6],[160,27],[186,27],[196,5],[262,5],[272,28],[296,28],[306,6],[370,6],[380,28],[402,28],[412,8],[460,10]],rough:.4,
 feats:[['pillar',120,3,8],['mound',224,12,4],['pillar',336,4,9],['mound',430,10,4]],
 deco:[['crinoid',.05],['sponge',.04],['algae',.03],['rockS',.06]],scraps:0,hunger:2,startEn:.6,
 spawns:[['ammon',10,440,4],['bothrio',10,440,4],['cheiro',10,440,5],['dipterus',30,440,3],['clado',100,440,2],['cocco',150,440,2]],
 // dead water fills each gap between the banks, rising as you go (columns 40 to 190) until only a thin strip
 // under the surface is left: each gap becomes a held breath from bank to bank
 zones:[{t:'dead',c0:0,c1:52,r0:37,r1:40,rise:1,rmin:14,p0:20,p1:190},{t:'dead',c0:88,c1:156,r0:37,r1:40,rise:1,rmin:6,p0:40,p1:190},
  {t:'dead',c0:190,c1:266,r0:37,r1:40,rise:1,rmin:6,p0:40,p1:190},{t:'dead',c0:300,c1:376,r0:37,r1:40,rise:1,rmin:6,p0:40,p1:190},
  {t:'dead',c0:406,c1:460,r0:37,r1:40,rise:1,rmin:6,p0:40,p1:190}],bonus:[[96,146,5],[200,258,6],[310,366,6]],
 cps:[70,172,284,390],exit:452,
 // last: the column, just past the last bank, where a line that dies out here starts its last swim (13d-lastswim.js)
 survival:{dieOut:1,last:408,lifeline:['pouch','lungs','slowmet'],
  why:'Fish that could gulp air or live on very little came through best. The biggest bodies did worst.',
  safe:'Your body came through whole. Here is why:',
  shrink:'The water ran out of oxygen and food grew scarce. Big bodies need the most of both, so only the smaller ones of your kind lived.',
  parts:{pouch:'when the water lost its oxygen, you could gulp air at the surface and keep breathing while gill-only fish choked.',
   lungs:'the air above the water was still fine. You breathed it freely, so dead water could not suffocate you.',
   slowmet:'your body needs 30% less food. When the dying seas grew empty, you got by on scraps while big eaters starved.'},
  gone:{lines:['About 3 out of every 4 kinds of animal died out, in waves over millions of years.',
    'Every placoderm and every armoured jawless fish was gone by the end. The great reefs collapsed, and all but one group of trilobites died.'],
   pics:[['Placoderms','cocco'],['Armoured jawless','atele'],['Reef builders','strom'],['Reef corals','coralT'],['Trilobites','trilo']]},
  made:{lines:['Sharks, ray-finned fish, lungfish and other lobe-finned fish came through, and ammonoids only just. Fish like these fill the seas to this day.'],
   pics:[['Sharks','clado'],['Ray-finned fish','cheiro'],['Lungfish','dipterus'],['Lobe-fins','eusthen'],['Ammonoids','ammon']]}},
 event:{t:'The seas are dying',d:'Dead water rises as you swim. Rest on the high banks to breathe. Food hides in the deep. Air-gulpers and slow eaters keep their body; others shrink one size.',
  why:[['Is this the same dead water as on the reef?','Yes, but worse. It came back again and again over millions of years, each time spreading further over the warm shallow seas.'],
   ['Why did it keep coming back?','Scientists think the new forests on land kept washing soil into the sea. It fed blooms of algae that rotted and used up the oxygen. The climate swung between warm and cold, too.'],
   ['Why are the high banks safe?','Near the surface, waves keep mixing air into the water. The deep water is the first to die.'],
   ['Why are big animals in more trouble?','A big body needs more oxygen and more food. When both run short, the big ones run out first.']]},
 clearTxt:'The reefs are gone, and most of the armoured fish with them. The survivors are small, frugal, or able to breathe air.',
 intro:'Late in the Devonian the seas lose their breath, again and again. This is one of the five great extinctions.'}
);
