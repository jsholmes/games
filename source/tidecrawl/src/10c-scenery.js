// Scenery depth: a coloured middle layer for each era between the far skylines and the level, distant animals
// moving across the far layers, clouds on land, and in the water rising bubbles and sunlight rippling on the sand.
// Everything here is drawn behind the level or is see-through, and none of it changes how a stage plays.

// ---- middle layer: one 640-wide tileable picture per stage (`mid` on a stage), hazed toward the background ----
const MID_W=640,MID_H=220;
const MIDK={
 // Cambrian: big stromatolite domes, banded, with archaeocyath cups on top
 strom:(q,r)=>{for(let i=0;i<10;i++){const x=r()*MID_W,w=r.i(40,96),h=r.i(18,52);tile(x,xx=>{
    for(let k=-w/2;k<w/2;k++){const u=k/(w/2),hh=round(h*Math.pow(max(0,1-u*u),.55));for(let y=0;y<hh;y++){
      q.fillStyle=y>hh-2?'#8a8a58':((y>>2)&1)?'#b8a078':'#9e8862';q.fillRect(round(xx+k),MID_H-1-y,1,1);}}
    for(let j=0;j<3;j++){const cx=xx+r.i(-w/4,w/4),ch=r.i(5,10);q.fillStyle='#d8b080';q.fillRect(cx-2,MID_H-h-ch+2,5,ch);q.fillStyle='#8a6a48';q.fillRect(cx-1,MID_H-h-ch+2,3,2);}});}},
 // Ordovician: a forest of tall sea lilies with coloured crowns, and bryozoan fans
 lilies:(q,r)=>{const cols=['#f0c040','#e86a8a','#f09050','#f0e080','#d890e0'];
  for(let i=0;i<34;i++){const x=r()*MID_W,h=r.i(50,170),c=r.pick(cols),lean=r.i(-6,6);tile(x,xx=>{
    for(let y=0;y<h;y++){q.fillStyle=(y%3)?'#8a6a50':'#6a4e3a';q.fillRect(round(xx+lean*y/h),MID_H-1-y,2,1);}
    const tx=round(xx+lean),ty=MID_H-h;q.fillStyle=c;for(let j=-4;j<=4;j++){const len=9-abs(j);for(let k=0;k<len;k++)q.fillRect(tx+j*2+round(j*k*.15),ty-k,1,1);}});}
  for(let i=0;i<12;i++){const x=r()*MID_W;tile(x,xx=>{q.fillStyle='#e0a070';for(let j=0;j<5;j++){const a=-PI*.85+j*PI*.17;for(let k=0;k<12;k++)q.fillRect(round(xx+cos(a)*k*.8),round(MID_H-1+sin(a)*k*1.4),2,1);}});}},
 // Great Freeze: the keels of icebergs hanging down from the surface (anchored at the top)
 keels:(q,r)=>{for(let i=0;i<7;i++){const x=r()*MID_W,w=r.i(50,130),d=r.i(50,170);tile(x,xx=>{
    for(let k=-w/2;k<w/2;k++){const u=k/(w/2),dd=round(d*(1-Math.pow(abs(u),1.6))*(0.85+hash2(round(xx+k)>>2,i)*.15));
      for(let y=0;y<dd;y++){q.fillStyle=y>dd-4?'#5a88a8':(y%9<2)?'#8ab4d4':y>dd*.6?'#a8d0e8':'#d4ecf8';q.fillRect(round(xx+k),y,1,1);}}});}},
 // Silurian: coral heads (honeycomb Favosites, chain corals), sponges and sea lilies on a warm reef flat
 tabulate:(q,r)=>{for(let i=0;i<22;i++){const x=r()*MID_W,k=r.i(0,3);tile(x,xx=>{
    if(k<2){const w=r.i(20,50),h=r.i(14,40);for(let c=-w/2;c<w/2;c++){const u=c/(w/2),hh=round(h*Math.pow(max(0,1-u*u),.5));
        for(let y=0;y<hh;y++){q.fillStyle=((round(xx+c)%4===0)||(y%4===0))?'#a8885c':'#dcbc80';q.fillRect(round(xx+c),MID_H-1-y,1,1);}}}
    else if(k===2){q.fillStyle='#c8a0b0';for(let j=0;j<5;j++)q.fillRect(round(xx)+j*5,MID_H-r.i(12,24),3,30);}
    else{const h=r.i(30,70);q.fillStyle='#8a6a50';q.fillRect(round(xx),MID_H-h,2,h);q.fillStyle='#f09050';for(let j=-3;j<=3;j++)q.fillRect(round(xx)+j*2,MID_H-h-6+abs(j),1,7-abs(j));}});}},
 // Devonian: a great reef wall built by stromatoporoids and corals, with caves, ledges and coral on top
 wall:(q,r)=>reefWall(q,r,['#a07848','#8a6438','#6a4a2c'],['#f0a060','#e87a9a','#f0d070','#c890e0','#d8a860']),
 // the Dying Seas: the same kind of wall, dead and bleached
 deadwall:(q,r)=>reefWall(q,r,['#a8a498','#8a877c','#66645c'],null),
 // the Estuary: sunken logs, snags and Archaeopteris roots in the murky water
 roots:(q,r)=>{for(let i=0;i<14;i++){const x=r()*MID_W,len=r.i(50,110),a=-r.i(10,40)*PI/180*(r()<.5?1:-1);tile(x,xx=>{
    q.fillStyle='#5a4430';for(let k=0;k<len;k++){const px=round(xx+cos(a)*k),py=round(MID_H-4+sin(a)*k);q.fillRect(px,py,3,4);}
    for(let j=0;j<4;j++){const s=r.i(10,len-10),ba=a-PI/2+r()*.8-.4,bl=r.i(8,22);for(let k=0;k<bl;k++)q.fillRect(round(xx+cos(a)*s+cos(ba)*k),round(MID_H-4+sin(a)*s+sin(ba)*k),2,1);}});}
  for(let i=0;i<14;i++){const x=r()*MID_W;tile(x,xx=>{q.fillStyle='#4a6a3a';for(let j=0;j<6;j++){const h=r.i(14,34);q.fillRect(round(xx)+j*2,MID_H-h,1,h);}});}},
 // Tidal Flats: nearer Archaeopteris trees, the first true forest
 archaeo:(q,r)=>{for(let i=0;i<9;i++){const x=r()*MID_W,h=r.i(90,170);tile(x,xx=>{const X=round(xx);
    q.fillStyle='#6a4c34';q.fillRect(X-1,MID_H-h,4,h);
    for(let j=0;j<8;j++){const y=MID_H-h+j*8,w=6+j*2.5,o=(j&1)?2:-2;q.fillStyle=j&1?'#4a9a52':'#3a7e44';q.fillRect(round(X-w+o),y,round(w*2+3),3);q.fillRect(round(X-w*.6+o),y-1,round(w*1.2+3),1);q.fillStyle='#78b860';q.fillRect(round(X-w+3+o),y,round(w*2-4),1);}});}},
 // Coal Swamp and Deep Swamp: scale trees with diamond bark and forked crowns, giant horsetails, tree ferns
 lepido:(q,r)=>swampTrees(q,r,14),
 trunksD:(q,r)=>swampTrees(q,r,22),
 // Drying Uplands: nearer red buttes with banded rock and early conifers
 buttes:(q,r)=>{for(let i=0;i<5;i++){const x=r()*MID_W,w=r.i(80,150),h=r.i(40,90);tile(x,xx=>{
    for(let s=0;s<4;s++){const ww=w-s*18,hh=round(h*(s+1)/4);for(let c=0;c<ww;c++)for(let y=hh-round(h/4);y<hh;y++){
      q.fillStyle=((y>>2)%3===0)?'#9a5438':((y>>2)%3===1)?'#b8684a':'#a85e40';q.fillRect(round(xx-ww/2+c),MID_H-1-y,1,1);}}});}
  for(let i=0;i<12;i++){const x=r()*MID_W,h=r.i(26,50);tile(x,xx=>{const X=round(xx);q.fillStyle='#6a4a30';q.fillRect(X,MID_H-h,2,h);
    q.fillStyle='#3e6a3a';for(let y=4;y<h-6;y+=4){const ln=2+(y/h)*8;q.fillRect(X-ln,MID_H-h+y,ln*2+2,2);}});}}
,
 // Red Beds: seed-fern thickets and fallen logs on red mud, with a few early conifers behind
 seedferns:(q,r)=>{for(let i=0;i<10;i++){const x=r()*MID_W,h=r.i(30,60);tile(x,xx=>{const X=round(xx);q.fillStyle='#6a4a30';q.fillRect(X,MID_H-h,2,h);
    q.fillStyle='#4a6a34';for(let y=4;y<h-6;y+=4){const ln=2+(y/h)*7;q.fillRect(X-ln,MID_H-h+y,ln*2+2,2);}});}
  for(let i=0;i<14;i++){const x=r()*MID_W,h=r.i(14,30),n=r.i(4,7);tile(x,xx=>{for(let j=0;j<n;j++){const a=-PI*.5+(j-(n-1)/2)*.38;q.fillStyle=j&1?'#5a8a3c':'#4a7a34';
      for(let k=0;k<h;k++)q.fillRect(round(xx+cos(a)*k*.9),round(MID_H-1-sin(-a)*k+k*k*.02),2,1);}});}
  for(let i=0;i<4;i++){const x=r()*MID_W,w=r.i(30,60);tile(x,xx=>{q.fillStyle='#7a5038';q.fillRect(round(xx),MID_H-6,w,5);q.fillStyle='#5a3a28';q.fillRect(round(xx),MID_H-2,w,1);q.fillRect(round(xx)+w-2,MID_H-7,3,7);});}
  q.fillStyle='#a8583a';q.fillRect(0,MID_H-2,MID_W+MID_PAD*2,2);}
};
// items are drawn once on a wider canvas (MID_PAD each side), then folded so the picture tiles without seams
const MID_PAD=200,tile=(x,fn)=>fn(x+MID_PAD);
function reefWall(q,r,rock,coral){const top=[];for(let x=0;x<MID_W;x++){const a=x/MID_W*TAU;top.push(round(50+sin(a*2+1)*14+sin(a*5)*8+sin(a*13)*3));}
  for(let x=0;x<MID_W;x++)for(let y=0;y<top[x];y++){const band=((y+round(sin(x*.12)*2))>>2)%3;q.fillStyle=y>top[x]-3?rock[0]:rock[band];q.fillRect(x+MID_PAD,MID_H-1-y,1,1);}
  q.fillStyle='rgba(10,12,30,.25)';for(let i=0;i<7;i++){const x=r()*MID_W,y=MID_H-r.i(14,44),w=r.i(6,14),h=r.i(4,8);tile(x,xx=>{for(let k=-w;k<w;k++){const hh=round(h*Math.sqrt(max(0,1-(k/w)*(k/w))));q.fillRect(round(xx+k),y-hh,1,hh*2);}});}
  if(coral)for(let i=0;i<70;i++){const x=floor(r()*MID_W),c=r.pick(coral),t=top[x];tile(x,xx=>{const s=r.i(3,8);q.fillStyle=c;for(let k=-s;k<=s;k++){const hh=round(s*Math.sqrt(max(0,1-(k/s)*(k/s))));q.fillRect(round(xx+k),MID_H-t-hh,1,hh+1);}});}
  else for(let i=0;i<40;i++){const x=floor(r()*MID_W),t=top[x];tile(x,xx=>{q.fillStyle=rock[0];const h=r.i(4,14);q.fillRect(round(xx),MID_H-t-h,1,h);q.fillRect(round(xx)-2,MID_H-t-round(h*.6),2,1);});}}
function swampTrees(q,r,n){for(let i=0;i<n;i++){const x=r()*MID_W,k=r.i(0,4);tile(x,xx=>{const X=round(xx);
  if(k<2){const tw=r.i(5,9);for(let y=0;y<MID_H;y++)for(let c=0;c<tw;c++){q.fillStyle=((y+((c>>1)&1)*3)%6<2&&c>0&&c<tw-1)?'#3e4a32':'#5a6a4a';q.fillRect(X+c,y,1,1);}}
  else if(k===2){const h=r.i(60,140);q.fillStyle='#5a8a40';q.fillRect(X,MID_H-h,3,h);q.fillStyle='#3a6028';for(let y=MID_H-h+4;y<MID_H-6;y+=7){q.fillRect(X-1,y,5,1);q.fillRect(X-6,y-2,4,1);q.fillRect(X+5,y-2,4,1);}}
  else{const h=r.i(30,60);q.fillStyle='#5a4630';q.fillRect(X,MID_H-h,3,h);q.fillStyle='#48984a';for(let j=0;j<6;j++){const a=-PI*.92+j*PI*.168;for(let s=0;s<14;s++)q.fillRect(round(X+1+cos(a)*s),round(MID_H-h+sin(a)*s*.45+s*s*.02),2,1);}}});}}
function makeMid(st){const def=st.def,kind=def.mid;if(!kind||!MIDK[kind])return;const r=RNG(def.seed*53+29),big=mkCanvas(MID_W+MID_PAD*2,MID_H);
  MIDK[kind](big.getContext('2d'),r);
  const c=mkCanvas(MID_W,MID_H),q=c.getContext('2d');for(const o of[-MID_PAD,-MID_PAD-MID_W,-MID_PAD+MID_W])q.drawImage(big,o,0);
  // haze: blend toward the water or sky so the layer reads as further away than the level
  q.globalCompositeOperation='source-atop';q.fillStyle=def.pal.water?def.pal.water[1]:def.pal.sky[1];q.globalAlpha=def.midHaze||.42;q.fillRect(0,0,MID_W,MID_H);
  st.mid=c;
  // where the middle layer stands: the usual height of the floor in this stage (or the sea surface for hanging ice)
  const fl=Array.from(st.floor).sort((a,b)=>a-b);st.midBase=def.midTop?def.sea*T:fl[fl.length>>1]*T+10;
  st.midFill=mixHex(kind==='keels'?'#d4e6f2':'#000000',q.fillStyle,.5);}
function bgRef(st){const def=st.def;return def.sea!=null?max(0,st.ph-H):clamp((def.horizon||st.h-9)*T-H*.58,0,max(0,st.ph-H));}
function drawMid(st,cam){if(!st.mid)return;const f=.62,cx=round(cam.x),cy=round(cam.y),ref=bgRef(st),def=st.def;
  const ox=-(((cx*f)%MID_W)+MID_W)%MID_W,yb=round(st.midBase-ref-(cy-ref)*f);
  // hanging ice stays fixed under the sea-ice roof (it moves with the surface), so it never pokes up into the sky
  const y=def.midTop?round(st.midBase-cy):yb-MID_H;ctx.globalAlpha=def.midAlpha||.9;
  for(let x=ox;x<W;x+=MID_W){ctx.drawImage(st.mid,round(x),y);
    // tall trunks carry on up out of sight: their top row is stretched over the rest of the screen above
    if(def.midTall&&y>0)ctx.drawImage(st.mid,0,0,MID_W,1,round(x),0,MID_W,y);}
  // below the layer the ground carries on, so it never floats when you look down from high up
  if(!def.midTop&&y+MID_H<H){ctx.fillStyle=st.midFill;ctx.fillRect(0,y+MID_H-1,W,H-y-MID_H+1);}
  ctx.globalAlpha=1;}

// ---- distant animals crossing the far layers (`swim` on a stage) ----
const SWIMK={
 anomalo:(x,y,s)=>{ctx.fillRect(x+2*s,y,9*s,3*s);ctx.fillRect(x+3*s,y-s,7*s,5*s);ctx.fillRect(x,y+s,2*s,s);ctx.fillRect(x-s,y,s,3*s);ctx.fillRect(x+11*s,y+s,2*s,2*s);ctx.fillRect(x+13*s,y+2*s,s,2*s);},
 ortho:(x,y,s)=>{for(let i=0;i<14;i++)ctx.fillRect(x+i*s,y+round(i*.12*s),s,max(1,round((3-i*.18)*s)));ctx.fillRect(x-3*s,y+s,3*s,s);},
 euryp:(x,y,s)=>{ctx.fillRect(x,y,8*s,3*s);ctx.fillRect(x+8*s,y+s,5*s,s);ctx.fillRect(x+13*s,y,2*s,3*s);ctx.fillRect(x+2*s,y+3*s,s,2*s);ctx.fillRect(x+5*s,y+3*s,s,2*s);},
 fish:(x,y,s)=>{ctx.fillRect(x,y,10*s,3*s);ctx.fillRect(x+2*s,y-s,5*s,s);ctx.fillRect(x+10*s,y-s,2*s,5*s);},
 fly:(x,y,s,t)=>{ctx.fillRect(x,y,10*s,s);const w=(floor(t*20)&1)?-2:2;ctx.fillRect(x+2*s,y+w*s-s,6*s,s);},
 // a sail-backed plant eater walking along the far plain (Red Beds); kinds marked ground walk on the horizon
 sail:(x,y,s,t)=>{ctx.fillRect(x,y,12*s,3*s);ctx.fillRect(x+12*s,y+s,3*s,2*s);ctx.fillRect(x-3*s,y+s,3*s,s);
  for(let i=0;i<7;i++){const hh=round((3+sin(i/6*PI)*4)*s);ctx.fillRect(x+(2+i*1.4)*s,y-hh,s,hh);}
  const l=(floor(t*3)&1)*s;ctx.fillRect(x+2*s,y+3*s,s,2*s+l);ctx.fillRect(x+9*s,y+3*s,s,2*s-l+s);}
};
const SWIM_GROUND={sail:1};
function drawSwimmers(st,cam,time){drawSwimKind(st,cam,time,st.def.swim,'swimmers',3);if(st.def.swim2)drawSwimKind(st,cam,time,st.def.swim2,'swimmers2',11);}
function drawSwimKind(st,cam,time,sw,key,salt){const def=st.def;if(!sw||!SWIMK[sw[0]])return;const f=.4,cx=round(cam.x),cy=round(cam.y),ref=bgRef(st);
  if(!st[key]){const r=RNG(def.seed*17+salt);st[key]=[];const n=sw[1]||5,gnd=SWIM_GROUND[sw[0]];
    for(let i=0;i<n;i++){// in the sea they keep to the upper water, well away from the food and animals near the floor
      const top=def.sea!=null?def.sea*T+16:10,bot=def.sea!=null?def.sea*T+16+(st.midBase-def.sea*T)*.4:(def.horizon||st.h-9)*T-30;
      st[key].push({x0:r()*2000,wy:gnd?bot+26-r()*6:top+r()*max(10,bot-top),v:(r()<.5?-1:1)*(gnd?2+r()*2:4+r()*8),s:r()<.3?2:1,ph:r()*TAU,g:gnd});}}
  ctx.save();// sea animals stay under the surface even when you swim right up to the top
  if(def.sea!=null){const sy=round(def.sea*T-cy)+4;ctx.beginPath();ctx.rect(0,sy,W,H-sy);ctx.clip();}
  ctx.fillStyle=mixHex(def.pal.far,'#000000',.35);ctx.globalAlpha=.28;const span=W+160;
  for(const s of st[key]){const x=round((((s.x0+time*s.v-cx*f)%span)+span)%span-80),y=round(s.wy-ref-(cy-ref)*f+(s.g?0:sin(time*.7+s.ph)*3));
    if(y<-20||y>H+20)continue;if(s.v<0){ctx.save();ctx.translate(x*2+12*s.s,0);ctx.scale(-1,1);SWIMK[sw[0]](x,y,s.s,time);ctx.restore();}else SWIMK[sw[0]](x,y,s.s,time);}
  ctx.restore();ctx.globalAlpha=1;}

// ---- clouds on land (`clouds` on a stage: 'puffy' or 'wisp') ----
function drawClouds(st,cam,time){const def=st.def;if(!def.clouds)return;
  if(!st.cloud){const r=RNG(def.seed*7+1),c=mkCanvas(640,40),q=c.getContext('2d');q.fillStyle='#ffffff';
    for(let i=0;i<6;i++){const x=r()*640,y=r.i(6,30);tile(x,xx=>{if(def.clouds==='wisp'){q.fillRect(round(xx),y,r.i(40,90),2);q.fillRect(round(xx)+10,y-2,r.i(20,40),2);}
      else for(let j=0;j<5;j++){const w=r.i(14,30),h=r.i(5,10);q.fillRect(round(xx)+j*9-w/2,y-h+5,w,h);}q.fillStyle='#ffffff';});}st.cloud=c;}
  const ox=-(((round(cam.x)*.06+time*3)%640)+640)%640,y=round(4-(cam.y-bgRef(st))*.1);ctx.globalAlpha=def.clouds==='wisp'?.35:.55;
  for(let x=ox;x<W;x+=640)ctx.drawImage(st.cloud,round(x),y);ctx.globalAlpha=1;}

// ---- in front of the level, under the animals: rising bubbles and sunlight rippling on a shallow floor ----
function drawLight(st,cam,time){const def=st.def;if(def.sea==null)return;const cx=round(cam.x),cy=round(cam.y),sea=def.sea*T;
  if(def.caust){ctx.fillStyle='#fffbe0';ctx.globalAlpha=def.caust;
    for(let x=0;x<W;x+=2){const wx=x+cx,c=wx>>3;if(c<0||c>=st.w)continue;const fy=st.floor[c]*T;if(fy<=st.wt[c])continue;
      const b=sin(wx*.09+time*1.6)+sin(wx*.041-time*1.1)+sin(wx*.23+time*.7);if(b>1.2)ctx.fillRect(x,fy-cy,2,b>1.9?2:1);}
    ctx.globalAlpha=1;}
  if(def.bubbles!==0){ctx.fillStyle='#ffffff';
    for(let k=floor((cx-40)/170);k<=floor((cx+W+40)/170);k++){if(hash2(k,def.seed)<.45)continue;const wx=k*170+floor(hash2(k,3)*120),c=clamp(wx>>3,0,st.w-1);
      const fy=st.floor[c]*T,h=fy-sea-6;if(h<20)continue;
      for(let j=0;j<4;j++){const p=((time*16+j*h/4+hash2(k,j)*h)%h),y=fy-4-p,x=wx+sin(time*2+j+k)*2-cx;if(y-cy<-4||y-cy>H)continue;
        const sz=p>h*.6?2:1;ctx.globalAlpha=.35+.25*(p/h);ctx.fillRect(round(x),round(y-cy),sz,sz);if(sz>1){ctx.globalAlpha*=.5;ctx.fillRect(round(x)-1,round(y-cy),1,1);}}}
    ctx.globalAlpha=1;}}
