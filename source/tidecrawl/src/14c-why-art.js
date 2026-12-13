// Little animated scenes above each "why is this happening?" card (whyCard in 14-ui.js).
// WHY_ART[stage id](q,t,u,hy): q is the question at the top of the page being read (0 to 3), so the scene
// changes as the reader turns pages; t is time since the card opened (for looping motion); u is time since
// this page opened (for things that happen once, like the sea falling); hy is the height of the art.
const WA={
  R(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h));},
  bands(cols,y0,y1){const n=cols.length,h=(y1-y0)/n;cols.forEach((c,i)=>WA.R(0,y0+i*h,W,h+1,c));},
  // sky above y=top, sea below it, a sandy floor at the bottom
  sea(hy,top,deep){WA.bands(['#8ab8d8','#b8d8e8'],0,top);WA.bands(deep||['#3a9aba','#22789a','#185a7a'],top,hy);
    for(let x=0;x<W;x+=6)WA.R(x,top+((x/6)&1),3,1,'rgba(255,255,255,.45)');},
  floor(hy,h,c){WA.R(0,hy-h,W,h,c||'#9a8a68');},
  spr(id,x,y,t,flip){const f=sprOf(id)[0];blit(f[floor(t*4)%f.length],x,y,flip);},
  me(x,y,t,flip){if(!CARD.spr)CARD.spr=playerSprites(G.save.build);blit(CARD.spr.f[floor(t*5)&3],x,y,flip);},
  // a fish that swims back and forth between x0 and x1
  swim(id,x0,x1,y,t,sp,me){const L=x1-x0,p=(t*(sp||20))%(2*L),x=p<L?x0+p:x1-(p-L),flip=p>=L;me?WA.me(x,y,t,!flip):WA.spr(id,x,y,t,flip);return x;},
  tree(x,base,h,c){WA.R(x,base-h,2,h,'#5a3a24');WA.R(x-4,base-h-4,10,5,c||'#3c7a3c');WA.R(x-2,base-h-7,6,3,c||'#3c7a3c');
    WA.R(x-1,base,1,3,'#5a3a24');WA.R(x+2,base,1,3,'#5a3a24');},
  // a coal-forest tree: tall scaly trunk with a small tuft on top
  lyco(x,base,h){WA.R(x,base-h,3,h,'#4a5a30');for(let y=base-h+2;y<base;y+=3)WA.R(x+((y>>1)&1),y,1,1,'#2c3a1c');
    WA.R(x-3,base-h-3,9,3,'#2f6a2a');WA.R(x-1,base-h-6,5,3,'#3f8a34');},
  bubble(x,y){WA.R(x,y,1,1,'#e8f8ff');},
  label(s,x,y,col,al){txt(s,x,y,col||'#fff6b0',al||0,'#101010');},
  arrow(x,y,dx,col){const c=col||'#fff6b0';WA.R(dx>0?x:x-6,y,6,1,c);const hx=dx>0?x+5:x-6;WA.R(hx-(dx>0?1:-1),y-1,1,3,c);},
  rain(x0,x1,top,bot,t,n){for(let k=0;k<n;k++){const x=x0+hash2(k,3)*(x1-x0),y=top+((t*60+hash2(k,7)*99)%(bot-top));WA.R(x,y,1,2,'#cfe6ff');}},
  sun(x,y){WA.R(x-3,y-3,7,7,'#ffe070');WA.R(x-5,y,2,1,'#ffe070');WA.R(x+4,y,2,1,'#ffe070');WA.R(x,y-5,1,2,'#ffe070');WA.R(x,y+4,1,2,'#ffe070');},
  // forests on the land wash soil into the sea, and the soil feeds a bloom of algae at the surface
  runoff(hy,t,u){const top=hy*.35,sx=W*.62;WA.bands(['#7a8a9a','#a0b0bc'],0,top);WA.R(0,top,sx,hy-top,'#2a7a9a');WA.R(0,hy*.75,sx,hy*.25,'#1a4a6a');
    ctx.fillStyle='#7a5a3c';ctx.beginPath();ctx.moveTo(sx-10,hy);ctx.lineTo(sx-10,top+4);ctx.lineTo(W,hy*.12);ctx.lineTo(W,hy);ctx.fill();
    for(let k=0;k<5;k++){const x=sx+4+k*(W-sx-8)/5;WA.tree(x,top+4-k*((top+4-hy*.12)/5)*.9,10+(k%2)*4,'#2f7a34');}
    WA.rain(sx-10,W,0,top,t,14);
    for(let k=0;k<6;k++){const p=(t*.5+k/6)%1;WA.R(W-8-p*(W-sx),hy*.2+p*(top-hy*.2)+3,2,1,'#c89a5c');}
    const n=min(40,floor(u*8));for(let k=0;k<n;k++)WA.R(hash2(k,11)*(sx-12),top+1+hash2(k,13)*5,2,1,k%3?'#6ad04a':'#3aa040');
    WA.label('soil',sx-14,top-9,'#e8c890',2);if(u>1.5)WA.label('algae',4,top+8,'#90f070');},
};
const WHY_ART={
 ordovician(q,t,u,hy){const R=WA.R;
  if(q===0){WA.bands(['#0c1830','#1a2c50'],0,hy);R(W/2-1,0,2,hy,'rgba(255,255,255,.15)');WA.label('SOUTH POLE',W/2,3,'#c8e0ff',1);
    const x=min(W/2-30,10+u*14);R(x,hy*.45,60,hy*.4,'#8a7a5a');const cap=min(16,u*3);R(x+30-cap,hy*.45-3,cap*2,4,'#f0f8ff');
    for(let k=0;k<12;k++)R(x+hash2(k,1)*60,(t*14+hash2(k,2)*hy)%(hy*.45),1,1,'#ffffff');WA.label('big continent',x+30,hy*.85+2,'#e8d8a8',1);}
  else if(q===1){const lv=hy*.35+min(hy*.25,u*4);WA.bands(['#8ab8d8','#c8e0ec'],0,hy);R(W*.35,lv,W*.65,hy-lv,'#2a8aaa');
    ctx.fillStyle='#9a8a68';ctx.beginPath();ctx.moveTo(W*.35,hy);ctx.lineTo(W*.55,hy*.55);ctx.lineTo(W,hy*.62);ctx.lineTo(W,hy);ctx.fill();
    R(0,hy*.45,W*.38,hy*.55,'#8a7a5a');const ice=min(hy*.3,6+u*3);R(0,hy*.45-ice,W*.32,ice,'#f0f8ff');WA.label('ice',W*.16,hy*.45-ice-9,'#ffffff',1);
    for(let k=0;k<6;k++){const p=(t*.35+k/6)%1;R(W*.75-p*W*.55,lv-2-sin(p*PI)*hy*.35,1,1,p>.75?'#ffffff':'#bfe8ff');}
    WA.arrow(W*.7,lv-4,-1);WA.label('sea falls',W*.92,lv+4,'#fff6b0',2);}
  else if(q===2){WA.sea(hy,hy*.15);WA.floor(hy,6);R(W/2,hy*.15,W/2,hy*.85-6,'rgba(220,240,255,.35)');
    WA.swim('conodont',8,W/2-12,hy*.4,t,22);WA.swim('isotelus',12,W/2-16,hy-10,t*.8,10);WA.swim('sacabam',20,W/2-10,hy*.65,t,16);
    WA.swim('conodont',W/2+20,W-10,hy*.6,t,5);for(let k=0;k<10;k++)R(W/2+hash2(k,4)*W/2,hy*.15+(t*6+hash2(k,5)*hy)%(hy*.8),1,1,'#ffffff');
    WA.label('warm',W/4,4,'#ffe070',1);WA.label('cold',W*.75,4,'#c8e8ff',1);}
  else{WA.bands(['#f0c080','#f8dca8'],0,hy*.5);WA.sun(W*.85,hy*.2);R(0,hy*.5,W,hy*.5,'#c8a070');
    for(let k=0;k<6;k++){const y=hy*.58+k*hy*.07,x0=W*.1+hash2(k,6)*W*.1,len=min(W*.7,u*60-k*10);if(len>0)R(x0,y,len,1,'#7a5a3a');}
    WA.label('glacier scratches in the Sahara',W/2,hy-9,'#fff6d0',1);}},
 devreef(q,t,u,hy){const R=WA.R;
  if(q===0)WA.runoff(hy,t,u);
  else if(q===1){const top=hy*.15,dk=min(1,u/6);WA.sea(hy,top);WA.floor(hy,5,'#5a5040');R(0,hy*.55,W,hy*.45-5,'rgba(10,20,20,'+(dk*.75).toFixed(2)+')');
    for(let k=0;k<26;k++){const p=(t*.12+hash2(k,9))%1;R(hash2(k,8)*W,top+2+p*(hy-top-8),2,1,p<.3?'#6ad04a':'#4a6a3a');}
    const nb=floor(14*(1-dk));for(let k=0;k<nb;k++)WA.bubble(hash2(k,21)*W,hy*.6+hash2(k,22)*hy*.3);
    WA.label('dead algae sink and rot',4,top+3);WA.label('oxygen used up',W-4,hy-14,'#ffb0a0',2);}
  else if(q===2){WA.sea(hy,hy*.12);ctx.fillStyle='#8a7a5a';ctx.beginPath();ctx.moveTo(0,hy*.55);ctx.lineTo(W*.3,hy*.55);ctx.lineTo(W*.38,hy);ctx.lineTo(W*.62,hy);ctx.lineTo(W*.7,hy*.55);ctx.lineTo(W,hy*.55);ctx.lineTo(W,hy);ctx.lineTo(0,hy);ctx.fill();
    R(W*.36,hy*.62,W*.28,hy*.38,'#141c20');for(let k=0;k<14;k++){const p=(t*.3+hash2(k,1))%1;WA.bubble(hash2(k,2)*W,hy*.12+2+p*hy*.25);}
    const x=WA.swim('cheiro',W*.15,W*.42,hy*.66,t,18);WA.label('air mixes in',4,hy*.12+3);WA.label('hollow',W/2,hy-9,'#a0a8b0',1);}
  else{const L=['#c8a878','#b89868','#1a1614','#c0a070','#a88858'];L.forEach((c,i)=>R(0,i*hy/5,W,hy/5+1,c));
    for(let k=0;k<10;k++){const x=hash2(k,3)*W,i=[0,1,3,4][k%4],y=i*hy/5+2;R(x,y,1,4,'#6a5038');R(x+1,y+3,2,1,'#6a5038');}
    if(!CARD.fos)CARD.fos=fossilOf(sprOf('cocco')[0][0]);const F=CARD.fos,s=min(1,u/2);ctx.globalAlpha=s;ctx.drawImage(F.bone,round(W/2-F.w/2),round(hy*.5-F.h/2));ctx.globalAlpha=1;
    WA.label('burrows',6,hy*.2,'#fff6d0');WA.label('black layer: no burrows',W-4,hy*.8,'#fff6d0',2);}},
 estuary(q,t,u,hy){const R=WA.R;
  if(q===0){WA.sea(hy,hy*.2,['#2a6a9a','#1a4a7a','#123a64']);R(W*.6,hy*.2,W*.4,hy*.8,'#5a9a8a');WA.floor(hy,5);R(W*.6,hy*.55,W*.4,hy*.45,'#8a7a5a');
    WA.swim('dunk',16,W*.45,hy*.6,t,14);WA.swim('',W*.66,W-12,hy*.42,t,12,1);for(let k=0;k<5;k++){const p=(t*.3+k/5)%1;R(W-p*W*.38,hy*.25+k*2,2,1,'#6a9a3a');}
    WA.label('big hunters',W*.25,hy*.2+3,'#ffb0a0',1);WA.label('shallow river',W*.8,hy*.2+3,'#d0ffe0',1);}
  else if(q===1){const m=min(1,u/5);WA.bands(['#f8d898','#fbecc8'],0,hy*.3);WA.sun(W*.8,hy*.14);R(0,hy*.3,W,hy*.6,mixHex('#5aaa9a','#6a6a3a',m));WA.floor(hy,6,'#6a5a40');
    for(let k=0;k<8;k++){const p=(t*.15+hash2(k,4))%1;R(hash2(k,5)*W,hy*.3+p*hy*.55,2,1,'#8a5a2a');}
    const nb=floor(10*(1-m));for(let k=0;k<nb;k++)WA.bubble(hash2(k,6)*W,hy*.4+hash2(k,7)*hy*.4);WA.label('warm, still water',4,hy*.3+3);}
  else if(q===2){WA.sea(hy,hy*.3,['#4a8a7a','#3a6a5a','#2a4a40']);WA.floor(hy,5,'#5a4a38');const p=(t*.4)%1,y=hy*.3+6+abs(p-.5)*2*hy*.4;WA.spr('dipterus',W/2,y,t);
    if(p>.42&&p<.58){WA.bubble(W/2+4,hy*.3-2);WA.bubble(W/2+6,hy*.3-4);WA.label('gulp!',W/2+10,hy*.3-12);}WA.label('lungs: breathe air',4,hy-12,'#fff6b0');}
  else{WA.bands(['#f0c890','#f8e8c0'],0,hy*.5);R(0,hy*.5,W,hy*.5,'#8a6a4a');R(6,hy*.6,W*.28,hy*.3,'#4a8a7a');R(W*.68,hy*.6,W*.28,hy*.3,'#4a8a7a');
    const p=(t*.12)%1,x=W*.2+p*W*.6;WA.spr('tiktaalik',x,hy*.57,t);WA.label('Tiktaalik: neck and wrists',W/2,3,'#402800',1);}},
 freeze(q,t,u,hy){const R=WA.R;
  if(q===0){const lv=hy*.2+min(hy*.35,u*5),g=min(1,u/6);WA.bands(['#a8c8e0','#d0e4f0'],0,hy);R(0,lv,W,hy-lv,'#3a8aaa');WA.floor(hy,8);
    for(let k=0;k<8;k++){const x=10+k*(W-20)/8,h=6+(k*5)%7;R(x,hy-8-h,4,h,mixHex('#e88a8a','#a0a0a0',lv>hy-8-h?0:g));R(x-2,hy-8-h,8,2,mixHex('#f0a060','#b0b0b0',lv>hy-8-h?0:g));}
    WA.label('the shallow seas drain away',W/2,3,'#203040',1);}
  else if(q===1){WA.sea(hy,hy*.12,['#6aaac8','#4a8aaa','#3a6a8a']);WA.floor(hy,5);
    for(let k=0;k<3;k++){const p=(t*.2+k/3)%1;R(hash2(k,floor(t*.2+k/3))*W,hy*.15+p*hy*.7,2,2,'#ffe070');}
    WA.swim('camero',20,W*.45,hy*.55,t,6);WA.swim('conodont',W*.55,W-10,hy*.45,t,26);WA.label('big eater: hungry',W*.25,hy-12,'#ffb0a0',1);WA.label('small eater: fine',W*.75,hy-12,'#b0ffb0',1);}
  else if(q===2){WA.sea(hy,hy*.1);WA.floor(hy,10);const n=16,gone=min(13,floor(u*2.2));
    for(let k=0;k<n;k++){const x=W/2-40+(k%8)*10,y=hy-16-floor(k/8)*7;const keep=k%5===1||k===8||k===14;if(keep||k>=gone){if(keep&&u>7)WA.spr('conodont',x+((t*20+k*9)%30),y-6,t);else R(x,y,4,4,'#f8e8b0');}}
    if(u<7)WA.swim('eurypt',W/2-50,W/2+50,hy-30,t,30);WA.label('lots of eggs: a few make it',W/2,3,'#fff6d0',1);}
  else{WA.bands(['#1a2c50','#2a3c60'],0,hy);const a=u>1,b=u>3;R(W*.1,hy*.5,W*.8,2,'#8090b0');
    R(W*.3-6,hy*.5-6,13,13,a?'#c8e8ff':'#404a60');WA.label('1 cold',W*.3,hy*.5+10,a?'#c8e8ff':'#707890',1);
    R(W*.7-6,hy*.5-6,13,13,b?'#5aaae8':'#404a60');WA.label('2 melt',W*.7,hy*.5+10,b?'#a8d8ff':'#707890',1);WA.label('two waves',W/2,4,'#fff6d0',1);}},
 dying(q,t,u,hy){const R=WA.R;
  if(q===0){WA.sea(hy,hy*.15,['#4c8a8a','#2c5a66','#1a2c40']);WA.floor(hy,4,'#4a4840');for(let k=0;k<4;k++){const lv=hy*(.75-k*.08)-max(0,sin(t*1.2-k*1.4))*hy*.2;R(k*W/4,lv,W/4,hy-lv-4,'rgba(8,14,18,.8)');}
    WA.label('again and again',W/2,3,'#fff6d0',1);}
  else if(q===1)WA.runoff(hy,t,u);
  else if(q===2){WA.sea(hy,hy*.15,['#4c8a8a','#2c5a66','#1a2c40']);R(0,hy*.45,W,hy*.55,'#0c1418');R(W*.35,hy*.4,W*.3,hy*.6,'#7a6e5a');
    for(let k=0;k<10;k++){const p=(t*.3+hash2(k,1))%1;WA.bubble(hash2(k,2)*W,hy*.15+2+p*hy*.25);}WA.me(W/2,hy*.4-5,t);WA.label('waves keep the top alive',4,hy*.15+3);}
  else{WA.sea(hy,hy*.12,['#4c8a8a','#2c5a66','#1a2c40']);const a=max(0,1-u/7),b=max(0,1-u/20);WA.spr('dunk',W*.28,hy*.5,t*.5);WA.spr('cheiro',W*.72,hy*.5,t);
    R(W*.28-20,hy-10,40,4,'#301010');R(W*.28-20,hy-10,40*a,4,'#ff7050');R(W*.72-20,hy-10,40,4,'#301010');R(W*.72-20,hy-10,40*b,4,'#70e070');
    WA.label('big',W*.28,hy*.12+3,'#fff6d0',1);WA.label('small',W*.72,hy*.12+3,'#fff6d0',1);}},
 flats(q,t,u,hy){const R=WA.R;
  if(q===0){WA.bands(['#1a2a4a','#3a4a6a'],0,hy);const ph=t*.5,mx=W/2+sin(ph)*W*.4;R(mx-3,hy*.12,7,7,'#f0f0d8');R(mx-2,hy*.12+1,2,2,'#c8c8b0');
    const lv=hy*.62+cos(ph*2)*hy*.14;ctx.fillStyle='#9a7a4a';ctx.beginPath();ctx.moveTo(0,hy);ctx.lineTo(W*.25,hy*.88);ctx.lineTo(W,hy*.32);ctx.lineTo(W,hy);ctx.fill();R(0,lv,W,hy-lv,'rgba(40,120,170,.7)');for(let x=0;x<W;x+=6)R(x,lv,3,1,'rgba(255,255,255,.5)');
    WA.label('Moon',mx,hy*.12+9,'#f0f0d8',1);WA.label(sin(ph*2)>0?'tide comes in':'tide goes out',4,hy-9,'#fff6d0');}
  else if(q===1){WA.bands(['#f8d898','#fbecc8'],0,hy*.6);WA.sun(W*.8,hy*.18);R(0,hy*.6,W,hy*.4,'#8a7050');WA.me(W/2,hy*.6-5,t);
    for(let k=0;k<8;k++){const p=(t*.6+k/8)%1;R(W/2-8+hash2(k,3)*16,hy*.6-8-p*hy*.4,1,1,'#8ad0ff');}WA.label('water leaves your skin',4,3,'#603010');}
  else if(q===2){WA.bands(['#c8d8b0','#e0ecc8'],0,hy*.55);R(0,hy*.55,W,hy*.45,'#7a6040');WA.swim('springtail',10,W*.4,hy*.55-3,t,14);WA.swim('milli',W*.3,W*.7,hy*.55-2,t,6);WA.swim('trigo',W*.5,W-10,hy*.55-3,t,10);
    WA.me(W*.1+min(W*.2,u*6),hy*.55-5,t);WA.label('food, and no hunters',W/2,3,'#304020',1);}
  else{const lv=hy*.45+min(hy*.35,u*5);WA.bands(['#f0c890','#f8e8c0'],0,hy*.45);R(0,hy*.45,W,hy*.55,'#8a7050');R(0,lv,W,hy-lv,'#3a8aaa');R(W*.35,hy*.62,W*.3,hy*.2,'#3a8aaa');
    for(let k=0;k<7;k++)R(W*.4+k*7,hy*.72+(k&1)*3,3,3,'#f8e8b0');WA.label('a pool for your eggs',W/2,3,'#603010',1);}},
 coal(q,t,u,hy){const R=WA.R;
  if(q===0){WA.bands(['#9ab8a0','#c0d8c0'],0,hy*.7);R(0,hy*.7,W,hy*.3,'#3a4a30');for(let k=0;k<6;k++)WA.lyco(10+k*W/6,hy*.72,hy*.45+(k%3)*4);
    for(let k=0;k<12;k++){const p=(t*.25+hash2(k,1))%1;WA.label('o',8+hash2(k,2)*W,hy*.35-p*hy*.3,'#e8fff0');}
    const f=min(1,u/3);ctx.save();ctx.translate(W*.85,hy*.72);ctx.rotate(f*1.4);WA.R(-1,-hy*.4,3,hy*.4,'#4a5a30');ctx.restore();if(u>3)R(W*.85,hy*.72+min(6,(u-3)*3),hy*.3,2,'#2a2a1a');
    WA.label('plants make oxygen',4,3,'#203020');WA.label('dead trees do not rot',W-4,hy-9,'#e8f0d0',2);}
  else if(q===1){WA.bands(['#4a3a4a','#7a5a5a'],0,hy*.7);R(0,hy*.7,W,hy*.3,'#3a3020');const fx=min(W,u*25);
    for(let k=0;k<7;k++){const x=6+k*W/7;WA.lyco(x,hy*.72,hy*.4);if(x<fx){const h=6+hash2(k,floor(t*8))*8;R(x-3,hy*.72-h,9,h,'#f08a20');R(x-1,hy*.72-h*.6,5,h*.6,'#ffe070');}}
    if(u<.4&&((G.tick>>1)&1))R(0,0,W,hy,'rgba(255,255,240,.6)');WA.label('lightning!',W-4,3,'#fff6b0',2);}
  else if(q===2){const sq=min(1,u/5),L=['#3a6a2a','#6a5030','#4a3a28','#2a2018'];const h0=hy/4;R(0,0,W,hy,'#5a4a3a');
    for(let i=0;i<4;i++){const h=i===3?h0*(1+sq*1.2):h0*(1-sq*.4);const y=i===3?hy-h:i*h0*(1-sq*.4);R(0,y,W,i===3?h:h+1,L[i]);}
    for(let k=0;k<4;k++){WA.arrow(10+k*W/4,8+((t*10)%6),1);}WA.label(sq>.8?'coal':'buried trees',W/2,hy-10,'#e8e0d0',1);}
  else{R(0,0,W,hy,'#1a1814');for(let k=0;k<30;k++){const x=hash2(k,1)*W,y=hash2(k,2)*hy,on=((t*3+k)&3)===0;R(x,y,2,1,on?'#c8c8c8':'#6a6a6a');}WA.label('charcoal in coal',W/2,hy/2-3,'#fff6d0',1);}},
 deep(q,t,u,hy){const R=WA.R;
  if(q===0){WA.bands(['#7a9a8a','#a8c0a8'],0,hy);for(let k=0;k<5;k++)WA.lyco(6+k*W/5,hy,hy*.6);const x=(t*25)%(W+40)-20;WA.spr('mega',x,hy*.35,t*2);
    R(W*.3,hy-10,W*.4,3,'#a0402a');R(W*.3+4,hy-7,3,3,'#202020');R(W*.7-7,hy-7,3,3,'#202020');WA.label('wings: a skateboard wide',W/2,hy-20,'#fff6d0',1);}
  else if(q===1){WA.bands(['#8ab0c8','#c0d8e0'],0,hy);for(let k=0;k<6;k++)WA.lyco(4+k*W/6,hy,hy*.45);for(let k=0;k<3;k++){const x=(t*(18+k*7)+k*90)%(W+30)-15;WA.spr('mega',x,hy*(.2+k*.15),t*2+k);}
    WA.label('only insects fly',W/2,3,'#203040',1);}
  else if(q===2){WA.bands(['#4a5a40','#6a7a50'],0,hy*.55);R(0,hy*.55,W,hy*.45,'#4a3a28');R(W*.3,hy*.6,W*.4,hy*.4,'#0a0c10');
    const p=u%6;if(p>2&&p<3.2)WA.spr('eryops',W/2,hy*.6,t);else{R(W/2-4,hy*.6+1,2,1,'#f0e070');R(W/2+2,hy*.6+1,2,1,'#f0e070');}WA.swim('roach',W*.05,W*.3,hy*.55-2,t,8);WA.label('something waits',W/2,3,'#e0e8c0',1);}
  else{WA.bands(['#6a8a6a','#8aa88a'],0,hy*.7);R(0,hy*.7,W,hy*.3,'#4a3a28');WA.me(W*.25,hy*.7-5,t);WA.spr('crassi',W*.78,hy*.7-4,t*.5,true);
    for(let k=0;k<3;k++){const r=((t*14+k*12)%36);ctx.strokeStyle='rgba(255,246,176,'+(1-r/36).toFixed(2)+')';ctx.beginPath();ctx.arc(W*.78,hy*.7,r,PI,PI*1.5);ctx.stroke();}
    WA.label('feel it coming',W*.25,3,'#203020',1);}},
 uplands(q,t,u,hy){const R=WA.R;
  if(q===0){const g=min(1,u/6);WA.bands(['#e8c890','#f0dcb0'],0,hy*.7);R(0,hy*.7,W,hy*.3,mixHex('#3a6a2a','#a88a5a',g));
    for(let k=0;k<12;k++){const x=6+k*(W-12)/12,keep=k===3||k===4||k===9;if(keep||hash2(k,5)>g)WA.lyco(x,hy*.72,hy*.4);else{R(x-2,hy*.72-3,6,3,'#8a7a4a');}}WA.label('the forest breaks up',W/2,3,'#603010',1);}
  else if(q===1){WA.bands(['#f8d898','#fbecc8'],0,hy*.65);WA.sun(W/2,hy*.18);R(0,hy*.65,W,hy*.35,'#b89a6a');WA.spr('acantho',W*.25,hy*.65-4,t);WA.spr('hylo',W*.75,hy*.65-3,t);
    for(let k=0;k<6;k++){const p=(t*.6+k/6)%1;R(W*.25-6+hash2(k,3)*12,hy*.65-8-p*hy*.35,1,1,'#8ad0ff');}WA.label('dries out',W*.25,hy-9,'#ffb0a0',1);WA.label('waterproof',W*.75,hy-9,'#b0ffb0',1);}
  else if(q===2){R(0,0,W,hy,'#2a2030');const cx=W/2,cy=hy/2,rx=min(W*.3,hy*.8),ry=hy*.4;ctx.fillStyle='#f0e8d0';ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,TAU);ctx.fill();
    ctx.fillStyle='#8ac8e8';ctx.beginPath();ctx.ellipse(cx,cy,rx-3,ry-3,0,0,TAU);ctx.fill();ctx.fillStyle='#f0c040';ctx.beginPath();ctx.arc(cx+rx*.35,cy+2,ry*.45,0,TAU);ctx.fill();
    const b=1+sin(t*2)*.5;ctx.fillStyle='#e8a0a0';ctx.beginPath();ctx.arc(cx-rx*.25,cy,ry*.38+b,0,TAU);ctx.fill();
    WA.label('baby',cx-rx*.25,cy-ry-1>0?3:3,'#fff6d0',1);WA.label('food',cx+rx*.35,hy-9,'#f0c040',1);WA.label('water',W-4,3,'#8ac8e8',2);WA.label('shell',4,3,'#f0e8d0');}
  else{WA.bands(['#e8b880','#f0d4a8'],0,hy*.65);R(0,hy*.65,W,hy*.35,'#a88a5a');for(let k=0;k<5;k++){const x=(t*10+k*W/5)%(W+20)-10;WA.spr('hylo',x,hy*.65-3,t+k);}
    WA.label('shelled eggs spread over the land',W/2,3,'#603010',1);}},
};
