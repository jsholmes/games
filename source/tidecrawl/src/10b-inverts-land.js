// Invertebrate drawers (land) and land scenery.
DRAW.springtail=(o,f)=>{const S=new Spr(9,7);S.ell(4,3.5,2.4,1.6).fill(M('#8c96b8'));S.px(6,3,'#8c96b8');S.px(7,2,'#d0d8f0');S.px(2+(f&1),5,'#4a506a');S.px(5,5,'#4a506a');S.px(6,3,'#141018');return S.finish();};
DRAW.milli=(o,f)=>{const L=o.len,Hh=o.ht,col=o.col,big=o.big,seg=big?9:3,lg=big?4:2,S=new Spr(L+8,Hh+6),by=2+Hh-lg,lc=mixHex(col,'#e0b070',.4);
  for(let x=3;x<L;x+=big?3:2){const k=(floor(x/(big?3:2))+f)&1;S.line(x,by,x+(k?1:-1),by+lg-(k?0:1));}S.fill(lc);
  S.cols(2,L+1,x=>{const e=min(x-2,L+1-x);return[2+(e<2?2-e:0)+(big&&(x-2)%seg===0?1:0),by];}).fill(M(col));
  S.dots(mixHex(col,'#100808',.55),(x,y)=>(x-2)%seg===seg-1);
  if(big)S.dots(mixHex(col,'#e8c080',.5),(x,y)=>y===by||((x-2)%seg===2&&y<5));
  S.line(L+1,3,L+4,1+(f&1)).line(L+1,4,L+5,3+(f&1)).fill(lc);S.px(L,3,'#141018');return S.finish();};
DRAW.trigo=(o,f)=>{const S=new Spr(15,10),c='#6a4a5a';
  for(let i=0;i<4;i++){const x=7+i*1.3,k=(i+f)&1;S.line(x,5,x+(i-1.5)*1.6,8+(k?0:1));}S.fill(M('#3a2a34'));
  S.ell(5,4.5,3.4,2.9).fill(M(c));S.dots('#3a2634',(x,y)=>x%2===0&&y<5);S.ell(9.5,5,2.2,1.8).fill(M(mixHex(c,'#c0a080',.3)));S.px(11,4,'#141018');
  S.line(11,6,13,7).fill('#3a2a34');return S.finish();};
DRAW.scorp=(o,f,p)=>{const L=o.len,Hh=o.ht,col=o.col,S=new Spr(round(L*1.2)+8,Hh+7),gy=Hh+5,bt=max(2,round(Hh*.26)),by=gy-1-bt/2-max(1,round(Hh*.14)),
    dk=mixHex(col,'#140c10',.5),th=L>40?3:L>24?2:1,lt=mixHex(col,'#f0d8a0',.4);
  for(let i=0;i<4;i++){const x=L*.36+i*L*.1,k=((i+f)&1)?1:-1;S.line(x,by,x+k*th,by+bt/2+1,th>2?2:1).line(x+k*th,by+bt/2+1,x+k*th*1.6,gy-1,th>2?2:1);}S.fill(M(dk));
  const A=p?[[.28,0],[.14,.3],[.16,.7],[.36,.92],[.58,.8],[.74,.5]]:[[.28,0],[.12,.15],[.06,.5],[.14,.82],[.32,.9],[.42,.72]];
  for(let i=0;i+1<A.length;i++)S.line(L*A[i][0],by-Hh*A[i][1],L*A[i+1][0],by-Hh*A[i+1][1],th);S.fill(M(col));
  const tp=A[A.length-1];S.line(L*tp[0],by-Hh*tp[1],L*tp[0]+th+1,by-Hh*tp[1]+th+1,th>1?2:1).fill('#f4e4b4');
  S.cols(L*.26,L*.74,x=>[by-bt/2,by+bt/2]).fill(M(col),M(lt));S.dots(dk,(x,y)=>x%max(2,round(L/11))===0);
  S.ell(L*.78,by,L*.07+1,bt/2+.6).fill(M(col));S.px(L*.8,by-bt/2+.5,'#141018');
  const ax=L*.84,op=((f&1)||p)?1:0,cy2=by-bt*.2;S.line(ax,by,ax+L*.12,cy2,th).fill(M(col));S.ell(ax+L*.17,cy2,L*.06+1,bt*.5+.8).fill(M(col));
  S.line(ax+L*.2,cy2-1-op,ax+L*.31,cy2-1-op,th>1?2:1).line(ax+L*.2,cy2+1+op,ax+L*.3,cy2+1+op,1).fill(M(lt));
  return S.finish();};
DRAW.roach=(o,f)=>{const S=new Spr(17,8);S.line(11,3,15,1+(f&1)).line(11,4,16,3-(f&1)).fill('#6a4a2a');
  for(let i=0;i<3;i++){const x=4+i*3;S.line(x,4,x+(((i+f)&1)?1:-1),6);}S.fill('#3a2414');
  S.ell(7,3.5,5,2.2).fill(M('#7a4a24'));S.dots('#c08a48',(x,y)=>y===2&&x>3&&x<10);S.ell(11.5,3.5,1.6,1.5).fill(M('#4a2c18'));return S.finish();};
DRAW.mega=(o,f)=>{const S=new Spr(48,20),up=!(f&1),cy=10;
  const wing=(bx,tx,ty)=>S.poly([bx-2,cy,bx+2,cy,tx+3,ty,tx-4,ty+(up?1:-1)]);
  wing(31,22,up?1:18);wing(35,38,up?2:17);S.fill(M('#dff4fa'));S.dots('#a8c8d8',(x,y)=>(x+y)%3===0);
  S.line(4,cy,30,cy,1).fill(M('#3c6c4c'));S.dots('#e8d060',(x,y)=>x%5===0);S.line(29,cy,37,cy,3).fill(M('#3c6c4c'));
  S.ell(40,cy,2.6,2.4).fill(M('#4a8a5a'));S.px(41,cy-1,'#141018');S.px(41,cy,'#141018');S.px(33,cy+2,'#1c2c20');S.px(35,cy+3,'#1c2c20');return S.finish();};
Object.assign(DECO,{
 archaeo:r=>{const h=r.i(38,58),S=new Spr(41,h+2),tx=20;S.rect(tx-1,8,3,h-6).fill(M('#6a4c34'));
  for(let i=0;i<7;i++){const y=4+i*4,sd=i&1?1:-1,ln=r.i(10,17)-i;S.line(tx,y+4,tx+sd*ln,y+6+r.i(0,3),1);S.line(tx,y+3,tx+sd*ln*.7,y-1,1);}S.fill(M('#3f8a4c'));
  S.dots('#7ac86a',(x,y)=>(x+y)%3===0);return S.finish();},
 lepido:r=>{const h=r.i(72,104),S=new Spr(45,h+2),tx=22;S.rect(tx-2,16,5,h-14).fill(M('#5a6a4a'));S.dots('#38452e',(x,y)=>(x+y)%4===0||(x-y+400)%4===0);
  for(const sd of[-1,1]){S.line(tx,18,tx+sd*8,8,3).line(tx+sd*8,8,tx+sd*13,3,2);}S.fill(M('#5a6a4a'));
  for(const bx of[tx-13,tx-7,tx+7,tx+13])for(let k=-2;k<=2;k++)S.line(bx,bx===tx-7||bx===tx+7?9:4,bx+k*3,(bx===tx-7||bx===tx+7?9:4)+r.i(5,10),1);S.fill(M('#3c8048'));return S.finish();},
 calam:r=>{const h=r.i(26,48),S=new Spr(17,h+2);S.rect(8,2,2,h).fill(M('#6a9a4a'));S.dots('#3a5a2a',(x,y)=>y%6===0);
  for(let y=4;y<h-4;y+=6)for(const sd of[-1,1]){S.line(8.5,y,8.5+sd*6,y-3).line(8.5,y,8.5+sd*4,y-4);}S.fill('#58a04a');return S.finish();},
 treefern:r=>{const h=r.i(22,36),S=new Spr(33,h+2),tx=16;S.rect(tx-1,8,3,h-6).fill(M('#5a4630'));S.dots('#3a2c1e',(x,y)=>y%3===0);
  for(let i=0;i<6;i++){const a=-PI*.92+i*PI*.168,ex=tx+cos(a)*14,ey=8+sin(a)*5;S.line(tx,8,(tx+ex)/2,ey-3).line((tx+ex)/2,ey-3,ex,ey+4);}S.fill(M('#48984a'));S.dots('#88d070',(x,y)=>(x+y)%3===0);return S.finish();},
 fernS:r=>{const S=new Spr(15,10),c=r.pick(['#4a9a4a','#5aaa5a','#3a8a52']);for(let i=0;i<5;i++){const a=-PI*.9+i*PI*.2;S.line(7,9,7+cos(a)*6,9+sin(a)*r.i(5,8));}S.fill(c);return S.finish(true);},
 stump:r=>{const w=r.i(12,17),h=r.i(9,14),S=new Spr(w+2,h+2);S.cols(1,w,x=>[1+((x*7)%3)+(x%4===0?2:0),h+1]).fill(M('#6a5238'));S.dots('#3e2f20',(x,y)=>x%3===0&&y>4);
  S.ell(w/2+1,h-2,w*.22,3).fill('#1c1410');return S.finish();},
 bushD:r=>{const S=new Spr(17,11);for(let i=0;i<7;i++){const a=-PI*.95+i*PI*.15;S.line(8,10,8+cos(a)*r.i(4,8),10+sin(a)*r.i(5,9));}S.fill(r.pick(['#a8884a','#8a7a4a','#b89858']));return S.finish(true);},
 crack:r=>{const S=new Spr(13,4);S.line(1,2,5,1).line(5,1,8,3).line(8,3,12,2).fill('#5a4030');return S.finish(true);},
 // Late Devonian Rhacophyton thickets; early conifers (Walchia) and Cordaites for the drying Late Carboniferous
 rhaco:r=>{const S=new Spr(17,14),c=r.pick(['#5a8a3a','#6a9a40']);for(let i=0;i<6;i++){const a=-PI*.9+i*PI*.16;S.line(8,13,8+cos(a)*r.i(5,8),13+sin(a)*r.i(8,12));}S.fill(c);S.dots('#a8c860',(x,y)=>(x*y)%5===0);return S.finish(true);},
 walchia:r=>{const h=r.i(30,52),S=new Spr(25,h+2),tx=12;S.rect(tx-1,6,2,h-4).fill(M('#6a4a30'));
  for(let y=4;y<h-6;y+=4){const ln=2+(y/h)*9;S.line(tx-ln,y+3,tx,y).line(tx,y,tx+ln,y+3);}S.fill(M('#3e6a3a'));return S.finish();},
 cordai:r=>{const h=r.i(44,70),S=new Spr(29,h+2),tx=14;S.rect(tx-1,10,3,h-8).fill(M('#7a5a3a'));
  for(let i=0;i<9;i++){const a=-PI*.95+i*PI*.11;S.line(tx,10,tx+cos(a)*13,10+sin(a)*8+4,2);}S.fill(M('#5a7a3a'));return S.finish();},
 // Early Permian seed ferns (like Callipteris): low arching fronds on red mud
 seedfern:r=>{const h=r.i(10,16),S=new Spr(23,h+2),c=r.pick(['#4a7a34','#5a8a3a','#6a8a3c']);
  for(let i=0;i<5;i++){const a=-PI*.5+(i-2)*.42;S.line(11,h+1,11+cos(a)*h*.75,h+1-sin(-a)*h);}S.fill(M(c));S.dots('#a8c868',(x,y)=>(x*3+y)%5===0);return S.finish(true);}
});
