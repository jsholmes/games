// Stage builder: turns a stage definition into a tile grid, water map, pre-rendered terrain
// canvas with scenery, and parallax backgrounds.
const DECO={
 sponge:r=>{const h=r.i(6,11),c=r.pick(['#e88aa8','#f0b060','#d890e0','#f08a70']),S=new Spr(9,h+2);
  S.cols(1,7,x=>{const u=abs(x-4)/3.5;return[1+u*u*3,h+1];}).fill(M(c));S.dots(mixHex(c,'#401030',.55),(x,y)=>(y===1||y===2)&&abs(x-4)<2);return S.finish();},
 strom:r=>{const w=r.i(12,20),h=r.i(4,7),S=new Spr(w+2,h+2);S.cols(1,w,x=>{const u=(x-1-w/2)/(w/2);return[1+h-Math.sqrt(max(0,1-u*u))*h,h+1];}).fill(M('#9a8f7c'));
  S.dots('#c9c0a4',(x,y)=>y%2===0&&(x+y)%5!==0);S.dots('#6a8a5a',(x,y)=>y<=2+(x%3));return S.finish();},
 algae:r=>{const n=r.i(3,5),S=new Spr(n*2+3,9),c=r.pick(['#4fae5a','#7ac85a','#3a9a70']);for(let i=0;i<n;i++){const x=2+i*2;S.line(x,8,x+r.i(-1,1),8-r.i(3,7));}S.fill(c);return S.finish(true);},
 rockS:r=>{const w=r.i(5,10),S=new Spr(w+2,6);S.ell(w/2+1,5,w/2,3.5).fill(M(r.pick(['#8a8490','#9a9080','#7a7a8a'])));return S.finish();},
 crinoid:r=>{const h=r.i(11,20),c=r.pick(['#f0c040','#f08a40','#e86a8a','#f0e080']),S=new Spr(13,h+3),tx=6+r.i(-1,1);
  S.line(6,h+2,tx,7).fill(M(mixHex(c,'#806040',.5)));S.dots('#5a4030',(x,y)=>y%3===0);
  for(let i=0;i<6;i++){const a=-PI/2+(i-2.5)*.42;S.line(tx,7,tx+cos(a)*6,7+sin(a)*6);}S.fill(M(c));S.ell(tx,7,1.6,1.6).fill(M(mixHex(c,'#ffffff',.3)));return S.finish();},
 brach:r=>{const S=new Spr(8,6);S.cols(1,6,x=>{const u=(x-3.5)/3;return[5-Math.sqrt(max(0,1-u*u))*3.5,5];}).fill(M(r.pick(['#d8cdb0','#c8a890','#b0b8c8'])));S.dots('#8a7a6a',(x,y)=>x%2===0&&y>2);return S.finish();},
 coralH:r=>{const h=r.i(5,9),c=r.pick(['#f0a060','#e87a9a','#f0d070','#c890e0']),S=new Spr(9,h+3);
  S.cols(2,6,x=>{const u=abs(x-4)/2.5;return[2+u*(h-1),h+2];});S.rect(1,2,7,2).fill(M(c));S.dots(mixHex(c,'#502040',.4),(x,y)=>x%2===0&&y>3);
  for(let x=1;x<8;x+=2)S.px(x,1,'#fff4d0');return S.finish();},
 coralT:r=>{const w=r.i(10,18),h=r.i(5,9),c=r.pick(['#e89a70','#d87a8a','#e8c080','#b8a0d8']),S=new Spr(w+2,h+2);
  S.cols(1,w,x=>{const u=(x-1-w/2)/(w/2);return[1+h-Math.pow(max(0,1-u*u),.4)*h,h+1];}).fill(M(c));S.dots(mixHex(c,'#402030',.45),(x,y)=>(x%3===0&&y%3===0));
  S.dots(mixHex(c,'#ffffff',.5),(x,y)=>(x%3===1&&y%3===1));return S.finish();}
};
// Era scenery for the seas: Cambrian microbial mats, archaeocyath cups and stromatolite heads; Ordovician
// sea-lily meadows and bryozoan fans; Silurian and Devonian reef builders (honeycomb and chain corals, layered
// stromatoporoids, horn corals); empty ammonoid shells; frosted rocks for the Great Freeze.
Object.assign(DECO,{
 mat:r=>{const w=r.i(14,26),S=new Spr(w+2,5);S.cols(1,w,x=>[2+((x*5)%3===0?-1:0)+(x%7===0?1:0),4]).fill(M('#7a8a4a'));S.dots('#a8b060',(x,y)=>(x+y)%4===0);S.dots('#4a5a30',(x,y)=>y===4);return S.finish(true);},
 archaeocy:r=>{const h=r.i(8,13),c=r.pick(['#d8b080','#c89a70','#e0c090']),S=new Spr(10,h+2);
  S.poly([1,1,9,1,6,h+1,4,h+1]).fill(M(c));S.rect(3,1,4,2).cut();S.dots(mixHex(c,'#402010',.5),(x,y)=>y>2&&(x+y)%2===0);return S.finish();},
 stromB:r=>{const w=r.i(16,30),h=r.i(8,14),S=new Spr(w+2,h+2);S.cols(1,w,x=>{const u=(x-1-w/2)/(w/2);return[1+h-Math.pow(max(0,1-u*u),.6)*h,h+1];}).fill(M('#a09078'));
  S.dots('#c8bca0',(x,y)=>y%3===0);S.dots('#6a8a4a',(x,y)=>y<=3+(x%3));return S.finish();},
 crinoidT:r=>{const h=r.i(24,40),c=r.pick(['#f0c040','#e86a8a','#f0e080','#f09050']),S=new Spr(15,h+3),tx=7;
  S.line(7,h+2,tx+r.i(-2,2),7).fill(M(mixHex(c,'#806040',.5)));S.dots('#5a4030',(x,y)=>y%2===0);
  for(let i=0;i<7;i++){const a=-PI/2+(i-3)*.38;S.line(tx,7,tx+cos(a)*7,7+sin(a)*7);S.line(tx+cos(a)*7,7+sin(a)*7,tx+cos(a)*6,9+sin(a)*5);}S.fill(M(c));return S.finish();},
 bryo:r=>{const S=new Spr(13,12),c=r.pick(['#e0a070','#d08090']);for(let i=0;i<5;i++){const a=-PI*.85+i*PI*.17;S.line(6,11,6+cos(a)*6,11+sin(a)*10);}S.fill(M(c));S.dots('#fff0d0',(x,y)=>(x+y)%3===0);return S.finish();},
 favo:r=>{const w=r.i(10,18),h=r.i(6,10),S=new Spr(w+2,h+2);S.cols(1,w,x=>{const u=(x-1-w/2)/(w/2);return[1+h-Math.pow(max(0,1-u*u),.5)*h,h+1];}).fill(M('#d8b878'));
  S.dots('#7a5a3a',(x,y)=>(x%3===0)||(y%3===0&&x%3!==0&&((x/3|0)+(y/3|0))%2===0));return S.finish();},
 chain:r=>{const S=new Spr(16,9);for(let i=0;i<4;i++){const x=1+i*4;S.rect(x,2+(i%2)*2,3,6-(i%2)*2);}S.fill(M('#c8a0b0'));S.dots('#6a4050',(x,y)=>x%4===2&&y>3);return S.finish();},
 stroma:r=>{const w=r.i(16,28),h=r.i(7,12),S=new Spr(w+2,h+2);S.cols(1,w,x=>{const u=(x-1-w/2)/(w/2);return[1+h-Math.pow(max(0,1-u*u),.5)*h,h+1];}).fill(M('#b8a888'));
  S.dots('#8a7a60',(x,y)=>y%2===0);return S.finish();},
 rugose:r=>{const h=r.i(8,14),S=new Spr(9,h+2);S.poly([1,1,8,1,5,h+1,4,h+1]).fill(M('#d8a860'));S.dots('#8a5a30',(x,y)=>y%3===0);S.ell(4.5,1.5,3,1).fill('#5a3a20');return S.finish();},
 shell:r=>{const S=new Spr(9,8);S.ell(4.5,4,4,3.5).fill(M('#e0c8a0'));S.dots('#8a6a4a',(x,y)=>(abs(x-4.5)+abs(y-4))%3<1);return S.finish();},
 frost:r=>{const w=r.i(6,10),S=new Spr(w+2,6);S.ell(w/2+1,5,w/2,3.5).fill(M('#7a8494'));S.dots('#eef6ff',(x,y)=>y<=2);return S.finish();}
});
function buildStage(def){
  const w=def.w,h=def.h,st={def,w,h,pw:w*T,ph:h*T,solid:new Uint8Array(w*h),wt:new Float32Array(w).fill(1e9),floor:new Int16Array(w),pools:[],tide:0};
  const r=RNG(def.seed*7919+13),gy=new Int16Array(w),cp=def.ground,nz=[];
  for(let i=0;i<w/5+3;i++)nz.push(r());
  let k=0;for(let c=0;c<w;c++){while(k<cp.length-2&&c>cp[k+1][0])k++;const a=cp[k],b=cp[k+1];let t=clamp((c-a[0])/(b[0]-a[0]),0,1);t=t*t*(3-2*t);
    const n0=nz[floor(c/5)],n1=nz[floor(c/5)+1],n=(n0+(n1-n0)*((c%5)/5)-.5)*2*(def.rough||0);
    gy[c]=clamp(h-round(a[1]+(b[1]-a[1])*t+n),2,h-1);}
  const wf=def.walk?1:(def.walkFrom||1e9);for(let c=max(1,wf);c<w;c++)gy[c]=clamp(gy[c],gy[c-1]-1,gy[c-1]+1);
  const S=(c,rr,v)=>{if(c>=0&&c<w&&rr>=0&&rr<h)st.solid[rr*w+c]=v;};
  for(let c=0;c<w;c++)for(let rr=gy[c];rr<h;rr++)S(c,rr,1);
  const flat=(c0,c1)=>{let base=0;for(let c=max(0,c0);c<=min(w-1,c1);c++)base=max(base,gy[c]);
    for(let c=max(0,c0);c<=min(w-1,c1);c++){for(let rr=0;rr<base;rr++)if(rr>=gy[c])S(c,rr,0);for(let rr=base;rr<h;rr++)S(c,rr,1);gy[c]=base;}return base;};
  for(const f of def.feats||[]){const t=f[0];
    if(t==='mound'||t==='arch'){const cx=f[1],wd=f[2],ht=f[3];let base=0;if(t==='arch')base=flat(cx-(wd>>1),cx+(wd>>1));
      for(let c=cx-(wd>>1);c<=cx+(wd>>1);c++){if(c<0||c>=w)continue;const u=(c-cx)/(wd/2),hh=round(ht*Math.sqrt(max(0,1-u*u)));for(let rr=gy[c]-hh;rr<gy[c];rr++)S(c,rr,2);}
      if(t==='arch')for(let c=cx-(wd>>2);c<=cx+(wd>>2);c++)for(let rr=base-f[4];rr<base;rr++)S(c,rr,0);}
    else if(t==='pillar'){for(let c=f[1];c<f[1]+f[2];c++){const hh=f[3]-((c===f[1]||c===f[1]+f[2]-1)?r.i(0,2):0);for(let rr=gy[c]-hh;rr<gy[c];rr++)S(c,rr,2);}}
    else if(t==='shelf'){const c0=f[1],c1=f[2],base=flat(c0-4,c1+4);
      for(let c=c0;c<=c1;c++){const e=min(c-c0,c1-c),top=base-f[3]+(e<1?2:e<3?1:0);for(let rr=top;rr<base;rr++)S(c,rr,2);for(let rr=base-f[4];rr<base;rr++)S(c,rr,0);}}
    else if(t==='trench'||t==='pool'){const c0=f[1],c1=f[2];let rim=0;
      if(t==='pool'){rim=flat(c0-1,c1+1);
        const setG=(c,ng)=>{if(c<1||c>=w-1)return;for(let rr=0;rr<h;rr++)S(c,rr,rr>=ng?1:0);gy[c]=ng;};
        for(let c=c0-2;c>c0-14;c--){const ng=clamp(gy[c],gy[c+1]-1,gy[c+1]+1);if(ng===gy[c])break;setG(c,ng);}
        for(let c=c1+2;c<c1+14;c++){const ng=clamp(gy[c],gy[c-1]-1,gy[c-1]+1);if(ng===gy[c])break;setG(c,ng);}}
      for(let c=c0;c<=c1;c++){const d=min(f[3],c-c0+1,c1-c+1);for(let rr=gy[c];rr<gy[c]+d;rr++)S(c,rr,0);gy[c]+=d;if(t==='pool')st.wt[c]=rim*T+2;}
      if(t==='pool')st.pools.push({c0,c1,level:rim*T+2,dry:f[4]||0});}
    else if(t==='bridge'){const p=st.pools.find(q=>f[1]>=q.c0&&f[1]<=q.c1);if(p){const rim=round((p.level-2)/T);for(let c=f[1];c<=f[2];c++)S(c,rim,3);}}
    else if(t==='log'){let base=h;for(let c=f[1];c<f[1]+f[2];c++)base=min(base,gy[c]);for(let c=f[1];c<f[1]+f[2];c++)for(let rr=base-(f[3]||2);rr<gy[c];rr++)S(c,rr,3);}
    else if(t==='butte'){// a flat-topped mesa in steps of one tile, so walkers can climb it
      const cx=f[1],hw=f[2]>>1,base=flat(cx-hw,cx+hw);for(let k=0;k<f[3];k++)for(let c=cx-hw+k*2;c<=cx+hw-k*2;c++)S(c,base-1-k,2);}
    else if(t==='step'){for(let c=f[1];c<=f[2];c++){for(let rr=gy[c]-f[3];rr<gy[c];rr++)S(c,rr,1);gy[c]-=f[3];}}
    // a dried-up pond: a shallow dip floored with cracked mud (drawn after the terrain), no water
    else if(t==='drybed'){const c0=f[1],c1=f[2];flat(c0-1,c1+1);for(let c=c0;c<=c1;c++){const d=min(f[3],c-c0+1,c1-c+1);for(let rr=gy[c];rr<gy[c]+d;rr++)S(c,rr,0);gy[c]+=d;}
      (st.drybeds||(st.drybeds=[])).push({c0,c1});}
    // a flooded space under the ground (rows r0 to r1), filled to the level of the pool before it: a channel
    // from the bottom of that pool, or the spring cave it leads to. Its top rows above the water are an air pocket.
    else if(t==='cave'){const p=st.pools[st.pools.length-1],lv=p?p.level:(f[3]+1)*T;for(let c=f[1];c<=f[2];c++){for(let rr=f[3];rr<=f[4];rr++)S(c,rr,0);st.wt[c]=min(st.wt[c],lv);}
      (st.caves||(st.caves=[])).push({c0:f[1],c1:f[2],r0:f[3],r1:f[4],level:lv});}
  }
  for(let c=0;c<w;c++){let rr=h-1;while(rr>=0&&st.solid[rr*w+c])rr--;st.floor[c]=rr+1;}
  if(def.sea!=null)for(let c=0;c<w;c++)st.wt[c]=def.sea*T;
  st.gy=gy;renderTerrain(st,r);if(typeof drylandsTerrain==='function')drylandsTerrain(st,r);makeBG(st,r);st.fg=makeFG(st);makeMid(st);return st;}
function solidAt(st,x,y){const c=floor(x/T),r=floor(y/T);if(c<0||c>=st.w)return 1;if(r<0)return 0;if(r>=st.h)return 1;return st.solid[r*st.w+c];}
function waterTop(st,x){const c=clamp(floor(x/T),0,st.w-1);return st.wt[c]+st.tide;}
function isWater(st,x,y){return y>=waterTop(st,x)&&!solidAt(st,x,y);}
function floorY(st,x){return st.floor[clamp(floor(x/T),0,st.w-1)]*T;}
// first solid surface at or below y in the column of x (for walkers on shelves, logs)
function groundBelow(st,x,y){const c=clamp(floor(x/T),0,st.w-1);let r=max(0,floor(y/T));while(r<st.h&&!st.solid[r*st.w+c])r++;return r*T;}
// Era surfaces for solid tiles: a stage's `tex` names one per tile kind ({g: ground, r: rock}).
// Each draws over one 8x8 tile at (X,Y); x,y are its tile coordinates, d its depth below the surface (0 top, 2 deep).
const TEX={
 strata:(g,P,X,Y,x,y,d)=>{if(d<1)return;const k=(y+floor(hash2(x>>3,5)*2))%3;if(k)return;g.fillStyle=P[2];g.fillRect(X,Y+3,T,2);g.fillStyle=P[0];g.fillRect(X,Y+2,T,1);},
 honey:(g,P,X,Y,x,y)=>{const o=(y&1)?4:0;g.fillStyle=P[2];g.fillRect(X+o+1,Y+1,2,2);g.fillRect(X+((o+4)&7)+1,Y+5,2,2);g.fillStyle=P[0];g.fillRect(X+o,Y,4,1);g.fillRect(X+((o+4)&7),Y+4,4,1);},
 layers:(g,P,X,Y,x,y,d)=>{g.fillStyle=d?P[2]:P[1];for(let i=0;i<T;i++){const yy=round(sin((X+i)*.35+y)*1.2);g.fillRect(X+i,Y+2+yy,1,1);g.fillRect(X+i,Y+6+yy,1,1);}},
 bleach:(g,P,X,Y,x,y)=>{g.fillStyle='#d8d4c8';if(hash2(x,y+7)<.6)g.fillRect(X+floor(hash2(x+3,y)*6),Y+floor(hash2(x,y+3)*6),2,1);g.fillStyle=P[2];if(hash2(x+9,y)<.5)g.fillRect(X+floor(hash2(x,y+9)*6),Y+floor(hash2(x+5,y)*6),2,2);},
 ripple:(g,P,X,Y,x,y,d,up)=>{if(up)return;g.fillStyle=P[2];g.fillRect(X+(x*3)%4,Y+2,3,1);g.fillStyle=P[0];g.fillRect(X+(x*3+4)%8,Y+3,2,1);},
 moss:(g,P,X,Y,x,y,d,up)=>{if(up)return;g.fillStyle='#4a7a34';g.fillRect(X,Y,T,2);g.fillStyle='#6a9a44';g.fillRect(X+(x*5)%6,Y,2,1);
  if(hash2(x,y)<.45){g.fillStyle='#3a6028';g.fillRect(X+floor(hash2(x+1,y)*7),Y+2,1,2);}},
 // Red Beds: layered red mud, the top edge baked pale and cracked
 redmud:(g,P,X,Y,x,y,d,up)=>{if(d>=1&&(y+floor(hash2(x>>2,3)*2))%3===0){g.fillStyle=P[2];g.fillRect(X,Y+4,T,1);g.fillStyle=P[0];g.fillRect(X,Y+5,T,1);}
  if(!up){g.fillStyle='#d89070';g.fillRect(X,Y+1,T,1);if(hash2(x,y+5)<.5){g.fillStyle=P[2];g.fillRect(X+floor(hash2(x,y)*6),Y+1,1,3);}}},
 icecrust:(g,P,X,Y,x,y,d,up)=>{if(up)return;g.fillStyle='#eef6fc';g.fillRect(X,Y,T,2);g.fillStyle='#c4dcec';g.fillRect(X,Y+2,T,1);if(hash2(x,y)<.4)g.fillRect(X+floor(hash2(x+2,y)*6),Y+3,1,1);}
};
function renderTerrain(st,r){const c=mkCanvas(st.pw,st.ph),g=c.getContext('2d'),pal=st.def.pal,w=st.w,h=st.h;
  const cols={1:pal.g,2:pal.r,3:['#a07a4c','#7c5838','#5a3e28']};
  const edge={},dk={};for(const t in cols){edge[t]=mixHex(cols[t][0],'#ffffff',.4);dk[t]=mixHex(cols[t][2],'#0a0818',.45);}
  const at=(x,y)=>(x<0||x>=w||y>=h)?1:y<0?0:st.solid[y*w+x];
  const texOf=st.def.tex||{};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=st.solid[y*w+x];if(!t)continue;const P=cols[t];
    const up=at(x,y-1),up2=at(x,y-2),dn=at(x,y+1),lf=at(x-1,y),rt=at(x+1,y),d=!up?0:!up2?1:2,X=x*T,Y=y*T;
    g.fillStyle=P[d];g.fillRect(X,Y,T,T);
    for(let i=0;i<3;i++){const a=hash2(x*7+i*13,y*11+i*5),b=hash2(x*3+i,y*17+i*7);g.fillStyle=i===0?P[min(2,d+1)]:P[max(0,d-1)];g.fillRect(X+floor(a*7),Y+floor(b*7),1+(i&1),1);}
    if(t===3){g.fillStyle=P[2];g.fillRect(X,Y+3,T,1);if(hash2(x,y)<.3)g.fillRect(X+3,Y+5,2,1);}
    const tx=texOf[t===1?'g':t===2?'r':'w'];if(tx)TEX[tx](g,P,X,Y,x,y,d,up);
    if(!up){g.fillStyle=edge[t];g.fillRect(X,Y,T,1);g.fillStyle=P[0];if(hash2(x,y+99)<.5)g.fillRect(X+floor(hash2(x,y)*6),Y+1,2,1);}
    if(!dn){g.fillStyle=dk[t];g.fillRect(X,Y+T-2,T,2);}
    if(!lf){g.fillStyle=dk[t];g.fillRect(X,Y+(up?0:1),1,T);}if(!rt){g.fillStyle=dk[t];g.fillRect(X+T-1,Y+(up?0:1),1,T);}}
  // scenery on the floor
  const put=(list,c)=>{if(!list)return false;for(const d of list){if(r()<d[1]&&DECO[d[0]]){const s=DECO[d[0]](r),fy=st.floor[c]*T;
    let free=0;for(let rr=st.floor[c]-1;rr>=0&&!st.solid[rr*w+c]&&free<20;rr--)free++;
    if(free*T<s.h+6)continue;g.drawImage(r()<.5?s.c:s.cf,c*T+r.i(-2,2)-(s.w>>1)+4,fy-s.h+2);return true;}}return false;};
  for(let c=2;c<w-2;c++){const fy=st.floor[c]*T,wet=fy>st.wt[c];
    if(st.def.sea!=null)put(wet?st.def.deco:st.def.shoreDeco,c);else if(!(st.wt[c]<1e8))put(st.def.deco,c);else put(st.def.wetDeco,c);}
  st.terrain=c;}
function makeBG(st,r){const def=st.def,pal=def.pal,ph=st.ph,sea=def.sea!=null?def.sea*T:null;
  // banded, dithered vertical gradient as a repeating pattern strip
  const strip=mkCanvas(2,ph),g=strip.getContext('2d');
  for(let y=0;y<ph;y++)for(let x=0;x<2;x++){let col;const dth=((x+y)&1)*.5;
    if(sea!==null&&y>=sea){const t=(y-sea)/(ph-sea),q=min(1,floor(t*14+dth)/14);col=q<.5?mixHex(pal.water[0],pal.water[1],q*2):mixHex(pal.water[1],pal.water[2],(q-.5)*2);}
    else{const span=sea!==null?sea:ph*.8,t=min(1,y/span),q=min(1,floor(t*(sea!==null?4:12)+dth)/(sea!==null?4:12));
      col=pal.sky.length>2?(q<.5?mixHex(pal.sky[0],pal.sky[1],q*2):mixHex(pal.sky[1],pal.sky[2],(q-.5)*2)):mixHex(pal.sky[0],pal.sky[1],q);}
    g.fillStyle=col;g.fillRect(x,y,1,1);}
  st.bgStrip=strip;st.bgPat=null;
  // far parallax silhouettes (two layers), tileable 512 wide. Each era has its own skyline:
  // mounds (Cambrian stromatolites), lilies (Ordovician sea-lily forest), bergs (ice keels), wall (Devonian reef
  // cliffs), reef (Silurian reef towers), archaeo (the first forests, Archaeopteris), trees (Coal Age scale trees
  // and horsetails), trunks (the deep swamp's trunks, stretched out of sight in drawBG), mesa (dry red uplands
  // with early conifers), dry (dead trunks)
  st.far=[0,1].map(L=>{const c=mkCanvas(512,150),q=c.getContext('2d');
    const col=mixHex(pal.far,L?'#081020':pal.water?pal.water[1]:pal.sky[1],L?.25:.35);q.fillStyle=col;(st.farCol||(st.farCol=[]))[L]=col;const F=def.far;
    if(F==='mounds'){for(let i=0;i<(L?7:11);i++){const x=r()*512,w=r.i(30,70)*(L?1:.7),h=r.i(14,34)*(L?1:.7);
        for(const xx of[x,x-512,x+512])for(let k=-w/2;k<w/2;k++){const u=k/(w/2),hh=h*Math.pow(1-u*u,.6);q.fillRect(round(xx+k),150-hh,1,hh);}}q.fillRect(0,144,512,6);}
    else if(F==='lilies'){q.fillRect(0,130,512,20);for(let i=0;i<(L?22:34);i++){const x=floor(r()*512),hh=r.i(40,110)*(L?1:.7);
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,150-hh,1+L,hh);for(let j=-3;j<=3;j++)q.fillRect(xx+j*2,150-hh-4+abs(j),1,6-abs(j));}}}
    else if(F==='bergs'){for(let x=0;x<512;x++){const a=x/512*TAU,hh=(L?18:26)+sin(a*3+L)*8+sin(a*7)*4;q.fillRect(x,150-hh,1,hh);}}
    else if(F==='wall'){for(let i=0;i<(L?4:6);i++){const x=floor(r()*512),w=r.i(60,140),hh=r.i(70,120)*(L?1:.75);
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,150-hh,w,hh);for(let k=0;k<w;k+=3)q.fillRect(xx+k,150-hh-r.i(2,8),2,8);}}}
    else if(F==='archaeo'){for(let i=0;i<(L?9:14);i++){const x=floor(r()*512),hh=r.i(70,120)*(L?1:.7);
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,150-hh,L?3:2,hh);for(let j=0;j<6;j++){const yy=150-hh+j*7,ww=6+j*3;q.fillRect(xx-ww,yy,ww*2+2,3);}}}q.fillRect(0,140,512,10);}
    else if(F==='trunks'){for(let i=0;i<(L?9:14);i++){const x=floor(r()*512),tw=L?r.i(8,14):r.i(4,7);
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,0,tw,150);q.fillRect(xx-3,140,tw+6,10);}}}
    else if(F==='mesa'){for(let x=0;x<512;x++){const a=x/512*TAU,s=sin(a*2+L*1.3)+.6*sin(a*5+L);const hh=(L?24:44)+(s>.4?30:s>-.2?14:0);q.fillRect(x,150-hh,1,hh);}
        if(L)for(let i=0;i<10;i++){const x=floor(r()*512),hh=r.i(20,40);for(const xx of[x,x-512,x+512])for(let j=0;j<hh;j+=3){const ww=(j/hh)*6;q.fillRect(xx-ww,150-hh+j,ww*2+2,2);}}}
    else if(F==='flood'){for(let x=0;x<512;x++){const a=x/512*TAU,hh=(L?14:22)+sin(a*2+L)*4+sin(a*7+L*2)*2;q.fillRect(x,150-hh,1,hh);}
      for(let i=0;i<(L?16:24);i++){const x=floor(r()*512),hh=r.i(16,36)*(L?1:.7),base=150-(L?14:22);
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,base-hh,L?2:1,hh+2);for(let j=2;j<hh-2;j+=3){const ww=1+(j/hh)*(L?5:4);q.fillRect(round(xx-ww),base-hh+j,round(ww*2+1),2);}}}}
    else if(F==='trees'||F==='dry'){const n=F==='dry'?(L?5:8):(L?10:16);
      for(let i=0;i<n;i++){const x=floor(r()*512),hh=r.i(50,110)*(L?1:.7),tw=L?4:2;
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,150-hh,tw,hh);
          if(F==='dry'){q.fillRect(xx-3,150-hh,tw+6,2);}
          else if(i%3===0){for(let j=0;j<5;j++)q.fillRect(xx-j*2-2,150-hh+j*3,tw+j*4+4,3);}
          else if(i%3===1){for(let j=0;j<hh;j+=7)q.fillRect(xx-4,150-hh+j,tw+8,1);}
          else{q.fillRect(xx-9,150-hh-4,tw+18,7);q.fillRect(xx-5,150-hh-8,tw+10,5);}}}
      q.fillRect(0,140,512,10);}
    else{for(let x=0;x<512;x++){const a=x/512*TAU,hh=(L?30:48)+sin(a*2+L)*14+sin(a*5+L*2)*8+sin(a*11)*4+(hash2(x>>2,L)*4);q.fillRect(x,150-hh,1,hh);}
      if(F==='reef')for(let i=0;i<9;i++){const x=floor(r()*500),hh=r.i(30,70)*(L?.7:1);q.fillRect(x,150-hh-20,r.i(4,9),hh);q.fillRect(x-3,150-hh-22,r.i(10,16),4);}}
    return c;});}
function drawBG(st,cam,time){
  if(!st.bgPat)st.bgPat=ctx.createPattern(st.bgStrip,'repeat');
  const cx=round(cam.x),cy=round(cam.y),def=st.def;
  const sea=def.sea!=null?def.sea*T:null;
  // the sky on land is far away, so it barely moves up and down; under a sea surface the water colours follow the surface
  const sy=sea!==null?cy:round(cy*.1+max(0,st.ph-H)*.9*.5);
  ctx.save();ctx.translate(0,-sy);ctx.fillStyle=st.bgPat;ctx.fillRect(0,sy,W,H);ctx.restore();
  drawClouds(st,cam,time);
  if(sea!==null){ctx.globalAlpha=def.rays||.07;ctx.fillStyle='#ffffff';for(let i=0;i<5;i++){const x=((i*97-cx*.15+sin(time*.4+i)*6)%(W+80)+W+80)%(W+80)-40;
      ctx.beginPath();ctx.moveTo(x,sea-cy);ctx.lineTo(x+14,sea-cy);ctx.lineTo(x-26,sea-cy+150);ctx.lineTo(x-48,sea-cy+150);ctx.fill();}ctx.globalAlpha=1;}
  for(let L=0;L<2;L++){const f=L?.5:.25,img=st.far[L],ox=-(((cx*f)%512)+512)%512;
    const base=def.sea!=null?st.ph-(L?10:40):min(st.ph-40,(def.horizon||st.h-9)*T+(L?6:-8));
    // Up and down, a layer moves at the same rate as it does sideways (f), so far things stay far when you
    // swim or climb. It sits where it always did when the camera is where you usually are (ref): at the bottom of
    // a sea, or standing at the horizon on land.
    const ref=def.sea!=null?max(0,st.ph-H):clamp((def.horizon||st.h-9)*T-H*.58,0,max(0,st.ph-H));
    const y=round((base-ref-H)*(L?.8:.6)+H-150+(def.sea!=null?10:0)-(cy-ref)*f),tall=def.far==='trunks';
    // trunks rise out of sight: their top row is stretched up over the rest of the screen
    ctx.globalAlpha=L?.6:.45;for(let x=ox;x<W;x+=512){ctx.drawImage(img,round(x),y);if(tall)ctx.drawImage(img,0,0,512,10,round(x),y-H,512,H);}
    // below the silhouettes the ground they stand on carries on, so they never float when you look down from high up
    if(y+150<H){ctx.fillStyle=st.farCol[L];ctx.fillRect(0,y+149,W,H-y-149);}
    ctx.globalAlpha=1;}
  drawSwimmers(st,cam,time);drawMid(st,cam);
  // Deep Swamp: low mist over the forest floor and a dark canopy that closes over the top of the level
  if(def.fog){ctx.fillStyle='rgba(150,190,170,.10)';for(let k=0;k<3;k++){const yy=(def.horizon*T-cy)-20+k*16+sin(time*.3+k)*3;ctx.fillRect(0,round(yy),W,10);}}
  if(def.canopy){const yy=-cy+60;// canopy edge 60 px below the top of the level
    ctx.fillStyle='#0c1c14';for(let x=-((cx*.8)%24)-24;x<W;x+=24){ctx.fillRect(round(x),0,24,max(0,yy+((x+cx*.8)/24&1)*6));ctx.fillRect(round(x)+6,max(0,yy),12,8);}}
  if(sea!==null){const y=sea-cy;if(y>-2&&y<H){ctx.fillStyle='#ffffff';ctx.globalAlpha=.55;
    for(let x=-(cx%16);x<W;x+=16){const o=((floor(time*2)+floor((x+cx)/16))&1);ctx.fillRect(x+o*4,y,7,1);ctx.fillRect(x+8-o*2,y+1,4,1);}ctx.globalAlpha=1;}
    if(def.ice){// a sea-ice roof with a jagged underside
      for(let x=-(cx%4);x<W;x+=4){const wx=x+cx,k=hash2(wx>>2,7),d=3+floor(k*6)+(hash2(wx>>5,3)<.25?9:0);ctx.fillStyle='#e8f2fa';ctx.fillRect(x,y-8,4,d+8);ctx.fillStyle='#a8c4dc';ctx.fillRect(x,y+d-2,4,2);}}}
}
function drawTerrain(st,cam){const cx=round(cam.x),cy=round(cam.y);ctx.drawImage(st.terrain,cx,cy,W,H,0,0,W,H);}
// translucent water over land pools so that submerged things look submerged
function drawPools(st,cam,time){if(!st.pools.length)return;const cx=round(cam.x),cy=round(cam.y);
  for(const p of st.pools){if((p.c1+1)*T<cx||p.c0*T>cx+W)continue;const lv=round(p.level+st.tide);
    for(let c=p.c0;c<=p.c1;c++){const fy=st.floor[c]*T;if(fy<=lv)continue;ctx.fillStyle=st.def.pal.pool||'rgba(40,110,150,.45)';ctx.fillRect(c*T-cx,lv-cy,T,fy-lv);
      ctx.fillStyle='rgba(255,255,255,.5)';if(((c+floor(time*2))&3)<2)ctx.fillRect(c*T-cx,lv-cy,T,1);}}}

// ---- foreground: dark shapes that drift past in front of everything, a little faster than the level ----
// A stage's `fg` picks the kind. They are sparse and see-through, and fade further over you, any animal or an egg.
const FGK={
 sponge:(q,h,r)=>{const w=r.i(14,26);for(let x=0;x<w;x++){const u=(x-w/2)/(w/2),hh=h*Math.pow(max(0,1-u*u),.5);q.fillRect(x,h-hh,1,hh);}return w;},
 lilies:(q,h,r)=>{const n=r.i(2,4);for(let i=0;i<n;i++){const x=6+i*7+r.i(-2,2),hh=h-r.i(0,h*.4);q.fillRect(x,h-hh,1,hh);for(let j=-3;j<=3;j++)q.fillRect(x+j*2,h-hh-5+abs(j),1,7-abs(j));}return n*7+12;},
 coral:(q,h,r)=>{const br=(x,y,a,len,dep)=>{for(let k=0;k<len;k++){q.fillRect(round(x+cos(a)*k),round(y+sin(a)*k),2,2);}
    if(dep>0){const ex=x+cos(a)*len,ey=y+sin(a)*len;br(ex,ey,a-.5,len*.7,dep-1);br(ex,ey,a+.45,len*.7,dep-1);}};
  br(16,h,-PI/2,h*.4,3);return 34;},
 ghost:(q,h,r)=>{const br=(x,y,a,len,dep)=>{for(let k=0;k<len;k++)q.fillRect(round(x+cos(a)*k),round(y+sin(a)*k),1,1);
    if(dep>0){const ex=x+cos(a)*len,ey=y+sin(a)*len;br(ex,ey,a-.6,len*.65,dep-1);br(ex,ey,a+.5,len*.65,dep-1);}};
  br(14,h,-PI/2,h*.42,3);return 30;},
 reeds:(q,h,r)=>{const n=r.i(4,7);for(let i=0;i<n;i++){const x=2+i*3,hh=h*(.5+r()*.5),lean=r.i(-4,4);for(let k=0;k<hh;k++)q.fillRect(round(x+lean*k/hh),h-k,1,1);}return n*3+8;},
 rhaco:(q,h,r)=>{for(let i=0;i<9;i++){const a=-PI*.92+i*PI*.105,len=h*(.6+r()*.4);for(let k=0;k<len;k++)q.fillRect(round(16+cos(a)*k*.6),round(h+sin(a)*k),2,1);}return 34;},
 lepido:(q,h,r)=>{const tw=r.i(7,10);q.fillRect(0,0,tw,h);return tw;},
 // Red Beds: arching seed-fern fronds
 seedfern:(q,h,r)=>{const n=r.i(3,5);for(let i=0;i<n;i++){const a=-PI*.5+(i-(n-1)/2)*.42,len=h*(.7+r()*.3);
   for(let k=0;k<len;k++){const x=round(16+cos(a)*k+(k*k*.004)*(a<-PI/2?-1:1)*8),y=round(h-sin(-a)*k+k*k*.006);q.fillRect(x,y,1,1);if(k>4&&k%3===0){q.fillRect(x-2,y+1,2,1);q.fillRect(x+1,y+1,2,1);}}}return 34;},
 scrub:(q,h,r)=>{const tall=r()<.4;if(tall){const hh=h,x=12;q.fillRect(x,0,2,hh);for(let y=2;y<hh-4;y+=4){const ln=2+(y/hh)*9;q.fillRect(x-ln,y+2,ln*2+2,2);}return 26;}
  for(let i=0;i<7;i++){const a=-PI*.95+i*PI*.15,len=h*.45;for(let k=0;k<len;k++)q.fillRect(round(12+cos(a)*k),round(h+sin(a)*k*.8),1,1);}return 24;},
};
function makeFG(st){const def=st.def,kind=def.fg;if(!kind||!FGK[kind])return null;const r=RNG(def.seed*31+7),out=[];
  const col=def.fgCol||mixHex(def.pal.far,'#05070c',.55),tall=kind==='lepido';
  const span=st.pw*1.25+640;let x=r.i(40,200);
  while(x<span){const h=tall?400:r.i(28,58),c=mkCanvas(48,h+2),q=c.getContext('2d');q.fillStyle=col;const w=FGK[kind](q,h,r);
    out.push({x,c,w,h,tall,dy:r.i(5,12)});x+=r.i(def.fgGap?def.fgGap[0]:170,def.fgGap?def.fgGap[1]:320);}
  return out;}
// A foreground plant grows on the floor just in front of the level, so it belongs to a place in the world, not to the
// screen. Its home is the stretch of floor it stands in front of when it is in the middle of the screen; it stands a few
// pixels lower than that floor (it is nearer to you). Sideways it slides past at 1.25x the camera, so it feels close;
// up and down it moves with the world, so it never floats above its floor or slides down over the ground below it,
// and when you swim up it stays down on the floor.
function fgFoot(st,f,cam){if(f.home==null||f.homeW!==W){const cx=(f.x+f.w/2-W/2)/1.25,c=clamp(floor((cx+W/2)/T),3,st.w-4),near=[];
    for(let k=-3;k<=3;k++)near.push(st.floor[c+k]);near.sort((a,b)=>a-b);f.home=near[3]*T;f.homeW=W;}
  return round(f.home+f.dy-cam.y);}
function drawFG(st,cam,time){if(!st.fg)return;const sw=st.def.fgSway||0;
  // things that must stay easy to see: you, every living animal on screen, and the spawning-ground eggs
  const keep=[];if(G.P)keep.push([G.P.x-cam.x,G.P.y-cam.y]);
  for(const e of G.ents)if(!e.dead){const ex=e.x-cam.x;if(ex>-20&&ex<W+20)keep.push([ex,e.y-cam.y]);}
  for(let i=0;i<st.def.cps.length;i++){const c=G.clutches&&G.clutches[i]?G.clutches[i].col:laySpot(i),ex=c*T-cam.x;if(ex>-20&&ex<W+20)keep.push([ex,st.floor[c]*T-cam.y]);}
  for(const f of st.fg){const x=round(f.x-cam.x*1.25+(sw?sin(time*.8+f.x)*sw:0));if(x>W||x+f.w<-4)continue;
    const y=f.tall?0:fgFoot(st,f,cam)-f.h,h=f.tall?H:f.h;if(y>H)continue;
    const near=keep.some(([px,py])=>px>x-10&&px<x+f.w+10&&py>y-10&&py<y+h+10);ctx.globalAlpha=near?.2:f.tall?.42:.62;
    if(f.tall){ctx.drawImage(f.c,0,0,f.w,1,x,0,f.w,H);// bark: diamond leaf scars
      ctx.globalAlpha*=.6;ctx.fillStyle='#000000';for(let yy=((-cam.y*1.25)%6+6)%6;yy<H;yy+=6)for(let xx=1+((yy/6|0)&1)*2;xx<f.w-1;xx+=4)ctx.fillRect(x+xx,round(yy),2,1);}
    else ctx.drawImage(f.c,x,y);}
  ctx.globalAlpha=1;}
