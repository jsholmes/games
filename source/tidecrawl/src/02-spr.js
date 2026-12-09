// Sprite rasteriser: every sprite in the game is drawn in code with these primitives.
// Shapes are filled into a mask, then committed with automatic top-light / bottom-dark
// shading; finish() adds a dark selective outline and returns canvases (normal + flipped).
function hx(h){if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];}
function rgb32(r,g,b){return((255<<24)|(b<<16)|(g<<8)|r)>>>0;}
function mixc(a,b,t){return[round(a[0]+(b[0]-a[0])*t),round(a[1]+(b[1]-a[1])*t),round(a[2]+(b[2]-a[2])*t)];}
function hexOf(c){return'#'+c.map(v=>('0'+clamp(v|0,0,255).toString(16)).slice(-2)).join('');}
function mixHex(a,b,t){return hexOf(mixc(hx(a),hx(b),t));}
const matCache={};
function M(h){let m=matCache[h];if(m)return m;const c=hx(h),l=mixc(c,[255,246,214],.34),d=mixc(c,[28,16,58],.4);
  return matCache[h]={l:rgb32(l[0],l[1],l[2]),m:rgb32(c[0],c[1],c[2]),d:rgb32(d[0],d[1],d[2]),hex:h};}
function C32(h){return M(h).m;}
class Spr{
  constructor(w,h){this.w=w|0;this.h=h|0;this.b=new Uint32Array(this.w*this.h);this.k=new Uint8Array(this.w*this.h);this.last=new Uint8Array(this.w*this.h);}
  _s(x,y){if(x>=0&&y>=0&&x<this.w&&y<this.h)this.k[y*this.w+x]=1;}
  ell(cx,cy,rx,ry){rx=max(.5,rx);ry=max(.5,ry);for(let y=floor(cy-ry);y<=ceil(cy+ry);y++)for(let x=floor(cx-rx);x<=ceil(cx+rx);x++){
    const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;if(dx*dx+dy*dy<=1)this._s(x,y);}return this;}
  rect(x,y,w,h){x=round(x);y=round(y);for(let j=0;j<h;j++)for(let i=0;i<w;i++)this._s(x+i,y+j);return this;}
  line(x0,y0,x1,y1,th){th=th||1;x0=round(x0);y0=round(y0);x1=round(x1);y1=round(y1);const o=floor((th-1)/2);
    const dx=abs(x1-x0),dy=abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx-dy;
    for(let n=0;n<400;n++){for(let j=0;j<th;j++)for(let i=0;i<th;i++)this._s(x0-o+i,y0-o+j);
      if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>-dy){e-=dy;x0+=sx;}if(e2<dx){e+=dx;y0+=sy;}}return this;}
  poly(p){const n=p.length/2;let y0=1e9,y1=-1e9;for(let i=0;i<n;i++){y0=min(y0,p[i*2+1]);y1=max(y1,p[i*2+1]);}
    for(let y=max(0,floor(y0));y<=min(this.h-1,ceil(y1));y++){const yc=y+.5,xs=[];
      for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],ay=p[i*2+1],bx=p[j*2],by=p[j*2+1];
        if((ay<=yc&&by>yc)||(by<=yc&&ay>yc))xs.push(ax+(yc-ay)/(by-ay)*(bx-ax));}
      xs.sort((a,b)=>a-b);for(let k=0;k+1<xs.length;k+=2)for(let x=round(xs[k]);x<max(round(xs[k+1]),round(xs[k])+1);x++)this._s(x,y);}
    return this;}
  // column profile: fn(x) -> [top,bottom] (inclusive) or null
  cols(x0,x1,fn){for(let x=round(x0);x<=round(x1);x++){const r=fn(x);if(!r)continue;const a=round(r[0]),b=max(a,round(r[1]));for(let y=a;y<=b;y++)this._s(x,y);}return this;}
  // commit mask. mat: M() object (shaded) or '#hex' string (flat). belly: optional M() for the underside.
  fill(mat,belly){const w=this.w,h=this.h,k=this.k,b=this.b;const flat=typeof mat==='string'?C32(mat):0;
    for(let x=0;x<w;x++){let t=-1,bo=-1;for(let y=0;y<h;y++)if(k[y*w+x]){if(t<0)t=y;bo=y;}
      if(t<0)continue;const n=bo-t+1;
      for(let y=t;y<=bo;y++){const i=y*w+x;if(!k[i])continue;let c;
        if(flat)c=flat;else{const v=(y-t)/n;
          if(belly&&n>=3&&v>=.62)c=(y===bo&&n>=5)?belly.d:belly.m;
          else if(n<=1)c=mat.m;else if(n===2)c=y===t?mat.m:mat.d;
          else c=(y===t||v<.27)?mat.l:(y===bo||v>.72)?mat.d:mat.m;}
        b[i]=c;}}
    this.last.set(k);k.fill(0);return this;}
  cut(){for(let i=0;i<this.k.length;i++)if(this.k[i]){this.b[i]=0;}this.k.fill(0);return this;}
  px(x,y,hex){x=round(x);y=round(y);if(x>=0&&y>=0&&x<this.w&&y<this.h)this.b[y*this.w+x]=C32(hex);return this;}
  has(x,y){x=round(x);y=round(y);return x>=0&&y>=0&&x<this.w&&y<this.h&&this.b[y*this.w+x]!==0;}
  // recolour pixels of the last committed shape where fn(x,y) is true
  dots(hex,fn){const c=C32(hex),w=this.w;for(let y=0;y<this.h;y++)for(let x=0;x<w;x++)if(this.last[y*w+x]&&fn(x,y))this.b[y*w+x]=c;return this;}
  finish(noOutline){const w=this.w,h=this.h,b=this.b;const out=new Uint32Array(b);
    if(!noOutline)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(b[i])continue;
      const n=(y+1<h&&b[i+w])||(y>0&&b[i-w])||(x>0&&b[i-1])||(x+1<w&&b[i+1]);
      if(n){const r=n&255,g=(n>>8)&255,bl=(n>>16)&255;out[i]=rgb32(round(r*.28+6),round(g*.24+4),round(bl*.3+14));}}
    const c=mkCanvas(w,h),g=c.getContext('2d'),id=g.createImageData(w,h);new Uint32Array(id.data.buffer).set(out);g.putImageData(id,0,0);
    const cf=mkCanvas(w,h),gf=cf.getContext('2d');gf.translate(w,0);gf.scale(-1,1);gf.drawImage(c,0,0);
    return{c,cf,w,h,wh:null,whf:null};}
}
function whiteOf(s,flip){const key=flip?'whf':'wh';if(s[key])return s[key];const c=mkCanvas(s.w,s.h),g=c.getContext('2d');
  g.drawImage(flip?s.cf:s.c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,s.w,s.h);return s[key]=c;}
// draw sprite centred at (x,y)
function blit(s,x,y,flip,white){ctx.drawImage(white?whiteOf(s,flip):(flip?s.cf:s.c),round(x-s.w/2),round(y-s.h/2));}
// piecewise-linear profile from control points [[u,v],...]
function prof(pts,u){if(u<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++){if(u<=pts[i][0]){const a=pts[i-1],b=pts[i];
  const t=(u-a[0])/(b[0]-a[0]);const s=t*t*(3-2*t);return a[1]+(b[1]-a[1])*s;}}return pts[pts.length-1][1];}
