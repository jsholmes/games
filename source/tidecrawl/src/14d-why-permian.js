// "Why is this happening?" scenes for the Permian stages (see 14c-why-art.js for how WHY_ART works).
// a small early conifer, like Walchia: a straight trunk with tiers of drooping branches
WA.conifer=(x,base,h)=>{WA.R(x,base-h,2,h,'#6a4a30');for(let k=0;k<4;k++){const y=base-h+2+k*h/5,w=3+k*2;WA.R(x+1-w,y,w*2,2,'#2f5a34');WA.R(x+1-w,y+2,1,1,'#2f5a34');WA.R(x+w,y+2,1,1,'#2f5a34');}};
WHY_ART.redbeds=function(q,t,u,hy){const R=WA.R;
  if(q===0){// the year swings: a few rainy months fill the pond, then the long dry months empty it
    const p=(t%8)/8,wet=p<.35,lvl=wet?p/.35:1-(p-.35)/.65,top=hy*.62;
    WA.bands(wet?['#7a8a9a','#a0b0bc']:['#9cc4ec','#f2ead4'],0,top);R(0,top,W,hy-top,'#b0603c');R(0,hy-5,W,5,'#8a4430');
    const pw=W*.5,pd=hy*.26,ph=round(pd*(.15+.85*lvl));R(W*.25,top,pw,pd,'#c88a68');R(W*.25,top+pd-ph,pw,ph,'#5a8aa0');R(W*.25,top+pd-ph,pw,1,'rgba(255,255,255,.5)');
    if(wet){for(let k=0;k<3;k++)R(W*(.15+k*.3)-12,6+k%2*3,26,6,'#5a6a7a');WA.rain(0,W,12,top,t,26);WA.label('wet months',W/2,hy-9,'#e8f4ff',1);}
    else{WA.sun(W*.82,hy*.2);WA.label('dry months',W/2,hy-9,'#fff0c0',1);
      for(let k=0;k<4;k++){const r=(t*.5+k/4)%1;R(W*.3+hash2(k,2)*W*.4,top+pd-ph-2-r*hy*.3,1,2,'rgba(200,230,255,'+(1-r).toFixed(2)+')');}}
    WA.label('one year',W-4,hy*.5,'#fff6d0',2);}
  else if(q===1){// iron in the mud rusts red, just like a nail left out in the rain
    const g=min(1,u/4),top=hy*.5;WA.bands(['#9cc4ec','#f2ead4'],0,top);
    for(let k=0;k<4;k++)R(0,top+k*(hy-top)/4,W,(hy-top)/4+1,mixHex(['#8a8a7a','#7a7a6a','#6a6a5a','#5a5a4a'][k],['#c4643e','#9a4a30','#b06a4a','#6c3424'][k],g));
    const nx=W*.2,ny=top-hy*.36;R(nx-6,ny,13,3,mixHex('#b8c0c8','#a8582c',g));R(nx-1,ny+3,3,hy*.3,mixHex('#b8c0c8','#a8582c',g));
    if(g>.3)for(let k=0;k<5;k++)R(nx-1+hash2(k,4)*3,ny+6+hash2(k,9)*hy*.24,1,1,'#7a3418');
    WA.label('iron + air + water = rust',W*.62,top-hy*.3,'#603010',1);WA.label('red rock',W*.62,hy-10,'#fff0d0',1);}
  else if(q===2){// wet scale-tree forests shrink; seed plants that can wait out a dry spell spread
    const g=min(1,u/6),top=hy*.68;WA.bands(['#a8c4d0','#e8e4cc'],0,top);R(0,top,W,hy-top,mixHex('#4a5a30','#b0603c',g));
    for(let k=0;k<10;k++){const x=8+k*(W-16)/10;if(hash2(k,3)>g)WA.lyco(x,top+1,hy*.42);else if(k%2)WA.conifer(x,top+1,hy*.34);else R(x,top-2,3,2,'#6a5a3a');}
    // a seed waiting in dry ground, then sprouting
    const sx=W*.5,s=(t%5)/5;R(sx,hy-8,3,2,'#e8d090');if(s>.6){const h=round((s-.6)*20);R(sx+1,hy-8-h,1,h,'#5a9a3c');R(sx-1,hy-8-h,2,1,'#7aba4c');R(sx+2,hy-9-h,2,1,'#7aba4c');}
    WA.label('a seed can wait for rain',W/2,3,'#304020',1);}
  else{// at the last water the hunters wait; under the dry mud, lungfish sleep in burrows
    const top=hy*.45;WA.bands(['#9cc4ec','#f2ead4'],0,top);R(0,top,W,hy-top,'#b0603c');R(W*.06,top,W*.3,hy*.12,'#5a8aa0');
    WA.spr('diplo',W*.18,top+hy*.05,t);WA.spr('dimetro',W*.5,top-7,t*.5,true);
    // the burrows: a dark chamber with a curled-up lungfish, breathing slowly
    for(let k=0;k<2;k++){const bx=W*(.66+k*.2),by=top+hy*(.28+k*.08);R(bx-1,top,2,by-top,'#7a3424');ctx.fillStyle='#4a2018';ctx.beginPath();ctx.ellipse(bx,by,10,6,0,0,TAU);ctx.fill();
      const b=1+sin(t*1.2+k)*.6;ctx.fillStyle='#8a8a6a';ctx.beginPath();ctx.ellipse(bx,by,6+b*.5,3.2,0,0,TAU);ctx.fill();R(bx+3,by-1,1,1,'#202010');
      const z=(t*.6+k*.5)%1;WA.label('z',bx+6+z*4,by-8-z*8,'rgba(255,255,255,'+(1-z).toFixed(2)+')');}
    WA.label('the last water',W*.2,3,'#203040',1);WA.label('asleep in the mud',W*.76,hy-9,'#fff0d0',1);}};
