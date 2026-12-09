const fs=require('fs'),path=require('path');
module.exports=async(page,{name})=>{
  const url=await page.evaluate(()=>{const g=window.__game;const c=document.createElement('canvas');c.width=640;c.height=560;const x=c.getContext('2d');
    x.fillStyle='#2f8fa8';x.fillRect(0,0,640,300);x.fillStyle='#9ab890';x.fillRect(0,300,640,260);
    let px=4,py=4,rowH=0;const put=(s)=>{if(px+s.w>636){px=4;py+=rowH+3;rowH=0;}x.drawImage(s.c,px,py);px+=s.w+4;rowH=Math.max(rowH,s.h);};
    // player grades plain, then decorated
    const builds=[{g:0,t:{}},{g:0,t:{tailfold:1,eyes:1}},{g:1,t:{tailfold:1,eyes:1}},{g:1,t:{tailfold:1,eyes:1,rasp:1,shield:1,dorsal:1,forktail:1,gills:1}},{g:1,t:{tailfold:1,eyes:1,plates:1,paddletail:1,sizeM:1,camo:1}},
      {g:2,t:{tailfold:1,eyes:1,gills:1}},{g:2,t:{tailfold:1,eyes:1,gills:1,teeth:1,dorsal:1,spines:1,pecs:1,forktail:1,scales:1}},{g:3,t:{tailfold:1,gills:1,crush:1,jawmus:1,sizeM:1,pouch:1,latline:1,dorsal:1}},{g:3,t:{tailfold:1,teeth:1,sizeM:1,sizeL:1,plates:1,fastmet:1,forktail:1}},
      {g:4,t:{tailfold:1,teeth:1,dorsal:1,lungs:1,pouch:1,yolk:1}},{g:5,t:{tailfold:1,teeth:1,lungs:1,pouch:1}},{g:5,t:{tailfold:1,teeth:1,lungs:1,thickskin:1,sizeM:1,camo:1}},{g:6,t:{tailfold:1,teeth:1,lungs:1}},{g:6,t:{teeth:1,limbs:1,webbed:1,fattail:1,backbone:1,ears:1,sizeM:1}},
      {g:7,t:{teeth:1}},{g:7,t:{teeth:1,waterproof:1,thickskin:1,tongue:1,shell:1,yolk:1,limbs:1}},{g:8,t:{waterproof:1,shell:1}},{g:8,t:{waterproof:1,shell:1,sizeM:1,sizeL:1,limbs:1,jawmus:1,teeth:1}}];
    for(const b of builds){const s=g.playerSprites(b);put(s.f[0]);put(s.o[1]);}
    px=4;py+=rowH+6;rowH=0;
    for(const id in g.SPECIES){const s=g.sprOf(id);put(s[0][0]);if(s.length>1)put(s[1][s[1].length>1?1:0]);if(py>250&&id==='tiktaalik'){px=4;py=304;rowH=0;}}
    px=4;py+=rowH+6;rowH=0;const r=g.RNG(5);for(const k in g.DECO){put(g.DECO[k](r));put(g.DECO[k](r));}
    for(const k of ['scrap','meat','roast','eggs'])for(const s of g.ITEM[k])put(s);put(g.ITEM.nest);put(g.ITEM.arrow);
    const o=document.createElement('canvas');o.width=1920;o.height=1680;const y=o.getContext('2d');y.imageSmoothingEnabled=false;y.drawImage(c,0,0,1920,1680);return o.toDataURL('image/png');});
  fs.writeFileSync(path.resolve(__dirname,'../shots/sprites.png'),Buffer.from(url.split(',')[1],'base64'));
};
