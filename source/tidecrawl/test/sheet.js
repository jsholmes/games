// Contact sheet of every stage (desk size) to review art quickly.
const sharp=require('sharp');
const path=require('path');
module.exports=async(page,{shot,name,size})=>{
  const cols=JSON.parse(process.env.COLS||'[60,268,338,376,140,100,338,350,200]');
  const ORDER=['tailfold','eyes','g1','gills','g2','teeth','sizeM','g3','scales','pouch','g4','lungs','g5','jawmus','thickskin','g6','g7','yolk','waterproof','shell','g8'];
  const bufs=[];
  for(let i=0;i<9;i++){
    await page.evaluate(([i,ORDER,col])=>{const g=window.__game;g.newGame();g.grant(99999);g.unlock(9);
      for(const id of ORDER){if(id[0]==='g'&&id.length===2&&+id[1]>Math.max(i,0)+ (i>=8?0:0))break;g.buy(id);}
      g.start(i);g.god(true);g.tp(col);g.G.ban=null;g.G.hintCur=null;},[i,ORDER,cols[i]]);
    await page.waitForTimeout(900);
    bufs.push(await page.screenshot());
  }
  const w=size.w*size.dpr,h=size.h*size.dpr,tw=640,th=Math.round(640*h/w);
  const tiles=await Promise.all(bufs.map(b=>sharp(b).resize(tw,th,{kernel:'nearest'}).toBuffer()));
  await sharp({create:{width:tw*3,height:th*3,channels:3,background:'#000'}}).composite(tiles.map((b,i)=>({input:b,left:(i%3)*tw,top:Math.floor(i/3)*th}))).png().toFile(path.resolve(__dirname,'../shots/'+name+'-sheet'+(process.env.TAG||'')+'.png'));
};
