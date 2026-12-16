// The Great Freeze: the end-Ordovician extinction, a survival chapter on the main line between the Ordovician
// Open Sea and the Silurian Reef. Pushed onto the end of the table so older stage indexes (and saves) do not move;
// `next` links put it in its place, and `at` puts it in its place on the map.
STAGES[1].next=[STAGES.length];
STAGES.push(
{id:'freeze',n:'The Great Freeze',per:'Late Ordovician',ma:'about 445 million years ago',era:0,at:1,lv:2,w:420,h:40,sea:4,seed:67,music:'tide',far:'bergs',next:[2],
 ice:1,rays:.03,mid:'keels',midTop:1,midHaze:.15,bubbles:0,pal:{sky:['#a8b8c8','#dce4ec'],water:['#86b0c4','#3a6a88','#122c48'],g:['#8a948c','#6a7470','#4a5250'],r:['#8a94a4','#646e80','#40485a'],far:'#2a4a68'},
 // high banks (cols 70-96, 166-196, 272-300) between deep warm basins (106-156, 206-262, 310-366)
 ground:[[0,10],[24,6],[60,6],[70,22],[96,22],[106,4],[156,4],[166,23],[196,23],[206,3],[262,3],[272,24],[300,24],[310,4],[366,4],[376,12],[420,12]],rough:.5,
 feats:[['mound',130,10,4],['pillar',232,3,8],['mound',338,10,4]],
 deco:[['brach',.07],['bryo',.03],['rockS',.05]],scraps:0,hunger:1.5,startEn:.5,
 spawns:[['conodont',10,410,7],['isotelus',20,410,4],['ortho',106,156,2],['ortho',206,262,2],['ortho',310,366,2],['astraspis',30,300,3],['jelly',40,400,3]],
 // cold water sinks from the surface as you swim (columns 20 to 300), until only the bottoms of the deep basins stay warm
 zones:[{t:'cold',c0:0,c1:420,r0:8,r1:40,sink:1,rmax:32,p0:20,p1:300}],
 bonus:[[26,58,5],[110,152,6],[210,258,6],[314,362,5]],
 cps:[66,162,268,372],exit:412,
 survival:{lifeline:['slowmet','clutch'],
  why:'Scientists think animals that needed little food, or laid huge numbers of eggs, may have bounced back fastest when the ice melted.',
  // the after-chapter cards: why you came through, part by part, and who did not
  safe:'Your body came through whole. Here is why:',
  shrink:'The ice drained the warm shallow seas, and food ran short. Big bodies need the most food, so only the smaller ones of your kind lived.',
  parts:{slowmet:'your body needs 30% less food. When the ice drained the warm shallow seas and food ran short, you lived on scraps while big eaters starved.',
   clutch:'you lay thousands of tiny eggs. Most of them died in the cold, but so many hatched that your kind bounced back fast when the ice melted.'},
  gone:{lines:['About 85 out of every 100 kinds of sea animal died out. It was the first of the five great extinctions.',
    'Whole families of trilobites vanished. Graptolites were nearly wiped out, Astraspis and its kin were gone for good, and many kinds of brachiopods, corals and sponges died.'],
   pics:[['Trilobites','isotelus'],['Astraspis','astraspis'],['Graptolites','grapto'],['Brachiopods','brach'],['Reef corals','coralH'],['Sponges','sponge']]},
  made:{lines:['Small animals that ate little or had many young pulled through. Each of these groups lost kinds too, but lived on.'],
   pics:[['Conodonts','conodont'],['Nautiloids','ortho'],['Sea scorpions','megalo'],['Jellyfish','jelly'],['Your kind','you']]}},
 event:{t:'The great freeze',d:'Ice is growing and the sea is getting cold. The cold sinks deeper as you swim on. Stay down in the deep warm water and dash over the cold banks. Animals that eat little or lay lots of eggs keep their body. Others shrink one size.',
  why:[['Why are so many animals dying?','As the ice grows the sea falls, and the warm shallow seas where most animals live drain away or turn cold. Their homes are simply gone.'],
   ['Why do small eaters do better?','Food runs short. An animal that needs little food can live on scraps while big eaters starve.'],
   ['Why do lots of eggs help?','When most babies die, a big clutch means a few still make it. Laying lots of eggs is like buying lots of raffle tickets.'],
   ['Did it happen all at once?','No. It came in two waves: first the cold, then a second blow when the ice melted and the seas changed again.']]},
 clearTxt:'The ice melts and the seas rise again. Most of the reef builders and trilobites are gone, but the small and frugal swim on.',
 intro:'At the end of the Ordovician, ice covers the south pole and the warm shallow seas drain away. This is the first of the five great extinctions.'}
);
