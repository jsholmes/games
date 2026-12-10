// Body plans as a tree: a made-up side branch off the Jawed fish checks the rules that later waves rely on.
// node test/shot.js desk test/tree.js
module.exports=async(page,{errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const r=await page.evaluate(()=>{const g=window.__game,G=g.G,GR=g.GRADES,TR={};for(const t of g.TRAITS)TR[t.id]=t;
    g.newGame();const b=G.save.build;
    // a side branch: child of the Jawed fish (index 2), drawn like it
    const side={id:'g'+GR.length,n:'Test armoured fish',like:'',hp:30,bite:9,swim:60,walk:4,jump:0,up:.8,w:19,h:9,c:100,req:[],from:2,art:2,plus:'',minus:''};
    GR.push(side);side.i=GR.length-1;side.lvl=3;side.land=0;
    const st=id=>g.optState(b,g.optOf(id),9999),res={};
    b.g=2;b.t={tailfold:1,eyes:1,gills:1,shield:1};
    res.choices=g.childrenOf(2).map(x=>x.id);res.sideId=side.id;res.sideOk=st(side.id);res.mainOk=st('g3');
    g.applyBuy(b,side);
    res.mainLate=st('g3');res.fishapodLate=st('g5');res.pouchLate=st('pouch');res.shieldKept=g.traitActive(b,TR.shield);
    res.line=g.lineOf(b.g);res.has2=g.hasForm(b,2);res.has3=g.hasForm(b,3);
    // the main line still drops the head shield on leaving the water
    const m={g:5,t:{shield:1}};res.mainDrops=!g.traitActive(m,TR.shield);
    GR.pop();return res;});
  ok('a body plan can have several children',r.choices.length>=2&&r.choices.includes('g3')&&r.choices.includes(r.sideId),r.choices);
  ok('both branches can be chosen',r.sideOk==='ok'&&r.mainOk==='ok',r);
  ok('after taking the side branch the main line is out of reach',r.mainLate==='late'&&r.fishapodLate==='late',r);
  ok('a part tied to the other branch is out of reach',r.pouchLate==='late',r);
  ok('the side branch keeps the head shield',r.shieldKept,r);
  ok('lineage runs back to the start',JSON.stringify(r.line)==='[0,1,2,'+(r.line[3])+']'&&r.has2&&!r.has3,r);
  ok('the main line still loses the head shield on land',r.mainDrops,r);
  console.log(out.join('\n'));
};
