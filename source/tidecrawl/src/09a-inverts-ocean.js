// Invertebrate drawers (ocean). Signature: (look, frame, pose) -> sprite. Pose 1 = attack / alternate.
const DRAW={};
DRAW.marrella=(o,f)=>{const S=new Spr(14,9);
  S.line(8,4,1,1+(f&1)).line(8,4,2,7-(f&1)).fill('#62c4b4');S.line(9,3,3,3).fill('#9be6d6');
  S.ell(8,4.5,3,1.8).fill(M('#e0a850'));for(let i=0;i<3;i++)S.px(5+i*2,6+((i+f)&1),'#a86a2a');
  S.px(10,4,'#141018');S.line(10,3,12,2-(f&1)).fill('#e0a850');return S.finish();};
DRAW.halluci=(o,f)=>{const S=new Spr(19,13);
  for(let i=0;i<7;i++){S.line(4+i*1.6,6,3+i*1.6,1+(i&1));}S.fill('#4a2f42');
  for(let i=0;i<7;i++){const x=4+i*1.6;S.line(x,7,x+(((f+i)&1)?1:-1),10);}S.fill('#b8687c');
  S.line(3,6,14,6,2).fill(M('#e08ea0'));S.ell(16,7,1.8,1.6).fill(M('#e08ea0'));S.px(17,7,'#141018');return S.finish();};
DRAW.trilo=(o,f,p)=>{const L=o.len||14,Hh=o.ht||6,col=o.col||'#a8663c',dk=mixHex(col,'#201018',.5);
  if(p===1){const r=round((L+Hh)/4.4),S=new Spr(r*2+3,r*2+3);S.ell(r+1.5,r+1.5,r,r).fill(M(col));
    S.dots(dk,(x,y)=>((x+y)%3===0));return S.finish();}
  const S=new Spr(L+4,Hh+6);
  for(let i=0;i<L/2-1;i++){const x=3+i*2;S.line(x,Hh+2,x+(((i+f)&1)?1:0),Hh+3+((i+f)&1));}S.fill(dk);
  S.cols(2,L+1,x=>{const u=(x-2)/(L-1);return[2+Hh-Math.sqrt(max(0,1-Math.pow(u*2-1,2)))*Hh,2+Hh];}).fill(M(col));
  S.dots(dk,(x,y)=>x>2+L*.22&&x<2+L*.72&&((x-2)%2===0)&&y>3);
  S.dots(mixHex(col,'#fff0c8',.4),(x,y)=>y===2+round(Hh*.55)&&x<2+L*.72&&x>4);
  S.px(2+round(L*.82),2+round(Hh*.5),'#141018');S.line(L+1,Hh+1,L+3,Hh-1-(f&1)).fill(dk);return S.finish();};
DRAW.wiwaxia=(o,f)=>{const S=new Spr(17,12);
  for(let i=0;i<5;i++)S.line(4+i*2.2,6,3+i*2.2+(f&1?0:0),1+(i%2)*1);S.fill('#d8e0f8');
  S.cols(2,14,x=>{const u=(x-2)/12;return[10-Math.sqrt(max(0,1-Math.pow(u*2-1,2)))*6,10];}).fill(M('#7484b4'));
  S.dots('#aab6e0',(x,y)=>(x+y*2+(f&1))%4===0);S.dots('#4a5684',(x,y)=>(x+y*2)%4===2&&y>6);return S.finish();};
DRAW.jelly=(o,f)=>{const S=new Spr(15,17),w=f&1?5:6,hgt=f&1?6:5,col=o.col||'#f0b4dc';
  for(let i=0;i<4;i++){const x=4+i*2.3;S.line(x,hgt+2,x+((i+f)&1?1:-1),hgt+6).line(x+((i+f)&1?1:-1),hgt+6,x,hgt+10-(f&1)*2);}S.fill(mixHex(col,'#ffffff',.3));
  S.cols(7-w,7+w,x=>{const u=(x-7)/w;return[1+hgt-Math.sqrt(max(0,1-u*u))*hgt,hgt+2];}).fill(M(col));
  S.dots('#ffffff',(x,y)=>y===2&&x>5&&x<8);S.dots(mixHex(col,'#8040a0',.4),(x,y)=>y===hgt+2&&x%2===0);return S.finish();};
DRAW.opabinia=(o,f,p)=>{const S=new Spr(30,12),col='#c9a24e',cy=5;
  S.line(4,cy,1,cy-3).line(4,cy,1,cy-1).line(5,cy-1,3,cy-4).fill('#e8c878');
  for(let x=5;x<19;x+=2)S.px(x+(f&1),cy+3+((x>>1)+f&1),'#e8c878');
  S.cols(4,19,x=>{const u=(x-4)/15;const h2=prof([[0,.4],[.5,1],[1,.9]],u)*3;return[cy-h2,cy+h2-1];}).fill(M(col),M('#f0deb0'));
  S.dots('#8a6a2a',(x,y)=>(x-4)%3===0&&y<cy);
  S.ell(21,cy,2.6,2.6).fill(M(col));
  for(let i=0;i<3;i++){S.px(19+i*2,cy-3,'#e8c878');S.px(19+i*2,cy-4,'#141018');}
  const ex=p?4:0;S.line(23,cy+1,25+ex,cy+3).line(25+ex,cy+3,27+ex,cy+(p?1:2)).fill('#b08838');S.px(28+ex,cy+(p?0:1),'#f6ecd0');S.px(28+ex,cy+(p?2:3),'#f6ecd0');
  return S.finish();};
DRAW.ottoia=(o,f,p)=>{const S=new Spr(13,20);
  S.cols(1,11,x=>{const u=(x-6)/5;return[19-Math.sqrt(max(0,1-u*u))*3,19];}).fill(M(o.sand||'#c9b27a'));
  S.px(5,17,'#2a1a20');S.px(6,17,'#2a1a20');S.px(7,17,'#2a1a20');
  if(p===1){const b=f&1?1:0;S.line(6,17,6+b,9,3).line(6+b,9,7,4,3).fill(M('#d77a80'));S.dots('#a04858',(x,y)=>y%3===0&&y>6);
    S.ell(7,3,2.2,2.2).fill(M('#f0c0b0'));S.px(6,1,'#5a2030');S.px(8,1,'#5a2030');S.px(5,3,'#5a2030');S.px(9,3,'#5a2030');}
  return S.finish();};
DRAW.anomalo=(o,f,p)=>{const S=new Spr(68,30),cy=13,col='#c9543a',fc='#e8946a';
  S.poly([10,cy-1,1,cy-9,5,cy-9,12,cy-3]).poly([10,cy-1,4,cy-5,1,cy-3,10,cy+1]).fill(M(fc));
  for(let i=0;i<11;i++){const x=10+i*3.2;S.poly([x,cy+1,x+4,cy+1,x+.5,cy+7+sin(f*PI/2+i*.8)*2.2]);}S.fill(M(fc));
  S.cols(8,46,x=>{const u=(x-8)/38;const h2=prof([[0,.2],[.3,.8],[.65,1],[1,.75]],u)*5.5;return[cy-h2,cy+h2-1];}).fill(M(col),M('#f0c8a0'));
  S.dots('#8a2c24',(x,y)=>(x-8)%4===0&&y<cy);
  S.ell(48,cy,6,4.6).fill(M(col),M('#f0c8a0'));
  S.line(47,cy-3,50,cy-7,2).fill(M(col));S.ell(51,cy-8,2.4,2.4).fill('#141018');S.px(51,cy-9,'#ffffff');
  const A=p?[[52,cy+1],[58,cy-1],[63,cy+1],[66,cy+5]]:[[52,cy+2],[57,cy+3],[59,cy+7],[56,cy+10],[53,cy+9]];
  for(let i=0;i+1<A.length;i++)S.line(A[i][0],A[i][1],A[i+1][0],A[i+1][1],2);S.fill(M('#a83c2a'));
  for(let i=1;i<A.length;i++)S.px(A[i][0]-(p?0:2),A[i][1]+(p?2:0),'#f6e0c0');
  return S.finish();};
DRAW.nautiloid=(o,f,p)=>{const L=o.len||26,Hh=o.ht||7,S=new Spr(round(L*1.34)+4,Hh+6),cy=round(Hh/2)+3,sx=round(L*.8);
  const tl=L*(p?.36:.24),hc=o.head||'#c47a58';
  for(let i=0;i<6;i++){const a=(i-2.5)/2.5,ty=cy+a*Hh*(p?.3:.5)+sin(f*PI/2+i)*1.2;S.line(sx+L*.08,cy+a*Hh*.25,sx+L*.1+tl,ty,L>60?2:1);}S.fill(M(mixHex(hc,'#ffd8b0',.3)));
  S.poly([1,cy,sx,cy-Hh/2,sx,cy+Hh/2]).fill(M(o.col||'#eadcb4'));
  S.dots(o.stripe||'#b4583a',(x,y)=>((x+abs(y-cy))%max(5,L>>3))<max(2,L>>5)&&x<sx-1);
  S.ell(sx+L*.05,cy,L*.07+1,Hh*.42).fill(M(hc));
  const er=L>60?2:0;for(let j=0;j<=er;j++)for(let i=0;i<=er;i++)S.px(round(sx+L*.06)+i,cy-1+j,(i===er&&j===0&&er)?'#ffffff':'#141018');
  return S.finish();};
DRAW.eury=(o,f,p)=>{const L=o.len||22,Hh=o.ht||9,k=o.kind||'eury',col=o.col||'#8a9a4a',S=new Spr(round(L*1.3)+4,Hh+8),cy=round(Hh/2)+3;
  const hx=round(L*.84),dk=mixHex(col,'#18141c',.5),body=M(col),bel=M(mixHex(col,'#fff0c0',.5));
  // telson
  if(k==='eury')S.line(1,cy,L*.24,cy,1).fill(body);
  else if(k==='mega'){S.line(L*.22,cy,2,cy-3-(f&1)).line(L*.22,cy,2,cy+3+(f&1)).fill(M(dk));}
  else S.poly([L*.24,cy-Hh*.1,L*.1,cy-Hh*.24,2,cy,L*.1,cy+Hh*.24,L*.24,cy+Hh*.1]).fill(body);
  // paddles and legs
  const py=cy+Hh*.5+(f&1?1:-1);S.line(hx-2,cy+1,hx-L*.16,py,L>50?3:2);S.ell(hx-L*.2,py+.5,L*.07+1,Hh*.14+1).fill(M(mixHex(col,'#ffe0a0',.25)));
  for(let i=0;i<3;i++){const x=hx-1+i*max(2,L*.045);S.line(x,cy+2,x+1+((i+f)&1),cy+Hh*.5+1);}S.fill(M(dk));
  // abdomen + head
  S.cols(L*.2,L*.76,x=>{const u=(x-L*.2)/(L*.56);const h2=(.18+.82*u)*Hh*.5;return[cy-h2,cy+h2-1];}).fill(body,bel);
  const seg=max(2,round(L/11));S.dots(dk,(x,y)=>(x%seg)===0);
  S.ell(hx,cy,L*.13+1,Hh*.5).fill(body,bel);
  S.px(hx+round(L*.05),cy-round(Hh*.25),'#141018');if(L>50)S.px(hx+round(L*.05)+1,cy-round(Hh*.25),'#141018');
  // claws
  if(k==='ptery'){const ex=p?L*.2:L*.12,ax=hx+L*.1,cy2=cy-Hh*.1;
    S.line(ax,cy2,ax+ex,cy2-Hh*.3,2).line(ax+ex,cy2-Hh*.3,ax+ex+L*.09,cy2-Hh*.3-(p?0:3),2).line(ax+ex,cy2-Hh*.3,ax+ex+L*.09,cy2-Hh*.3+(p?1:4),2).fill(M(mixHex(col,'#e0c890',.3)));
    S.line(ax,cy+2,ax+ex*.8,cy+Hh*.25,2).line(ax+ex*.8,cy+Hh*.25,ax+ex*.8+L*.07,cy+Hh*.25-2,1).fill(M(dk));}
  else if(k==='mega'){const ax=hx+L*.1;S.line(ax,cy,ax+L*.16,cy+(p?0:2),2).line(ax,cy+1,ax+L*.12,cy+Hh*.4,1).fill(M(dk));
    for(let i=1;i<4;i++)S.px(ax+i*L*.05,cy+(p?-1:1)-1,'#f0e0b0');}
  return S.finish();};
DRAW.ammonoid=(o,f)=>{const S=new Spr(18,17),col=o.col||'#d9a860';
  S.line(12,11,15,12+(f&1)).line(12,12,15,14-(f&1)).line(11,12,13,15).fill('#f0c0a0');
  S.ell(8,8,6.5,6.5).fill(M(col));const dk=mixHex(col,'#402018',.5);
  for(let a=0;a<12;a+=.3){const r=6-a*.46;if(r<.5)break;S.px(8+cos(a+1)*r,8+sin(a+1)*r,dk);}
  S.dots(mixHex(col,'#fff0d0',.5),(x,y)=>((x*2+y)%5===0)&&hypot(x-8,y-8)>3.5);
  S.ell(12.5,10.5,1.8,1.8).fill(M('#e8b090'));S.px(13,10,'#141018');return S.finish();};
// ---- small item sprites ----
const ITEM={};
function buildItems(){
  ITEM.scrap=[0,1,2].map(i=>{const S=new Spr(5,5),c=['#b4f07a','#f4e08a','#9af0c8'][i];S.rect(1,2,3,1).rect(2,1,1,3).fill(c);S.px(2,2,'#ffffff');return S.finish(true);});
  ITEM.meat=[0,1,2].map(i=>{const r=2+i,S=new Spr(r*2+5,r*2+3);S.ell(r+2,r+1.5,r+1,r).fill(M('#e87868'),M('#f8c0a0'));
    S.px(r+1,r,'#fff0e0');if(i)S.px(r+3,r+2,'#c05050');return S.finish();});
  ITEM.roast=[0,1,2].map(i=>{const r=2+i,S=new Spr(r*2+5,r*2+3);S.ell(r+2,r+1.5,r+1,r).fill(M('#b86a38'),M('#e0a060'));S.px(r+1,r,'#ffe0a0');return S.finish();});
  ITEM.eggs=['jelly','yolk','shell'].map(k=>{const S=new Spr(20,11);
    if(k==='shell'){S.ell(10,9,8,2).fill(M('#8a6a3a'));S.ell(6,6,2.6,3.2).ell(11,5.5,2.6,3.2).ell(15,6.5,2.4,3).fill(M('#f4f0e0'));}
    else{const n=k==='yolk'?4:9;for(let i=0;i<n;i++){const x=k==='yolk'?4+i*4:3+(i%5)*3.2+(i>4?1.5:0),y=k==='yolk'?7-(i&1)*2:(i>4?5:8),r=k==='yolk'?2.2:1.6;
      S.ell(x,y,r,r).fill(M(k==='yolk'?'#d8f0c8':'#c8ecf4'));S.px(x,y,k==='yolk'?'#ffc830':'#5a8898');}}
    return S.finish();});
  // Huge clutches: a heap of tiny eggs (index 3)
  ITEM.eggs.push((()=>{const S=new Spr(20,11),rows=[[6,2.5,8.6],[5,4,6.6],[3,7,4.6]];
    for(const[n,x0,y]of rows)for(let i=0;i<n;i++){const x=x0+i*3;S.ell(x,y,1.1,1.1).fill(M('#d4f0f6'));S.px(x,y,'#5a8898');}return S.finish();})());
  ITEM.nest=(()=>{const S=new Spr(34,30);S.cols(2,31,x=>[2+((x*5)%4)+(x%5===0?3:0)+(abs(x-16)<7?4:0),29]).fill(M('#6a5238'));S.dots('#3e2f20',(x,y)=>x%3===0&&y>8);S.ell(16.5,21,8,8).rect(9,21,16,9).fill('#18100c');S.ell(13,27,2.4,2).ell(19,27.5,2.4,2).fill(M('#f4f0e0'));return S.finish();})();
  ITEM.arrow=(()=>{const S=new Spr(9,9);S.poly([1,3,5,3,5,1,8.5,4.5,5,8,5,6,1,6]).fill(M('#ffe070'));return S.finish();})();
}
