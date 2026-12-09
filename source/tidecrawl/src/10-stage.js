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
    else if(t==='step'){for(let c=f[1];c<=f[2];c++){for(let rr=gy[c]-f[3];rr<gy[c];rr++)S(c,rr,1);gy[c]-=f[3];}}
  }
  for(let c=0;c<w;c++){let rr=h-1;while(rr>=0&&st.solid[rr*w+c])rr--;st.floor[c]=rr+1;}
  if(def.sea!=null)for(let c=0;c<w;c++)st.wt[c]=def.sea*T;
  st.gy=gy;renderTerrain(st,r);makeBG(st,r);return st;}
function solidAt(st,x,y){const c=floor(x/T),r=floor(y/T);if(c<0||c>=st.w)return 1;if(r<0)return 0;if(r>=st.h)return 1;return st.solid[r*st.w+c];}
function waterTop(st,x){const c=clamp(floor(x/T),0,st.w-1);return st.wt[c]+st.tide;}
function isWater(st,x,y){return y>=waterTop(st,x)&&!solidAt(st,x,y);}
function floorY(st,x){return st.floor[clamp(floor(x/T),0,st.w-1)]*T;}
// first solid surface at or below y in the column of x (for walkers on shelves, logs)
function groundBelow(st,x,y){const c=clamp(floor(x/T),0,st.w-1);let r=max(0,floor(y/T));while(r<st.h&&!st.solid[r*st.w+c])r++;return r*T;}
function renderTerrain(st,r){const c=mkCanvas(st.pw,st.ph),g=c.getContext('2d'),pal=st.def.pal,w=st.w,h=st.h;
  const cols={1:pal.g,2:pal.r,3:['#a07a4c','#7c5838','#5a3e28']};
  const edge={},dk={};for(const t in cols){edge[t]=mixHex(cols[t][0],'#ffffff',.4);dk[t]=mixHex(cols[t][2],'#0a0818',.45);}
  const at=(x,y)=>(x<0||x>=w||y>=h)?1:y<0?0:st.solid[y*w+x];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=st.solid[y*w+x];if(!t)continue;const P=cols[t];
    const up=at(x,y-1),up2=at(x,y-2),dn=at(x,y+1),lf=at(x-1,y),rt=at(x+1,y),d=!up?0:!up2?1:2,X=x*T,Y=y*T;
    g.fillStyle=P[d];g.fillRect(X,Y,T,T);
    for(let i=0;i<3;i++){const a=hash2(x*7+i*13,y*11+i*5),b=hash2(x*3+i,y*17+i*7);g.fillStyle=i===0?P[min(2,d+1)]:P[max(0,d-1)];g.fillRect(X+floor(a*7),Y+floor(b*7),1+(i&1),1);}
    if(t===3){g.fillStyle=P[2];g.fillRect(X,Y+3,T,1);if(hash2(x,y)<.3)g.fillRect(X+3,Y+5,2,1);}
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
  // far parallax silhouettes (two layers), tileable 512 wide
  st.far=[0,1].map(L=>{const c=mkCanvas(512,150),q=c.getContext('2d');
    const col=mixHex(pal.far,L?'#081020':pal.water?pal.water[1]:pal.sky[1],L?.25:.35);q.fillStyle=col;
    if(def.far==='trees'||def.far==='dry'){const n=def.far==='dry'?(L?5:8):(L?10:16);
      for(let i=0;i<n;i++){const x=floor(r()*512),hh=r.i(50,110)*(L?1:.7),tw=L?4:2;
        for(const xx of[x,x-512,x+512]){q.fillRect(xx,150-hh,tw,hh);
          if(def.far==='dry'){q.fillRect(xx-3,150-hh,tw+6,2);}
          else if(i%3===0){for(let j=0;j<5;j++)q.fillRect(xx-j*2-2,150-hh+j*3,tw+j*4+4,3);}// scale-tree crown
          else if(i%3===1){for(let j=0;j<hh;j+=7)q.fillRect(xx-4,150-hh+j,tw+8,1);}// horsetail whorls
          else{q.fillRect(xx-9,150-hh-4,tw+18,7);q.fillRect(xx-5,150-hh-8,tw+10,5);}}}
      q.fillRect(0,140,512,10);}
    else{for(let x=0;x<512;x++){const a=x/512*TAU,hh=(L?30:48)+sin(a*2+L)*14+sin(a*5+L*2)*8+sin(a*11)*4+(hash2(x>>2,L)*4);q.fillRect(x,150-hh,1,hh);}
      if(def.far==='reef')for(let i=0;i<9;i++){const x=floor(r()*500),hh=r.i(30,70)*(L?.7:1);q.fillRect(x,150-hh-20,r.i(4,9),hh);q.fillRect(x-3,150-hh-22,r.i(10,16),4);}}
    return c;});}
function drawBG(st,cam,time){
  if(!st.bgPat)st.bgPat=ctx.createPattern(st.bgStrip,'repeat');
  const cx=round(cam.x),cy=round(cam.y);
  ctx.save();ctx.translate(0,-cy);ctx.fillStyle=st.bgPat;ctx.fillRect(0,cy,W,H);ctx.restore();
  const sea=st.def.sea!=null?st.def.sea*T:null;
  if(sea!==null){// light shafts under the surface
    ctx.globalAlpha=.07;ctx.fillStyle='#ffffff';for(let i=0;i<5;i++){const x=((i*97-cx*.15+sin(time*.4+i)*6)%(W+80)+W+80)%(W+80)-40;
      ctx.beginPath();ctx.moveTo(x,sea-cy);ctx.lineTo(x+14,sea-cy);ctx.lineTo(x-26,sea-cy+150);ctx.lineTo(x-48,sea-cy+150);ctx.fill();}ctx.globalAlpha=1;}
  for(let L=0;L<2;L++){const f=L?.5:.25,img=st.far[L],ox=-(((cx*f)%512)+512)%512;
    const base=st.def.sea!=null?st.ph-(L?10:40):min(st.ph-40,(st.def.horizon||st.h-9)*T+(L?6:-8));
    const y=round((base-cy-H)*(L?.8:.6)+H-150+(st.def.sea!=null?10:0));
    ctx.globalAlpha=L?.6:.45;for(let x=ox;x<W;x+=512)ctx.drawImage(img,round(x),y);ctx.globalAlpha=1;}
  if(sea!==null){const y=sea-cy;if(y>-2&&y<H){ctx.fillStyle='#ffffff';ctx.globalAlpha=.55;
    for(let x=-(cx%16);x<W;x+=16){const o=((floor(time*2)+floor((x+cx)/16))&1);ctx.fillRect(x+o*4,y,7,1);ctx.fillRect(x+8-o*2,y+1,4,1);}ctx.globalAlpha=1;}}
}
function drawTerrain(st,cam){const cx=round(cam.x),cy=round(cam.y);ctx.drawImage(st.terrain,cx,cy,W,H,0,0,W,H);}
// translucent water over land pools so that submerged things look submerged
function drawPools(st,cam,time){if(!st.pools.length)return;const cx=round(cam.x),cy=round(cam.y);
  for(const p of st.pools){if((p.c1+1)*T<cx||p.c0*T>cx+W)continue;const lv=round(p.level+st.tide);
    for(let c=p.c0;c<=p.c1;c++){const fy=st.floor[c]*T;if(fy<=lv)continue;ctx.fillStyle=st.def.pal.pool||'rgba(40,110,150,.45)';ctx.fillRect(c*T-cx,lv-cy,T,fy-lv);
      ctx.fillStyle='rgba(255,255,255,.5)';if(((c+floor(time*2))&3)<2)ctx.fillRect(c*T-cx,lv-cy,T,1);}}}
