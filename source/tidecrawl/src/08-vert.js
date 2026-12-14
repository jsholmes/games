// Vertebrate drawer: one parametric function draws the player at every grade and every
// backboned species in the game. A "look" object lists proportions, colours and parts,
// so each purchased trait maps to a visible layer.
const PROFS=[
 [[0,.3],[.2,.75],[.6,1],[.9,.8],[1,.35]],
 [[0,.22],[.25,.5],[.6,.9],[.82,1],[.95,.85],[1,.5]],
 [[0,.26],[.2,.5],[.5,.92],[.72,1],[.9,.82],[1,.38]],
 [[0,.28],[.2,.55],[.5,.96],[.72,1],[.9,.84],[1,.4]],
 [[0,.3],[.2,.6],[.5,.95],[.72,1],[.9,.85],[1,.42]],
 [[0,.14],[.28,.5],[.55,.95],[.74,1],[.84,.8],[.9,.85],[1,.45]],
 [[0,.08],[.2,.28],[.4,.75],[.58,1],[.76,.95],[.84,.7],[.92,.85],[1,.5]],
 [[0,.07],[.2,.25],[.4,.7],[.58,1],[.76,.95],[.84,.66],[.92,.85],[1,.5]],
 [[0,.05],[.25,.2],[.45,.6],[.6,1],[.76,.9],[.85,.5],[.93,.8],[1,.45]]];
const LEGLEN=[0,0,0,0,0,3,3,4,5];
function drawVert(L,f,open){
  const plan=L.plan,sz=L.sz||1,len=round(L.len*sz),ht=max(3,round(L.ht*sz));
  const tt=L.tail||'none',tl=tt==='none'?0:round(L.tl||max(3,len*.2));
  const land=plan>=5;
  const legLen=land?max(2,round((L.leg||LEGLEN[plan])*(L.limbs?1.25:1)*(sz>1.3?1.25:sz>1.1?1.1:1))):0;
  const finD=(plan>=2&&plan<=4&&!L.nofins)?round(ht*.42*(L.pecs?1.5:1))+1:0;
  const dh=round(ht*.5*(L.dfk||1))+1;
  // a back sail (Dimetrodon, Edaphosaurus): tall spines with skin between them, L.sail times the body height
  const sailH=L.sail?round(ht*L.sail):0,hsp=L.hspine?round(ht*.7)+1:0;
  const top=max(((L.dorsal||L.spines)?dh+1:0)+((tt==='fork'||tt==='hetero'||tt==='paddle')?max(0,round(ht*.3)):0),sailH+1,hsp)+2+(L.boomer?1:0);
  const bot=max(legLen,finD,L.armfins?3:0)+2;
  const S=new Spr(len+tl+5,ht+top+bot+1);
  const x0=tl+2,x1=x0+len-1,cy=top+ht/2,P=L.prof||PROFS[plan],ph=f*PI/2;
  const wav=u=>land?(u<.42?sin(ph)*(.42-u)*3.2:0):sin(ph+u*3.2)*(1-u)*(1-u)*(L.wave||1.5)*min(1.6,sz);
  const hh=u=>max(.6,prof(P,u)*ht/2*(L.jawmus&&u>.8?1.18:1)*(L.fattail&&u<.36?1.6:1)*(L.lungs&&u>.55&&u<.8?1.1:1));
  const yc=u=>cy+wav(u),X=u=>x0+u*(len-1);
  const topY=u=>round(yc(u)-hh(u)),botY=u=>max(topY(u),round(yc(u)+hh(u))-1);
  const body=M(L.body),belly=M(L.belly||mixHex(L.body,'#fff2d0',.55)),fin=M(L.fin||mixHex(L.body,'#ffe9a0',.45));
  const dark=mixHex(L.body,'#1a1030',.42),darkM=M(dark),bone=M(L.arm||'#c9c2a2'),ink='#2a1420';
  // --- legs (far side first, darker) ---
  const legs=(far)=>{if(!land)return;const hips=plan===5?[.72]:[.74,.44];
    hips.forEach((u,i)=>{const o=(f+(i?2:0)+(far?2:0))%4,st=[-1,0,1,0][o]*(plan>=7?2:1),lift=o===1?1:0;
      const hx=round(X(u))+(far?2:0),hy=botY(u)-1,th=(sz>1.2||L.limbs||(L.ht*sz)>=11)?2:1;
      const fy=hy+legLen+1-lift,kx=hx+(i?1:-1)+round(st*.5),ky=hy+round(legLen*.5);
      S.line(hx,hy,kx,ky,th).line(kx,ky,hx+st,fy,th);
      S.line(hx+st,fy,hx+st+(plan===5?1:2)+(L.webbed?1:0),fy,1).fill(far?darkM:body);
      if(L.webbed&&!far)S.px(hx+st+1,fy-1,L.fin||'#ffd27a');
      if(plan===5&&!far){S.px(hx+st-1,fy,L.fin||'#ffc04a');}});
    if(plan===5&&!far){const bx=round(X(.4)),by=botY(.4);S.line(bx,by,bx-2,by+2,2).fill(body);S.ell(bx-3,by+3,2,1.2).fill(fin);}};
  legs(true);
  // --- tail fin ---
  const yT=yc(0),sp=[1,.7,1,.7][f&3];
  if(tt==='fold')S.ell(x0+1,yT,tl+1.5,hh(.08)+1.6).fill(fin);
  else if(tt==='fork'){const r=(ht*.62+1.5)*sp;S.poly([x0+2,yT-1.5,x0-tl,yT-r,x0-tl*.4,yT,x0-tl,yT+r,x0+2,yT+1.5]).fill(fin);}
  else if(tt==='hetero'){const r=(ht*.6+1.5)*sp;S.poly([x0+2,yT-1.5,x0-tl,yT-r*1.3,x0-tl*.35,yT+.5,x0-tl*.6,yT+r*.75,x0+2,yT+1.5]).fill(fin);}
  else if(tt==='paddle')S.ell(x0-tl/2+1.5,yT,tl/2+1.5,(ht*.55+1.5)*sp).fill(fin);
  else if(tt==='diphy'){const r=(ht*.5+1)*sp;S.poly([x0+4,yT-hh(.05)-1,x0-tl*.4,yT-r,x0-tl,yT,x0-tl*.4,yT+r,x0+4,yT+hh(.05)+1]).fill(fin);}
  if(L.tfin)S.cols(x0-(L.tfinBig?2:0),X(.36),x=>{const u=max(0,(x-x0)/(len-1));return[topY(u)-(L.tfinBig?4:2),botY(u)+(u<.2?(L.tfinBig?3:1):0)];}).fill(fin);
  // --- dorsal fins and spines ---
  const dfin=(u,k)=>{S.poly([X(u+.12),topY(u+.12)+1,X(u)+1,topY(u)-dh*k,X(u-.12)-1,topY(u-.1)-dh*k*.35,X(u-.14),topY(u-.14)+1]).fill(fin);
    if(plan>=3)S.dots(L.finray||mixHex(L.fin||L.body,'#3a2030',.35),(x,y)=>x%2===0&&y%2===0);};
  if(L.dorsal){dfin(.52,1);if(L.dorsal>1)dfin(.25,.7);}
  if(L.spines){S.line(X(.64),topY(.64),X(.6)-1,topY(.62)-dh-1,1);if(L.dorsal>1||plan>=2)S.line(X(.36),topY(.36),X(.33)-1,topY(.34)-dh*.7,1);
    S.line(X(.66),botY(.66),X(.62)-1,botY(.66)+3,1).fill('#f2ead0');}
  // --- body ---
  S.cols(x0,x1,x=>{const u=(x-x0)/(len-1);return[topY(u),botY(u)];}).fill(body,belly);
  const U=x=>(x-x0)/(len-1),mid=x=>round(yc(U(x)));
  if(L.stripes)S.dots(dark,(x,y)=>(x-x0)%6<2&&y<mid(x)&&U(x)<.8);
  if(L.scales)S.dots(mixHex(L.body,'#fff6d8',.5),(x,y)=>(x+y*2)%4===0&&U(x)<.78&&U(x)>.06&&y<=mid(x));
  if(L.camo)S.dots(mixHex(L.body,'#2c4a3a',.55),(x,y)=>hash2(x>>1,(y>>1)+7)<.36&&y<=mid(x)+1);
  if(L.spots)S.dots(dark,(x,y)=>hash2(x*3,y*5)<.09&&y<mid(x));
  if(L.thick)S.dots(dark,(x,y)=>hash2(x*7,y*3)<.18&&y<=mid(x));
  if(L.waterproof)S.dots(mixHex(L.body,'#40200c',.3),(x,y)=>(x+y)%2===0&&y<=mid(x)&&U(x)<.84);
  if(L.latline)S.dots('#fff8d8',(x,y)=>y===mid(x)&&U(x)>.1&&U(x)<.74);
  if(L.myo)S.dots(mixHex(L.body,'#7a3050',.35),(x,y)=>(x-x0)%3===0&&U(x)>.15&&U(x)<.85&&y>topY(U(x)));
  // eggs show as a small window in the belly: speckled roe, one yolky egg, or a white shelled egg
  if(L.eggs){const ex=X(.44),ey=yc(.44)+hh(.44)*.28,r=max(1.3,ht*.2),ry=max(1,r*.8);
    S.ell(ex,ey,r+.9,ry+.8).fill(L.eggs==='clutch'?'#8a3040':L.eggs==='yolk'?'#9a5414':'#5e584c');
    S.ell(ex,ey,r,ry).fill(L.eggs==='clutch'?'#ffe8c8':L.eggs==='yolk'?'#ffd23a':'#fbf8ee');
    if(L.eggs==='clutch')S.dots('#ff8a3a',(x,y)=>(x+y)%2===0);else S.px(ex,ey,L.eggs==='yolk'?'#ff8a1a':'#cfc6b2');}
  if(L.backbone)for(let x=round(X(.38));x<X(.8);x+=2)S.px(x,topY(U(x))-1,L.body);
  // back sail: an arc of spines from the hips to the shoulders, skin between them, crossbars on Edaphosaurus
  if(sailH){const u0=.3,u1=.76,sc=M(L.sailCol||mixHex(L.body,'#e86a3a',.45)),sp=L.sailSp||'#f2e2c0';
    S.cols(X(u0),X(u1),x=>{const u=(U(x)-u0)/(u1-u0),hgt=round(sailH*Math.sin(min(1,u*1.15)*PI)*(u<.5?1:.92));return[topY(U(x))-hgt,topY(U(x))];}).fill(sc);
    for(let x=round(X(u0))+1;x<X(u1);x+=2){const u=(U(x)-u0)/(u1-u0),hgt=round(sailH*Math.sin(min(1,u*1.15)*PI)*(u<.5?1:.92));for(let y=topY(U(x))-hgt;y<topY(U(x));y++)S.px(x,y,sp);
      if(L.sailBars&&hgt>3)for(let y=topY(U(x))-hgt+2;y<topY(U(x))-1;y+=3){S.px(x-1,y,sp);S.px(x+1,y,sp);}}}
  // Diplocaulus: a boomerang-shaped head, its horns sweeping back from the sides of the skull
  if(L.boomer){const hx=round(X(.86)),hy=mid(hx),bw=max(4,round(len*.22));S.poly([hx+2,hy-2,hx-bw,hy-round(ht*.9)-1,hx-bw+3,hy-round(ht*.9)+1,hx+3,hy+1]).fill(body);
    S.poly([hx+2,hy,hx-bw,hy+round(ht*.6)+2,hx-bw+3,hy+round(ht*.6)+3,hx+3,hy+2]).fill(darkM);}
  // Orthacanthus: one long spine sticking back from the top of the head
  if(L.hspine){const hx=round(X(.86)),hy=topY(.86);S.line(hx,hy,hx-hsp-2,hy-round(hsp*.8),1).fill('#efe6c8');}
  // --- armour ---
  if(L.plates){S.cols(X(.36),X(.72),x=>[topY(U(x)),mid(x)+1]).fill(bone);S.dots(mixHex(bone.hex,'#201828',.5),(x,y)=>(x-x0)%4===0||y===mid(x)+1);}
  const ah=L.armhead||(L.shield?.3:0);
  if(ah){S.cols(X(1-ah),x1,x=>[topY(U(x)),L.armhead?botY(U(x))-(U(x)>.9?0:1):mid(x)]).fill(bone);
    S.dots(mixHex(bone.hex,'#201828',.5),(x,y)=>x===round(X(1-ah))||(L.armhead&&x===round(X(1-ah*.45))&&y>mid(x)-2));}
  // air pouch / lungs: a pale blue air sac with a dark rim, bigger for working lungs
  if(L.pouch||L.lungs){const ax=X(.7),ay=botY(.7)-.6,rx=ht*.2+1.2,ry=L.lungs?2.3:1.5;S.ell(ax,ay,rx+.8,ry+.7).fill('#2c5480');S.ell(ax,ay,rx,ry).fill(L.lungs?'#b8e4ff':'#d4eefc');S.px(ax-1,ay-1,'#ffffff');}
  // --- gills / operculum ---
  if(plan===1){const n=L.gills?4:3;for(let i=0;i<n;i++)S.px(X(.82)-i*2,mid(X(.8))+(ht>7?1:0),L.gills?'#b02a40':ink);}
  else if(plan>=2&&plan<=4&&!L.armhead){const gx=round(X(.8));for(let y=mid(gx)-round(hh(.8)*.45);y<=mid(gx)+round(hh(.8)*.45);y++)S.px(gx-(abs(y-mid(gx))>1?1:0),y,dark);
    if(L.gills){S.px(gx-1,mid(gx),'#c0304a');S.px(gx-1,mid(gx)+1,'#c0304a');}}
  // --- near fins ---
  if(finD&&!L.armfins){const pf=(u,k)=>{const bx=round(X(u)),by=botY(u),fl=(len*.15+1.5)*k*(L.pecs?1.4:1),fd=finD*k-(f&1);
      if(plan===4){S.line(bx,by,bx-2,by+2,2).fill(body);S.ell(bx-3,by+2+fd*.5,2.2*k+.5,fd*.45+.8).fill(fin);}
      else S.poly([bx+1.5,by,bx-fl,by+fd+1,bx-fl*.25-1,by]).fill(fin);};
    pf(.68,1);pf(.36,.65);}
  if(L.armfins){const bx=round(X(.6)),by=mid(bx)+1;S.line(bx,by,bx-5-(f&1),by+3,2).fill(bone);}
  if(L.pecflap){const bx=round(X(.62)),by=mid(bx)+1;S.poly([bx+1,by,bx-5,by+2+(f&1),bx-1,by-1]).fill(fin);}
  legs(false);
  // --- eye ---
  if(L.eye){let eu=plan===0?.88:plan>=6?.93:.9;if(L.eyeFront)eu=.96;
    let ex=round(X(eu))-(plan>=1&&plan<5?1:0),ey=plan===5||L.eyeTop?topY(eu):round(yc(eu)-hh(eu)*.38);
    if(plan===0)ey=round(yc(eu));
    const big=L.bigeye?1:0,r=(ht>=22?3:ht>=12?2:ht>=6?1:0)+big;
    if(r===0)S.px(ex,ey,'#141018');
    else{for(let j=0;j<=r;j++)for(let i=0;i<=r;i++)S.px(ex-i,ey+j,(i===r&&j===0)?'#ffffff':'#141018');
      if(r>=2)S.px(ex-r+1,ey+1,'#ffffff');}
    if(L.ears){const kx=ex-r-3;S.px(kx,ey,ink);S.px(kx-1,ey,ink);S.px(kx,ey+1,ink);S.px(kx-1,ey+1,'#e8c8a8');}
    // the mammal side: one big opening in the skull behind the eye, where jaw muscles anchor
    if(L.fen){const fx=ex-r-(L.ears?6:3);S.ell(fx,ey+1.5,1.6,1.3).fill(darkM);}
    // the reptile side: a pale ring round a big eye
    if(L.rept){S.px(ex+1,ey,'#f4ecc0');S.px(ex-r-1,ey+r,'#f4ecc0');}}
  // --- mouth ---
  const my=round(yc(.97)+hh(.95)*.4),ml=max(2,round(len*.13*(L.jawmus?1.25:1)*(L.bighead?1.5:1)));
  if(plan===0){if(open){S.px(x1+1,my-1,L.body);S.px(x1+1,my+1,L.body);}}
  else if(plan===1){S.px(x1,my-1,ink);if(open||L.rasp)S.px(x1,my,L.rasp?'#f6ecd0':ink);if(open)S.px(x1-1,my,ink);}
  else{const o=open?max(1,round(ht*.16)):0;
    if(open){S.poly([x1+2,my-1-o,x1-ml,my,x1+2,my+o+1.2]).cut();
      for(let x=x1-ml;x<=x1-ml+max(1,ml>>1);x++)for(let y=my-o;y<=my+o;y++)if(!S.has(x,y)&&S.has(x-1,y))S.px(x,y,'#8a2238');}
    else for(let x=x1-ml;x<=x1;x++)S.px(x,my,ink);
    if(L.teeth)for(let x=x1-1;x>x1-ml;x-=2){S.px(x,my-o-(open?1:0),'#ffffff');if(open)S.px(x-1,my+o+1,'#ffffff');}
    if(L.crush){S.px(x1-1,my-o-(open?1:0),'#e8e0c0');S.px(x1-2,my-o-(open?1:0),'#e8e0c0');S.px(x1-1,my+o+1,'#e8e0c0');S.px(x1-2,my+o+1,'#e8e0c0');}
    if(L.blades){const bl=max(2,round(ht*.12));S.poly([x1,my-o-1,x1-bl,my-o-1,x1-1,my-o+bl]).fill('#efe8cc');S.poly([x1-1,my+o+1,x1-bl-1,my+o+1,x1-2,my+o-bl+1]).fill('#efe8cc');}
    if(L.tongue){if(open)S.line(x1-1,my,x1+4,my,1).fill('#ff8fa0');else S.px(x1,my+1,'#ff8fa0');}
    // tooth kinds: a long fang near the front, top and bottom
    if(L.fang){S.px(x1-2,my-o+1,'#ffffff');S.px(x1-2,my-o+2,'#ffffff');if(open)S.px(x1-3,my+o,'#ffffff');}
    // a grinding mouth: a blunt, leaf-stained snout tip
    if(L.grind){S.px(x1,my-1,'#9ad86a');S.px(x1+1,my,'#6aa84a');}}
  const out=S.finish();out.feet=land?(top+ht/2+hh(.6)+legLen)-(S.h/2):0;return out;}
// The player's look, derived from the current build.
const P_DIMS=[[15,5],[17,7],[17,8],[19,9],[21,9],[25,7],[27,8],[28,9],[29,7]];
const P_COL=['#f09aa8','#ee8a5c','#ee763a','#ee763a','#e36f36','#d5743a','#cb6c38','#c26236','#c45a2e'];
function lookOf(b){const g=GRADES[b.g].art,t={};for(const tr of TRAITS)if(traitActive(b,tr))t[tr.id]=1;
  let body=P_COL[g];if(t.slowmet)body=mixHex(body,'#7f88ad',.5);if(t.fastmet)body=mixHex(body,'#ff2a1a',.42);
  if(t.waterproof&&g<8)body=mixHex(body,'#a8923a',.3);
  const d=P_DIMS[g],L={plan:g,len:d[0],ht:d[1]-(t.stream?1:0),sz:[1,1.25,1.55][(t.sizeM?1:0)+(t.sizeL?1:0)],body,belly:'#fbe6b8',fin:'#ffc246',
    eye:g>=1||t.eyes,myo:g===0,bigeye:0};
  if(t.stream)L.len+=2;
  L.tail=g===0?(t.tailfold?'fold':'none'):g<=3?'fold':g<=5?'diphy':'none';
  if(g<=5&&t.forktail){L.tail='fork';L.tl=round(L.len*L.sz*.3);}if(g<=5&&t.paddletail){L.tail='paddle';L.tl=round(L.len*L.sz*.3);}
  if(g===6){L.tfin=1;if(t.forktail)L.tfinBig=1;}
  if(g<=4){L.dorsal=t.dorsal?(g===4?2:1):0;L.spines=t.spines;L.shield=t.shield;L.plates=t.plates;L.pecs=t.pecs;}
  L.rasp=t.rasp;L.teeth=t.teeth;L.crush=t.crush||t.rowteeth;L.jawmus=t.jawmus;L.tongue=t.tongue;L.ears=t.ears;
  L.scales=t.scales||(g===8);L.camo=t.camo;L.thick=t.thickskin&&!t.waterproof;L.waterproof=t.waterproof||g===8;
  L.gills=t.gills;L.pouch=t.pouch;L.lungs=t.lungs;L.latline=t.latline;L.backbone=t.backbone;L.limbs=t.limbs;L.webbed=t.webbed;L.fattail=t.fattail;
  L.eggs=t.shell?'shell':t.yolk?'yolk':t.clutch?'clutch':null;
  L.fang=t.toothkinds;L.grind=t.grind;if(t.drywater)L.belly='#f6eecc';
  const gl=GRADES[b.g].look;if(gl){for(const k in gl)if(k!=='body'&&k!=='szM')L[k]=gl[k];if(gl.body)L.body=mixHex(gl.body,L.body,.15);if(gl.szM)L.sz*=gl.szM;}
  return L;}
function playerSprites(b){const L=lookOf(b),out={f:[],o:[]};for(let f=0;f<4;f++){out.f.push(drawVert(L,f,false));out.o.push(drawVert(L,f,true));}return out;}
