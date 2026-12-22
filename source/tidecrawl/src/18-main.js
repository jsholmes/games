// Save slots, main loop, boot, and the window.__game test hook.
// Each player has a slot of their own. Which slot is in use and the sound setting are kept beside the slots.
const OLD_KEY='tidecrawl.save.v1',META_KEY='tidecrawl.meta.v1',SLOTS=4;
// live: G.save belongs to slot cur. pend: the old single save could not be copied into slot 1 yet (storage full),
// so slot 1 reads it where it lies until a save into slot 1 succeeds.
// fam: the family kid (from family.js) whose online save is G.save, or null when a device slot is in use.
const Store={cur:0,live:false,mute:false,pend:false,info:[],fam:null,famOld:null,famNext:null};
const slotLive=()=>Store.live&&!Store.fam;
const slotKey=i=>'tidecrawl.slot'+i+'.v1';
function lsGet(k){try{return window.localStorage.getItem(k);}catch(e){return null;}}
// Writes, then reads back: some browsers and embedded viewers refuse storage without throwing.
function lsSet(k,v){try{window.localStorage.setItem(k,v);return window.localStorage.getItem(k)===v;}catch(e){return false;}}
function lsDel(k){try{window.localStorage.removeItem(k);}catch(e){}}
function freshSave(){return{v:1,name:'',build:newBuild(),ep:0,total:0,cleared:[],seen:{g0:1},kills:{},beaten:{},deaths:0,playT:0,done:0,mute:false,hints:{},stage:0,ctl:'pad',study:{},gseen:{},nudge:{},quiz:{},quizAt:{},tut:0,seed:(Date.now()&0xffff)|1};}
function parseSave(s){try{if(!s)return null;const o=JSON.parse(s);
    if(!o||o.v!==1||!o.build||!(o.build.g>=0&&o.build.g<GRADES.length))return null;
    for(const k in o.build.t)if(!TR[k])delete o.build.t[k];const sv=Object.assign(freshSave(),o);if(!o.gseen){sv.gseen=null;guideInit(sv);}
    // a game finished before the Permian existed (it stopped at the first egg): it goes on from the Red Beds
    if(sv.done&&sv.cleared[8]&&sv.stage===8){const nx=nextOf(8).find(k=>!sv.cleared[k]);if(nx!==undefined)sv.stage=nx;}
    return sv;}catch(e){return null;}}
// Names are drawn with the pixel font, which has plain ASCII only.
function cleanName(s,i){s=String(s||'').replace(/[^\x20-\x7e]/g,'').replace(/\s+/g,' ').trim().slice(0,10);return s||('Player '+(i+1));}
function saveMeta(){return lsSet(META_KEY,JSON.stringify({v:1,cur:Store.cur,moved:Store.pend?0:1,mute:Store.mute}));}
function oldSave(){const o=parseSave(lsGet(OLD_KEY));return o&&(o.total>0||o.build.g>0)?o:null;}
// quiet: no on-screen notice. Before a player has been chosen there is nothing to save.
function saveGame(quiet){if(!Store.live){G.saveOk=G.storeOk!==false;return G.saveOk;}
  if(Store.fam){if(famSwap())return G.saveOk=true;let ok=false;
    // A device slot brought over stays a fallback (loses to any online save) until the kid plays on.
    const js=Store.famOld!=null?JSON.stringify(G.save):null;if(js!==Store.famOld)Store.famOld=null;
    try{ok=Family.save(FAM_ID,G.save,{player:Store.fam.key,fallback:Store.famOld!=null})!==false;}catch(e){}G.saveOk=ok;if(!quiet)G.savedT=ok?1.6:6;return ok;}
  const ok=lsSet(slotKey(Store.cur),JSON.stringify(G.save));G.saveOk=ok;if(!quiet)G.savedT=ok?1.6:6;
  if(ok&&Store.pend&&Store.cur===0){Store.pend=false;saveMeta();}return ok;}
function slotLoad(i){return parseSave(lsGet(slotKey(i)))||(i===0&&Store.pend?oldSave():null);}
function slotInfo(i){const o=slotLive()&&i===Store.cur?G.save:slotLoad(i);
  return o?{name:cleanName(o.name,i),g:o.build.g,stage:clamp(o.stage||0,0,STAGES.length-1),done:!!o.done}:null;}
function slotScan(){Store.info=[];for(let i=0;i<SLOTS;i++)Store.info.push(slotInfo(i));}
function slotEnter(){G.tut=null;G.P=newPlayer();refreshPlayer();saveMeta();slotScan();layout();}
function slotUse(i){if(!(slotLive()&&i===Store.cur)){const o=slotLoad(i);if(!o)return false;saveGame(true);famDrop();G.save=o;o.name=cleanName(o.name,i);Store.cur=i;Store.live=true;}else famDrop();slotEnter();return true;}
function slotNew(i,name){saveGame(true);famDrop();Store.cur=i;Store.live=true;G.save=freshSave();G.save.name=cleanName(name,i);G.save.tut=1;G.save.mute=Snd.mute;saveGame(true);slotEnter();}
function slotRename(i,name){if(slotLive()&&i===Store.cur){G.save.name=cleanName(name,i);saveGame(true);}else{const o=slotLoad(i);if(o){o.name=cleanName(name,i);lsSet(slotKey(i),JSON.stringify(o));}}slotScan();}
function slotErase(i){lsDel(slotKey(i));if(i===0&&Store.pend){Store.pend=false;saveMeta();}if(slotLive()&&i===Store.cur){Store.live=false;G.save=freshSave();G.tut=null;G.P=newPlayer();refreshPlayer();layout();}slotScan();}
// ---- family players: kids from the family's Brainblades account (family/family.js) ----
// When a grown-up has signed in on this device, each kid shows on WHO IS PLAYING? above the device slots.
// A kid's game is saved on this device at once and online in the background, so it follows them to other devices.
const FAM_ID='tidecrawl';
const famOn=()=>{try{return !!(window.Family&&Family.config.supabaseAnonKey);}catch(e){return false;}};
function signedInFam(){try{return famOn()&&Family.signedIn();}catch(e){return false;}}
function famKids(){try{return famOn()?Family.kids():[];}catch(e){return [];}}
let famSelf=false;   // true while the game itself picks a player, so its own change is not handled twice
function famPick(key){famSelf=true;try{Family.choose(key);}catch(e){}famSelf=false;}
// A device slot was picked: forget any family player, and any kid's save still loading.
function famDrop(){G.famWait=null;let p=null;try{p=famOn()&&Family.player();}catch(e){}Store.famNext=null;Store.famOld=null;if(Store.fam||(p&&!p.guest)){Store.fam=null;famPick('guest');}}
function famPeek(k){try{const d=Family.peek(FAM_ID,k.key);return d?parseSave(JSON.stringify(d)):null;}catch(e){return null;}}
function famInfo(k){const o=Store.fam&&Store.fam.key===k.key&&Store.live?G.save:famPeek(k);
  return o?{name:cleanName(k.name,0),g:o.build.g,stage:clamp(o.stage||0,0,STAGES.length-1),done:!!o.done}:null;}
// then: 'map' goes on to play (or starts a new game), 'title' just gets ready.
function famEnter(k,then){if(G.famWait&&G.famWait.key===k.key)return;saveGame(true);famPick(k.key);G.famWait=k;
  const done=d=>{if(G.famWait!==k)return;G.famWait=null;let sv=d?parseSave(JSON.stringify(d)):null,old=false;
    if(!sv){// First time here: a device slot with the same name becomes theirs, unless an online save turns up later.
      const want=cleanName(k.name,0).toLowerCase();
      for(let i=0;i<SLOTS&&!sv;i++){const o=slotLoad(i);if(o&&cleanName(o.name,i).toLowerCase()===want){sv=o;old=true;}}}
    Store.fam={key:k.key,id:k.id,name:k.name};Store.famOld=null;Store.famNext=null;
    if(sv){sv.name=cleanName(k.name,0);G.save=sv;Store.live=true;
      // A slot brought over earlier (maybe offline, before a reload) is still only a fallback until the kid plays on.
      let fb=old;if(!fb)try{fb=Family.isFallback(FAM_ID,k.key);}catch(e){}
      if(fb){Store.famOld=JSON.stringify(G.save);if(old)try{Family.save(FAM_ID,G.save,{player:k.key,fallback:true});}catch(e){}}}
    else{G.save=freshSave();Store.live=false;}
    slotEnter();
    if(then==='map'){if(Store.live){sfx('open');toMap();}else famNew();}};
  try{Family.load(FAM_ID).then(done,()=>done(null));}catch(e){done(null);}}
// A newer save from another device replaced this kid's save here: use it (between stages, not mid-run).
function famReplaced(e){if(Store.fam&&e&&e.gameId===FAM_ID&&e.key===Store.fam.key){Store.famNext=e.data;Store.famOld=null;famSwap();}}
function famSwap(){if(!Store.famNext)return false;if(!Store.fam){Store.famNext=null;return false;}if(G.state!=='title'&&G.state!=='map'&&G.state!=='slots')return true;   // in a run (or paused): don't save over the newer game, swap later
  const sv=parseSave(JSON.stringify(Store.famNext));Store.famNext=null;if(sv){sv.name=cleanName(Store.fam.name,0);G.save=sv;Store.live=true;slotEnter();}return true;}
function famNew(){G.save=freshSave();G.save.name=cleanName(Store.fam.name,0);G.save.tut=1;G.save.mute=Snd.mute;Store.live=true;saveGame(true);slotEnter();
  sfx('open');if(Lay.touch)openCtl('intro');else introCard();}
function famLeave(){G.famWait=null;if(!Store.fam)return;if(!Store.famNext)saveGame(true);Store.famNext=null;Store.famOld=null;Store.fam=null;G.famWait=null;
  const sv=slotLoad(Store.cur);if(sv){sv.name=cleanName(sv.name,Store.cur);G.save=sv;Store.live=true;}else{G.save=freshSave();Store.live=false;}slotEnter();}
// The family's own picker (sign in, sign out, switch): opened from WHO IS PLAYING?.
function famPicked(p){if(famSelf||!p)return;if(p.guest)famLeave();else famEnter(p,'map');}
function famOpen(){if(!famOn())return;try{if(Family.player())Family.showPicker();else Family.whenPlayer().then(famPicked);}catch(e){}}
function toggleMute(){setMute(!Snd.mute);Store.mute=Snd.mute;G.save.mute=Snd.mute;saveMeta();}
// Start-up: find the current player. The single save from before there were slots moves into slot 1, once.
function bootStore(){let meta=null;try{meta=JSON.parse(lsGet(META_KEY)||'null');}catch(e){}
  if(!meta||!meta.moved){const o=oldSave();let done=true;
    if(o&&!lsGet(slotKey(0))){o.name=cleanName(o.name,0);done=lsSet(slotKey(0),JSON.stringify(o));}
    // Recorded as moved only when the copy is seen to be there. If it could not be written (storage full),
    // slot 1 goes on reading the old save and the move is tried again on the next visit.
    Store.pend=!done;meta={v:1,cur:meta?meta.cur|0:0,moved:done?1:0,mute:meta?!!meta.mute:!!(o&&o.mute)};lsSet(META_KEY,JSON.stringify(meta));}
  Store.cur=clamp(meta.cur|0,0,SLOTS-1);Store.mute=!!meta.mute;
  const sv=slotLoad(Store.cur);if(sv){sv.name=cleanName(sv.name,Store.cur);G.save=sv;Store.live=true;}else{G.save=freshSave();Store.live=false;}
  slotScan();}
function step(){G.tick++;G.time+=DT;if(G.state!=='play')return;if(G.hitstop>0){G.hitstop-=DT;return;}G.save.playT+=DT;updateWorld();
  if(G.bot)botStep();
  if((G.tick%1800)===0)saveGame();}
function render(dt){
  // A newer save from another device that waited for the run to end is used as soon as the map (or title, or players) shows, before another stage can start.
  if(Store.famNext&&(G.state==='map'||G.state==='title'||G.state==='slots'))famSwap();
  switch(G.state){
  case'play':drawWorld();if(G.lastSwim)drawLastSwim();else{drawHUD();drawEvoMoment();}break;
  case'title':drawTitle(dt);break;case'slots':drawSlots(dt);break;case'name':drawName(dt);break;case'ctl':drawCtl(dt);break;case'map':drawMap(dt);break;case'evolve':drawEvolve(dt);break;case'guide':drawGuide(dt);break;
  case'pause':drawPause(dt);break;case'dead':drawDead(dt);break;case'clear':drawClear(dt);break;case'card':drawCard(dt);break;case'victory':drawVictory(dt);break;}}
let lastT=0,acc=0;
function frame(t){requestAnimationFrame(frame);let dt=(t-lastT)/1000;lastT=t;if(!(dt>0))dt=0;if(dt>.1)dt=.1;if(document.hidden)return;
  const t0=performance.now(),was=G.state;
  if(G.slow>0&&G.state==='play'){G.slow-=dt;dt*=.35;}acc+=dt*G.timeScale;let n=0;while(acc>=DT&&n<8){step();acc-=DT;n++;}if(n>=8)acc=0;
  // a key that opened a menu from play (Escape is both PAUSE and BACK, Enter both EVOLVE and OK) must not also act in that menu
  if(was==='play'&&G.state!=='play'){Input.press.ok=0;Input.press.back=0;}
  if(take('mute'))toggleMute();
  render(dt);musicTick();
  const p=Input.press;if(was!=='play'||G.state!=='play'){for(const k in p)p[k]=0;}else{p.ok=0;p.back=0;if(n>0){p.bite=0;p.dash=0;}}
  Input.click=null;Input.scroll=0;Input.tapUp=null;
  const cpu=performance.now()-t0,pf=G.perf;pf.n++;pf.sum+=dt*1000;pf.max=max(pf.max,dt*1000);pf.cpu+=cpu;pf.cpuMax=max(pf.cpuMax||0,cpu);
  if(Lay.touch&&(G.tick&31)===0){drawPadButtons();const tb=tutBtn(),bl=(G.tick>>5)&1;$('bE').style.filter=(G.canEvo||tb==='bE')&&G.state==='play'&&!G.lastSwim&&bl?'brightness(1.5)':'';
    $('bA').style.filter=tb==='bA'&&bl?'brightness(1.7)':'';$('bB').style.filter=tb==='bB'&&bl?'brightness(1.7)':'';
    $('bG').style.filter=G.newSeen>0&&G.time-(G.newT||0)<15&&G.state==='play'&&!G.lastSwim&&((G.tick>>5)&1)?'brightness(1.6)':'';
    $('bG').classList.toggle('glow',G.state==='play'&&!G.tut&&!G.lastSwim&&nudgeGlow());}
  if(G.savedT>0)G.savedT-=dt;}
// Leaving the window pauses the game, but not during the last swim: nothing can hurt you there, and "Back to map" in
// the pause menu would quietly cancel the die-out.
function awayPauses(){return G.state==='play'&&!G.lastSwim;}
document.addEventListener('visibilitychange',()=>{if(document.hidden){Input.held={};if(awayPauses())openPause();saveGame();}else{lastT=performance.now();acc=0;}});
window.addEventListener('blur',()=>{if(awayPauses()&&!G.bot)openPause();});
window.addEventListener('pagehide',()=>saveGame());
// ---- boot ----
buildItems();
G.storeOk=lsSet('tidecrawl.probe','1');bootStore();
if(famOn()){try{Family.hideBadge();Family.onPlayerChange(famPicked);Family.onSaveReplaced(famReplaced);const p=Family.signedIn()&&Family.player();
  // A kid was playing last time: their online save loads behind the title screen.
  if(p&&!p.guest&&famKids().some(k=>k.key===p.key)){Store.live=false;G.save=freshSave();famEnter(p,'title');}}catch(e){}}setMute(Store.mute);G.P=newPlayer();refreshPlayer();
try{if(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches)setMode('touch');}catch(e){}
layout();G.state='title';music('title');requestAnimationFrame(frame);
// ---- test hook (harmless for players: nothing calls it) ----
window.__held=o=>{Input.held=Object.assign({},o);};
window.Input_dbg=()=>{const o={};for(const k in Input.held)if(Input.held[k])o[k]=1;return o;};
window.__game={txtW,REGIONS,quickCards:v=>{CARD_QUICK=!!v;},spawnEnemy,G,guardOn,closeVictory,isWater,warmK,laySpot,eggKind,respawn,Input,whyCard,cardObj:()=>CARD,setCtl,survivalCards,refreshPlayer,zoneBot,reachable,lateWhy,spentOn,cousinFor,awayPauses,DIEOUT,card:()=>CARD&&{title:CARD.title,lines:CARD.lines,pics:CARD.pics&&CARD.pics.length,sel:CARD.sel,n:CARD.choices?CARD.choices.length:0},mapSel:()=>MAP.sel,nextOf,prevOf,stageLock,bottleneck,zoneTop,optOf,optState,childrenOf,applyBuy,lineOf,hasForm,traitActive,audio:()=>({ctx:Snd.ac&&Snd.ac.state,tune:Snd.tune,pos:MUS.M&&MUS.M.pos,step:MUS.M&&MUS.M.step,tier:MUS.tier,order:MUS.M&&MUS.M.order&&MUS.M.order.map(o=>o.id).join(' ')}),music,sprOf,playerSprites,DECO,RNG,ITEM,STAGES,SPECIES,TRAITS,GRADES,
  state:()=>G.state,view:()=>({W,H,SCALE,DPR,touch:Lay.touch,split:Lay.split}),
  newGame(){Store.cur=0;Store.live=true;G.save=freshSave();G.save.name='Tester';G.tut=null;G.P=newPlayer();refreshPlayer();G.state='map';MAP.sel=0;},
  Store,SL,CT,NM,TI,famEnter,famLeave,famKids,slotRows,KID0,slots(){slotScan();return Store.info;},slotNew,slotUse,slotErase,tutOn(){G.tutWant=true;startStage(0);},tutStep:()=>G.tut?TUT_STEPS[G.tut.i]:null,tutDone,openCtl,openSlots,openName,
  start(i){startStage(i);},fgFeet:()=>{const st=G.st;if(!st.fg)return[];return st.fg.filter(f=>!f.tall).map(f=>({x:round(f.x-G.cam.x*1.25),w:f.w,h:f.h,foot:fgFoot(st,f,G.cam),floor:round(f.home-G.cam.y)})).filter(f=>f.x<W&&f.x+f.w>0);},grant(n){G.save.ep+=n;G.save.total+=n;},
  buy(id){const o=optOf(id);const s=optState(G.save.build,o,G.save.ep);if(s!=='ok')return s;doBuy(o);return'ok';},
  unlock(n){for(let i=0;i<n;i++)G.save.cleared[i]=1;},
  fast(n){for(let i=0;i<n;i++)step();},
  tp(col){const P=G.P;P.x=col*T;const st=G.st;P.y=min(st.floor[col]*T-P.h/2-1,max(st.wt[col]+20,st.floor[col]*T-40));G.cam.x=clamp(P.x-W/2,0,st.pw-W);},
  hurt(e){G.god=false;G.P.inv=0;hurtPlayer(9999,G.P.x-5,e);},
  god(v){G.god=v;},bossKill(){const b=G.boss;if(b&&!b.dead){b.hp=0;killEnemy(b);}},vic:()=>G.vic,fall:()=>G.fall,kill(){G.god=false;G.P.inv=0;hurtPlayer(9999,G.P.x-5,null);},clear(){stageClear();},end(){ending();},
  map(sel){G.state='map';MAP.sel=sel||0;},guide(sel){openGuide('map');GD.sel=sel||0;},evo(tab,sel){openEvolve(G.state==='play'?'play':'map');EV.tab=tab;EV.sel=sel;},seeAll(){for(const k in SPECIES)G.save.seen[k]=1;},
seed(v){rnd.seed(v);},scale(v){G.timeScale=v;},perf(){const p=G.perf,o={frames:p.n,avgMs:p.sum/max(1,p.n),maxMs:p.max,cpuAvg:p.cpu/max(1,p.n),cpuMax:p.cpuMax};G.perf={n:0,sum:0,max:0,cpu:0,cpuMax:0};return o;},
  run(n){let k=0;for(;k<n;k++){if(G.state==='play'){step();}else{if(G.state==='title'&&G.save.done||G.botEnd)break;G.tick++;botAdvance();}}
    const sv=G.save;return{steps:k,log:G.botLog,state:G.state,stage:G.stageIdx,grade:sv.build.g,ep:sv.ep,total:sv.total,deaths:sv.deaths,mins:+(sv.playT/60).toFixed(1),done:sv.done,x:G.P?round(G.P.x/T):0,hp:G.P?round(G.P.hp):0,traits:Object.keys(sv.build.t).join(','),end:!!G.botEnd};},
  bot(v){G.bot=v;G.botEnd=0;if(v)G.botS={t:0,stuck:0,lx:0,mode:''};},openEvolve(){openEvolve(G.state==='play'?'play':'map');},setMode,Input,Lay,EV,GD,guideNewCount,guideUnread,nudgeGlow,nudgeSv,quizPage,openQuiz,guideList,guideRows,parseSave,QUIZ,TIPS,kindOf,evoGoto,shellOf,hitEnemy,cracksShells,MOLT,SHELL_WHY,saveGame,
  rects(){const o={};for(const id of['c','stk','bA','bB','bE','bP','bG']){const el=$(id),r=el.getBoundingClientRect(),cs=getComputedStyle(el);o[id]={x:round(r.left),y:round(r.top),w:round(r.width),h:round(r.height),shown:cs.display!=='none'&&r.width>0};}return o;}};
