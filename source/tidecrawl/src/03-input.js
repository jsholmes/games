// Input: keyboard and touch are both first-class. Whichever is used last decides the hints shown.
const Input={mode:'',held:{},press:{},click:null,scroll:0,scrollX:0,fling:null,wheel:0,tapUp:null,drag:null,stick:{x:0,y:0,id:null,ox:0,oy:0},ptr:{},any:false};
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',
  Space:'bite',KeyZ:'bite',KeyX:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyE:'evo',Enter:'evo',KeyP:'pause',Escape:'pause',
  KeyM:'mute',KeyG:'guide',KeyY:'why',KeyN:'next',Backspace:'back',PageDown:'pgdn',BracketRight:'pgdn',PageUp:'pgup',BracketLeft:'pgup'};
function setMode(m){if(Input.mode===m)return;Input.mode=m;Lay.touch=(m==='touch');document.body.classList.toggle('touch',Lay.touch);layout();}
function take(n){if(Input.press[n]){Input.press[n]=0;return true;}return false;}
function axis(){const h=Input.held,s=Input.stick;return{x:clamp((h.right?1:0)-(h.left?1:0)+s.x,-1,1),y:clamp((h.down?1:0)-(h.up?1:0)+s.y,-1,1)};}
function pressAct(a,code){const p=Input.press;p[a]=1;Input.any=true;
  if(a==='bite'||code==='Enter')p.ok=1;
  if(code==='Escape'||a==='dash'||a==='back')p.back=1;}
// keys typed into the name field belong to the field
function typing(e){const t=e.target;return!!t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA');}
window.addEventListener('keydown',e=>{if(typing(e))return;const a=KEYMAP[e.code];if(!a)return;e.preventDefault();audioUnlock();setMode('key');
  if(e.repeat)return;Input.held[a]=1;pressAct(a,e.code);});
// (releases are always heard: a key pressed on a menu can come up after the name field has taken the focus)
window.addEventListener('keyup',e=>{const a=KEYMAP[e.code];if(a){Input.held[a]=0;
  // releasing one key of a pair must not cancel the other (arrows + WASD)
  for(const c in KEYMAP)if(KEYMAP[c]===a&&c!==e.code&&Input.down&&Input.down[c])Input.held[a]=1;}
  if(Input.down)Input.down[e.code]=0;});
Input.down={};window.addEventListener('keydown',e=>{if(!typing(e))Input.down[e.code]=1;},true);
window.addEventListener('blur',()=>{Input.held={};Input.down={};if(Input.tap)tapReset();});
const Nav={t:0,last:''};
function navDir(dt){const a=axis();let d='';if(a.y<-.55)d='up';else if(a.y>.55)d='down';else if(a.x<-.55)d='left';else if(a.x>.55)d='right';
  if(!d){Nav.last='';return'';}if(d!==Nav.last){Nav.last=d;Nav.t=.34;return d;}Nav.t-=dt;if(Nav.t<=0){Nav.t=.13;return d;}return'';}
// ---- touch / pointer ----
const PBTN={bA:'bite',bB:'dash',bE:'evo',bP:'pause',bG:'guide'};
function inR(r,x,y,m){return r&&x>=r.x-m&&x<=r.x+r.w+m&&y>=r.y-m&&y<=r.y+r.h+m;}
function stickZone(x,y){if(Lay.split)return y>Lay.padTop&&x<Lay.vw*0.5;
  if(Lay.tap)return Lay.tapp&&!inPlay()&&y>Lay.padTop&&x<Lay.vw*0.5;
  return inPlay()&&x<Lay.vw*0.42&&y>Lay.vh*0.28;}
// which pad buttons take touches right now (hidden ones must not swallow taps)
function btnLive(id,play){if(id==='bG')return play;if(Lay.split)return true;
  if(Lay.tap){if(id==='bA'||id==='bB')return Lay.tapp&&!play;return play||Lay.tapp;}
  return play;}
// ---- tap scheme: touch where to go, double-tap to dash or jump, hold a finger on a creature to bite it ----
// The finger's screen position is kept here; the player code turns it into a world target each step.
Input.tap={id:null,down:false,sx:0,sy:0,lastT:-9999,lx:0,ly:0,tx:0,ty:0,has:false,lock:null,overE:null,overT:0,best:1e9,stall:0,bite:false,hop:false,dbl:false,plock:0};
function tapReset(){const tp=Input.tap;tp.id=null;tp.down=false;tp.has=false;tp.lock=null;tp.overE=null;tp.overT=0;tp.bite=false;tp.hop=false;tp.dbl=false;tp.plock=0;tp.lastT=-9999;}
function tapDown(e,x,y){const tp=Input.tap,now=performance.now();if(tp.id!==null)return;
  tp.id=e.pointerId;tp.down=true;tp.sx=x;tp.sy=y;tp.x0=x;tp.y0=y;tp.fresh=true;tp.held=false;tp.has=true;tp.lock=null;tp.plock=0;tp.overE=null;tp.overT=0;tp.stall=0;tp.best=1e9;
  if(now-tp.lastT<340&&hypot(x-tp.lx,y-tp.ly)<60){Input.press.dash=1;tp.dbl=true;tp.lastT=-9999;}else{tp.dbl=false;tp.lastT=now;}
  tp.lx=x;tp.ly=y;}
function stickSet(x,y){const s=Input.stick,h=PAD.stickHome;const r=h.r*0.62;let dx=(x-s.ox)/r,dy=(y-s.oy)/r;const m=hypot(dx,dy);
  if(m>1){dx/=m;dy/=m;}if(m<.2){s.x=0;s.y=0;}else{s.x=dx;s.y=dy;}moveKnob(dx,dy);}
function ptDown(e){audioUnlock();const touch=e.pointerType==='touch'||e.pointerType==='pen';if(touch)setMode('touch');
  const x=e.clientX,y=e.clientY;Input.any=true;
  if(Lay.touch){const play=inPlay();
    for(const id in PBTN){if(btnLive(id,play)&&inR($(id)._r,x,y,7)){const a=PBTN[id];Input.ptr[e.pointerId]=a;Input.held[a]=1;pressAct(a,'');
      $(id).style.transform='scale(.92)';if(e.cancelable)e.preventDefault();return;}}
    if(Lay.tap&&play){tapDown(e,x,y);if(e.cancelable)e.preventDefault();return;}
    if(stickZone(x,y)&&Input.stick.id===null){const s=Input.stick,h=PAD.stickHome;s.id=e.pointerId;
      if(Lay.low||hypot(x-h.x,y-h.y)<h.r*1.2){s.ox=h.x;s.oy=h.y;}
      else{s.ox=x;s.oy=y;const el=$('stk');el.style.left=round(x-h.r)+'px';el.style.top=round(y-h.r)+'px';}
      stickSet(x,y);if(e.cancelable)e.preventDefault();return;}
  }
  if(x>=Lay.cx&&x<Lay.cx+Lay.cw&&y>=Lay.cy&&y<Lay.cy+Lay.ch)Input.click={x:(x-Lay.cx)/Lay.cw*W,y:(y-Lay.cy)/Lay.ch*H};
  if(Input.click)Input.drag={id:e.pointerId,x0:x,y0:y,y:y,moved:false};
  if(e.cancelable&&touch)e.preventDefault();}
// Dragging scrolls the menu under the finger. Input.scrollX says which side of the screen it was on (canvas units),
// and a quick flick leaves Input.fling (canvas px per second) so a list can coast on after the finger lifts.
function ptMove(e){const dg=Input.drag;if(dg&&dg.id===e.pointerId){if(abs(e.clientY-dg.y0)>8||abs(e.clientX-dg.x0)>8)dg.moved=true;
    if(dg.moved){const d=(e.clientY-dg.y)/Lay.ch*H,now=performance.now(),ms=max(1,now-(dg.t||now-16));Input.scroll-=d;Input.scrollX=(dg.x0-Lay.cx)/Lay.cw*W;
      dg.v=(dg.v||0)*.6+(-d/ms*1000)*.4;dg.t=now;}dg.y=e.clientY;}
  if(Input.stick.id===e.pointerId){stickSet(e.clientX,e.clientY);if(e.cancelable)e.preventDefault();}
  if(Input.tap.id===e.pointerId){Input.tap.sx=e.clientX;Input.tap.sy=e.clientY;if(e.cancelable)e.preventDefault();}}
function ptUp(e){const dg=Input.drag;if(dg&&dg.id===e.pointerId){if(!dg.moved)Input.tapUp={x:(dg.x0-Lay.cx)/Lay.cw*W,y:(dg.y0-Lay.cy)/Lay.ch*H,stop:!!dg.stop};
    else if(dg.t&&performance.now()-dg.t<90&&abs(dg.v)>40)Input.fling={v:dg.v,x:(dg.x0-Lay.cx)/Lay.cw*W};Input.drag=null;}
  const a=Input.ptr[e.pointerId];
  if(a){delete Input.ptr[e.pointerId];Input.held[a]=0;for(const id in PBTN)if(PBTN[id]===a)$(id).style.transform='';}
  if(Input.tap.id===e.pointerId){const tp=Input.tap;tp.id=null;tp.down=false;if(!(tp.plock>0||tp.dbl))tp.lock=null;tp.overE=null;tp.overT=0;}
  if(Input.stick.id===e.pointerId){const s=Input.stick;s.id=null;s.x=0;s.y=0;
    if(!Lay.low){const el=$('stk'),r=el._r;el.style.left=round(r.x)+'px';el.style.top=round(r.y)+'px';}moveKnob(0,0);}}
const appEl=$('app');
appEl.addEventListener('pointerdown',ptDown,{passive:false});
window.addEventListener('wheel',e=>{Input.scroll+=(e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*Lay.ch:e.deltaY)/Lay.ch*H;Input.scrollX=(e.clientX-Lay.cx)/Lay.cw*W;Input.wheel=1;},{passive:true});
window.addEventListener('pointermove',ptMove,{passive:false});
window.addEventListener('pointerup',ptUp);window.addEventListener('pointercancel',ptUp);
appEl.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
appEl.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
window.addEventListener('touchend',()=>audioUnlock());
appEl.addEventListener('contextmenu',e=>e.preventDefault());
// ---- pad button faces (drawn with the pixel font so they match the game) ----
let padKey='';
function btnDraw(el,label,col,dot){const r=el._r;if(!r)return;const w=round(r.w/2),h=round(r.h/2);el.width=w;el.height=h;
  const g=el.getContext('2d'),sp=new Spr(w,h);
  if(abs(w-h)<3)sp.ell(w/2,h/2,w/2-1,h/2-1);else{sp.rect(round(h/2),1,w-h,h-2);sp.ell(h/2,h/2,h/2-1,h/2-1);sp.ell(w-h/2,h/2,h/2-1,h/2-1);}
  sp.fill(M(col));const s=sp.finish();g.drawImage(s.c,0,0);const o=ctx;ctx=g;txt(label,w/2,round(h/2)-3,'#ffffff',1,'#101425');if(dot)guideDot(w-round(h/2)-1,2);ctx=o;}
function drawPadButtons(force){if(typeof G!=='undefined'){const c=document.body.classList;c.toggle('menu',G.state!=='play');
  // EVOLVE only shows where it does something
  c.toggle('noevo',G.state!=='play'&&G.state!=='map'&&G.state!=='evolve');}if(!Lay.touch)return;let a='BITE',b='DASH';
  if(inPlay()!==Lay.playPad)placePad();
  if(typeof G!=='undefined'){if(G.state!=='play'){a='OK';b='BACK';}else if(G.P&&!G.P.inWater)b='JUMP';}
  const gd=typeof G!=='undefined'&&G.save&&!G.tut&&guideUnread()>0;
  const key=a+b+Lay.vw+'x'+Lay.vh+Lay.split+Lay.tap+Lay.playPad+gd;if(key===padKey&&!force)return;padKey=key;
  btnDraw($('bA'),a,'#c8453a');btnDraw($('bB'),b,'#3a78c8');btnDraw($('bE'),'EVOLVE','#2f9a5c');btnDraw($('bP'),'II','#59638a');btnDraw($('bG'),'GUIDE','#7a5cc8',gd);}
