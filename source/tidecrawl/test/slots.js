// Save slots: the single save from before slots moves into slot 1, players stay apart, rename and erase work,
// and a browser that refuses storage can still play.
//   node test/shot.js desk test/slots.js      (keyboard; serves the previous build and this one from one local origin)
// OLD=<path to the build before slots> overrides the default, which is the copy published in the games repo.
const http=require('http'),fs=require('fs'),path=require('path');
module.exports=async(page,{shot,name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const OLD=process.env.OLD||path.resolve(__dirname,'fixtures/before-slots.html'),NEW=path.resolve(__dirname,'../dist/index.html');
  const srv=http.createServer((q,r)=>{// the page registers the site's offline service worker (sw.js); give it an empty one
    if(/\.js(\?|$)/.test(q.url)){r.writeHead(200,{'content-type':'text/javascript'});r.end('');return;}
    const f=q.url.indexOf('/old')===0?OLD:NEW;r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});r.end(fs.readFileSync(f));});
  await new Promise(res=>srv.listen(0,'127.0.0.1',res));const base='http://127.0.0.1:'+srv.address().port;
  const ev=(fn,arg)=>page.evaluate(fn,arg);const wait=ms=>page.waitForTimeout(ms);
  const press=async(code,ms)=>{await page.keyboard.down(code);await wait(ms||90);await page.keyboard.up(code);await wait(70);};
  const st=()=>ev(()=>{const g=window.__game,G=g.G;return{state:G.state,live:g.Store.live,cur:g.Store.cur,name:G.save.name,g:G.save.build.g,ep:G.save.ep,t:Object.keys(G.save.build.t).join(','),ctl:G.save.ctl,tut:G.save.tut,
    study:Object.keys(G.save.study||{}).length,storeOk:G.storeOk,slots:g.slots().map(o=>o&&o.name)};});
  const ls=k=>ev(k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},k);
  const toState=async(x)=>{const t0=Date.now();while(Date.now()-t0<3000){if((await ev(()=>window.__game.G.state))===x)return true;await wait(50);}return false;};
  // the players screen, driven with the keyboard: move to a row, move to a column (0 row, 1 NAME, 2 X)
  const players=async()=>{await ev(()=>{const g=window.__game;g.G.state='title';g.openSlots();});await toState('slots');await wait(120);};
  const row=async(r)=>{for(let i=0;i<8;i++){const c=await ev(()=>window.__game.SL.sel);if(c===r)return;await press(c<r?'ArrowDown':'ArrowUp');}};
  const col=async(x)=>{for(let i=0;i<4;i++){const c=await ev(()=>window.__game.SL.x);if(c===x)return;await press('ArrowRight');}};
  const typeName=async(nm)=>{await toState('name');if(nm)await page.keyboard.type(nm,{delay:20});await page.keyboard.press('Enter');await wait(250);};
  const throughCard=async()=>{await toState('card');await wait(120);await press('Enter');await wait(200);await press('Enter');await toState('play');await wait(150);};
  const newPlayer=async(r,nm)=>{await row(r);await col(0);await press('Enter');await typeName(nm);await throughCard();};
  const erase=async(r)=>{await row(r);await col(2);await press('Enter');await wait(220);await press('ArrowLeft');await press('Enter');await wait(250);};
  const rename=async(r,nm)=>{await row(r);await col(1);await press('Enter');await typeName(nm);await toState('slots');};
  const endLesson=(pts)=>ev(pts=>{const g=window.__game;g.tutDone(true);g.grant(pts);g.saveGame(true);},pts);
  let s;
  try{
  // ---------- A. the old single save moves into slot 1 ----------
  await page.goto(base+'/old.html');await wait(500);
  const made=await ev(()=>{const g=window.__game;g.newGame();g.grant(200);for(const id of['tailfold','eyes','g1'])g.buy(id);g.G.save.study={halluci:3,marrella:1};g.G.save.quiz={g1:1};g.G.save.ctl='tap';g.G.save.stage=1;g.G.save.cleared=[1];
    return{saved:g.saveGame(true),slots:typeof g.slots};});
  const old=await ls('tidecrawl.save.v1');
  ok('the previous build wrote a single save (and has no slots)',made.saved===true&&made.slots==='undefined'&&!!old&&old.build.g===1,{made,g:old&&old.build.g});
  await page.goto(base+'/new.html');await wait(600);s=await st();
  ok('this build opens with that game as Player 1',s.state==='title'&&s.live&&s.cur===0&&s.name==='Player 1'&&s.g===1&&s.t==='tailfold,eyes'&&s.ep===old.ep&&s.ctl==='tap'&&s.study===2,s);
  ok('a player with progress is not sent back through the tutorial',s.tut===0,s.tut);
  const s0=await ls('tidecrawl.slot0.v1'),meta=await ls('tidecrawl.meta.v1');
  ok('slot 1 holds the moved game; the old save is left alone as a backup',!!s0&&s0.build.g===1&&s0.quiz.g1===1&&!!(await ls('tidecrawl.save.v1'))&&meta&&meta.moved===1,{meta});
  await shot(name+'-slots-migrated-title');
  // from the title with the keyboard: down to Players, Enter
  await press('ArrowDown');await press('Enter');ok('Players opens from the title',await toState('slots'));
  // rename: the moved game is called Player 1 until someone says whose it is
  await row(0);await col(1);await press('Enter');await toState('name');
  ok('NAME opens the name field with the current name in it',await page.inputValue('#nmi')==='Player 1',await page.inputValue('#nmi'));
  await typeName('Dad');await toState('slots');s=await st();
  ok('renaming keeps the game and changes the name',s.live&&s.name==='Dad'&&s.g===1&&(await ls('tidecrawl.slot0.v1')).name==='Dad',s);
  await row(0);await col(2);await press('Enter');await wait(220);await shot(name+'-slots-confirm');
  await press('Enter');await wait(200);s=await st();ok('the erase question defaults to keeping the game',s.live&&s.name==='Dad',s.name);
  await erase(0);s=await st();
  ok('erasing the current player leaves nobody playing',!s.live&&s.slots.every(o=>!o),s);
  await page.reload();await wait(600);s=await st();
  ok('an erased game does not come back from the old save',!s.live&&s.slots.every(o=>!o)&&s.state==='title',s);

  // ---------- A2. storage too full to take the copy: the old game stays reachable and the move is tried again ----------
  await ev(old=>{localStorage.clear();localStorage.setItem('tidecrawl.save.v1',JSON.stringify(old));},old);
  await page.addInitScript(()=>{if(location.search.indexOf('full')<0)return;const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(String(k).indexOf('tidecrawl.slot')===0)throw new Error('QuotaExceededError');return set.call(this,k,v);};});
  await page.goto(base+'/new.html?full');await wait(600);s=await st();
  let m2=await ls('tidecrawl.meta.v1');
  ok('copy refused: the old game is still offered as Player 1',s.live&&s.name==='Player 1'&&s.g===1&&s.ep===old.ep&&s.slots[0]==='Player 1',s);
  ok('copy refused: the move is not recorded as done',!!m2&&m2.moved===0&&!(await ls('tidecrawl.slot0.v1'))&&!!(await ls('tidecrawl.save.v1')),m2);
  await page.goto(base+'/new.html');await wait(600);s=await st();m2=await ls('tidecrawl.meta.v1');
  ok('next visit, with room: the move completes',s.live&&s.name==='Player 1'&&s.g===1&&!!(await ls('tidecrawl.slot0.v1'))&&m2.moved===1,{s:s.name,m2});
  await players();await erase(0);await page.reload();await wait(600);s=await st();ok('and an erase after that still sticks',!s.live&&s.slots.every(o=>!o),s.slots);

  // ---------- B. several players ----------
  await press('Enter');await typeName('Kit');await throughCard();
  s=await st();ok('Kit starts in slot 1 with the tutorial waiting',s.state==='play'&&s.name==='Kit'&&s.cur===0&&s.tut===1,s);
  await endLesson(40);await ev(()=>{const g=window.__game;g.buy('tailfold');g.saveGame(true);});
  await players();await newPlayer(1,'Addie the Great and Terrible');
  s=await st();ok('a second player starts fresh in slot 2, name cut to fit',s.state==='play'&&s.name==='Addie the'&&s.cur===1&&s.ep===0&&s.t===''&&s.tut===1,s);
  await endLesson(7);
  let a=await ls('tidecrawl.slot0.v1'),b=await ls('tidecrawl.slot1.v1');
  ok('each has their own save',!!a&&!!b&&a.name==='Kit'&&a.build.t.tailfold===1&&b.name==='Addie the'&&!b.build.t.tailfold&&b.ep===7,{a:a&&[a.name,a.ep],b:b&&[b.name,b.ep]});
  await page.reload();await wait(600);s=await st();
  ok('a reload comes back to whoever played last',s.live&&s.name==='Addie the'&&s.cur===1&&s.ep===7,s);
  await shot(name+'-slots-title-two');
  await players();await shot(name+'-slots-two');
  await row(0);await col(0);await press('Enter');await toState('map');s=await st();
  ok('choosing Kit loads Kit',s.state==='map'&&s.name==='Kit'&&s.cur===0&&s.t==='tailfold',s);
  b=await ls('tidecrawl.slot1.v1');ok('and leaves the other save alone',!!b&&b.name==='Addie the'&&b.ep===7,b&&[b.name,b.ep]);
  // rename someone who is not the one playing
  await players();await rename(1,'Margaryta');s=await st();b=await ls('tidecrawl.slot1.v1');
  ok('renaming another player changes only their name',s.name==='Kit'&&s.slots[1]==='Margaryta'&&!!b&&b.name==='Margaryta'&&b.ep===7,{slots:s.slots,b:b&&[b.name,b.ep]});
  // erase the other player; the one playing is untouched
  await erase(1);s=await st();
  ok('erasing the other player keeps this one',s.live&&s.name==='Kit'&&s.slots[0]==='Kit'&&!s.slots[1]&&!(await ls('tidecrawl.slot1.v1')),s);
  // names: characters the pixel font does not have are dropped; a blank name gets a default
  await newPlayer(1,'Zoë <b>');s=await st();ok('odd characters are dropped from a name',s.name==='Zo <b>'&&s.cur===1,{name:s.name,cur:s.cur});
  await endLesson(1);await players();await newPlayer(3,'');s=await st();ok('a blank name becomes Player and the slot number',s.name==='Player 4'&&s.cur===3,{name:s.name,cur:s.cur});
  await endLesson(1);await players();await wait(150);await shot(name+'-slots-three');

  // ---------- C. a browser that refuses storage ----------
  await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('blocked');};Storage.prototype.getItem=function(){return null;};});
  await page.goto(base+'/new.html?blocked');await wait(600);s=await st();
  ok('blocked storage: the title still works and says so',s.state==='title'&&s.storeOk===false&&!s.live,s);
  await shot(name+'-slots-blocked');
  await press('Enter');await typeName('Guest');await throughCard();
  s=await st();ok('blocked storage: a game can still be played',s.state==='play'&&s.live&&s.name==='Guest',s);
  const sv=await ev(()=>{const g=window.__game;return{r:g.saveGame(false),ok:g.G.saveOk,t:g.G.savedT};});
  ok('blocked storage: saving reports that it failed',sv.r===false&&sv.ok===false&&sv.t>3,sv);
  await ev(()=>{const g=window.__game;g.tutDone(true);g.G.state='title';g.TI.sel=0;});await wait(1300);s=await st();
  ok('blocked storage: the player is still there for this visit',s.live&&s.slots[0]==='Guest',s.slots);
  }finally{srv.close();}
  console.log(out.join('\n'));
};
