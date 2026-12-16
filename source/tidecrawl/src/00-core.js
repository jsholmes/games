'use strict';
// Core: constants, math helpers, canvas + layout, seeded RNG.
const T=8,TAU=Math.PI*2,DT=1/60;
let W=320,H=180,SCALE=4,DPR=1;
const $=id=>document.getElementById(id);
const cv=$('c');
let ctx=cv.getContext('2d');
const abs=Math.abs,min=Math.min,max=Math.max,floor=Math.floor,round=Math.round,ceil=Math.ceil,
  sin=Math.sin,cos=Math.cos,hypot=Math.hypot,PI=Math.PI;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sgn=v=>v<0?-1:v>0?1:0;
function RNG(seed){let s=(seed>>>0)||1;
  const f=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};
  f.i=(a,b)=>a+floor(f()*(b-a+1));f.r=(a,b)=>a+f()*(b-a);f.pick=a=>a[floor(f()*a.length)];f.seed=v=>{s=(v>>>0)||1;};return f;}
const rnd=RNG((Date.now()&0xffffff)+7);
function hash2(x,y){let h=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))>>>0;
  h=Math.imul(h^(h>>>13),1274126177)>>>0;return((h^(h>>>16))>>>0)/4294967296;}
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=max(1,w|0);c.height=max(1,h|0);return c;}

// Layout: integer device-pixel scaling of a low-res view. Portrait + touch splits the screen
// handheld-style: game screen on top, controls beneath.
// Two touch schemes: 'pad' (stick + buttons) and 'tap' (touch where to go, double-tap to dash, hold a creature to bite).
// tap: the tap scheme is on. tapp: tap scheme in portrait. low: the pad sits under the screen (split or tapp).
const Lay={touch:false,portrait:false,split:false,tap:false,tapp:false,low:false,playPad:true,padTop:0,vw:320,vh:180,hudR:0,px:1};
const PAD={};
function tapPref(){try{return!!G.save&&G.save.ctl==='tap';}catch(e){return false;}}
function inPlay(){try{return G.state==='play';}catch(e){return true;}}
function place(el,cx,cy,w,h){const s=el.style;s.left=round(cx-w/2)+'px';s.top=round(cy-h/2)+'px';s.width=round(w)+'px';s.height=round(h)+'px';
  el._r={x:cx-w/2,y:cy-h/2,w:w,h:h};}
function layout(){
  DPR=window.devicePixelRatio||1;const vw=window.innerWidth||320,vh=window.innerHeight||180;
  Lay.vw=vw;Lay.vh=vh;Lay.portrait=vh>vw*1.15;
  Lay.tap=Lay.touch&&tapPref();Lay.split=Lay.touch&&Lay.portrait&&!Lay.tap;Lay.tapp=Lay.tap&&Lay.portrait;Lay.low=Lay.split||Lay.tapp;
  const bc=document.body.classList;bc.toggle('split',Lay.split);bc.toggle('tap',Lay.tap);bc.toggle('tapp',Lay.tapp);
  let areaH=vh;if(Lay.split)areaH=max(vh*0.34,min(vh-270,vh*0.6));
  const aw=floor(vw*DPR),ah=floor(areaH*DPR);
  // A phone held upright may use a narrower view (down to 240) so a small iPhone gets 3 device pixels per game
  // pixel, not 2: its text was about 3.5 pt (playtest, 15 Dec). Bigger phones keep the scale they had.
  let s=max(1,min(floor(aw/(Lay.low?240:256)),floor(ah/176)));
  const w=clamp(floor(aw/s),160,432),h=clamp(floor(ah/s),120,Lay.low?264:240);
  if(w!==W||h!==H||cv.width!==w||cv.height!==h){W=w;H=h;cv.width=W;cv.height=H;}
  ctx.imageSmoothingEnabled=false;
  SCALE=s;Lay.px=s/DPR;
  const cw=W*s/DPR,ch=H*s/DPR;
  let top=Lay.split?floor(6*DPR)/DPR:floor((ah-H*s)/2)/DPR;
  // tap scheme in portrait: the screen sits mid-height where thumbs reach it, leaving room below for the menu pad
  if(Lay.tapp){const room=vh-ch;top=floor(max(min(56,room*.25),min(room/2,room-190))*DPR)/DPR;}
  const left=floor((aw-W*s)/2)/DPR;
  cv.style.left=left+'px';cv.style.top=top+'px';cv.style.width=cw+'px';cv.style.height=ch+'px';
  Lay.cx=left;Lay.cy=top;Lay.cw=cw;Lay.ch=ch;
  placePad();
  if(typeof drawPadButtons==='function')drawPadButtons(true);
}
// Where the touch controls sit. EVOLVE lives at the top of the screen during play, well away from the
// buttons that get mashed; in portrait menus it drops back into the pad as a shortcut.
function placePad(){const vw=Lay.vw,vh=Lay.vh,top=Lay.cy,ch=Lay.ch,pad=$('pad'),play=inPlay();Lay.playPad=play;
  if(Lay.split){Lay.padTop=top+ch+8;const ph=vh-Lay.padTop;
    const sb=clamp(min(vw*0.36,ph*0.5),96,150);
    place($('stk'),vw*0.26,Lay.padTop+ph*0.42,sb,sb);
    place($('bA'),vw-56,Lay.padTop+ph*0.32,80,80);
    place($('bB'),vw-134,Lay.padTop+ph*0.52,68,68);
    place($('bP'),vw*0.34,Lay.padTop+ph*0.85,80,56);
    if(play)place($('bE'),vw-54,top+26,100,42);else place($('bE'),vw*0.64,Lay.padTop+ph*0.85,108,56);
    place($('bG'),vw-54-50-6-34,top+26,68,42);
    Lay.hudR=ceil(186/Lay.px);
  }else if(Lay.tapp){Lay.padTop=top+ch+8;const ph=vh-Lay.padTop;
    const sb=clamp(min(vw*0.34,ph*0.56),88,140);
    place($('stk'),vw*0.26,Lay.padTop+ph*0.4,sb,sb);
    place($('bA'),vw-56,Lay.padTop+ph*0.3,76,76);
    place($('bB'),vw-132,Lay.padTop+ph*0.5,64,64);
    const above=top>=60,by=above?top-28:top+26;
    if(play){place($('bP'),vw-34,by,56,44);place($('bE'),vw-34-28-8-50,by,100,44);}
    else{place($('bP'),vw*0.34,Lay.padTop+ph*0.88,80,44);place($('bE'),vw*0.64,Lay.padTop+ph*0.88,108,44);}
    place($('bG'),vw-212,by,68,44);
    Lay.hudR=above?0:ceil(252/Lay.px);
  }else{Lay.padTop=0;
    place($('stk'),84,vh-84,112,112);
    place($('bA'),vw-58,vh-62,76,76);
    place($('bB'),vw-136,vh-46,64,64);
    place($('bP'),vw-34,top+28,56,48);place($('bE'),vw-34-28-8-50,top+28,100,48);place($('bG'),vw-212,top+28,68,48);
    Lay.hudR=Lay.touch?ceil(252/Lay.px):0;
  }
  // in split mode #pad starts at padTop and its children are positioned relative to it
  pad.style.top=(Lay.split?Lay.padTop:0)+'px';
  if(Lay.split)for(const id of['stk','bA','bB','bE','bP','bG']){const el=$(id);el.style.top=round(el._r.y-Lay.padTop)+'px';}
  const k=$('knob'),sr=$('stk')._r;k.style.width=k.style.height=round(sr.w*0.46)+'px';
  PAD.stickHome={x:sr.x+sr.w/2,y:sr.y+sr.h/2,r:sr.w/2};
  moveKnob(0,0);
}
function moveKnob(nx,ny){const k=$('knob'),sr=$('stk')._r;if(!sr)return;const kw=sr.w*0.46;
  k.style.left=round(sr.w/2-kw/2+nx*sr.w*0.3-3)+'px';k.style.top=round(sr.h/2-kw/2+ny*sr.h*0.3-3)+'px';}
window.addEventListener('resize',layout);
window.addEventListener('orientationchange',()=>setTimeout(layout,60));
