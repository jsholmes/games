// Family players: kids from the family account show on WHO IS PLAYING? above the device slots,
// their games are saved online, and a device slot with the same name moves over the first time.
//   node test/shot.js desk test/family.js     (also: phone, land)
// Uses a pretend Supabase and Brainblades server, so nothing leaves the computer.
const http=require('http'),fs=require('fs'),path=require('path');
const SUPA='https://ewyrannakvccsvuuvtpy.supabase.co',API='https://brainblades-api.prue-starfield-cloudflare.workers.dev';
const KIT='11111111-1111-4111-8111-111111111111',ADDIE='22222222-2222-4222-8222-222222222222';
module.exports=async(page,{shot,name,errors})=>{
  const out=[];const ok=(label,cond,extra)=>{out.push((cond?'PASS ':'FAIL ')+label+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!cond)errors.push('check failed: '+label);};
  const NEW=path.resolve(__dirname,'../dist/index.html');
  const srv=http.createServer((q,r)=>{
    if(/\.js(\?|$)/.test(q.url)){r.writeHead(200,{'content-type':'text/javascript'});r.end('');return;}
    r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});r.end(fs.readFileSync(NEW));});
  await new Promise(res=>srv.listen(0,'127.0.0.1',res));const base='http://127.0.0.1:'+srv.address().port+'/tidecrawl/';
  // the pretend cloud, shared by both "devices"
  const cloud={saves:{},puts:0};
  const attach=async(ctx)=>{
    await ctx.route(SUPA+'/**',route=>{const u=new URL(route.request().url());const json=(s,o)=>route.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
      if(u.pathname==='/auth/v1/token')return json(200,{access_token:'tok',refresh_token:'ref',expires_in:3600});
      if(u.pathname==='/rest/v1/rpc/get_my_family')return json(200,[{family_id:'f',role:'parent',member_player_profile_id:null,profiles:[
        {player_profile_id:KIT,display_name:'Kit'},{player_profile_id:ADDIE,display_name:'Addie'}]}]);
      return json(404,{});});
    await ctx.route(API+'/**',async route=>{if(cloud.down)return route.abort();const q=route.request(),m=new URL(q.url()).pathname.match(/learners\/([^/]+)\/games\/([^/]+)\/state$/),k=m[1]+'/'+m[2];
      const cur=cloud.saves[k]||{revision:0,state:null},json=(s,o)=>route.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
      if(q.method()==='GET')while(cloud.slow)await new Promise(r=>setTimeout(r,50));
      if(q.method()==='GET')return json(200,{revision:cur.revision,state:cur.state});
      const b=q.postDataJSON();cloud.puts++;if(b.expectedRevision!==cur.revision)return json(409,{});
      cloud.saves[k]={revision:cur.revision+1,state:b.state};return json(200,{revision:cur.revision+1,state:b.state});});};
  const seed=(extra)=>Object.assign({'family.session':JSON.stringify({access_token:'tok',refresh_token:'ref',expires_at:4e9,email:'grownup@example.com'}),
    'family.kids':JSON.stringify([{key:'kid:'+KIT,id:KIT,name:'Kit'},{key:'kid:'+ADDIE,id:ADDIE,name:'Addie'}])},extra||{});
  const open=async(p,init)=>{await p.addInitScript(init=>{if(init&&!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');for(const [a,b] of Object.entries(init))localStorage.setItem(a,b);}},init);
    await p.goto(base);await p.waitForTimeout(500);};
  const ev=(p,fn,arg)=>p.evaluate(fn,arg),wait=ms=>page.waitForTimeout(ms);
  const st=p=>ev(p,()=>{const g=window.__game,G=g.G;return{state:G.state,live:g.Store.live,fam:g.Store.fam&&g.Store.fam.name,name:G.save.name,ep:G.save.ep,wait:!!G.famWait,
    player:window.Family.player()&&window.Family.player().name,kids:g.famKids().map(k=>k.name),rows:g.slotRows()};});
  const toState=async(p,x)=>{const t0=Date.now();while(Date.now()-t0<4000){if((await ev(p,()=>window.__game.G.state))===x)return true;await p.waitForTimeout(50);}return false;};
  const press=async(p,code)=>{await p.keyboard.down(code);await p.waitForTimeout(90);await p.keyboard.up(code);await p.waitForTimeout(70);};
  const row=async(p,r)=>{for(let i=0;i<12;i++){const c=await ev(p,()=>window.__game.SL.sel);if(c===r)return;await press(p,'ArrowDown');}};
  const players=async(p)=>{await ev(p,()=>{const g=window.__game;g.G.state='title';g.openSlots();});await toState(p,'slots');await p.waitForTimeout(150);};
  let s,p2,ctx2;
  try{
    await attach(page.context());
    // A device that already has Kit in slot 1 (from before family saves), and a grown-up signed in.
    const oldKit={v:1,name:'Kit',ep:42,stage:0,build:{g:0,t:{tailfold:1}},tut:0,ctl:'pad',hints:{tutDone:1}};
    await open(page,seed({'tidecrawl.slot0.v1':JSON.stringify(oldKit),'tidecrawl.meta.v1':JSON.stringify({cur:0})}));
    s=await st(page);ok('signed in: the family kids are listed',s.kids.join()==='Kit,Addie',s);
    ok('no family player yet, so the device slot is still playing',s.live&&!s.fam&&s.name==='Kit'&&s.ep===42,s);
    await players(page);s=await st(page);
    ok('kids come first on WHO IS PLAYING?, then the four slots, then BACK',JSON.stringify(s.rows)===JSON.stringify([100,101,0,1,2,3,4]),s.rows);
    await shot(name+'-family-slots');
    // Kit picks their family row: no online save yet, so the device's Kit moves over
    await row(page,100);await press(page,'Enter');await toState(page,'map');s=await st(page);
    ok('Kit (family) takes over the device save called Kit',s.state==='map'&&s.fam==='Kit'&&s.ep===42&&s.player==='Kit',s);
    await ev(page,()=>window.__game.saveGame(true));
    const rec0=await ev(page,k=>JSON.parse(localStorage.getItem('family.save.'+k+'.tidecrawl')),'kid:'+KIT);
    ok('the moved-over slot stays a fallback until Kit plays on',rec0&&rec0.savedAt===0&&rec0.data.ep===42,rec0&&{savedAt:rec0.savedAt,ep:rec0.data.ep});
    await ev(page,()=>{const g=window.__game;g.G.save.ep=50;g.saveGame(true);});await wait(2200);
    const kitCloud=cloud.saves[KIT+'/tidecrawl'];
    ok("Kit's game went online",!!kitCloud&&kitCloud.state.data.ep===50,kitCloud&&{rev:kitCloud.revision,ep:kitCloud.state.data.ep});
    // Another device saves newer progress for Kit; this device finds out when its own save bumps into it.
    cloud.saves[KIT+'/tidecrawl']={revision:kitCloud.revision+1,state:{savedAt:Date.now()+60000,data:Object.assign({},kitCloud.state.data,{ep:64})}};
    await ev(page,()=>{const g=window.__game;g.G.save.ep=51;g.saveGame(true);});await wait(2400);s=await st(page);
    ok("a newer save from another device replaces Kit's game here instead of being saved over",s.fam==='Kit'&&s.ep===64&&cloud.saves[KIT+'/tidecrawl'].state.data.ep===64,{ep:s.ep,cloud:cloud.saves[KIT+'/tidecrawl'].state.data.ep});
    // In the middle of something (here the controls screen; a paused run is the same) the newer save waits; it is used back on the map.
    await ev(page,()=>{window.__game.G.state='ctl';});
    cloud.saves[KIT+'/tidecrawl']={revision:cloud.saves[KIT+'/tidecrawl'].revision+1,state:{savedAt:Date.now()+120000,data:Object.assign({},kitCloud.state.data,{ep:70})}};
    await ev(page,()=>{const g=window.__game;g.G.save.ep=65;g.saveGame(true);});await wait(2400);s=await st(page);
    ok('mid-run: the newer save does not reset the game',s.state==='ctl'&&s.ep===65,s);
    await ev(page,()=>{window.__game.G.state='map';});await wait(300);s=await st(page);   // just showing the map uses it
    ok('back on the map, the newer save is used',s.ep===70,s);
    await ev(page,()=>{const g=window.__game;g.G.save.ep=50;g.saveGame(true);});await wait(2200);
    ok('the device slot is left as it was',JSON.parse(await ev(page,()=>localStorage.getItem('tidecrawl.slot0.v1'))).ep===42);
    // Addie has nothing anywhere: a new game starts with her name
    await players(page);await row(page,101);await press(page,'Enter');await page.waitForTimeout(600);s=await st(page);
    ok('Addie (family) starts a new game',(s.state==='ctl'||s.state==='card')&&s.fam==='Addie'&&s.name==='Addie'&&s.ep===0,s);
    await players(page);await shot(name+'-family-two');
    // Back to a device slot: the family player becomes "Just play"
    await row(page,0);await press(page,'Enter');await toState(page,'map');s=await st(page);
    ok('a device slot can still be played, and the family badge goes to Just play',!s.fam&&s.name==='Kit'&&s.ep===42&&s.player==='Just play',s);
    // A second device (say the iPad) with only the sign-in, last played as Kit: Kit's online game loads behind the title.
    ctx2=await page.context().browser().newContext({viewport:page.viewportSize()});await attach(ctx2);p2=await ctx2.newPage();
    p2.on('pageerror',e=>errors.push('device 2: '+e.message));
    await open(p2,seed({'family.player':JSON.stringify({key:'kid:'+KIT,id:KIT,name:'Kit'})}));
    for(let i=0;i<40&&(await st(p2)).wait;i++)await p2.waitForTimeout(100);
    s=await st(p2);ok("on another device Kit's online game is ready on the title",s.state==='title'&&s.live&&s.fam==='Kit'&&s.ep===50,s);
    await p2.waitForTimeout(200);await p2.screenshot({path:path.resolve(__dirname,'../shots/'+name+'-family-title.png')});
    // Switching from one kid to another in the family picker saves the one leaving under their own name.
    await ev(page,()=>window.__game.famEnter(window.Family.kids()[0],'map'));await wait(600);
    await ev(page,()=>{window.__game.G.save.ep=77;});
    await ev(page,k=>window.Family.choose(k),'kid:'+ADDIE);await wait(700);s=await st(page);
    const peek=k=>ev(page,k=>{const d=window.Family.peek('tidecrawl',k);return d&&d.ep;},k);
    const kp=await peek('kid:'+KIT),ap=await peek('kid:'+ADDIE);
    ok('switching kids in the picker keeps each save with its own kid',s.fam==='Addie'&&kp===77&&ap===0,{fam:s.fam,kit:kp,addie:ap});
    // A slow connection: picking a device slot while a kid's save is still loading keeps the device slot.
    cloud.slow=true;await players(page);await row(page,100);await press(page,'Enter');await wait(200);
    s=await st(page);ok('a slow kid load shows as loading',s.wait,s);
    await row(page,0);await press(page,'Enter');await toState(page,'map');cloud.slow=false;await wait(900);s=await st(page);
    ok('a device slot picked while loading stays, and the late load is ignored',s.state==='map'&&!s.fam&&!s.wait&&s.name==='Kit'&&s.ep===42&&s.player==='Just play',s);
    // Same, but "Just play" picked in the family picker while the first kid is still loading.
    cloud.slow=true;await players(page);await row(page,100);await press(page,'Enter');await wait(200);
    await ev(page,()=>window.Family.choose('guest'));cloud.slow=false;await wait(900);s=await st(page);
    ok('Just play picked while loading cancels the kid',!s.fam&&!s.wait&&s.name==='Kit'&&s.ep===42,s);
    // Kit is playing; Addie is picked but still loading; picking Kit again keeps Kit.
    await ev(page,()=>window.__game.famEnter(window.Family.kids()[0],'map'));await wait(600);
    cloud.slow=true;await players(page);await row(page,101);await press(page,'Enter');await wait(200);
    await row(page,100);await press(page,'Enter');await toState(page,'map');cloud.slow=false;await wait(900);s=await st(page);
    ok('picking the playing kid again cancels the other kid still loading',s.fam==='Kit'&&!s.wait&&s.player==='Kit',s);
    // A newer save waiting for Kit, then a device slot is picked: nothing breaks and the slot plays.
    await ev(page,()=>{const g=window.__game;g.Store.famNext=g.G.save;g.G.state='ctl';g.slotUse(0);g.G.state='map';});await wait(300);s=await st(page);
    ok('a waiting save is dropped when a device slot is picked',!s.fam&&s.name==='Kit'&&s.ep===42&&(await ev(page,()=>window.__game.Store.famNext))===null,s);
    // Offline: a device slot moved over for Addie stays a fallback after a reload, until she plays on.
    {cloud.down=true;const ctx3=await page.context().browser().newContext({viewport:page.viewportSize()});await attach(ctx3);const p3=await ctx3.newPage();
      const oldAd={v:1,name:'Addie',ep:30,stage:0,build:{g:0,t:{tailfold:1}},tut:0,ctl:'pad',hints:{tutDone:1}};
      await open(p3,seed({'tidecrawl.slot1.v1':JSON.stringify(oldAd),'tidecrawl.meta.v1':JSON.stringify({cur:1})}));
      const enterAd=async()=>{await players(p3);await row(p3,101);await press(p3,'Enter');await toState(p3,'map');};
      const fb=()=>ev(p3,k=>JSON.parse(localStorage.getItem('family.save.'+k+'.tidecrawl')),'kid:'+ADDIE);
      await enterAd();ok('offline: the device Addie moves over as a fallback',(await fb()).savedAt===0);
      await p3.reload();await p3.waitForTimeout(500);await enterAd();s=await st(p3);
      ok('after a reload the moved-over game opens again',s.fam==='Addie'&&s.ep===30,s);
      await ev(p3,()=>window.__game.saveGame(true));
      ok('saving with no new progress keeps it a fallback, so it cannot beat her online game',(await fb()).savedAt===0,(await fb()).savedAt);
      await ev(p3,()=>{const g=window.__game;g.G.save.ep=31;g.saveGame(true);});
      ok('real progress makes it count',(await fb()).savedAt>0);
      await ctx3.close();cloud.down=false;}
    // Not signed in: no kid rows, a SIGN IN button next to BACK, and the slots work as before
    await ev(page,()=>{localStorage.removeItem('family.session');});await players(page);s=await st(page);
    ok('signed out: only the device slots',s.kids.length===0&&JSON.stringify(s.rows)==='[0,1,2,3,4]',s.rows);
    await shot(name+'-family-signedout');
  }finally{if(ctx2)await ctx2.close();srv.close();}
  // the browser logs the pretend server's expected 409 (two devices saved at once); that one is not a problem
  for(let i=errors.length-1;i>=0;i--)if(/status of 409|ERR_FAILED/.test(errors[i]))errors.splice(i,1);
  console.log(out.join('\n'));
};
