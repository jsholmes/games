// Screens: title, map, evolution menu, field guide, pause, death, stage clear, story cards.
// Immediate-mode: each screen draws itself and handles keyboard, stick and pointer in one pass.
const UI={click:null,nav:'',ok:false,back:false,t:0,scroll:0,scrollX:0,fling:null,wheel:0,tap:null};
function uiBegin(dt){UI.click=Input.click;Input.click=null;UI.nav=navDir(dt);UI.ok=take('ok');UI.back=take('back');UI.t+=dt;UI.scroll=Input.scroll;Input.scroll=0;UI.scrollX=Input.scrollX;UI.fling=Input.fling;Input.fling=null;UI.wheel=Input.wheel;Input.wheel=0;UI.tap=Input.tapUp;Input.tapUp=null;
  Input.press.bite=0;Input.press.dash=0;}
function hit(x,y,w,h){const c=UI.click;return!!c&&c.x>=x&&c.x<x+w&&c.y>=y&&c.y<y+h;}
function panel(x,y,w,h,bg,bd){ctx.fillStyle=bd||'#0a0e1c';ctx.fillRect(x,y,w,h);ctx.fillStyle=bg||'#182040';ctx.fillRect(x+1,y+1,w-2,h-2);
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(x+1,y+1,w-2,1);}
function button(x,y,w,h,label,focus,col,dis){x=round(x);y=round(y);panel(x,y,w,h,dis?'#2a2e3c':(col||'#2c5a8c'),focus?'#fff6b0':'#0a0e1c');
  txt(label,x+w/2,y+floor((h-7)/2),dis?'#7a8090':'#ffffff',1,'#0a0e1c');return hit(x,y,w,h);}
function dim(a){ctx.fillStyle='rgba(6,8,20,'+(a||.7)+')';ctx.fillRect(0,0,W,H);}
function fitTxt(s,w){if(txtW(s)<=w)return s;while(s.length>3&&txtW(s+'.')>w)s=s.slice(0,-1);return s+'.';}
// ---------------- title ----------------
const TI={sel:0,x:0,scanAt:-9};
function drawTitle(dt){uiBegin(dt);const st=stageCache.cambrian||(stageCache.cambrian=buildStage(STAGES[0]));
  TI.x+=dt*14;const cam={x:(TI.x%(st.pw-W-40))+20,y:clamp(st.ph-H-30,0,st.ph-H)};drawBG(st,cam,G.time);drawTerrain(st,cam);
  if(!TI.spr)TI.spr=playerSprites({g:0,t:{tailfold:1,eyes:1}});
  blit(TI.spr.f[floor(G.time*5)&3],W*.5+sin(G.time*.7)*W*.2,H*.62+sin(G.time*1.3)*8,cos(G.time*.7)<0);
  ctx.fillStyle='rgba(6,10,30,.35)';ctx.fillRect(0,0,W,H);
  const sc=W>=300?4:3,ty=round(H*.14);txt('TIDECRAWL',W/2,ty+sin(G.time*2)*1.5,'#fff2c0',1,'#123a5c',sc);
  txt('from the sea to the shore',W/2,ty+sc*8+4,'#bfeaff',1,'#0a1c30');
  if(G.time-TI.scanAt>1){slotScan();TI.scanAt=G.time;}
  // One wide button for the obvious thing to do, then the rest two to a row.
  const sv=G.save,wait=G.famWait,live=Store.live&&!wait,any=live||Store.info.some(o=>o)||famKids().length>0,items=[wait?'Loading '+cleanName(wait.name,0)+'...':live?'Continue: '+sv.name:any?'Choose player':'Start'];
  if(live)items.push('Players','How to play');items.push('Sound: '+(Snd.mute?'off':'on'));if(live&&Lay.touch)items.push(ctlLabel());
  const n=items.length;if(TI.sel>=n)TI.sel=0;
  const bw=min(150,W-16),cw=min(96,floor((W-10)/2)),by=round(H*.5),rh=20,k=TI.sel,col=i=>(i-1)&1;
  const pos=i=>i===0?[round(W/2-bw/2),by,bw]:[i===n-1&&!col(i)?round(W/2-cw/2):round(W/2)+(col(i)?1:-cw-1),by+rh*(1+((i-1)>>1)),cw];
  let to=k;
  if(UI.nav==='up'&&k>0)to=k<3?0:k-2;
  if(UI.nav==='down')to=k===0?min(1,n-1):k+2<n?k+2:((k-1)>>1)<((n-2)>>1)?n-1:k;
  if(UI.nav==='left'&&k>0&&col(k))to=k-1;if(UI.nav==='right'&&k>0&&!col(k)&&k+1<n)to=k+1;
  if(to!==k){TI.sel=to;sfx('sel');}
  let act=-1;items.forEach((s,i)=>{const p=pos(i),hue=i===0?'#2f8a5c':s==='How to play'&&!sv.hints.tutDone?'#8a5a2c':'#2c5a8c';
    if(button(p[0],p[1],p[2],17,fitTxt(s,p[2]-6),TI.sel===i,hue)){TI.sel=i;act=i;}});
  if(UI.ok)act=TI.sel;
  if(live)txt(fitTxt(GRADES[sv.build.g].n+', '+STAGES[clamp(sv.stage||0,0,STAGES.length-1)].n,W-8),W/2,by-11,'#c8f4ff',1,'#0a1c30');
  if(G.storeOk===false)txt('This browser will not keep your save.',W/2,4,'#ffb0a0',1,'#200808');
  if(act>=0){const s=items[act];sfx('open');
    if(act===0){if(wait){}else if(live){G.state='map';MAP.sel=clamp(sv.stage||0,0,STAGES.length-1);music('title');drawPadButtons();}else if(any)openSlots();else openName(0,'title');}
    else if(s==='Players')openSlots();else if(s==='How to play'){const at=sv.stage;G.tutWant=true;startStage(0);sv.stage=at;}   // a replay does not move your place on the map
    else if(s.indexOf('Controls')===0)openCtl('title');else toggleMute();}
  txt(Input.mode!=='touch'?'arrows / WASD, Z, X, E':Lay.tap?'touch to move, hold a creature to bite':'stick + buttons',W/2,H-11,'rgba(255,255,255,.6)',1);}
// ---------------- players: one save slot each ----------------
const SL={sel:0,x:0,confirm:-1,csel:1};
// Rows: family kids first (SL.sel = KID0+j), then the device slots (0..SLOTS-1), then BACK (SLOTS).
const KID0=100;
function slotRows(){const r=famKids().map((k,j)=>KID0+j);for(let i=0;i<SLOTS;i++)r.push(i);r.push(SLOTS);return r;}
function openSlots(){slotScan();const kids=famKids(),fj=Store.fam?kids.findIndex(k=>k.key===Store.fam.key):-1;
  SL.sel=fj>=0?KID0+fj:Store.live&&!Store.fam?Store.cur:kids.length?KID0:max(0,Store.info.findIndex(o=>o));SL.x=0;SL.confirm=-1;G.state='slots';sfx('open');drawPadButtons();}
function toMap(){G.state='map';MAP.sel=clamp(G.save.stage||0,0,STAGES.length-1);music('title');drawPadButtons();}
function drawSlots(dt){uiBegin(dt);ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,H);
  txt('WHO IS PLAYING?',W/2,6,'#fff2c0',1,'#402010',W>=260?2:1);
  const kids=famKids(),K=kids.length,rows=slotRows(),fam=famOn(),y0=26,bh=16,rh=min(36,floor((H-y0-bh-8)/(SLOTS+K))),x=6,w=W-12,two=rh>=27;
  if(rows.indexOf(SL.sel)<0)SL.sel=rows[0];
  if(SL.confirm>=0){const o=Store.info[SL.confirm],py=round(H*.36);panel(W/2-110,py,220,54,'#3a1c28','#fff6b0');
    txt(fitTxt('Erase '+(o?o.name:'this')+"'s game for good?",212),W/2,py+8,'#ffd0c0',1);txt('This cannot be undone.',W/2,py+18,'#c8a0a0',1);
    const a=button(W/2-92,py+32,84,16,'Yes, erase',SL.csel===0,'#a03838'),b=button(W/2+8,py+32,84,16,'Keep it',SL.csel===1);
    if(UI.nav==='left'||UI.nav==='right'){SL.csel^=1;sfx('sel');}
    if(a||(UI.ok&&SL.csel===0)){slotErase(SL.confirm);SL.confirm=-1;SL.x=0;sfx('no');}else if(b||UI.back||(UI.ok&&SL.csel===1)){SL.confirm=-1;sfx('sel');}return;}
  const ri=rows.indexOf(SL.sel);
  if(UI.nav==='up'){SL.sel=rows[(ri+rows.length-1)%rows.length];SL.x=0;sfx('sel');}if(UI.nav==='down'){SL.sel=rows[(ri+1)%rows.length];SL.x=0;sfx('sel');}
  if((UI.nav==='left'||UI.nav==='right')&&SL.sel===SLOTS&&fam){SL.x^=1;sfx('sel');}
  // a used row has two small buttons at its right-hand end: NAME (rename) and X (erase)
  if((UI.nav==='left'||UI.nav==='right')&&SL.sel<SLOTS&&Store.info[SL.sel]){SL.x=(SL.x+(UI.nav==='right'?1:2))%3;sfx('sel');}
  let act=-1,del=-1,ren=-1,kid=-1;
  // family kids: their game is saved online, so there is no NAME or X here (grown-ups manage kids in Brainblades)
  for(let j=0;j<K;j++){const k=kids[j],o=famInfo(k),y=y0+j*rh,h=rh-3,on=SL.sel===KID0+j,cur=!!(Store.fam&&Store.fam.key===k.key&&Store.live),
      busy=!!(G.famWait&&G.famWait.key===k.key),nm=cleanName(k.name,0),tag=busy?'loading...':cur?'playing now':'online',sub=o?GRADES[o.g].n+', '+STAGES[o.stage].n:'New player: start here';
    panel(x,y,w,h,cur?'#1f4a46':'#173a3a',on?'#fff6b0':'#0a0e1c');
    if(two){txt(fitTxt(nm,w-80),x+6,y+4,'#fff2c0',0,'#402010');txt(tag,x+w-6,y+4,cur||busy?'#90f090':'#9fe0d0',2);txt(fitTxt(sub,w-14),x+6,y+15,o?'#9fc8f0':'#90f090');}
    else{txt(fitTxt(nm+': '+sub,w-70),x+6,y+floor((h-7)/2),'#fff2c0');txt(tag,x+w-6,y+floor((h-7)/2),cur||busy?'#90f090':'#9fe0d0',2);}
    if(hit(x,y,w,h)){SL.sel=KID0+j;SL.x=0;kid=j;}}
  for(let i=0;i<SLOTS;i++){const o=Store.info[i],y=y0+(K+i)*rh,h=rh-3,on=SL.sel===i,cur=slotLive()&&i===Store.cur;
    panel(x,y,w,h,o?(cur?'#1f3a66':'#1c2850'):'#141c38',on&&SL.x===0?'#fff6b0':'#0a0e1c');
    if(o){const ew=22,nw=34,rw=ew+nw+6,sub=GRADES[o.g].n+', '+STAGES[o.stage].n;
      if(two){txt(fitTxt(o.name,w-rw-(cur?72:14)),x+6,y+4,'#fff2c0',0,'#402010');if(cur)txt('playing now',x+w-rw-6,y+4,'#90f090',2);txt(fitTxt(sub,w-rw-14),x+6,y+15,'#9fc8f0');}
      else txt(fitTxt(o.name+': '+sub,w-rw-14),x+6,y+floor((h-7)/2),'#fff2c0');
      if(button(x+w-rw,y+3,nw,h-6,'NAME',on&&SL.x===1,'#2c5a8c')){SL.sel=i;ren=i;}
      else if(button(x+w-ew-3,y+3,ew,h-6,'X',on&&SL.x===2,'#8a3838')){SL.sel=i;del=i;}
      else if(hit(x,y,w-rw-2,h)){SL.sel=i;SL.x=0;act=i;}}
    else{if(two){txt('Empty',x+6,y+4,'#7a86a8');txt('New player: start here',x+6,y+15,'#90f090');}else txt('Empty: new player',x+6,y+floor((h-7)/2),'#90f090');
      if(hit(x,y,w,h)){SL.sel=i;SL.x=0;act=i;}}}
  const bx=fam?W/2-84:W/2-40,back=button(bx,H-bh-3,80,bh,'BACK',SL.sel===SLOTS&&SL.x===0,'#8a3838');
  // The family button signs a grown-up in, or opens the family's own player picker.
  const fb=fam&&button(W/2+4,H-bh-3,80,bh,signedInFam()?'FAMILY':'SIGN IN',SL.sel===SLOTS&&SL.x===1,'#2c7a6a');
  if(fb){SL.sel=SLOTS;SL.x=1;famOpen();return;}
  if(UI.ok){if(SL.sel===SLOTS){if(SL.x===1&&fam)famOpen();else toTitle();return;}if(SL.sel>=KID0)kid=SL.sel-KID0;else{const used=!!Store.info[SL.sel];if(SL.x===1&&used)ren=SL.sel;else if(SL.x===2&&used)del=SL.sel;else act=SL.sel;}}
  if(kid>=0){const k=kids[kid];if(Store.fam&&Store.fam.key===k.key&&Store.live){G.famWait=null;famPick(k.key);sfx('open');toMap();}else famEnter(k,'map');return;}
  if(ren>=0){openName(ren,'rename');return;}
  if(del>=0){SL.confirm=del;SL.csel=1;sfx('sel');return;}
  if(act>=0){if(Store.info[act]){if(slotUse(act)){sfx('open');toMap();}}else openName(act,'slots');return;}
  if(back||UI.back||take('pause'))toTitle();}
function toTitle(){G.state='title';TI.sel=0;TI.scanAt=-9;sfx('sel');drawPadButtons();}
// ---------------- a new player's name (a real text field, so phone keyboards work) ----------------
const NM={slot:0,ret:'title'};
function openName(i,ret){NM.slot=i;NM.ret=ret;G.state='name';const inp=$('nmi'),ren=ret==='rename',o=Store.info[i];Input.held={};Input.down={};
  $('nml').textContent=ren?'New name?':'Who is playing?';inp.value=ren&&o?o.name:'';inp.placeholder='Player '+(i+1);$('nm').classList.add('on');
  try{inp.focus();if(ren)inp.select();}catch(e){}sfx('open');drawPadButtons();}
function closeName(){$('nm').classList.remove('on');try{$('nmi').blur();}catch(e){}Input.held={};Input.down={};}
function nameOk(){if(G.state!=='name')return;const s=$('nmi').value;closeName();audioUnlock();
  if(NM.ret==='rename'){slotRename(NM.slot,s);openSlots();SL.sel=NM.slot;return;}
  slotNew(NM.slot,s);sfx('open');if(Lay.touch)openCtl('intro');else introCard();}
function nameBack(){if(G.state!=='name')return;closeName();if(NM.ret==='title')toTitle();else{openSlots();SL.sel=NM.slot;}}
$('nmo').addEventListener('click',nameOk);$('nmb').addEventListener('click',nameBack);
$('nmi').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();nameOk();}else if(e.key==='Escape'){e.preventDefault();nameBack();}});
function drawName(dt){uiBegin(dt);ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,H);
  if(!TI.spr)TI.spr=playerSprites({g:0,t:{tailfold:1,eyes:1}});
  blit(TI.spr.f[floor(G.time*5)&3],W*.5+sin(G.time*.7)*W*.3,H*.8+sin(G.time*1.3)*6,cos(G.time*.7)<0);
  if(UI.ok)nameOk();else if(UI.back)nameBack();}
// ---------------- touch controls: two schemes, explained side by side ----------------
// A saved preference per player. New players on a touch screen choose before their first game;
// the title screen and the pause menu come back here.
function ctlLabel(){return'Controls: '+(G.save.ctl==='tap'?'Tap':'Stick');}
const CTL_OPT=[
 {id:'tap',n:'TAP',tag:'EASIEST',sub:'best for a first game',l:['Touch where you want to go.','Hold a finger on a creature to bite it.','Double-tap to dash or jump.']},
 {id:'pad',n:'STICK',tag:'MORE CONTROL',sub:'best in big fights',l:['A stick under your left thumb steers.','BITE and DASH buttons sit under your right thumb.']}];
const CT={sel:0,ret:'title'};
function openCtl(ret){CT.ret=ret;CT.sel=ret!=='intro'&&G.save.ctl!=='tap'?1:0;G.state='ctl';sfx('open');drawPadButtons();}
function setCtl(v){if(G.save.ctl===v)return;G.save.ctl=v;saveGame(true);tapReset();Input.stick.id=null;Input.stick.x=0;Input.stick.y=0;Input.held={};layout();}
function ctlLeave(){const r=CT.ret;if(r==='intro'){introCard();return;}G.state=r==='pause'?'pause':'title';drawPadButtons();}
function drawCtl(dt){uiBegin(dt);ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,H);
  txt('HOW DO YOU WANT TO STEER?',W/2,6,'#fff2c0',1,'#402010');
  const wide=W>=300,cw=wide?floor((W-18)/2):W-12,ch=wide?H-54:floor((H-54)/2)-2,first=CT.ret==='intro';
  if(UI.nav){CT.sel^=1;sfx('sel');}
  let act=-1;
  CTL_OPT.forEach((o,i)=>{const x=wide?6+i*(cw+6):6,y=wide?19:19+i*(ch+4),on=CT.sel===i;
    panel(x,y,cw,ch,on?'#24407c':'#182040',on?'#fff6b0':'#0a0e1c');
    // stacked cards on a short screen (iPad landscape, 262 x 182) get a one-line header so every how-to line fits (playtest, 15 Dec)
    const tight=!wide&&ch<100,using=!first&&G.save.ctl===o.id;let yy;
    if(tight){txt(o.n,x+6,y+4,'#ffffff',0,'#0a0e1c');txt(using?'using this now':o.tag,x+cw-6,y+4,using?'#90f090':i?'#ffd860':'#90f090',2);yy=y+16;}
    else{txt(o.n,x+cw/2,y+5,'#ffffff',1,'#0a0e1c',2);txt(o.tag,x+cw/2,y+23,i?'#ffd860':'#90f090',1);txt(o.sub,x+cw/2,y+32,'#bfe8ff',1);yy=y+45;}
    for(const s of o.l){for(const l of wrapTxt(s,cw-12)){if(yy<y+ch-8)txt(l,x+6,yy,'#d8e0f0');yy+=9;}if(!tight)yy+=2;}
    if(!tight&&using&&yy<y+ch-9)txt('using this now',x+cw/2,y+ch-11,'#90f090',1);
    if(hit(x,y,cw,ch)){CT.sel=i;act=i;}});
  txt('Switch any time: pause, then Controls.',W/2,H-31,'#9fc8f0',1);
  const go=button(W/2-54,H-20,108,16,'USE '+CTL_OPT[CT.sel].n,true,'#2f8a5c');
  if(go||UI.ok)act=CT.sel;
  if(act>=0){setCtl(CTL_OPT[act].id);sfx('sel');ctlLeave();}else if(UI.back&&!first)ctlLeave();}
function introCard(){showCard({title:'520 MILLION YEARS AGO',lines:['The sea is warm and shallow, and full of new kinds of animal.','You are a soft sliver of muscle the size of a fingertip, with a stiff rod along your back.','Eat. Change. Your descendants have a long way to go.'],art:'sea',next:()=>startStage(0)});}
// ---------------- story cards ----------------
let CARD=null;
function showCard(c){CARD=c;CARD.t=0;G.state='card';music(c.music===undefined?'tide':c.music);}
function dimetro(){const S=new Spr(98,54);
  S.cols(30,64,x=>{const u=(x-30)/34;return[37-Math.pow(sin(u*PI),.7)*31-(x%3===0?2:0),37];});
  S.ell(46,41,25,6).poly([24,38,1,45,24,44]).poly([64,36,80,33,92,36,93,40,84,44,66,45]).rect(32,43,4,9).rect(58,43,4,9).rect(30,51,9,2).rect(56,51,9,2).fill('#1a0c14');
  return S.finish(true);}
// a sprite as a fossil: a dark imprint and a bone-coloured copy
function fossilOf(s){const tint=col=>{const c=mkCanvas(s.w,s.h),g=c.getContext('2d');g.drawImage(s.c,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,s.w,s.h);return c;};
  const bone=mkCanvas(s.w,s.h),bg=bone.getContext('2d');bg.drawImage(s.c,0,0);const im=bg.getImageData(0,0,s.w,s.h),d=im.data;
  for(let q=0;q<d.length;q+=4){const v=(d[q]*.3+d[q+1]*.59+d[q+2]*.11)/255,l=60+v*170;d[q]=l;d[q+1]=l*.9;d[q+2]=l*.72;}bg.putImageData(im,0,0);
  return{dark:tint('#1e1812'),bone,w:s.w,h:s.h};}
// The armoured fishes as rock keeps them: the bony plates of the head and chest, jaw blades and an eye socket, with
// only a thin backbone behind, because the rest was soft. (Drawn from the living body it looked like a shark.)
function placoFossil(){const S=new Spr(50,26),bone=M('#e0d2b0'),seam='#54483a';
  S.line(3,7,20,13).fill('#a89878');for(let k=0;k<8;k++){const x=4+k*2,y=round(7+(x-3)*.35);S.line(x,y-2-(k>>2),x,y+2+(k>>2));}S.fill('#a89878');
  S.poly([18,9,24,4,31,3,31,22,24,21,19,17]).fill(bone);                 // chest armour
  S.poly([33,3,39,3,45,7,48,12,47,15,33,16]).fill(bone);                 // head shield
  S.poly([33,19,46,17,45,21,41,23,34,22]).fill(bone);                    // lower jaw
  S.poly([44,15,47,15,46,18]).fill(bone);S.poly([41,18,43,18,42,15]).fill(bone);   // the blades
  S.ell(42,9,2.6,2.6).fill('#2a2018');S.ell(42,9,1,1).fill('#c8b898');   // eye socket and its ring of bone
  S.line(25,5,24,20).fill(seam);S.line(25,12,30,11).fill(seam);S.line(36,4,37,15).fill(seam);S.line(33,10,37,10).fill(seam);
  return S.finish();}
// a fossil drawn k times bigger on a slab of rock centred on (cx,cy)
function fossilSlab(F,cx,cy,k,t){const fw=F.w*k,fh=F.h*k,fx=round(cx-fw/2),fy=round(cy-fh/2);
  ctx.fillStyle='#6a5a48';ctx.fillRect(fx-10,fy-8,fw+20,fh+16);ctx.fillStyle='#584a3a';ctx.fillRect(fx-8,fy-6,fw+16,fh+12);
  for(const [dx,dy] of [[-k,0],[k,0],[0,-k],[0,k]])ctx.drawImage(F.dark,fx+dx,fy+dy,fw,fh);
  ctx.globalAlpha=.8+.1*sin(t*1.5);ctx.drawImage(F.bone,fx,fy,fw,fh);ctx.globalAlpha=1;}
// where the art ends and the text begins: higher on a card with a lot to read (low set)
function cardHy(){return round(H*(CARD&&CARD.low?(CARD.low>1?(H>W*1.2?.5:.36):.4):.56));}
// A picture for a group named on the extinction cards: a creature from the species table, a piece of sea-floor
// scenery (corals, sponges, shells), a graptolite, or 'you' (your own body).
function graptoSpr(){const S=new Spr(17,12);S.line(8,1,8,3);S.line(8,3,2,10);S.line(8,3,14,10);S.fill('#c8c0a0');
  for(let k=0;k<4;k++){S.px(6-k*1.5,5+k*1.4,'#f0e8c8');S.px(10+k*1.5,5+k*1.4,'#f0e8c8');}return S.finish();}
function picSpr(src){if(src==='you')return playerSprites(G.save.build).f[0];if(src==='grapto')return graptoSpr();
  if(SPECIES[src])return sprOf(src)[0][0];if(DECO[src])return DECO[src](RNG(7));return null;}
// a grid of named pictures above the card text: fossils in rock, or living animals swimming in place
function picGrid(pics,hy,t,fossil){if(!pics)return;if(!CARD.ps)CARD.ps=pics.map(p=>{const s=picSpr(p[1]);return s&&(fossil?fossilOf(s):s);});
  const n=pics.length,cols=min(n,W>=300?3:2,max(1,n)),rows=ceil(n/cols),tw=floor(W/cols),th=floor((hy-4)/rows);
  pics.forEach((p,j)=>{const F=CARD.ps[j],r=floor(j/cols),inRow=min(cols,n-r*cols),c=j-r*cols,cx=(W-inRow*tw)/2+tw*(c+.5),cy=4+th*r+(th-10)/2;
    if(F){const k=max(1,min(3,floor((tw-26)/F.w),floor((th-26)/F.h)));if(fossil)fossilSlab(F,cx,cy,k,t+j);
      else{const fw=F.w*k,fh=F.h*k;ctx.drawImage(F.c,round(cx-fw/2),round(cy-fh/2+sin(t*1.6+j)*1.5),fw,fh);}}
    txt(p[0],round(cx),round(4+th*(r+1)-11),fossil?'#e8d8b0':'#fff6d0',1,fossil?'#1a1410':'#0a1830');});}
function drawCardArt(kind,t){const hy=cardHy();
  if(kind==='why'){const c=CARD;WHY_ART[c.stage]((c.pageQ&&c.pageQ[c.pi])||0,t,c.pt||0,hy);}
  if(kind==='sea'){const g=['#0e2c4c','#124a6c','#1a6c8c','#2a94a8'];g.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/4,W,hy/4+1);});
    ctx.fillStyle='rgba(255,255,255,.3)';for(let k=0;k<24;k++)ctx.fillRect((k*53+t*6)%W,(k*37+sin(t+k)*3)%hy,1,1);
    if(!CARD.spr)CARD.spr=playerSprites({g:0,t:{}});blit(CARD.spr.f[floor(t*5)&3],W/2+sin(t*.8)*30,hy*.6+sin(t*1.7)*5,cos(t*.8)<0);}
  else if(kind==='shore'){['#f4b070','#f8cc90','#fbe4b8'].forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/5,W,hy/5+1);});
    ctx.fillStyle='#3f7a78';ctx.fillRect(0,hy*.6,W,hy*.4);ctx.fillStyle='#7a5f48';ctx.beginPath();ctx.moveTo(W*.35,hy);ctx.lineTo(W*.6,hy*.62);ctx.lineTo(W,hy*.55);ctx.lineTo(W,hy);ctx.fill();
    ctx.fillStyle='#2c5a3c';for(let k=0;k<7;k++){const x=W*.68+k*((W*.3)/7),hh=14+(k*7)%12;ctx.fillRect(x,hy*.56-hh,2,hh);ctx.fillRect(x-4,hy*.56-hh,10,3);ctx.fillRect(x-2,hy*.56-hh-3,6,3);}
    if(!CARD.spr)CARD.spr=playerSprites(G.save.build);const s=CARD.spr.f[floor(t*3)&3];blit(s,W*.56+min(20,t*3),hy*.66-s.h/2+3-min(4,t*.5));}
  else if(kind==='nest'){['#e8c890','#f0d8a8','#f8ecd0'].forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/4,W,hy/4+1);});ctx.fillStyle='#a8845c';ctx.fillRect(0,hy*.75,W,hy*.25);
    {const n=ITEM.nest;ctx.drawImage(n.c,round(W/2-n.w),round(hy*.75-n.h*2+4),n.w*2,n.h*2);}
    ctx.fillStyle='#7a9a5a';for(let k=0;k<9;k++){const x=(k*47+13)%W;ctx.fillRect(x,hy*.75-3-(k%3),1,4+(k%3));ctx.fillRect(x+2,hy*.75-2,1,3);}if(!CARD.spr)CARD.spr=playerSprites(G.save.build);const s=CARD.spr.f[0];blit(s,W/2-60,hy*.75-s.h/2+1);}
  else if(kind==='fossil'||kind==='gone'){['#2a2420','#3a3028','#4a3c30'].forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/3,W,hy/3+1);});
    ctx.fillStyle='#5c4c3c';for(let k=0;k<5;k++)ctx.fillRect(0,round(hy*(.2+k*.17)),W,1);
    if(kind==='fossil'){if(!CARD.fos)CARD.fos=fossilOf(hasForm(G.save.build,9)?placoFossil():playerSprites(G.save.build).f[0]);const F=CARD.fos;fossilSlab(F,W/2,hy*.52,max(2,min(4,floor(W*.4/F.w))),t);}
    else picGrid(CARD.pics,hy,t,true);}
  else if(kind==='made'){const g=['#0e2c4c','#124a6c','#1a6c8c','#2a94a8'];g.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/4,W,hy/4+1);});
    ctx.fillStyle='rgba(255,255,255,.3)';for(let k=0;k<24;k++)ctx.fillRect((k*53+t*6)%W,(k*37+sin(t+k)*3)%hy,1,1);picGrid(CARD.pics,hy,t,false);}
  else if(kind==='permian'){['#3a1430','#7a2438','#c8443a','#f08a3c','#f8c860'].forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(0,i*hy/5,W,hy/5+1);});
    ctx.fillStyle='#f8e8a0';ctx.beginPath();ctx.arc(W*.72,hy*.8,16,0,TAU);ctx.fill();
    ctx.fillStyle='#1a0c14';ctx.beginPath();ctx.moveTo(0,hy);ctx.lineTo(0,hy*.78);ctx.lineTo(W*.3,hy*.7);ctx.lineTo(W*.55,hy*.82);ctx.lineTo(W*.8,hy*.74);ctx.lineTo(W,hy*.84);ctx.lineTo(W,hy);ctx.fill();
    if(!CARD.dim)CARD.dim=dimetro();blit(CARD.dim,W*.3,hy*.705-24);}
  ctx.fillStyle='#0a0e1c';ctx.fillRect(0,hy,W,H-hy);ctx.fillStyle='#fff6b0';ctx.fillRect(0,hy,W,1);}
function drawChoiceCard(c){if(c.selT===undefined)c.selT=0;const n=c.choices.length,hy=round(H*.56),ready=c.t>1.5;
  // each card is at least as wide as its longest word (Eusthenopteron), and the room left is shared out evenly
  const ptsOf=ch=>ch.back>0?'+'+ch.back+' '+IC.ep+' back':'nothing back',bodyOf=ch=>ch.body!==undefined?ch.body+' '+IC.ep+' grown':'',
    need=c.choices.map(ch=>max(txtW(ptsOf(ch)),txtW(bodyOf(ch)),...(ch.n+' '+ch.like).split(' ').map(s=>txtW(s)))+8),spare=floor((W-8-need.reduce((a,b)=>a+b,0))/n),even=floor((W-8)/n),
    cws=need.every(w=>w<=even)||spare<0?need.map(()=>even):need.map(w=>w+spare);c.fits=need.every((w,k)=>w-4<=cws[k]);
  ['#0e2c4c','#124a6c','#1a6c8c'].forEach((k,i)=>{ctx.fillStyle=k;ctx.fillRect(0,i*hy/3,W,hy/3+1);});
  txt(c.title,W/2,4,'#fff2c0',1,'#402010');
  const choose=k=>{if(k!==c.sel){c.sel=k;c.selT=c.t;sfx('sel');}};
  if(UI.nav==='left')choose(c.sel<0?0:max(0,c.sel-1));if(UI.nav==='right')choose(c.sel<0?0:min(n-1,c.sel+1));
  let pick=-1,cx0=4;c.choices.forEach((ch,k)=>{const cw=cws[k],x=cx0;cx0+=cw;const on=k===c.sel,ph=hy-18;
    if(!ch.spr)ch.spr=playerSprites(ch.b);const s=ch.spr.f[on?floor(c.t*5)&3:0],sc=min(3,max(1,floor((cw-8)/s.w)),max(1,floor(ph*.38/s.h)));
    panel(x+1,16,cw-2,ph,on?'#2a5a8a':'#183a5c',on?'#fff6b0':'#0a0e1c');
    const nl=wrapTxt(ch.n,cw-6),ll=wrapTxt(ch.like,cw-6),lines=nl.concat(ll),pts=ptsOf(ch);
    // what is already grown in each cousin's body is shown beside what comes back to spend (playtest, 15 Dec)
    const body=bodyOf(ch),extra=body?9:0;
    const top=16+ph-6-lines.length*9-10-extra;
    ctx.drawImage(s.c,round(x+cw/2-s.w*sc/2),round(16+(top-16)/2-s.h*sc/2+(on?sin(c.t*2)*2:0)),s.w*sc,s.h*sc);
    lines.forEach((l,j)=>txt(l,x+cw/2,top+j*9,j<nl.length?(on?'#ffffff':'#c0d0e8'):'#a0b8d8',1));
    if(body)txt(body,x+cw/2,top+lines.length*9+1,'#a0d8ff',1);
    txt(pts,x+cw/2,top+lines.length*9+1+extra,ch.back>0?'#ffe070':'#a0a8c0',1);
    if(hit(x+1,16,cw-2,ph))choose(k);});
  ctx.fillStyle='#0a0e1c';ctx.fillRect(0,hy,W,H-hy);ctx.fillStyle='#fff6b0';ctx.fillRect(0,hy,W,1);
  let y=hy+6;const pk=c.choices[c.sel],note=!pk?c.intro:pk.c.note+(pk.off.length?' You can grow later: '+pk.off.map(id=>TR[id].n+' ('+TR[id].c+')').join(', ')+'.':'');for(const w of wrapTxt(note,W-20)){txt(w,10,y,'#d8e8ff');y+=9;}
  const bw=min(120,W-20),by=H-20,dis=c.sel<0||!ready||c.t-c.selT<.8;if(button(W/2-bw/2,by,bw,15,c.sel<0?'PICK ONE ABOVE':'BECOME THIS COUSIN',!dis,'#2f8a5c',dis)&&!dis)pick=c.sel;
  if(UI.ok&&!dis)pick=c.sel;
  if(pick>=0){sfx('sel');const ch=c.choices[pick];CARD=null;c.pick(ch);}}
function drawCard(dt){uiBegin(dt);const c=CARD;c.t+=dt;if(c.choices){drawChoiceCard(c);return;}
  if(c.lastPi!==c.pi){c.lastPi=c.pi;c.pt=0;c.doneAt=undefined;}c.pt=(c.pt||0)+dt;drawCardArt(c.art,c.t);const hy=cardHy();
  txt(c.title,W/2,hy+6,'#fff2c0',1,'#402010');
  // lines that do not fit under the art go on to a second page (a tap turns it)
  if(!c.pages||c.pagesW!==W||c.pagesH!==H){
    // turning or resizing the screen keeps your place: remember the first line on this page and how much was read
    const was=c.pages&&{li:c.keep&&c.keep[0]===c.pi?c.keep[1]:c.pageQ[c.pi],from:c.pageQ[c.pi],end:c.pageQ[c.pi]+c.pages[c.pi].length,done:c.doneAt!==undefined,n:floor((c.tt||0)*38)};
    c.pagesW=W;c.pagesH=H;c.pi=0;c.tt=c.tt||0;const room=H-hy-20;c.pages=[[]];c.pageQ=[0];let h=0,li=0;
    // a line can be [question, answer]: the question is drawn in gold and kept on the same page as its answer
    const rowsOf=l=>Array.isArray(l)?wrapTxt(l[0],W-20).map(w=>[w,'#ffd860']).concat(wrapTxt(l[1],W-20).map(w=>[w,'#d8e8ff'])):wrapTxt(l,W-20).map(w=>[w,'#d8e8ff']);
    for(const l of c.lines){const rows=rowsOf(l),need=rows.length*9+2;if(h&&(c.onePer||h+need>room)){c.pages.push([]);c.pageQ.push(li);h=0;}c.pages[c.pages.length-1].push(rows);h+=need;li++;}
    if(was){let p=0;while(p+1<c.pages.length&&c.pageQ[p+1]<=was.li)p++;c.pi=c.lastPi=p;c.keep=[p,was.li];
      // lines read before stay shown; any the new page adds are still typed out and waited for
      const q=c.pageQ[p],pg=c.pages[p],upTo=e=>pg.reduce((n,rows,k)=>n+(q+k<e?rows.reduce((m,r)=>m+r[0].length,0):0),0),all=upTo(1e9),seen=was.done?upTo(was.end):upTo(was.from)+was.n;
      c.tt=seen>=all?999:seen/38;if(seen<all)c.doneAt=undefined;}}
  c.tt=(c.tt||0)+dt;let y=hy+19,shown=floor(c.tt*38),n=0;const last=c.pi>=c.pages.length-1;
  for(const rows of c.pages[c.pi]){for(const [w,col] of rows){if(n<shown)txt(w.slice(0,max(0,shown-n)),10,y,col);n+=w.length;y+=9;}y+=2;}
  // A child mashing OK must not skip the science (playtest, 15 Dec): a press only finishes the typing after a moment,
  // each page stays up a little while once it is all shown, and BACK turns back a page instead of forward.
  const done=shown>=n;if(done&&c.doneAt===undefined)c.doneAt=c.pt;
  const ready=done&&(CARD_QUICK||(c.pt>=CARD_HOLD&&c.pt-c.doneAt>=CARD_READ));
  if(ready&&((G.tick>>4)&1))txt(last?(Input.mode==='touch'?'tap to go on':'press Z or ENTER'):(Input.mode==='touch'?'tap for more':'Z: more'),W-6,H-10,'#90f090',2);
  if(c.pages.length>1)for(let k=0;k<c.pages.length;k++){ctx.fillStyle=k===c.pi?'#fff6b0':'#40506c';ctx.fillRect(7+k*6,H-8,4,4);}
  if(UI.back&&!(UI.ok||UI.click)){if(c.pi>0&&(CARD_QUICK||c.pt>=.25)){sfx('sel');c.pi--;c.tt=999;}}
  else if(UI.ok||UI.click){if(!done){if(CARD_QUICK||c.pt>=.35)c.tt=999;}else if(ready){sfx('sel');if(!last){c.pi++;c.tt=0;}else{const nx=c.next;CARD=null;nx();}}}}
// how long a card page stays up (seconds from the page opening, and from its text being all shown); tests can skip the wait
const CARD_HOLD=1.2,CARD_READ=.6;let CARD_QUICK=!!window.__quickCards;
// ---------------- map ----------------
const MAP={sel:0};
function stageLock(i){const sv=G.save,pv=prevOf(i);if(pv.length&&!sv.cleared[i]&&!pv.some(k=>sv.cleared[k]))return'Cross '+STAGES[pv[0]].n+' first';
  const def=STAGES[i];if(def.needGrade&&!hasForm(sv.build,def.needGrade)){const g=GRADES[def.needGrade],miss=g.req.filter(r=>!sv.build.t[r]).map(r=>TR[r].n);
    return'Needs the '+g.n+' form'+(miss.length?' ('+miss.join(' + ')+')':'');}return'';}
// Map order and places: the main line runs left to right; a sea-route stage sits above the stage it forks beside.
// main-line stages in time order (a stage with `at` goes right after stage `at`), then each side route after its twin
function mapMain(){const o=[];for(let i=0;i<STAGES.length;i++)if(!STAGES[i].route&&STAGES[i].at===undefined)o.push(i);
  for(let i=0;i<STAGES.length;i++)if(!STAGES[i].route&&STAGES[i].at!==undefined)o.splice(o.indexOf(STAGES[i].at)+1,0,i);return o;}
function mapOrder(){const o=mapMain();
  for(let i=0;i<STAGES.length;i++)if(STAGES[i].route){const p=prevOf(i)[0],at=o.indexOf(nextOf(p).find(k=>!STAGES[k].route));o.splice(at+1,0,i);}return o;}
function mapPos(i,nx,ty){const d=STAGES[i],m=mapMain();if(d.route){const p=prevOf(i)[0],twin=nextOf(p).find(k=>!STAGES[k].route);return[nx(m.indexOf(twin)),ty-10];}
  const fork=prevOf(i).some(p=>nextOf(p).some(k=>STAGES[k].route)),k=m.indexOf(i);return[nx(k),fork?ty+8:ty+((k&1)?5:-5)];}
function drawMap(dt){
  // a die-out whose cousin was never chosen (the page was closed on the cards): show the cards again
  if(G.save.dieOut){const p=G.save.dieOut,d=DIEOUT.find(r=>r.form===p.form);
    if(d&&hasForm(G.save.build,d.form)){G.dieOut=d;G.stageIdx=p.stage;dieOutCards(STAGES[p.stage]);return;}G.save.dieOut=null;}
  uiBegin(dt);const sv=G.save,n=STAGES.filter(d=>!d.route).length,ty=round(H*.3),ord=mapOrder();
  ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,H);
  // timeline band: sea then land
  const nx=i=>round(20+(W-40)*i/(n-1)),mm=mapMain(),sx=round((nx(mm.indexOf(4))+nx(mm.indexOf(5)))/2);
  for(let y=0;y<34;y++){ctx.fillStyle=mixHex('#1a6c9c','#123a6c',y/34);ctx.fillRect(0,ty-17+y,sx,1);ctx.fillStyle=mixHex('#5c8a3c','#3c5a2c',y/34);ctx.fillRect(sx,ty-17+y,W-sx,1);}
  ctx.fillStyle='#e8d49a';ctx.fillRect(sx-1,ty-17,2,34);ctx.fillStyle='rgba(255,255,255,.25)';for(let x=0;x<sx;x+=9)ctx.fillRect(x+(floor(G.time*2)&3),ty-17+((x*7)%30),4,1);
  txt('MAP',6,5,'#fff2c0',0,'#402010');txt(IC.ep+' '+sv.ep,W-6,5,'#ffe070',2,'#402800');if(sv.name)txt(fitTxt(sv.name,W-150),W/2,5,'#bfe8ff',1);
  txt('OCEAN',4,ty-27,'#7ac8f0');txt('LAND',W-4,ty-27,'#a8d878',2);
  {const at=max(0,ord.indexOf(MAP.sel));if(UI.nav==='left'&&at>0){MAP.sel=ord[at-1];sfx('sel');}if(UI.nav==='right'&&at<ord.length-1){MAP.sel=ord[at+1];sfx('sel');}
   if(UI.nav==='up'||UI.nav==='down'){const p=prevOf(MAP.sel)[0],tw=p===undefined?[]:nextOf(p);if(tw.length>1){const k=tw.find(q=>q!==MAP.sel&&(UI.nav==='up')===!!STAGES[q].route);if(k!==undefined){MAP.sel=k;sfx('sel');}}}}
  for(const i of ord){const [x,y]=mapPos(i,nx,ty),lk=stageLock(i),cl=sv.cleared[i];
    for(const j of nextOf(i)){ctx.fillStyle='rgba(255,255,255,.35)';const [x2,y2]=mapPos(j,nx,ty);for(let k=1;k<5;k++)ctx.fillRect(round(lerp(x,x2,k/5)),round(lerp(y,y2,k/5)),1,1);}
    ctx.fillStyle='#0a0e1c';ctx.fillRect(x-5,y-5,10,10);const sea=!!STAGES[i].route;ctx.fillStyle=lk?'#59607a':cl?'#58c878':sea?'#7ad0ff':'#ffd860';ctx.fillRect(x-4,y-4,8,8);
    if(cl)txt(IC.ok,x-2,y-3,'#0a3018');else if(lk)txt(IC.lock,x-2,y-3,'#1c2030');else{const num=String(ord.indexOf(i)+1-ord.slice(0,ord.indexOf(i)).filter(k=>STAGES[k].route).length-(STAGES[i].route?1:0));txt(num,x-(num==='1'?1:2),y-3,'#402800');}
    if(STAGES[i].event&&!lk)txt('!',x+5,y-9,'#ff9a40',0,'#200800');
    // after the first story ends, a stage added since and not yet tried says NEW
    const isNew=sv.done&&!lk&&!cl&&!(sv.why||{})[STAGES[i].id]&&((G.tick>>4)&1);if(isNew)txt('NEW',x,y-17,'#90f090',1,'#102010');
    // the two routes are named above and below the band, clear of their icons; your animal stands there when one is picked
    if(i!==MAP.sel){if(sea&&!isNew)txt('SEA',x,y-17,'#9fe0ff',1,'#081830');else if(!sea&&y===ty+8)txt('RIVER',x-5,y+7,'#ffe8a0',0,'#201808');}
    if(i===MAP.sel){ctx.fillStyle='#ffffff';const b=(G.tick>>3)&1;ctx.fillRect(x-7-b,y-7-b,3,1);ctx.fillRect(x-7-b,y-7-b,1,3);ctx.fillRect(x+5+b,y-7-b,3,1);ctx.fillRect(x+7+b,y-7-b,1,3);
      ctx.fillRect(x-7-b,y+7+b,3,1);ctx.fillRect(x-7-b,y+5+b,1,3);ctx.fillRect(x+5+b,y+7+b,3,1);ctx.fillRect(x+7+b,y+5+b,1,3);
      if(G.spr){const s=G.spr.f[floor(G.time*4)&3],twin=y!==ty+5&&y!==ty-5;blit(s,clamp(x,s.w/2+2,W-s.w/2-2),twin?(STAGES[i].route?y-9-s.h/2:y+7+s.h/2):y+12+s.h/2);}}
    const twin=y!==ty+5&&y!==ty-5;if((twin?hit(x-12,y-9,24,18):hit(x-12,ty-20,24,40))&&MAP.sel!==i){MAP.sel=i;sfx('sel');}}
  const i=MAP.sel,def=STAGES[i],lk=stageLock(i),py=ty+22,ph=H-py-20;panel(3,py,W-6,ph,'#141c38');
  let y=py+4;txt(def.n,8,y,'#fff6d0');txt(sv.cleared[i]?'crossed':lk?'locked':'open',W-8,y,sv.cleared[i]?'#58c878':lk?'#a0a8c0':'#ffd860',2);y+=10;
  txt(def.per+', '+def.ma,8,y,'#9fc8f0');y+=11;
  if(lk){y+=txtBlock(IC.lock+' '+lk,8,y,W-16,'#ffb0a0');}
  else if(def.event){txt('! '+def.event.t,8,y,'#ff9a40');
    if(def.event.why){const lab=Input.mode==='key'?'Y: WHY?':'WHY?',lw=txtW(lab)+6,lx=W-8-lw;if(lx>txtW('! '+def.event.t)+12){panel(lx,y-2,lw,10,'#2a4a7a');txt(lab,lx+3,y,'#ffd860');}
      if(hit(8,y-3,W-16,py+ph-y-18)||take('why')){whyCard(i,()=>{G.state='map';MAP.sel=i;music('title');drawPadButtons();});return;}}
    y+=10;const L=wrapTxt(mapNote(def)||def.event.d,W-16),mx=max(1,floor((py+ph-y-2)/9));L.slice(0,mx).forEach((l,k)=>txt(l,8,y+k*9,'#c8d4f0'));}
  else txtBlock(def.intro,8,y,W-16,'#c8d4f0');
  const bw=floor((W-12)/3)-2,by=H-17;
  const pvs=prevOf(i),show=lk&&def.needGrade&&(!pvs.length||pvs.some(k=>sv.cleared[k])),a=show?button(4,by,bw,15,'SHOW ME',true,'#8a6a1c'):button(4,by,bw,15,lk?'LOCKED':'START',true,'#2f8a5c',!!lk),b=button(6+bw,by,bw,15,Input.mode==='key'?'E: EVOLVE':'EVOLVE',false,'#8a5a2c'),c=button(8+bw*2,by,bw,15,Input.mode==='key'?'G: GUIDE':'GUIDE',false);if(guideUnread())guideDot(8+bw*3-6,by+2);
  if((a||UI.ok)&&show){openEvolve('map');evoGoto(GRADES[def.needGrade].id);return;}
  if(a||UI.ok){if(lk)sfx('no');else{sfx('open');
    // the first time into a stage with an event, say why it is happening before you swim in
    if(def.event&&def.event.why&&!G.bot&&!(sv.why||{})[def.id]){whyCard(i,()=>startStage(i));return;}
    startStage(i);return;}}
  if(b||take('evo')){openEvolve('map');return;}if(c||take('guide')){openGuide('map');return;}
  if(take('pause')){G.state='title';TI.sel=0;TI.scanAt=-9;drawPadButtons();}}
// ---------------- evolution menu ----------------
const EV={tab:0,sel:0,ret:'play',msg:'',msgT:0,confirm:'',pk:'',pv:null,just:'',confT:0,jumpT:0,quiz:null,scroll:0,hist:[],need:{}};
function evoGoto(id){const isG=isGradeId(id),r=isG?'form':TR[id].r;EV.tab=REGIONS.findIndex(x=>x.id===r);EV.sel=optionsOf(r).findIndex(x=>x.id===id);EV.confirm='';}
function openEvolve(ret){EV.ret=ret;EV.hist=[];EV.bought=[];EV.boughtBig=false;EV.need={};EV.msg='';EV.msgT=0;EV.confirm='';EV.just='';EV.quiz=null;G.state='evolve';sfx('open');hintDone('evo');
  if(!G.save.hints.evoSeen){G.save.hints.evoSeen=1;EV.tab=G.save.build.t.tailfold?2:6;EV.sel=0;}
  if(G.evoGo&&ret==='play'&&G.time-G.evoGo.at<9){evoGoto(G.evoGo.id);}G.evoGo=null;
  if(tutIs('evo')){EV.msg=Input.mode==='touch'?'Choose one you can afford, then tap EVOLVE':'Choose one you can afford, then press Z';EV.msgT=7;}drawPadButtons();}
function closeEvolve(){G.state=EV.ret;sfx('sel');if(EV.ret==='play'&&EV.bought&&EV.bought.length){startEvoMoment(EV.bought,EV.boughtBig);EV.bought=[];EV.boughtBig=false;}
  // tutorial: looking is enough when there is nothing the player could have bought
  if(tutIs('evo')&&!affordable().some(id=>id.indexOf('q:')!==0))tutEvent('evo');
  G.seenOk={};for(const id of affordable())G.seenOk[id]=1;G.canEvo=false;drawPadButtons();}
function doBuy(o){MUS.tier++;const sv=G.save,b=sv.build,P=G.P,isG=isGradeId(o.id),cost=netCost(b,o),lost=swapOut(b,o).map(t=>t.n);
  sv.ep-=cost;applyBuy(b,o);const oldHp=G.S.hp;refreshPlayer();P.hp=isG?G.S.hp:min(G.S.hp,P.hp+(G.S.hp-oldHp>0?G.S.hp-oldHp:0)+G.S.hp*.3);P.morph=1;P.moist=100;P.breath=100;
  if(isG){sv.seen[o.id]=1;sfx('grade');}else sfx('evolve');if(EV.bought&&G.state==='evolve'&&EV.ret==='play'){EV.bought=EV.bought.filter(n=>!lost.includes(n));EV.bought.push(o.n);if(isG)EV.boughtBig=true;}EV.msg='Your line grew: '+o.n+(lost.length?'  (lost '+lost.join(', ')+')':'');EV.msgT=3;EV.pk='';saveGame();G.canEvo=anyAffordable();tutEvent('evo');}
function doRegress(o){const sv=G.save;if(EV.bought){const i=EV.bought.indexOf(o.n);if(i>=0)EV.bought.splice(i,1);}delete sv.build.t[o.id];sv.ep+=refundOf(o);refreshPlayer();sfx('no');EV.msg='Lost: '+o.n+'  (+'+refundOf(o)+' back)';EV.msgT=3;EV.pk='';saveGame();}
const STAT_ROWS=[['hp','HP',1,1],['bite','Bite',1,1],['swim','Swim',1,1],['walk','Walk',1,1],['jump','Jump',1,1],['armor','Armour',1,100],['up','Food',-1,100],['acc','Turn',1,100],['emax','Energy',1,1],['notice','Seen',-1,100],['dashCd','Dash wait',-1,100]];
function statDiff(a,b){const o=[];for(const r of STAT_ROWS){const x=round(a[r[0]]*r[3]),y=round(b[r[0]]*r[3]);if(x===y)continue;if((r[0]==='walk'||r[0]==='jump')&&max(x,y)<10)continue;o.push([r[1]+' '+x+IC.r+y,(y-x)*r[2]>0]);}return o;}
function drawEvolve(dt){uiBegin(dt);const sv=G.save,b=sv.build,ep=sv.ep;
  if(EV.ret==='play'){drawWorld();dim(.86);ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,14);}else{ctx.fillStyle='#0c1428';ctx.fillRect(0,0,W,H);}
  if(EV.quiz){drawQuiz(dt);return;}
  // header
  txt('EVOLVE',5,4,'#fff2c0',0,'#402010');txt(fitTxt(GRADES[b.g].n,W-150),W/2-8,4,'#bfe8ff',1);txt(IC.ep+' '+ep,W-36,4,'#ffe070',2,'#402800');
  if(button(W-32,1,31,13,'BACK',false,'#8a3838')){if(EV.hist.length){evoGoto(EV.hist.pop());sfx('sel');}else{closeEvolve();return;}}
  // tabs
  // on a narrow screen ten tabs in one row touch each other, so they go in two rows of five (playtest 3)
  const tabRows=floor((W-4)/REGIONS.length)<30?2:1,perRow=ceil(REGIONS.length/tabRows),tw=floor((W-4)/perRow),tx0=round((W-tw*perRow)/2);EV.tabW=tw;
  if(UI.nav==='left'){EV.tab=(EV.tab+REGIONS.length-1)%REGIONS.length;EV.sel=0;EV.confirm='';EV.hist=[];sfx('sel');}
  if(UI.nav==='right'){EV.tab=(EV.tab+1)%REGIONS.length;EV.sel=0;EV.confirm='';EV.hist=[];sfx('sel');}
  REGIONS.forEach((r,i)=>{const x=tx0+(i%perRow)*tw,ty=15+floor(i/perRow)*14,on=i===EV.tab,opts=optionsOf(r.id),can=opts.some(o=>optState(b,o,ep)==='ok');
    panel(x,ty,tw-1,13,on?'#3a6ab0':'#1a2244',on?'#fff6b0':'#0a0e1c');txt(r.n,x+(tw-1)/2,ty+3,on?'#ffffff':'#9aa8d0',1);
    if(EV.need[r.id]&&!on){const bl=(G.tick>>4)&1;ctx.fillStyle=bl?'#ffd860':'#c89020';ctx.fillRect(x,ty,tw-1,1);ctx.fillRect(x,ty+12,tw-1,1);ctx.fillRect(x,ty,1,13);ctx.fillRect(x+tw-2,ty,1,13);txt(r.n,x+(tw-1)/2,ty+3,'#ffd860',1);}
    if(can){ctx.fillStyle='#70f080';ctx.fillRect(x+tw-5,ty+1,3,3);}
    if(opts.some(o=>quizReady(o))){ctx.fillStyle='#7ac8ff';ctx.fillRect(x+1,ty+1,3,3);}
    if(hit(x,ty-(i<perRow?2:0),tw,i<perRow&&tabRows<2?16:i<perRow?16:14)&&!on){EV.tab=i;EV.sel=0;EV.confirm='';EV.hist=[];sfx('sel');}});
  const reg=REGIONS[EV.tab],opts=optionsOf(reg.id);
  if(reg.id==='form'&&EV.fresh!==b.g){EV.fresh=b.g;}
  if(UI.nav==='up'){EV.sel=(EV.sel+opts.length-1)%opts.length;EV.confirm='';sfx('sel');}if(UI.nav==='down'){EV.sel=(EV.sel+1)%opts.length;EV.confirm='';sfx('sel');}
  EV.sel=clamp(EV.sel,0,opts.length-1);
  // list
  const ly=16+tabRows*14,rh=min(14,floor((H-ly-4)/max(9,opts.length)));
  // Long names: a second line when there is room for it, else a wider list, and only then cut short.
  const list=opts.map(o=>{const s=optState(b,o,ep),qr=quizReady(o),mast=quizWon(o)&&ownsOpt(b,o.id);
    return{o,s,qr,mast,n:o.n+(mast?' +':''),rt:qr?'?':s==='own'?IC.ok:s==='cur'?'NOW':s==='lock'||s==='blocked'?IC.lock:s==='late'?'-':String(netCost(b,o))};});
  let LW=min(150,floor(W*.44));const nameW=r=>LW-10-txtW(r.rt);
  let L2=list.map(r=>wrapTxt(r.n,nameW(r)));
  if(list.length*rh+L2.reduce((n,l)=>n+l.length-1,0)*9>H-ly-5){LW=clamp(max(...list.map(r=>txtW(r.n)+10+txtW(r.rt))),LW,floor(W*.53));L2=list.map(r=>[fitTxt(r.n,nameW(r))]);}
  EV.names=L2.map(l=>l.join(' '));
  panel(2,ly,LW,H-ly-2,'#121a34');let ry=ly+2;
  list.forEach(({o,s,qr,mast,rt},i)=>{const y=ry,on=i===EV.sel,hh=rh+(L2[i].length-1)*9;ry+=hh;
    if(on){ctx.fillStyle='#2c4c8c';ctx.fillRect(3,y-1,LW-2,hh);}
    const col=s==='own'||s==='cur'?'#90e8a0':s==='ok'?'#ffffff':s==='poor'?'#c8cce0':on?'#aab4d8':'#6c7494';
    const rc=s==='own'||s==='cur'?'#70e088':s==='ok'?'#ffe070':s==='poor'?'#e08870':'#6c7494';
    L2[i].forEach((l,k)=>txt(l,5,y+floor((rh-8)/2)+k*9,mast?'#ffd860':col));txt(rt,LW-1,y+floor((rh-8)/2),qr?'#9fd8ff':rc,2);
    if(hit(2,y-1,LW,hh)){if(!on){EV.sel=i;EV.confirm='';sfx('sel');}}});
  // detail
  const o=opts[EV.sel],isG=reg.id==='form',s=optState(b,o,ep);if(EV.just!==o.id)EV.just='';
  const dx=LW+4,dw=W-dx-2,dy=ly;panel(dx,dy,dw,H-dy-2,'#121a34');
  const pk=o.id+'|'+b.g+'|'+Object.keys(b.t).join(',');
  if(EV.pk!==pk){EV.pk=pk;const nb={g:b.g,t:Object.assign({},b.t)};if(s!=='own'&&s!=='cur'&&s!=='late'){for(const t of swapOut(nb,o))delete nb.t[t.id];if(isG)nb.g=o.i;else nb.t[o.id]=1;
      if(isG)for(const r of o.req)nb.t[r]=1;}EV.pv=(s==='own'||s==='cur')?null:playerSprites(nb);EV.diff=EV.pv?statDiff(G.S,calcStats(nb)):[];EV.dif=[];}
  const tall=H>=200,pvh=tall?34:26,f=floor(G.time*5)&3,cur=G.spr.f[f];
  ctx.fillStyle='#1c2c50';ctx.fillRect(dx+2,dy+2,dw-4,pvh);
  const big=(s2,x,y,k)=>{ctx.drawImage(s2.c,round(x-s2.w*k/2),round(y-s2.h*k/2),s2.w*k,s2.h*k);};
  if(EV.pv){const nx=EV.pv.f[f],fits=k=>(cur.w+nx.w)*k+18<dw-4&&max(cur.h,nx.h)*k<=pvh,k=fits(3)?3:fits(2)?2:1;
    // the part that changes blinks on the new picture, so even a small change is easy to spot
    if(!EV.dif)EV.dif=[];if(EV.dif[f]===undefined)EV.dif[f]=diffSpr(cur,nx);const dm=EV.dif[f],blink=dm&&((G.time*3)|0)%2===0;
    if((cur.w+nx.w)*k+16<dw-4){big(cur,dx+2+(dw-4)*.25,dy+2+pvh/2,k);txt(IC.r,dx+dw/2-2,dy+pvh/2-2,'#fff6b0');big(nx,dx+2+(dw-4)*.75,dy+2+pvh/2,k);if(blink)big(dm,dx+2+(dw-4)*.75,dy+2+pvh/2,k);}
    else{big(nx,dx+dw/2,dy+2+pvh/2,1);if(blink)big(dm,dx+dw/2,dy+2+pvh/2,1);}}else big(cur,dx+dw/2,dy+2+pvh/2,(cur.w*2<dw-8&&cur.h*2<=pvh)?2:1);
  let y=dy+pvh+5;const tx=dx+4,tw2=dw-8,tier=isG?3:o.tier;
  {const won=quizWon(o)&&ownsOpt(b,o.id);for(const l of wrapTxt(o.n+(won?' +':''),tw2)){txt(l,tx,y,won?'#ffd860':'#ffffff');y+=9;}}
  txt((IC.pip.repeat(tier)+IC.pip0.repeat(3-tier))+' '+TIER_NAME[tier],tx,y,['','#90d8f0','#f0c060','#f08060'][tier]);y+=9;
  if(isG&&o.like){txt(o.like,tx,y,'#8a98c0');y+=9;}
  // Everything below the title scrolls as one column. What is needed comes first, so it can never be pushed off.
  const by=H-19,vy=y,lockNow=s==='lock',vh=(lockNow?H-4:by-2)-vy,items=[],sbw=4,cw2=tw2-sbw;
  const add=(t,c)=>{wrapTxt(t,cw2).forEach(l=>items.push({h:9,d:yy=>txt(l,tx,yy,c)}));};
  const need=needsOf(b,o),sw=swapOut(b,o),QZ=QUIZ[o.id],qz=quizReady(o);
  const rows=s==='lock'?needRows(b,o):[],todo=rows.filter(r=>!r.done);EV.need={};for(const r of todo)EV.need[r.tab]=1;
  let jump='';
  if(s==='lock'){items.push({h:10,d:yy=>{txt('NEEDS',tx,yy,'#ffd860');txt(Input.mode==='key'?'Z: go to step':'tap a step',tx+cw2,yy,'#c8a850',2);}});
    const rh2=Lay.touch?16:13,first=todo[0];
    rows.forEach(r=>{const tab=REGIONS.find(x=>x.id===r.tab).n,rt=r.done?'':tab+' '+IC.ep+r.cost,nm=(r.then?IC.r+' ':'')+r.n,two=!r.done&&txtW(nm)+txtW(rt)+24>cw2;
      items.push({h:two?rh2+8:rh2,d:yy=>{const hh=two?rh2+8:rh2,vis=yy>=vy-2&&yy+hh<=vy+vh+2;
        if(!r.done){const hot=r===first;ctx.fillStyle=hot&&((G.tick>>4)&1)?'#fff6b0':'#ffd860';ctx.fillRect(tx-1,yy,cw2+1,hh-1);ctx.fillStyle=hot?'#3a5490':'#2a3c68';ctx.fillRect(tx,yy+1,cw2-1,hh-3);if(!two)txt(IC.r,tx+cw2-7,yy+floor((rh2-8)/2),'#fff6b0');}
        const ty2=yy+floor((rh2-8)/2);txt(r.done?IC.ok:IC.lock,tx+2,ty2,r.done?'#70e088':'#ffd860');
        const nw=cw2-12-(two||r.done?0:txtW(rt)+12);txt(fitTxt(txtW(nm)>nw?nm.replace(/ form$/,''):nm,nw),tx+10,ty2,r.done?'#70a880':'#ffffff');
        if(!r.done)txt(rt,tx+cw2-(two?2:10),two?ty2+9:ty2,'#ffe070',2);
        const c=UI.tap;if(!r.done&&vis&&c&&c.x>=tx-1&&c.x<tx+cw2&&c.y>=yy&&c.y<yy+hh)jump=r.id;}});});
    items.push({h:3,d:()=>{}});}
  if(s==='late')add(lateWhy(b,o),'#ffd860');
  if(o.plus)add('+ '+o.plus,'#90e8a0');if(o.minus)add('- '+o.minus,'#f0a088');
  if(o.m&&o.m.pierce>=SHELL_CRACK){const met=Object.keys(SPECIES).filter(id=>SPECIES[id].shell&&G.save.seen[id]).map(id=>SPECIES[id].n);
    if(met.length)add('Shells it cracks that you have met: '+met.join(', ')+'.','#c8d0e0');}
  if(s==='late'){}
  else if(s==='blocked')add('Cannot swap: '+requiredBy(b,sw[0].id)[0]+' depends on '+sw[0].n+'.','#ffd860');
  else if(s==='ok'||s==='poor'){if(sw.length)add((isG?'You lose ':'Replaces ')+sw.map(t=>t.n).join(', ')+' (half its cost back).','#ffd860');}
  else if(s==='own'&&!isG){const rb=requiredBy(b,o.id);if(rb.length)add('Kept for good: '+rb[0]+' is built on it.','#a0a8c0');else if(tooLate(b,o))add('Vestigial now.','#a0a8c0');}
  if(EV.diff&&EV.diff.length&&s!=='own'&&s!=='cur'){let line=[],xx=0;const flush=()=>{if(!line.length)return;const L=line;items.push({h:9,d:yy=>L.forEach(e=>txt(e[0],tx+e[2],yy,e[1]?'#b0f0a0':'#f0b090'))});line=[];xx=0;};
    items.push({h:2,d:()=>{}});for(const d of EV.diff){const w=txtW(d[0])+6;if(xx+w>cw2+6)flush();line.push([d[0],d[1],xx]);xx+=w;}flush();}
  if(QZ){items.push({h:2,d:()=>{}});if(quizWon(o))add('+ MASTERED. '+QZ.bonus,'#ffd860');else if(qz)add('? Bonus question ready. '+QZ.bonus,'#9fd8ff');
    else if(ownsOpt(b,o.id))add('? Bonus question: eat a little more, then try again.','#7a98c0');else add('? Bonus question when you evolve this. '+QZ.bonus,'#7a98c0');}
  let total=0;for(const it of items)total+=it.h;const maxS=max(0,total-vh);
  if(EV.spk!==pk){EV.spk=pk;EV.scroll=0;}EV.scroll=clamp(EV.scroll+UI.scroll+((Input.held.pgdn?1:0)-(Input.held.pgup?1:0))*dt*90,0,maxS);
  ctx.save();ctx.beginPath();ctx.rect(dx+1,vy,dw-2,vh);ctx.clip();let yy=vy-round(EV.scroll);
  for(const it of items){if(yy+it.h>vy&&yy<vy+vh)it.d(yy);yy+=it.h;}ctx.restore();
  if(maxS>0){const bx=dx+dw-4,th=max(8,round(vh*vh/total)),ty3=vy+round((vh-th)*EV.scroll/maxS);ctx.fillStyle='#0a0e1c';ctx.fillRect(bx,vy,2,vh);ctx.fillStyle='#8aa0d8';ctx.fillRect(bx,ty3,2,th);
    if(EV.scroll<maxS-1){ctx.fillStyle='rgba(18,26,52,.9)';ctx.fillRect(dx+1,vy+vh-9,dw-6,9);if((G.tick>>4)&1)txt(Input.mode==='key'?'more '+IC.d+'  press ]':'more '+IC.d,dx+dw/2,vy+vh-8,'#9fc8f0',1);}}
  // action button
  const cost=netCost(b,o);let lab='',col='#2f8a5c',dis=false,act='';
  if(qz){lab='BONUS QUESTION';col='#2c6c9c';act='quiz';}
  else if(s==='ok'){const fork=isG&&siblingsOf(o).some(g=>reachable(b,g.i));lab=fork&&EV.confirm===o.id?'SURE? '+IC.ep+cost:'EVOLVE  '+IC.ep+cost;act=fork?'fork':'buy';}else if(s==='poor'){lab='Need '+(cost-ep)+' more';dis=true;}
  else if(s==='lock'||s==='blocked'){lab='LOCKED';dis=true;}else if(s==='late'){lab='NOT POSSIBLE';dis=true;}else if(s==='cur'){lab='YOUR FORM';dis=true;}
  // just bought: the button under the cursor must not turn into GIVE UP. Look at something else and come back for that.
  else if(s==='own'){if(canRegress(b,o)&&EV.just===o.id){lab='OWNED';dis=true;}else if(canRegress(b,o)){lab=EV.confirm===o.id?'SURE? +'+refundOf(o)+' back':'GIVE UP (+'+refundOf(o)+')';col='#8a3838';act='reg';}else{lab='OWNED';dis=true;}}
  // a quick second press just after a jump must not buy the step you landed on
  const press=(lockNow?UI.ok:(button(dx+3,by,dw-6,15,lab,!dis,col,dis)||UI.ok))&&Date.now()-(EV.jumpT||0)>400;
  if(jump||(press&&lockNow&&todo.length)){EV.hist.push(o.id);evoGoto(jump||todo[0].id);EV.jumpT=Date.now();Input.press.evo=0;EV.msg='BACK returns to '+o.n;EV.msgT=2.5;sfx('sel');}
  else if(press){if(act==='quiz')openQuiz(o.id);else if(act==='buy'){doBuy(o);EV.just=o.id;if(quizReady(o))openQuiz(o.id);}else if(act==='fork'){if(EV.confirm===o.id&&Date.now()-EV.confT>400){EV.confirm='';doBuy(o);EV.just=o.id;if(quizReady(o))openQuiz(o.id);}else if(EV.confirm!==o.id){EV.confirm=o.id;EV.confT=Date.now();EV.msg='A fork: '+siblingsOf(o).map(g=>g.n).join(', ')+' will be closed for good. Press again.';EV.msgT=3;sfx('sel');}}else if(act==='reg'){if(EV.confirm===o.id&&Date.now()-EV.confT>400){EV.confirm='';doRegress(o);}else if(EV.confirm!==o.id){EV.confirm=o.id;EV.confT=Date.now();sfx('sel');}}else sfx('no');}
  if(EV.msgT>0){EV.msgT-=dt;const m=fitTxt(EV.msg,W-8);ctx.fillStyle='rgba(20,60,30,.95)';ctx.fillRect(0,H-33,W,11);txt(m,W/2,H-31,'#c8ffd0',1);}
  // Enter both confirms and toggles this menu: do not close it on the press that just opened a question
  if(!EV.quiz&&UI.back&&EV.hist.length){evoGoto(EV.hist.pop());sfx('sel');}
  else if(!EV.quiz&&(UI.back||take('evo')||take('pause')))closeEvolve();}
// Bonus question card. Phase 1: choose one of three answers. Phase 2: the real answer, why, and what you won.
// the guide page holding a question's answer, once the player has found that page
function quizPage(id){const p=QUIZ_PAGE[id],sv=G.save,e=p&&guideList().find(e=>e.id===p);return e&&(sv.seen[p]||hasForm(sv.build,e.line))?p:null;}
function openQuiz(id){EV.quiz={id,order:quizOrder(id),sel:0,picked:-1,right:false,t:0};sfx('open');}
function drawQuiz(dt){const sv=G.save,Q=EV.quiz,q=QUIZ[Q.id],o=optById(Q.id),x=6,w=W-12;let y=6;
  panel(x,y-2,w,H-8,'#16203c','#fff6b0');
  txt('BONUS QUESTION',W/2,y+2,'#ffd860',1,'#402800');y+=13;txt(fitTxt(o.n,w-8),W/2,y,'#9fc8f0',1);y+=12;
  if(Q.picked<0){Q.t+=dt;
    for(const l of wrapTxt('Prize: '+q.bonus,w-12)){txt(l,W/2,y,'#ffd860',1);y+=9;}y+=3;
    for(const l of wrapTxt(q.q,w-12)){txt(l,W/2,y,'#ffffff',1);y+=9;}y+=4;
    if(UI.nav==='up'){Q.sel=(Q.sel+2)%3;sfx('sel');}if(UI.nav==='down'){Q.sel=(Q.sel+1)%3;sfx('sel');}
    const pad=Lay.touch?13:6;
    let act=-1;Q.order.forEach((ai,i)=>{const L=wrapTxt(q.a[ai],w-28),bh=L.length*9+pad;
      panel(x+6,y,w-12,bh,'#2c4474',Q.sel===i?'#fff6b0':'#0a0e1c');L.forEach((l,k)=>txt(l,W/2,y+floor(pad/2)+k*9,'#ffffff',1));
      if(hit(x+6,y,w-12,bh)){Q.sel=i;act=i;}y+=bh+4;});
    if(UI.ok&&(CARD_QUICK||Q.t>.6))act=Q.sel;
    if(act>=0){Q.picked=act;Q.right=Q.order[act]===0;if(!sv.quiz)sv.quiz={};if(!sv.quizAt)sv.quizAt={};sv.quiz[Q.id]=Q.right?1:2;sv.quizAt[Q.id]=sv.total;Q.t=0;EV.pk='';
      if(Q.right){const oh=G.S.hp;refreshPlayer();if(G.S.hp>oh)G.P.hp=min(G.S.hp,G.P.hp+(G.S.hp-oh));G.P.morph=1;sfx('grade');}else sfx('no');saveGame(true);}
  }else if(!Q.right&&!Q.peeked&&!Q.reveal&&quizPage(Q.id)){Q.t+=dt;
    // a first miss, when a guide page holds the answer: peek at it and try again, or just see the answer
    const pg=guideList().find(e=>e.id===quizPage(Q.id));
    txt('Not quite!',W/2,y,'#f0a088',1);y+=12;
    for(const l of wrapTxt('The answer is in your field guide, on the page about '+pg.n+'. Have a peek, then try again.',w-14)){txt(l,W/2,y,'#d8e0f0',1);y+=9;}y+=6;
    if(UI.nav==='up'||UI.nav==='down'){Q.sel2=Q.sel2?0:1;sfx('sel');}
    const bw=min(w-20,150),b1=button(W/2-bw/2,y,bw,15,(Input.mode==='key'?'G: ':'')+'PEEK IN THE GUIDE',!Q.sel2,'#7a5cc8');y+=19;
    const b2=button(W/2-bw/2,y,bw,15,'JUST SHOW ME',!!Q.sel2,'#2c5a8c');
    if(Q.t>.35){if(b1||take('guide')||UI.ok&&!Q.sel2){EV.quiz={id:Q.id,order:quizOrder(Q.id),sel:0,picked:-1,right:false,t:0,peeked:true};G.guideFocus=pg.id;G.focusT=G.time;openGuide('evolve');}
      else if(b2||UI.ok||UI.back){Q.reveal=true;Q.t=0;sfx('sel');}}
  }else{Q.t+=dt;
    txt(Q.right?'Correct! Mastered.':'Not quite. The answer:',W/2,y,Q.right?'#90f090':'#f0a088',1);y+=12;
    const L=wrapTxt(q.a[0],w-28),bh=L.length*9+6;panel(x+6,y,w-12,bh,'#285c3c','#90f090');L.forEach((l,k)=>txt(l,W/2,y+3+k*9,'#ffffff',1));y+=bh+5;
    for(const l of wrapTxt(q.why,w-14)){txt(l,W/2,y,'#d8e0f0',1);y+=9;}y+=4;
    for(const l of wrapTxt(Q.right?'+ '+q.bonus:'No harm done. Eat a little more and you can try again.',w-14)){txt(l,W/2,y,Q.right?'#ffd860':'#9fc8f0',1);y+=9;}
    const go=button(W/2-40,H-22,80,15,'OK',true,'#2f8a5c');
    if(Q.t>.35&&(go||UI.ok||UI.back)){EV.quiz=null;EV.msg=Q.right?'Mastered: '+o.n:'';EV.msgT=Q.right?3:0;sfx('sel');}}}
// ---------------- field guide ----------------
const GUIDE_LINE=[
 ['g0','Pikaia','Cambrian, about 508 million years ago','about 5 cm','A soft, leaf-shaped swimmer with a stiff rod along its back and zig-zag blocks of muscle. It is one of the earliest known chordates, the group that includes every animal with a backbone. This is where your lineage starts. Pikaia itself lived a little after the first fishes, so think of it as a stand-in for an older ancestor that looked much like it.'],
 ['g1','Jawless fish','from about 520 million years ago','','The first fishes had skulls, eyes and gills but no jaws, so they sucked, rasped or filtered their food. Many later kinds grew heavy head shields of bone. Lampreys and hagfish are jawless survivors.'],
 ['g2','Jawed fish','from about 440 million years ago','','Jaws evolved from the front pair of gill arches, the hoops that hold the gills open. They also added a second pair of fins, near the tail: some jawless fishes already had a front pair. Among the early jawed fishes were the armoured placoderms and the spiny acanthodians.'],
 ['g3','Bony fish','from about 425 million years ago','','Bone had begun as armour on the skin. Bony fishes grew it inside too, as a skeleton, along with an air-filled pouch off the gut. In most modern fish that pouch is a swim bladder; in others it works as a lung.'],
 ['g4','Lobe-finned fish','from about 420 million years ago','','Lobe-finned fishes have fleshy fins with one bone at the base, then a pair: the pattern of every arm and leg since. Coelacanths and lungfish are the living examples.'],
 ['g5','Fishapod','about 375 million years ago','','Part fish, part four-legged animal. A flat head with eyes on top, a neck, lungs, and front fins that could bend at a wrist and prop up the body in the shallows. Tiktaalik is the best-known example.'],
 ['g6','Early tetrapod','about 365 million years ago','','The first animals with limbs and digits, often more than five per limb: Acanthostega had eight fingers on each hand, and five became the usual number later. Legs first evolved as paddles for pushing through weedy shallows, so these animals still lived mostly in water. They breathed air, but their skin and their jelly-coated eggs tied them to it.'],
 ['g7','Amphibian-grade walker','about 350 to 320 million years ago','','By the Carboniferous many four-legged animals walked well on land, with stout limbs and a strong backbone. A bone that once braced the gills now carried ground tremors to the ear. They still laid their eggs in water: soft eggs with no shell dry out on land.'],
 ['g8','First amniote','about 312 million years ago','','Amniotes wrap the embryo in membranes inside a shelled egg: a private pond that can be laid on dry land. With waterproof scaly skin as well, they could live far from water. Reptiles, birds and mammals all descend from them. Hylonomus is the best-known early one, but it was already on the reptile side: the very first amniote has not been found.'],
 ['g9','Armoured fish','from about 430 million years ago','about 40 cm','Placoderms were jawed fishes with plates of bone over the head and chest, joined by a hinge so the head could tip back as the mouth opened. Coccosteus was a common one. A placoderm fossil called Materpiscis holds an unborn baby: the oldest known live birth in an animal with a backbone. They all died out at the end of the Devonian, about 359 million years ago.'],
 ['g10','Giant armoured fish','about 372 million years ago','about 3.5 m','Dunkleosteus was one of the first giant hunters with a backbone. It had no real teeth: bony blades in its jaws sharpened each other as they closed, and its bite could crack armour. It died out with the rest of the placoderms.'],
 ['g11','Early mammal cousin','from about 310 million years ago','','Soon after the first amniotes, the family split in two. On one side were the synapsids: one opening behind each eye anchored strong jaw muscles, and their teeth began to come in kinds. Haptodus still looked like a lizard, but it was on the line to mammals, not reptiles. Dimetrodon was one too.'],
 ['g12','Early reptile','from about 310 million years ago','','The other side of the split: the reptiles. Captorhinus was a small, quick one with rows of crushing teeth. Living reptiles and birds save water by getting rid of waste as a white paste. Lizards, snakes, turtles, crocodiles and birds all come from this side.']];
let GUIDE_LIST=null;const GD={sel:0,ret:'map',pk:'',l:0,lt:0,lv:0,d:0,dt:0,dv:0,fresh:{},dirty:false};
// The list is grouped: your body plans first, then the animals by the period of the first stage they live in,
// oldest first, each group under a heading. GUIDE_ROWS holds the drawn rows (headings and entries) with their y.
let GUIDE_ROWS=null;const GROW={rh:10,hh:13};
function guideList(){if(GUIDE_LIST)return GUIDE_LIST;const L=[];GUIDE_LINE.forEach((g,i)=>L.push({id:g[0],n:g[1],when:g[2],size:g[3],g:g[4],line:i}));
  const seen={},groups={},order=[];
  const grp=st=>{const k=st.per;if(!groups[k]){groups[k]={per:k,age:0,list:[],i:order.length};order.push(groups[k]);}const g=groups[k];g.age=Math.max(g.age,parseFloat(String(st.ma).replace(/^[^0-9]*/,''))||0);return g;};
  for(const st of STAGES){const g=grp(st);for(const s of st.spawns)if(!seen[s[0]]){seen[s[0]]=1;g.list.push(Object.assign({id:s[0]},SPECIES[s[0]]));}
    if(st.boss&&!seen[st.boss.sp]){seen[st.boss.sp]=1;g.list.push(Object.assign({id:st.boss.sp},SPECIES[st.boss.sp]));}}
  order.sort((a,b)=>b.age-a.age||a.i-b.i);
  const R=[];let y=0;const head=(t,sub,k)=>{R.push({y,h:GROW.hh,t,sub,k});y+=GROW.hh;},row=(e,k)=>{e.ry=y;e.era=k;R.push({y,h:GROW.rh,e});y+=GROW.rh;L.push(e);};
  const lines=L.splice(0);head('YOUR BODY PLANS','',0);lines.forEach(e=>row(e,0));
  order.forEach((g,k)=>{if(!g.list.length)return;head(g.per.toUpperCase(),g.age?'~'+g.age+' mya':'',k+1);g.list.forEach(e=>row(e,k+1));});
  GUIDE_ROWS=R;GROW.total=y;return GUIDE_LIST=L;}
function guideRows(){guideList();return GUIDE_ROWS;}
// What the guide knows about an entry, as bits: 4 met, 1 habits watched, 2 tip tasted.
// G.save.gseen keeps the bits the player has already looked at, so anything learned since shows as NEW
// until they open that entry. Saves from before this existed start, as they load, with everything already looked at.
function guideBits(e,sv){sv=sv||G.save;if(e.line!==undefined)return sv.seen[e.id]||hasForm(sv.build,e.line)?4:0;return(sv.seen[e.id]?4:0)|(sv.study?(sv.study[e.id]|0):0);}
function guideNew(e){const s=G.save.gseen;return s?guideBits(e)&~(s[e.id]|0):0;}
function guideNewCount(){let n=0;for(const e of guideList())if(guideNew(e))n++;return n;}
function guideInit(sv){sv=sv||G.save;if(sv.gseen)return;sv.gseen={};for(const e of guideList()){const b=guideBits(e,sv);if(b)sv.gseen[e.id]=b;}}
function guideLook(e){const n=guideNew(e);if(!n)return;GD.fresh[e.id]=(GD.fresh[e.id]|0)|n;G.save.gseen[e.id]=guideBits(e);GD.dirty=true;}
function openGuide(ret){GD.ret=ret;G.state='guide';sfx('open');G.newSeen=0;guideInit();GD.fresh={};GD.dirty=false;Input.press.next=0;nudgeOpened();
  // open on whatever was learned most recently, or else on the first thing not looked at yet
  // unless a nudge pointed at one page (a tip, a boss, a quiz answer): then that page
  const L=guideList(),fi=G.guideFocus&&G.time-(G.focusT||0)<30?L.findIndex(e=>e.id===G.guideFocus):-1;G.guideFocus=null;
  let i=G.lastStudy?L.findIndex(e=>e.id===G.lastStudy):-1;G.lastStudy=null;
  if(i<0||!guideNew(L[i]))i=L.findIndex(e=>guideNew(e)>0);if(fi>=0)i=fi;if(i>=0)GD.sel=i;GD.lt=-1;GD.pk='';drawPadButtons();}
function guideClose(){if(GD.dirty)saveGame(true);GD.dirty=false;G.state=GD.ret;sfx('sel');drawPadButtons();}
function guideSprite(e){if(e.line!==undefined){if(!e.spr){const t={};if(e.line>=1)t.tailfold=1;e.spr=drawVert(lookOf({g:e.line,t}),0,false);}return e.spr;}const s=sprOf(e.id);return s[min(1,s.length-1)][0].w>s[0][0].w&&e.ai==='ambush'?s[1][0]:s[0][floor(G.time*3)%s[0].length];}
// One smooth scroller for both halves of the guide. The finger moves it directly; a flick coasts and slows;
// the mouse wheel, keys and taps set a target that the view glides to.
function glide(o,k,dt,mx,mine){const v=k+'v',t=k+'t';if(mine&&UI.scroll){if(UI.wheel)o[t]+=UI.scroll;else{o[t]=o[k]+UI.scroll;o[k]=o[t];}o[v]=0;}
  if(mine&&UI.fling)o[v]=UI.fling.v;
  // a finger on the screen stops a coasting list at once; that touch only stops it and does not pick a row
  const dg=Input.drag;if(dg){if(o[v]||abs(o[t]-o[k])>1)dg.stop=true;o[v]=0;if(!dg.moved)o[t]=o[k];}
  if(o[v]){o[t]+=o[v]*dt;o[v]*=Math.exp(-dt*4);if(abs(o[v])<8)o[v]=0;}
  o[t]=clamp(o[t],0,mx);if(o[t]<=0||o[t]>=mx)o[v]=0;o[k]+=(o[t]-o[k])*min(1,dt*16);if(abs(o[t]-o[k])<.3)o[k]=o[t];o[k]=clamp(o[k],0,mx);}
function scrollBar(x,y,h,pos,mx,total){if(mx<=0)return;const th=max(8,round(h*h/total)),ty=y+round((h-th)*pos/mx);ctx.fillStyle='#0a0e1c';ctx.fillRect(x,y,2,h);ctx.fillStyle='#8aa0d8';ctx.fillRect(x,ty,2,th);}
function newTag(x,y,al){const w=txtW('NEW')+4;x=round(al===2?x-w:x);ctx.fillStyle='#ffd040';ctx.fillRect(x,y-1,w,9);txt('NEW',x+2,y,'#3a2000');return w;}
function drawGuide(dt){uiBegin(dt);const L=guideList(),sv=G.save;ctx.fillStyle='#10182c';ctx.fillRect(0,0,W,H);guideInit();
  const known=e=>!!sv.seen[e.id]||(e.line!==undefined&&hasForm(sv.build,e.line));let cnt=0;for(const e of L)if(known(e))cnt++;
  let stud=0,tot=0;for(const e of L)if(e.line===undefined){tot++;if(studyOf(e.id)===3)stud++;}
  // header: title, the NEW count, then the totals; on a narrow screen the totals shorten, then go, to keep the NEW count
  const nn=guideNewCount(),nx=5+txtW('FIELD GUIDE')+6,nlab=nn+' NEW'+(W>=300?' '+IC.r:''),room=W-36-4-(nn?nx+txtW(nlab)+6:0);
  const tots=[cnt+'/'+L.length+' found  '+stud+'/'+tot+' studied',cnt+'/'+L.length+' found',''].find(t=>!t||!nn||txtW(t)<=room);
  txt('FIELD GUIDE',5,4,'#fff2c0',0,'#402010');if(tots)txt(tots,W-36,4,'#9fc8f0',2);
  if(button(W-32,1,31,13,'BACK',false,'#8a3838')||UI.back||take('guide')||take('pause')){guideClose();return;}
  const LW=min(120,floor(W*.38)),ly=16,rh=GROW.rh,vy=ly+2,vh=H-ly-6,rows=max(1,floor(vh/rh)),RW=guideRows(),total=GROW.total,maxL=max(0,total-vh);
  // the count of new things doubles as a button that jumps to the next one (N on a keyboard)
  {const bw=txtW(nlab)+6;let go=take('next');if(nn){ctx.fillStyle=(G.tick>>4)&1?'#ffd040':'#e8b020';ctx.fillRect(nx,2,bw,11);txt(nlab,nx+3,4,'#3a2000');go=hit(nx,1,bw,13)||go;}
    if(go&&nn){const j=L.findIndex((e,k)=>k>GD.sel&&guideNew(e)),k=j>=0?j:L.findIndex(e=>guideNew(e));if(k>=0){GD.sel=k;GD.lt=-1;sfx('sel');}}}
  let moved=false;
  if(UI.nav==='up'&&GD.sel>0){GD.sel--;sfx('sel');moved=true;}if(UI.nav==='down'&&GD.sel<L.length-1){GD.sel++;sfx('sel');moved=true;}
  if(UI.nav==='left'){GD.sel=max(0,GD.sel-rows);sfx('sel');moved=true;}if(UI.nav==='right'){GD.sel=min(L.length-1,GD.sel+rows);sfx('sel');moved=true;}
  // keep the chosen row on screen when it was picked by keys, or when the guide has just opened
  if(moved||GD.lt<0){const se=L[GD.sel],top=se.ry,first=!L[GD.sel-1]||L[GD.sel-1].era!==se.era,top2=first?top-GROW.hh:top;
    if(GD.lt<0){GD.lt=clamp(top-floor(vh/2)+rh,0,maxL);GD.l=GD.lt;}else if(top2<GD.lt)GD.lt=top2;else if(top+rh>GD.lt+vh)GD.lt=top+rh-vh;GD.lv=0;}
  const inList=UI.scrollX<LW+4;glide(GD,'l',dt,maxL,inList);
  panel(2,ly,LW,H-ly-2,'#121a34');ctx.save();ctx.beginPath();ctx.rect(3,vy,LW-2,vh);ctx.clip();
  const off=round(GD.l),tp=UI.tap;
  for(const r of RW){const y=vy+r.y-off;if(y+r.h<=vy)continue;if(y>=vy+vh)break;
    // a heading band between eras: name on the left, age on the right
    if(!r.e){ctx.fillStyle='#24305a';ctx.fillRect(3,y+1,LW-2,r.h-2);ctx.fillStyle='#6c84c8';ctx.fillRect(3,y+r.h-2,LW-2,1);
      const sb=r.sub&&txtW(r.t)+txtW(r.sub)+6<=LW-8?r.sub:'';txt(fitTxt(r.t,LW-8-(sb?txtW(sb)+6:0)),5,y+3,'#fff2c0');if(sb)txt(sb,LW-3,y+3,'#9fb0d8',2);continue;}
    const e=r.e,k=L.indexOf(e),on=k===GD.sel,kn=known(e);if(e.era&1){ctx.fillStyle='#16203e';ctx.fillRect(3,y,LW-2,rh);}if(on){ctx.fillStyle='#2c4c8c';ctx.fillRect(3,y,LW-2,rh);}
    const sp2=kn&&e.line===undefined,st2=sp2?studyOf(e.id):0,nw=kn&&(guideNew(e)||GD.fresh[e.id]);
    if(nw){ctx.fillStyle='#ffd040';ctx.fillRect(3,y+1,2,rh-2);}
    const tw=nw?txtW('NEW')+6:0;
    txt(kn?fitTxt(e.n,LW-12-(sp2?13:0)-tw):'? ? ?',6,y+1,kn?(e.line!==undefined?'#ffd8a0':on?'#ffffff':'#c8d4f0'):'#56607e');
    if(nw)newTag(LW-(sp2?15:2),y+1,2);
    if(sp2)txt((st2&1?IC.pip:IC.pip0)+(st2&2?IC.pip:IC.pip0),LW-3,y+1,st2===3?'#ffd860':'#6c84b0',2);
    if(tp&&!tp.stop&&tp.x>=2&&tp.x<2+LW&&tp.y>=max(vy,y)&&tp.y<min(vy+vh,y+rh)){GD.sel=k;sfx('sel');}}
  ctx.restore();scrollBar(LW-1,vy,vh,GD.l,maxL,total);
  const e=L[GD.sel],dx=LW+4,dw=W-dx-2;panel(dx,ly,dw,H-ly-2,'#121a34');
  if(!known(e)){txt('Not yet met.',dx+dw/2,ly+30,'#56607e',1);txt('Explore to fill the guide.',dx+dw/2,ly+42,'#56607e',1);return;}
  guideLook(e);nudgeRead(e.id);const fr=GD.fresh[e.id]|0;
  const bh=H<200?30:min(46,floor(H*.24));ctx.fillStyle='#1c2c50';ctx.fillRect(dx+2,ly+2,dw-4,bh);const s=guideSprite(e),sc=min(1,(dw-10)/s.w,(bh-4)/s.h);
  if(sc>=1)blit(s,dx+dw/2,ly+2+bh/2);else{const w=round(s.w*sc),h=round(s.h*sc);ctx.drawImage(s.c,round(dx+dw/2-w/2),round(ly+2+bh/2-h/2),w,h);}
  if(fr&4)newTag(dx+4,ly+5);
  let y=ly+bh+5;txt(fitTxt(e.n,dw-8),dx+4,y,'#ffffff');y+=10;
  y+=txtBlock(e.when+(e.size?'. '+e.size.charAt(0).toUpperCase()+e.size.slice(1)+'.':''),dx+4,y,dw-8,'#9fc8f0');y+=2;
  // the text below scrolls; lines learned since the last look carry a yellow bar
  const T2=[];const add=(t,c,nw)=>wrapTxt(t,dw-12).forEach(l=>T2.push([l,c,nw]));
  if(e.line!==undefined)add(e.g,'#d8e0f0',fr&4);
  else{const st=studyOf(e.id),f=factsOf(e);add(f[0],'#d8e0f0',fr&4);
    // what you have learned comes first, the tip above all; prompts for what is still unknown come last
    if(st&2){add('TIP: '+(TIPS[e.id]||'No tricks: just bite.'),'#b8f070',fr&2);
      if(e.shell)add('HARD SHELL. '+(SHELL_WHY[e.id]||''),'#c8d0e0',fr&2);
      else if(e.armor&&!e.boss){add('LIGHT ARMOUR: your bites do less, but they get through.','#c8d0e0',fr&2);if(SHELL_WHY[e.id])add(SHELL_WHY[e.id],'#c8d0e0',fr&2);}
      if(BOSS_HOW[e.id]){add('HOW TO WIN:','#ffd860',fr&2);BOSS_HOW[e.id].forEach((s,k)=>add((k+1)+'. '+s,'#ffe8a0',fr&2));}}
    if(st&1)add((f[1]?f[1]+' ':'')+habitOf(e),'#b8d8f0',fr&1);else add('? Stay near it for a few seconds to learn its habits.','#6c7ca0');
    if(!(st&2))add('? Bite it, or get bitten, to learn how to handle it.','#6c7ca0');}
  const ty=y,th=H-4-ty,ttot=T2.length*9,maxD=GD.dm=max(0,ttot-th);
  if(GD.pk!==e.id){GD.pk=e.id;GD.d=GD.dt=GD.dv=0;}
  // Z, a tap or ] moves on by most of a screen, and back to the top after the end
  const tpD=tp&&!tp.stop&&tp.x>=dx&&tp.y>=ly&&tp.y<H;
  if(maxD>0&&(UI.ok||tpD)){GD.dt=GD.dt>=maxD-1?0:GD.dt+max(9,th-18);GD.dv=0;sfx('sel');}
  if(Input.held.pgdn||Input.held.pgup){GD.dt+=((Input.held.pgdn?1:0)-(Input.held.pgup?1:0))*dt*90;GD.dv=0;}
  glide(GD,'d',dt,maxD,!inList);
  ctx.save();ctx.beginPath();ctx.rect(dx+1,ty-1,dw-2,th+1);ctx.clip();const doff=round(GD.d);
  T2.forEach((l,i)=>{const yy=ty+i*9-doff;if(yy<ty-9||yy>ty+th)return;if(l[2]){ctx.fillStyle='#ffd040';ctx.fillRect(dx+3,yy-1,2,9);}txt(l[0],dx+7,yy,l[1]);});
  ctx.restore();
  if(maxD>0){scrollBar(dx+dw-4,ty,th,GD.d,maxD,ttot);if(GD.d<maxD-1){ctx.fillStyle='rgba(18,26,52,.9)';ctx.fillRect(dx+1,ty+th-9,dw-6,9);
    txt('more '+IC.d+(Input.mode==='key'?'  Z':''),dx+dw/2,ty+th-8,'#9fc8f0',1);}}
  if(sv.beaten[e.id]){const tx=dx+dw-4-txtW('TROPHY',1);txt('TROPHY',dx+dw-4,ly+4,'#ffd860',2,'#302000');miniCup(tx-9,ly+3);}else if(sv.kills[e.id])txt('eaten x'+sv.kills[e.id],dx+dw-4,ly+4,'#90e8a0',2);}
// ---------------- pause / dead / clear ----------------
const PA={sel:0,msg:'',msgT:0};
function openPause(){G.state='pause';PA.sel=0;sfx('sel');drawPadButtons();}
function drawPause(dt){uiBegin(dt);drawWorld();dim(.72);if(PA.msgT>0)PA.msgT-=dt;
  const nm=G.save.name,items=['Resume','Evolve','Field guide'+(guideUnread()?' ('+guideUnread()+' new)':''),PA.msgT>0?PA.msg:fitTxt('Save game'+(nm?': '+nm:''),122),'Sound: '+(Snd.mute?'off':'on')];
  if(Lay.touch)items.push(ctlLabel());if(G.tut)items.push('Skip tutorial');items.push('Back to map');const n=items.length;if(PA.sel>=n)PA.sel=0;
  txt('PAUSED',W/2,round(H*(n>5?.06:.1)),'#fff2c0',1,'#402010',2);
  if(UI.nav==='up'){PA.sel=(PA.sel+n-1)%n;sfx('sel');}if(UI.nav==='down'){PA.sel=(PA.sel+1)%n;sfx('sel');}
  let act=-1;const y0=round(H*(n>5?.19:.26)),bh=H<200?(n>5?15:17):19;items.forEach((s,i)=>{if(button(W/2-64,y0+i*(bh+3),128,bh,s,PA.sel===i,i===0?'#2f8a5c':'#2c5a8c')){PA.sel=i;act=i;}});
  if(UI.ok)act=PA.sel;if(UI.back||take('pause'))act=0;const s=act>=0?items[act]:'';
  if(act===0){G.state='play';drawPadButtons();}else if(act===1)openEvolve('play');else if(act===2)openGuide('pause');
  else if(act===3){const ok=saveGame(true);PA.msg=ok?fitTxt('Saved'+(nm?': '+nm:'')+'!',122):'Cannot save here';PA.msgT=2.2;sfx(ok?'cp':'no');}
  else if(s.indexOf('Sound')===0)toggleMute();
  else if(s.indexOf('Controls')===0)openCtl('pause');
  else if(s==='Skip tutorial'){tutDone(true);G.state='play';drawPadButtons();}
  else if(s==='Back to map'){G.tut=null;saveGame();G.state='map';MAP.sel=G.stageIdx;music('title');drawPadButtons();}}
function drawDead(dt){uiBegin(dt);G.deadT+=dt;drawWorld();dim(min(.7,G.deadT*.6));const y=round(H*.3);
  txt('Your line carries on',W/2,y,'#fff2c0',1,'#402010',W>=300?2:1);
  if(G.deadT>.6)txt(G.cp>=0?'A sibling hatches from your last clutch of eggs.':'A sibling hatches back where you started.',W/2,y+24,'#d8e8ff',1);
  if(G.deadT>1)txt(G.pen>0?'Lost on the way: '+IC.ep+G.pen:'Nothing was lost.',W/2,y+36,'#ffb0a0',1);
  if(G.deadT>1.3){if(((G.tick>>4)&1))txt(Input.mode==='touch'?'tap to go on':'press Z or ENTER',W/2,y+54,'#90f090',1);
    if(drawDeathTip(y+68)){deathToGuide();return;}
    if(!G.deathTip&&G.deadT>=1.6&&G.stageDeaths>=2&&G.stageIdx>0&&!G.bot&&!G.tut)wrapTxt(easierStageText(),W-24).forEach((l,i)=>txt(l,W/2,y+68+i*9,'#bfe8ff',1,'#101420'));
    if(UI.ok||UI.click||G.deadT>(G.deathTip?12:6))respawn();}}
const CLEAR_TXT=['Seventy million years pass. The seas deepen and fill with shelled hunters.','Ice comes and goes. In the warm seas that follow, reefs grow and fish learn to bite.','Fifty million years pass. The reefs grow vast, and the fish grow armour and teeth.','The dead water spreads. The river mouths, shallow and warm, offer a way out.','',
 'Forests rise. Their roots hold the mud and their fallen trunks will one day be coal.','The coal forests spread across the world, and the air grows thick with oxygen.','The climate dries. The great rainforest breaks into islands of green.',''];
function drawClear(dt){uiBegin(dt);G.cardT+=dt;drawWorld();dim(min(.78,G.cardT));const i=G.stageIdx,def=STAGES[i],y=round(H*.2);
  txt(def.n,W/2,y,'#fff2c0',1,'#402010',txtW(def.n,2)<W-8?2:1);txt(G.dieOut?'the end of a line':'crossed',W/2,y+20,G.dieOut?'#ffd860':'#90f090',1);
  if(G.cardT>.8){txtBlock(def.clearTxt||CLEAR_TXT[i]||'',16,y+38,W-32,'#d8e8ff');txt('Points: '+IC.ep+G.save.ep+'     Species met: '+Object.keys(G.save.seen).length,W/2,H-34,'#ffe070',1);}
  if(G.cardT>1.4){if(((G.tick>>4)&1))txt(Input.mode==='touch'?'tap to go on':'press Z or ENTER',W/2,H-18,'#90f090',1);
    if(UI.ok||UI.click){if(i===4&&!G.save.landCard){G.save.landCard=1;saveGame();showCard({title:'OUT OF THE WATER',lines:['You haul yourself onto the mud and breathe.','The land is quiet. There are no footprints here but those of insects and their kin.','Your skin still dries in the sun, and your eggs still need a pond. The shore is only the beginning.'],art:'shore',music:'land',next:()=>{G.state='map';MAP.sel=5;}});}
      else if(def.nest)ending();else if(def.survival)survivalCards(def);
      // the newest stage so far: say plainly that the story goes on in a later update
      else if(def.cont&&!nextOf(i).length)showCard({title:def.cont.title,lines:def.cont.lines,art:'permian',music:'land',next:toMap});
      else{G.state='map';MAP.sel=G.save.stage;music('title');drawPadButtons();}}}}
// Pixels of b that differ from a (both drawn centred), as a bright overlay. Null when nothing small changed.
function diffSpr(a,b){try{const ga=a.c.getContext('2d').getImageData(0,0,a.w,a.h).data,gb=b.c.getContext('2d').getImageData(0,0,b.w,b.h).data;
  const ox=(b.w-a.w)>>1,oy=(b.h-a.h)>>1,c=mkCanvas(b.w,b.h),g=c.getContext('2d'),id=g.createImageData(b.w,b.h),o=id.data;let n=0,all=0;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const i=(y*b.w+x)*4;if(!gb[i+3])continue;all++;const ax=x-ox,ay=y-oy;
    const j=(ax>=0&&ay>=0&&ax<a.w&&ay<a.h)?(ay*a.w+ax)*4:-1;
    if(j<0||ga[j+3]!==gb[i+3]||ga[j]!==gb[i]||ga[j+1]!==gb[i+1]||ga[j+2]!==gb[i+2]){o[i]=255;o[i+1]=250;o[i+2]=170;o[i+3]=235;n++;}}
  if(!n||n>all*.6)return null;g.putImageData(id,0,0);return{c,w:b.w,h:b.h};}catch(e){return null;}}
// After a survival chapter: what the bottleneck took, then where the route goes next.
// Your line died out: say so plainly, then choose a cousin that survived. Every point spent comes back.
function dieOutCards(def){const d=G.dieOut,sv=G.save,i=G.stageIdx,form=GRADES[sv.build.g];
  const after=()=>{G.dieOut=null;G.lost={lost:[],back:0,safe:true,cousin:1};survivalCards(def);};
  showCard({title:'YOUR LINE DIED OUT',lines:['Your lineage of '+d.n+' ends here, '+d.when+'.',d.why,'But cousins of yours came through. You carry on as one of them.'],art:'fossil',music:'title',next:()=>{
    const spent=spentOn(sv.build);
    showCard({title:'CHOOSE A COUSIN',lines:[],art:'cousins',music:'title',sel:-1,
      intro:'Three cousins that survived. Your '+spent+' '+IC.ep+' go into the one you choose: a simpler cousin gives points back to spend, a bigger one has them already grown into its body. Choose the animal you like.',
      choices:d.cousins.map(c=>Object.assign(cousinFor(c,spent),{n:GRADES[c.g].n,like:GRADES[c.g].like})),
      pick:ch=>{const back=becomeCousin(d,ch.c);saveGame();const kept=ch.kept.map(id=>TR[id].n);
        showCard({title:'A FRESH START',lines:['You are now a '+ch.n.toLowerCase()+', '+ch.like+'.',(kept.length?'It already has: '+kept.join(', ')+'. ':'')+(back>0?'The rest of the points you spent come back: '+IC.ep+' '+back+'.':'All your points went into this body.'),'Try other parts and see what did work. '+form.n+' is now a fossil in your story.'],art:'shore',music:'title',next:after});}});}});}
// Why a stage's event is happening, as a few questions a curious child might ask, each with a short answer.
function whyCard(i,next){const def=STAGES[i],sv=G.save;sv.why=sv.why||{};if(!sv.why[def.id]){sv.why[def.id]=1;saveGame();}
  const full='WHY? '+def.event.t.toUpperCase();
  showCard({title:txtW(full)<W-12?full:'WHY?',lines:def.event.why,art:WHY_ART[def.id]?'why':def.era?'shore':'sea',stage:def.id,low:2,onePer:1,music:'title',next});}
// What the map says about a stage for this body, when the usual text would mislead.
function mapNote(def){const b=G.save.build,d=def.survival&&def.survival.dieOut&&dieOutOf(b),k=STAGES.indexOf(def);
  if(d)return def.event.d.replace(/ Air-gulpers.*$/,'')+' The '+d.n+' will not come through this: no part can save them. What happens to your line here is history.';
  if(def.route!=='sea'&&mapMain().indexOf(k)>=mapMain().indexOf(4)&&!reachable(b,5))return plural(GRADES[b.g].n)+' never grew legs, so this route ends at the river mouth for you. On the map, the SEA route goes on from the reef. '+def.event.d;
  return null;}
// a line about how you swam it; a warm run earns a few points
function coldLine(){const s=round(G.coldT||0);
  return G.warm?'You stayed warm: only '+s+' s in the cold water. '+IC.ep+' +20 for keeping warm.':'You spent '+s+' s in the cold water.';}
// After a survival chapter, three cards: what made your lineage come through (or why it shrank), naming the parts
// you had and what each one did (not what else would have worked: John, 13 Dec); who died out, with a fossil for
// each major group; and who made it, with each group alive.
function survivalCards(def){if(G.dieOut)return dieOutCards(def);const L=G.lost||{lost:[],back:0,safe:true},sv=G.save,i=G.stageIdx,S=def.survival;
  const had=L.had||[],part=id=>TR[id].n+': '+S.parts[id];
  let title,lines;
  if(L.cousin){title='THE SURVIVORS';lines=['Your new lineage swims on into a changed sea.',S.why];}
  else if(L.safe){title='WHY YOU CAME THROUGH';lines=[S.safe].concat(had.map(part));}
  else if(L.lost.length){title='WHY YOU SHRANK';lines=[S.shrink,'Lost: '+L.lost.join(', ')+'. Half its points come back: '+IC.ep+' '+L.back];}
  else{title='JUST SLIPPED THROUGH';lines=['Your lineage was already small, so it slipped through. Small bodies need little food.'];}
  if(G.warm!==undefined)lines.push(coldLine());
  const toMap=()=>{G.state='map';MAP.sel=sv.stage;music('title');drawPadButtons();};
  const after=()=>{if(nextOf(i).length)toMap();
    else showCard({title:'TO BE CONTINUED',lines:['Your lineage swims on into the next age of the sea.','That part of the story comes in a later update.','Until then, the land route goes on from the river mouth.'],art:'sea',music:'title',next:()=>{sv.stage=4;MAP.sel=4;toMap();}});};
  const made=()=>S.made?showCard({title:'WHO MADE IT',lines:S.made.lines,art:'made',pics:S.made.pics,music:'title',next:after}):after();
  const gone=()=>S.gone?showCard({title:'WHO DIED OUT',lines:S.gone.lines,art:'gone',pics:S.gone.pics,music:'title',next:made}):made();
  showCard({title,lines,art:'sea',spr:playerSprites(sv.build),low:1,music:'title',next:gone});}
function ending(){const sv=G.save;sv.done=1;saveGame();const mins=max(1,round(sv.playT/60));
  showCard({title:'THE FIRST EGG ON DRY LAND',lines:['Inside a hollow stump, far from any pond, you lay a clutch of shelled eggs.','Each one holds its own small sea. Your young will hatch as tiny copies of you and never need the water.','It took 200 million years to get here from the Cambrian shallows.'],art:'nest',music:'land',next:()=>{
    // the story goes on: the Permian opens on the map, with this save's body and parts
    const nx=nextOf(G.stageIdx).find(k=>!sv.cleared[k]);if(nx===undefined){toMap();return;}sv.stage=nx;saveGame(true);
    showCard({title:'NEXT: THE PERMIAN',lines:['The swamps are drying into red plains. Something with a sail on its back is watching from the ridge.','The '+STAGES[nx].n+' are open on the map. Your story goes on from here.','Your run so far: about '+mins+' min, '+sv.deaths+' deaths, '+Object.keys(sv.seen).length+' species met.'],art:'permian',music:'boss',next:toMap});}});}
