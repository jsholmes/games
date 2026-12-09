// Real input test: keyboard on desktop, touch on phone sizes.
module.exports=async(page,{shot,name,size})=>{
  const st=()=>page.evaluate(()=>({s:window.__game.state(),x:window.__game.G.P?Math.round(window.__game.G.P.x):0,ep:window.__game.G.save.ep,mode:window.__game.view().touch}));
  const log=async(l)=>console.log(l,JSON.stringify(await st()));
  if(size.touch){
    const cv=await page.evaluate(()=>{const r=document.getElementById('c').getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height};});
    // tap Start button (canvas centre, at 50% height + 8px game)
    // a touch anywhere switches to touch controls; the new-player screens have their own test (tut.js)
    await page.touchscreen.tap(cv.x+cv.w/2,cv.y+6);await page.waitForTimeout(200);
    await page.evaluate(()=>{const g=window.__game;g.newGame();g.start(0);});await page.waitForTimeout(500);await log('started');
    const rects=await page.evaluate(()=>{const o={};for(const id of['stk','bA','bB','bE','bP']){const r=document.getElementById(id).getBoundingClientRect();o[id]={x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}return o;});
    console.log('pad',JSON.stringify(rects));
    // drag stick right using CDP touch events (multi-touch: hold stick + tap bite)
    const cdp=await page.context().newCDPSession(page);
    const s=rects.stk;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:s.x,y:s.y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:s.x+40,y:s.y,id:1}]});
    await page.waitForTimeout(1500);await log('stick held right');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:s.x+40,y:s.y,id:1},{x:rects.bA.x,y:rects.bA.y,id:2}]});
    await page.waitForTimeout(120);
    const b=await page.evaluate(()=>window.__game.G.P.biteCd>0||window.__game.G.P.biteT>0);console.log('bite registered while stick held:',b);
    await shot(name+'-play-touch');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(200);
    await page.touchscreen.tap(rects.bE.x,rects.bE.y);await page.waitForTimeout(400);await log('after EVOLVE tap');
    await shot(name+'-evolve-touch');
    if(name==='land'){const px=cv.w/(await page.evaluate(()=>window.__game.view().W));await page.touchscreen.tap(cv.x+cv.w-16*px,cv.y+7*px);}else await page.touchscreen.tap(rects.bB.x,rects.bB.y);
    await page.waitForTimeout(300);await log('after BACK tap');
    await page.touchscreen.tap(rects.bP.x,rects.bP.y);await page.waitForTimeout(300);await log('after PAUSE tap');
    await shot(name+'-pause');
  }else{
    await page.keyboard.press('ArrowUp');await page.evaluate(()=>{const g=window.__game;g.newGame();g.start(0);});await page.waitForTimeout(500);await log('started');
    await page.keyboard.down('ArrowRight');await page.waitForTimeout(1500);await log('held right');
    await page.keyboard.press('KeyZ');await page.waitForTimeout(60);
    console.log('bite:',await page.evaluate(()=>window.__game.G.P.biteCd>0));
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('KeyE');await page.waitForTimeout(300);await log('after E');
    await page.keyboard.press('ArrowRight');await page.waitForTimeout(100);await page.keyboard.press('ArrowDown');await page.waitForTimeout(200);
    await shot(name+'-evolve-key');
    await page.keyboard.press('Escape');await page.waitForTimeout(200);await log('after Esc');
    await page.keyboard.press('KeyP');await page.waitForTimeout(200);await log('after P');
    await shot(name+'-pause');
  }
};
