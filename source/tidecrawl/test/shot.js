// usage: node test/shot.js <size> <script.js>   size: phone|land|desk|ipad|ipadl|mini|max
const {chromium}=require('playwright');
const path=require('path');
const SIZES={phone:{w:390,h:844,dpr:3,touch:true},land:{w:844,h:390,dpr:3,touch:true},desk:{w:1280,h:720,dpr:1,touch:false},
  ipad:{w:820,h:1180,dpr:2,touch:true},mini:{w:375,h:667,dpr:2,touch:true},ipadl:{w:1180,h:820,dpr:2,touch:true},max:{w:430,h:932,dpr:3,touch:true}};
(async()=>{
  const size=SIZES[process.argv[2]||'desk'],script=require(path.resolve(process.argv[3]));
  const browser=await chromium.launch({executablePath: process.env.CHROME_PATH || undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:{width:size.w,height:size.h},deviceScaleFactor:size.dpr,hasTouch:size.touch,isMobile:size.touch});
  const page=await ctx.newPage();const errors=[];
  page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
  page.on('pageerror',e=>errors.push('pageerror: '+e.message+'\n'+(e.stack||'').split('\n').slice(0,4).join('\n')));
  // tests press through cards quickly; CARDWAIT=1 keeps the real reading wait (test/cards.js)
  if(!process.env.CARDWAIT)await page.addInitScript(()=>{window.__quickCards=true;});
  await page.goto('file://'+path.resolve(__dirname,'../dist/index.html'));
  await page.waitForTimeout(400);
  // story cards wait before a press turns the page (so mashing can't skip them); test/cards.js checks that, the rest skip the wait
  const shot=async(name)=>{await page.screenshot({path:path.resolve(__dirname,'../shots/'+name+'.png')});};
  try{await script(page,{shot,size,name:process.argv[2]||'desk',errors});}catch(e){errors.push('script: '+e.message);}
  console.log(errors.length?'ERRORS:\n'+errors.slice(0,12).join('\n'):'no errors');
  await browser.close();
  // a failed check, a page error or a thrown script fails the run, so `npm test` cannot pass by accident
  if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
