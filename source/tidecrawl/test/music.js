// Checks every song and renders it to a sound file you can listen to.
// usage: node test/music.js [song ...]   (default: all songs)
// Fails if a melody bar has the wrong length, a chord is unknown, or a song clips.
// Writes shots/music/<song>.wav, and .mp3 too when ffmpeg is installed.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=['04-audio.js','04b-songs.js'].map(f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8')).join('\n');
const out=path.join(__dirname,'../shots/music');fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
  const page=await browser.newPage();
  await page.addScriptTag({content:'(function(){const max=Math.max;'+src+'\nwindow.T={MUS_LEVEL,SONGS,songC,musBus,musStep,musAdvance};})();'});
  const names=process.argv.slice(2).length?process.argv.slice(2):await page.evaluate(()=>Object.keys(T.SONGS));
  let bad=0;
  for(const name of names){
    const r=await page.evaluate(async name=>{const c=T.songC(name);if(!c)return {warn:['no such song']};
      let steps=0;c.order.forEach(o=>steps+=c.secs[o.k].n);let loopSteps=0;c.order.slice(c.loop).forEach(o=>loopSteps+=c.secs[o.k].n);
      const secs=steps*c.sd+3,sr=22050,ac=new OfflineAudioContext(1,Math.ceil(secs*sr),sr);
      const dest=ac.createGain();dest.gain.value=T.MUS_LEVEL;dest.connect(ac.destination); // the game's music level
      const M={ac,dest,out:dest};T.musBus(M);M.out=ac.createGain();M.out.connect(dest);M.echo.delayTime.value=c.sd*3;
      M.song=c;M.order=c.order;M.loop=c.loop;M.pos=0;M.step=0;for(let i=0,t=.05;i<steps;i++,t+=c.sd){T.musStep(M,t);T.musAdvance(M);}
      const buf=await ac.startRendering(),d=buf.getChannelData(0);let pk=0,ss=0;for(const v of d){const a=Math.abs(v);if(a>pk)pk=a;ss+=v*v;}
      const pcm=new Int16Array(d.length);for(let i=0;i<d.length;i++)pcm[i]=Math.max(-1,Math.min(1,d[i]))*32767;
      let bin='';const u8=new Uint8Array(pcm.buffer);for(let i=0;i<u8.length;i+=8192)bin+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));
      return {warn:c.warn,peak:pk,rms:Math.sqrt(ss/d.length),secs:steps*c.sd,loop:loopSteps*c.sd,sr,b64:btoa(bin)};},name);
    const ok=!r.warn.length&&r.peak<1;if(!ok)bad++;
    console.log((ok?'ok   ':'FAIL ')+name.padEnd(6)+(r.peak!=null?' '+r.loop.toFixed(0)+'s before it repeats, peak '+r.peak.toFixed(2)+', loudness '+r.rms.toFixed(3):'')+(r.warn.length?'\n  '+r.warn.join('\n  '):''));
    if(!r.b64)continue;
    const pcm=Buffer.from(r.b64,'base64'),h=Buffer.alloc(44);
    h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
    h.writeUInt32LE(r.sr,24);h.writeUInt32LE(r.sr*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
    const wav=path.join(out,name+'.wav');fs.writeFileSync(wav,Buffer.concat([h,pcm]));
    try{execFileSync('ffmpeg',['-y','-loglevel','error','-i',wav,'-b:a','96k',path.join(out,name+'.mp3')]);}catch(e){}
  }
  await browser.close();if(bad)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1);});
