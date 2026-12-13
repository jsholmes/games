// Stage table (Permian, wave 3). Built one stage at a time, each played by John and the kids before the next is
// built. The Red Beds follow the Drying Uplands on the land route. New stages go on the end of STAGES so older
// stage numbers, and saved games, never move: a finished game opens on the map with the Red Beds unlocked.
STAGES[8].next=[STAGES.length];
STAGES.push(
{id:'redbeds',n:'Red Beds',per:'Early Permian',ma:'about 290 million years ago',era:1,lv:6,w:470,h:36,sea:null,seed:113,music:'land',far:'flood',walk:1,horizon:22,start:6,needGrade:8,
 tex:{g:'redmud',r:'strata'},fg:'seedfern',fgGap:[220,380],mid:'seedferns',midHaze:.38,swim:['sail',4],swim2:['fly',3],clouds:'puffy',
 pal:{sky:['#9cc4ec','#cce2f2','#f2ead4'],g:['#c4643e','#9a4a30','#6c3424'],r:['#b06a4a','#82483a','#56302a'],far:'#6e8a56',pool:'rgba(120,92,52,.5)'},
 ground:[[0,11],[206,11],[218,15],[250,15],[262,11],[470,11]],rough:.5,
 feats:[['pool',14,30,5],['pool',72,84,4],['pool',112,118,3],['drybed',134,146,2],['drybed',160,170,2],
  // the last deep pool: a channel at its bottom runs under the bank to a spring cave that never dries
  ['pool',192,204,7],['cave',198,226,29,31],['cave',226,248,24,32],
  // a ledge to jump up onto, with shade on top, and a red-rock butte with food on it
  ['step',278,294,2],['butte',316,14,3],
  ['log',176,6,1],['log',300,5,1],['pool',344,374,5]],
 deco:[['walchia',.05],['seedfern',.12],['fernS',.05],['crack',.08],['rockS',.04],['cordai',.015]],
 spawns:[['roach',10,440,8],['milli',10,300,4],['gerobat',6,64,2],['gerobat',330,384,2],['diplo',14,30,2],['diplo',72,84,1],['diplo',344,374,2],
  ['eryops',32,70,1],['eryops',340,384,1],['edapho',60,150,2],['edapho',262,326,1],['edapho',340,388,1],['seymouria',88,140,1],['seymouria',176,256,2],['seymouria',280,330,1],
  ['captorh',40,124,2],['captorh',176,330,3],['captorh',336,384,2],['gnathor',136,144,1],['gnathor',162,168,1],['meganeuropsis',100,200,1],['meganeuropsis',250,360,2],['orthac',228,246,1]],
 boss:{sp:'dimetro',c:418,r:0,a0:394,a1:440,sneak:'run past while it lies cooling in the mud.'},guard:1,bonus:[[346,372,5],[232,246,4],[315,317,2]],
 cps:[44,176,259,382],exit:456,
 // the dry season: out in the open sun you start to pant; shade (thickets, the conifer grove) and water cool you
 heat:[[148,338]],shade:[[178,184],[228,240],[283,291],[332,338]],
 // seed ferns to walk through: food for a grinding mouth
 plants:[[6,70,8],[86,190,10],[206,336,9],[376,392,3]],
 event:{t:'The dry season',d:'The further you go, the drier it gets. Ponds shrink to cracked mud, and out in the open sun you start to pant: rest in shade or water. Food gathers at the last waterhole, and so does everything that hunts.',
  why:[['Why do the ponds dry up?','The land has crowded together into one giant continent, Pangaea. Its weather swings with the seasons: a few months of heavy rain, then months with almost none. In the dry months the sun dries the ponds out.'],
   ['Why is the mud red?','The mud holds iron. When it dries in the air, the iron rusts, just like an old nail, and rust is red. Red rocks like these tell scientists the land was dry for part of every year.'],
   ['Where did the coal swamps go?','The world grew drier, and the great wet forests broke into patches and shrank. Plants with seeds, like early conifers, did better: a seed can wait in dry ground until it rains.'],
   ['How do animals get through the dry months?','Some gather at the last water, where hunters wait for them. The lungfish Gnathorhiza dug into the mud and slept until the rain came back. Scientists have found them curled up in their fossil burrows.']]},
 intro:'Red mud plains under a wide sky. The ponds are shrinking, and something with a sail is basking on the far bank.',
 clearTxt:'The dry seasons grow longer. Over millions of years the plains turn to desert, and the animals that can live with the sun take over.',
 cont:{title:'TO BE CONTINUED',lines:['Your lineage walks on into a drier world.','The next part of the Permian comes in a later update.','Until then, the Red Beds are yours to explore. Not every pool is as shallow as it looks.']}}
);
