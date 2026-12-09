// UI screens contact sheet for one size.
const sharp=require('sharp');
const path=require('path');
module.exports=async(page,{name,size})=>{
  const bufs=[];const snap=async(ms)=>{await page.waitForTimeout(ms||500);bufs.push(await page.screenshot());};
  if(size.touch){await page.touchscreen.tap(5,5);await page.waitForTimeout(200);}
  const ORDER=['tailfold','eyes','g1','gills','sizeM','g2','teeth','dorsal','spines','forktail','g3','scales','pouch','camo','clutch'];
  await page.evaluate((ORDER)=>{const g=window.__game;g.newGame();g.grant(1385);g.unlock(3);for(const id of ORDER)g.buy(id);g.seeAll();g.map(3);},ORDER);
  await snap();                                         // 1 map with event
  await page.evaluate(()=>window.__game.evo(0,4));await snap(); // 2 evolve FORM
  await page.evaluate(()=>window.__game.evo(7,1));await snap(); // 3 evolve SKIN plates (swap)
  await page.evaluate(()=>window.__game.evo(8,2));await snap(); // 4 evolve GUTS lungs (locked)
  await page.evaluate(()=>{window.__game.G.state='map';window.__game.guide(26);});await snap(); // 5 guide
  await page.evaluate(()=>{const g=window.__game;g.G.state='map';g.start(3);g.tp(120);});await snap(1200); // 6 play devonian
  await page.evaluate(()=>window.__game.kill());await snap(1600); // 7 dead
  await page.evaluate(()=>{const g=window.__game;g.G.state='play';g.clear();});await snap(1800); // 8 clear
  await page.evaluate(()=>{const g=window.__game;g.end();});await snap(4500); // 9 ending 1
  if(size.touch)await page.touchscreen.tap(size.w/2,size.h*0.2);else await page.keyboard.press('Enter');
  await snap(6500); // 10 ending 2 (permian)
  await page.evaluate(()=>{const g=window.__game;g.map(8);});await snap(); // 11 map locked last
  await page.evaluate(()=>{const g=window.__game;g.guide(3);});await snap(); // 12 guide lineage
  const w=size.w*size.dpr,h=size.h*size.dpr,per=size.w>size.h?3:6,tw=size.w>size.h?640:320,th=Math.round(tw*h/w);
  const tiles=await Promise.all(bufs.map(b=>sharp(b).resize(tw,th,{kernel:'nearest'}).toBuffer()));
  const rows=Math.ceil(tiles.length/per);
  await sharp({create:{width:tw*per,height:th*rows,channels:3,background:'#000'}}).composite(tiles.map((b,i)=>({input:b,left:(i%per)*tw,top:Math.floor(i/per)*th}))).png().toFile(path.resolve(__dirname,'../shots/'+name+'-ui.png'));
};
