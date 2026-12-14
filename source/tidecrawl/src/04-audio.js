// Audio: chiptune-style effects, synthesised with WebAudio. The music player is further down; the songs are in 04b-songs.js.
const MUS_LEVEL=.38; // music volume under the sound effects
const Snd={ac:null,g:null,mg:null,mute:false,nb:null,tune:null,want:null,step:0,next:0};
function audioInit(){if(Snd.ac)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  Snd.ac=new AC();Snd.g=Snd.ac.createGain();Snd.g.gain.value=Snd.mute?0:.55;Snd.g.connect(Snd.ac.destination);
  Snd.mg=Snd.ac.createGain();Snd.mg.gain.value=MUS_LEVEL;Snd.mg.connect(Snd.g);
  const n=Snd.ac.sampleRate*.5|0,buf=Snd.ac.createBuffer(1,n,Snd.ac.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;Snd.nb=buf;}catch(e){Snd.ac=null;}}
function audioUnlock(){try{audioInit();if(Snd.ac&&Snd.ac.state==='suspended')Snd.ac.resume();}catch(e){}}
function setMute(m){Snd.mute=m;try{if(Snd.g)Snd.g.gain.value=m?0:.55;}catch(e){}}
function tone(type,f0,f1,dur,vol,delay,dest){if(!Snd.ac||Snd.mute||Snd.ac.state!=='running')return;
  try{const a=Snd.ac,t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type;
    o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(dest||Snd.g);o.start(t);o.stop(t+dur+.03);}catch(e){}}
// noise: a hiss through a filter (lowpass unless ftype says otherwise, q its sharpness); att fades it in instead of starting at full
function noise(dur,vol,delay,freq,ftype,q,att){if(!Snd.ac||Snd.mute||Snd.ac.state!=='running')return;
  try{const a=Snd.ac,t=a.currentTime+(delay||0),s=a.createBufferSource(),g=a.createGain();s.buffer=Snd.nb;
    if(att){g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+att);}else g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);
    if(freq){const f=a.createBiquadFilter();f.type=ftype||'lowpass';f.frequency.value=freq;if(q)f.Q.value=q;s.connect(f);f.connect(g);}else s.connect(g);
    g.connect(Snd.g);s.start(t);s.stop(t+dur+.03);}catch(e){}}
const SFX={
  // bite: your jaws snapping at nothing yet, so only a faint swish of water. The chomp is hit, played when teeth meet a creature.
  bite(){noise(.09,.06,0,900,'bandpass',1.2,.025);},
  hit(){CHOMP.flesh(1);},
  clink(){tone('square',1400,1100,.05,.1);tone('triangle',2100,1700,.06,.08,.02);},
  eat(){tone('square',520,700,.06,.12);tone('square',780,1040,.07,.11,.06);},
  hurt(){tone('sawtooth',320,90,.22,.2);noise(.12,.2,0,900);},
  dash(){noise(.14,.14,0,1200);tone('triangle',300,620,.12,.1);},
  jump(){tone('square',260,520,.1,.1);},
  splash(){noise(.2,.16,0,1500);},
  sel(){tone('square',660,660,.03,.08);},
  no(){tone('square',150,110,.14,.14);},
  open(){tone('triangle',440,880,.1,.12);},
  evolve(){[523,659,784,1047,1319].forEach((f,i)=>tone('square',f,f,.11,.13,i*.07));tone('triangle',262,523,.5,.12);},
  grade(){[392,523,659,784,1047,1319,1568].forEach((f,i)=>tone('square',f,f,.14,.13,i*.09));tone('triangle',196,392,.9,.16);},
  die(){[440,370,311,262,196].forEach((f,i)=>tone('square',f,f*.94,.16,.14,i*.13));},
  lay(){[0,.08,.16,.24].forEach((d,i)=>tone('triangle',560-i*40,340-i*20,.05,.1,d));tone('triangle',660,990,.14,.12,.34);},
  cp(){tone('triangle',660,990,.14,.14);tone('triangle',990,1320,.18,.12,.12);},
  warn(){tone('square',110,110,.18,.16);tone('square',110,110,.18,.16,.26);},
  boss(){[196,185,175,165].forEach((f,i)=>tone('sawtooth',f,f,.22,.13,i*.2));},
  clear(){[523,523,523,659,784,659,784,1047].forEach((f,i)=>tone('square',f,f,.13,.13,i*.12));},
  bossdown(){noise(.7,.4,0,500);tone('sawtooth',220,40,.9,.2);tone('square',150,50,.7,.14,.1);},
  fanfare(){[[392,0],[392,.12],[392,.24],[523,.36],[659,.72],[784,.96],[659,1.2],[784,1.32],[1047,1.44]].forEach(([f,d],i)=>tone('square',f,f,i===8?.9:.2,.13,d));
    [[131,0],[196,.36],[262,.72],[196,1.08],[262,1.44]].forEach(([f,d],i)=>tone('triangle',f,f,i===4?.9:.32,.18,d));noise(.08,.15,1.44,4000);},
  fire(){noise(.3,.12,0,700);},
  guide(){tone('triangle',880,1320,.08,.1);tone('triangle',1320,1760,.1,.08,.08);}
};
function sfx(n){if(SFX[n])SFX[n]();}
// Chomps: the sound of your teeth meeting a creature depends on what it is made of (John, 14 Dec 2026).
// k is pitch: small creatures sound higher, big ones deeper.
const CHOMP={
  // fish and other bare flesh: a low thump and a little click of teeth
  flesh(k){tone('sine',150*k,55*k,.09,.32);noise(.04,.16,0,1400*k);noise(.03,.12,.045,2200*k);},
  // shells, exoskeletons and bony plates: two sharp crunches
  crunch(k){noise(.035,.45,0,1800*k,'bandpass',2);noise(.04,.4,.05,2400*k,'bandpass',2);tone('triangle',200*k,80*k,.08,.26,.05);},
  // soft bodies (jellies, worms): a wet squelch
  squish(k){tone('sine',220*k,420*k,.06,.3);noise(.09,.18,0,600*k,'lowpass',0,.02);tone('sine',300*k,140*k,.08,.26,.05);},
  // thick skin of amphibians and reptiles: a deep, heavy bite with a little tear
  tough(k){tone('sine',110*k,40*k,.13,.32);noise(.08,.2,0,900*k,'lowpass',0,.01);noise(.06,.14,.07,1200*k,'bandpass',1.5);}
};
const SOFT_BODY={jelly:1,ottoia:1,halluci:1,opabinia:1};
// what a species is made of, for its chomp: set chew on a species to choose by hand
function chewOf(sp){if(sp.chew)return sp.chew;
  if(sp.d!=='vert')return SOFT_BODY[sp.d]?'squish':'crunch';
  if((sp.armor||0)>=.25)return 'crunch';
  return sp.look&&sp.look.plan>=6?'tough':'flesh';}
// Math.random, not rnd: the game's own random numbers stay the same from run to run
function chomp(sp){const k=clamp(1.15-.15*Math.log2(max(4,sp.w||10)/10),.7,1.25)*(.95+Math.random()*.1);CHOMP[chewOf(sp)](k);}

// ---- Music: a small tracker in the style of handheld games ----
// A song is a set of sections. Each section has a chord per bar and a written melody; the player
// adds a bass line, a chip arpeggio, a soft pad and drums from the chords. Sections play in the
// song's order list, so a song runs a minute or more before it comes round again.
// "A+" in an order list plays section A fuller: the melody gets a second voice an octave down and the
// drums switch to their busier pattern.
// A section can also have bl, a written bass line in the same notation, in place of the pattern.
// Melody notation: "E5/4" is E in octave 5 lasting 4 sixteenth notes, "r/2" is a rest, "~/4" holds the
// note before it longer, "|" ends a bar (bars are checked for length by test/music.js).
const NOTE_IX={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
const mf=n=>440*Math.pow(2,(n-69)/12);
function midiOf(s){const m=/^([A-Ga-g])([#b]?)(-?\d)$/.exec(s);if(!m)return null;
  return 12*(+m[3]+1)+NOTE_IX[m[1].toLowerCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0);}
const CHORD_Q={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],sus:[0,5,7],dim:[0,3,6],add9:[0,4,7,14]};
function chordOf(s){const m=/^([A-G])([#b]?)(.*)$/.exec(s);if(!m)return {r:0,iv:CHORD_Q[''],bad:s};
  return {r:(NOTE_IX[m[1].toLowerCase()]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,iv:CHORD_Q[m[3]]||CHORD_Q[''],bad:CHORD_Q[m[3]]?null:s};}
function parseLine(txt,barLen){const ev=[],bad=[];let s=0,b0=0,bar=1;
  for(const t of (txt||'').trim().split(/\s+/)){if(!t)continue;
    if(t==='|'){if(s-b0!==barLen)bad.push('bar '+bar+' is '+(s-b0));bar++;b0=s;continue;}
    const k=t.indexOf('/'),p=k<0?t:t.slice(0,k),len=k<0?2:+t.slice(k+1);
    if(p==='~'){if(ev.length)ev[ev.length-1].len+=len;}
    else if(p!=='r'){const n=midiOf(p);if(n==null)bad.push('bar '+bar+' note '+t);else ev.push({s,len,n});}
    s+=len;}
  if(txt&&s-b0!==barLen)bad.push('bar '+bar+' is '+(s-b0));return {ev,len:s,bad};}
// Bass patterns: [step in bar, chord tone (0 root, 1 third, 2 fifth, 'a' a step below the next chord), octave shift, length]
const BASS={
  eighth:[[0,0,0,2],[2,0,12,2],[4,0,0,2],[6,0,12,2],[8,0,0,2],[10,0,12,2],[12,0,0,2],[14,0,12,2]],
  pump:[[0,0,0,3],[3,0,0,1],[4,2,0,2],[6,0,12,2],[8,0,0,3],[11,0,0,1],[12,2,0,2],[14,1,0,2]],
  funk:[[0,0,0,2],[3,0,12,1],[4,0,0,2],[6,2,0,2],[8,0,0,1],[10,0,12,2],[12,2,0,2],[14,1,12,2]],
  walk:[[0,0,0,4],[4,1,0,4],[8,2,0,4],[12,'a',0,4]],
  half:[[0,0,0,6],[6,0,0,2],[8,2,0,6],[14,0,12,2]],
  drive:[[0,0,0,1],[1,0,0,1],[2,0,12,1],[3,0,0,1],[4,0,0,1],[5,0,0,1],[6,0,12,1],[7,0,0,1],[8,0,0,1],[9,0,0,1],[10,0,12,1],[11,0,0,1],[12,0,0,1],[13,0,0,1],[14,0,12,1],[15,2,0,1]],
  long:[[0,0,0,16]],
  six8:[[0,0,0,4],[4,2,0,2],[6,0,12,4],[10,2,0,2]],
  six8long:[[0,0,0,6],[6,2,0,6]]};
function songC(name){const def=SONGS[name];if(!def)return null;if(def._c)return def._c;
  const B=def.bar||16,secs={},warn=[];
  const at=list=>{const m={};for(const e of list)(m[e.s]||(m[e.s]=[])).push(e);return m;};
  for(const k in def.sec){const sd=def.sec[k],bars=sd.ch.split('|').map(b=>b.trim().split(/\s+/).map(chordOf)),n=bars.length*B,ch=new Array(n);
    bars.forEach((bc,bi)=>{for(const c of bc)if(c.bad)warn.push(k+': chord '+c.bad);for(let j=0;j<B;j++)ch[bi*B+j]=bc[Math.floor(j*bc.length/B)];});
    const ld=parseLine(sd.lead,B),cm=parseLine(sd.cm,B);
    if(sd.lead&&ld.len!==n)warn.push(k+': melody is '+ld.len+' steps, chords are '+n);
    if(sd.cm&&cm.len!==n)warn.push(k+': counter-melody is '+cm.len+' steps, chords are '+n);
    ld.bad.forEach(b=>warn.push(k+' melody: '+b));cm.bad.forEach(b=>warn.push(k+' counter-melody: '+b));
    const bassAt={},arpAt={},padAt={},bp=BASS[sd.bass||def.bass||'eighth'],arp=sd.arp!==undefined?sd.arp:(def.arp||'chip'),ao=def.arpOct||12;
    const bassN=(c,deg,oct)=>40+((c.r-4+12)%12)+(deg==='a'?0:c.iv[deg%c.iv.length])+oct;
    const tones=(c,base)=>{const rr=base+((c.r-base%12+12)%12);return c.iv.map(x=>rr+x);};
    if(sd.bl){const bl=parseLine(sd.bl,B);if(bl.len!==n)warn.push(k+': bass line is '+bl.len+' steps, chords are '+n);bl.bad.forEach(b=>warn.push(k+' bass line: '+b));
      for(const e of bl.ev)bassAt[e.s]={n:e.n,len:e.len};}
    else for(let b=0;b<bars.length;b++)for(const p of bp){if(p[0]>=B)continue;const s=b*B+p[0],c=ch[s],len=Math.min(p[3],B-p[0]);
      bassAt[s]={n:p[1]==='a'?bassN(ch[(b+1)*B]||ch[0],0,0)-1:bassN(c,p[1],p[2]),len};}
    for(let s=0;s<n;s++){const c=ch[s],chg=s===0||ch[s-1]!==c;
      if(arp==='chip'&&s%2===0)arpAt[s]={t:tones(c,57+ao),len:2};
      else if(arp==='up'){const t=tones(c,57+ao),seq=t.concat([t[0]+12]);arpAt[s]={t:[seq[s%seq.length]],len:1};}
      else if(arp==='roll'&&s%4===0){const t=tones(c,57+ao);arpAt[s]={t:[t[(s>>2)%t.length]+((s>>3)%2?12:0)],len:4};}
      if(sd.pad&&chg){let e=s+1;while(e<n&&ch[e]===c)e++;padAt[s]={t:tones(c,53),len:e-s};}}
    secs[k]=Object.assign({},sd,{n,bars:bars.length,ch,leadAt:at(ld.ev),cmAt:at(cm.ev),bassAt,arpAt,padAt});}
  const ord=str=>{const o=str.trim().split(/\s+/).map(t=>({k:t.replace('+',''),plus:t.endsWith('+'),id:t}));
    o.forEach(x=>{if(!secs[x.k])warn.push('order names missing section '+x.k);});return o;};
  const order=ord(def.order),grow=(def.grow||[]).map(g=>({order:ord(g),loop:g.trim()[0]==='I'?1:0}));
  def._c={name,def,B,secs,order,loop:def.loop||0,grow,sd:15/def.bpm,warn};return def._c;}
// Songs with a grow list start small and add parts as the player evolves during a stage:
// grow[0] plays (and repeats) until the first evolution, grow[1] until the second, and so on;
// after the last one the full order plays. MUS.tier counts the evolutions.
function musOrder(S,tier){return tier<S.grow.length?S.grow[tier]:{order:S.order,loop:S.loop};}
// voices; M is a mixer {ac, out, echo, waves, nb}, so the same player can render offline for tests
function musBus(M){const a=M.ac;M.waves={};
  for(const d of [.125,.25,.5]){const N=32,re=new Float32Array(N),im=new Float32Array(N);for(let n=1;n<N;n++)re[n]=2*Math.sin(n*Math.PI*d)/(n*Math.PI);M.waves[d]=a.createPeriodicWave(re,im);}
  {const N=12,re=new Float32Array(N),im=new Float32Array(N);for(let n=1;n<N;n+=2)im[n]=8/(Math.PI*Math.PI*n*n)*((n>>1)%2?-1:1);im[2]=.2;im[4]=.05;M.waves.bass=a.createPeriodicWave(re,im);}
  M.echo=a.createDelay(1);const fb=a.createGain(),lp=a.createBiquadFilter(),wet=a.createGain();
  fb.gain.value=.32;lp.type='lowpass';lp.frequency.value=2200;wet.gain.value=.35;
  M.echo.connect(lp);lp.connect(fb);fb.connect(M.echo);lp.connect(wet);wet.connect(M.dest);
  const sr=a.sampleRate,n=sr*.5|0,b=a.createBuffer(1,n,sr),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;M.nb=b;}
function vNote(M,t,n,dur,vol,wave,o){const a=M.ac,os=a.createOscillator(),g=a.createGain(),f=mf(n);
  os.setPeriodicWave(M.waves[wave]);os.frequency.setValueAtTime(f,t);if(o&&o.det)os.detune.setValueAtTime(o.det,t);
  const sus=o&&o.sus!=null?o.sus:.65;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.setTargetAtTime(vol*sus,t+.008,.1);g.gain.setTargetAtTime(0,t+dur,.03);
  os.connect(g);g.connect(M.out);
  if(o&&o.echo){const s=a.createGain();s.gain.value=o.echo;g.connect(s);s.connect(M.echo);}
  if(o&&o.vib&&dur>.32){const l=a.createOscillator(),lg=a.createGain();l.frequency.value=5.5;
    lg.gain.setValueAtTime(0,t);lg.gain.setValueAtTime(0,t+.2);lg.gain.linearRampToValueAtTime(f*.013,t+.45);l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+dur+.25);}
  os.start(t);os.stop(t+dur+.25);}
function vArp(M,t,tones,dur,vol){const a=M.ac,os=a.createOscillator(),g=a.createGain();os.setPeriodicWave(M.waves[.125]);
  if(tones.length===1)os.frequency.setValueAtTime(mf(tones[0]),t);else{let k=0;for(let x=0;x<dur;x+=1/50,k++)os.frequency.setValueAtTime(mf(tones[k%tones.length]),t+x);}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.setTargetAtTime(vol*.4,t+.006,.06);g.gain.setTargetAtTime(0,t+dur*.92,.015);
  os.connect(g);g.connect(M.out);const s=a.createGain();s.gain.value=.4;g.connect(s);s.connect(M.echo);os.start(t);os.stop(t+dur+.15);}
function vPad(M,t,tones,dur,vol){const a=M.ac,lp=a.createBiquadFilter(),g=a.createGain();lp.type='lowpass';lp.frequency.value=1300;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.4,dur*.4));g.gain.setTargetAtTime(0,t+dur-.04,.12);lp.connect(g);g.connect(M.out);
  tones.forEach((n,i)=>{const o=a.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(mf(n),t);o.detune.setValueAtTime(i%2?6:-6,t);o.connect(lp);o.start(t);o.stop(t+dur+.6);});}
function vBass(M,t,n,dur,vol){const a=M.ac,os=a.createOscillator(),g=a.createGain();os.setPeriodicWave(M.waves.bass);os.frequency.setValueAtTime(mf(n),t);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.setTargetAtTime(vol*.75,t+.01,.12);g.gain.setTargetAtTime(0,t+dur,.02);
  os.connect(g);g.connect(M.out);os.start(t);os.stop(t+dur+.15);}
function vNoise(M,t,dur,vol,type,freq,q){const a=M.ac,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=M.nb;
  f.type=type;f.frequency.value=freq;if(q)f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(M.out);s.start(t,Math.random()*.3);s.stop(t+dur+.02);}
function vSweep(M,t,f0,f1,dur,vol,type){const a=M.ac,o=a.createOscillator(),g=a.createGain();o.type=type;
  o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur*.7);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(M.out);o.start(t);o.stop(t+dur+.02);}
function vDrum(M,t,k,acc){const v=acc?1.3:1;
  if(k==='k'){vSweep(M,t,150,44,.16,.55*v,'sine');vNoise(M,t,.02,.12*v,'lowpass',2500);}
  else if(k==='s'){vNoise(M,t,.13,.42*v,'bandpass',1900,.8);vSweep(M,t,210,150,.08,.14*v,'triangle');}
  else if(k==='h')vNoise(M,t,.035,.2*v,'highpass',7500);
  else if(k==='o')vNoise(M,t,.16,.14*v,'highpass',6500);
  else if(k==='t')vSweep(M,t,230,105,.18,.38*v,'sine');}
// play one step (a sixteenth note) of the current section at time t
function musStep(M,t){const S=M.song,o=M.order[M.pos],sec=S.secs[o.k],i=M.step,B=S.B,bi=i%B,def=S.def,sd=S.sd,lv=def.lv||.075;
  if(sec.orig){ // the game's first tune exactly as it used to sound (plain square lead, triangle bass, no echo), only louder so it sits level with the rest of the song
    const k=1.25/MUS_LEVEL,L=sec.leadAt[i],b=sec.bassAt[i];
    if(L)for(const e of L)vSweep(M,t,mf(e.n),mf(e.n),e.len*sd*.9,.045*k,'square');
    if(b)vSweep(M,t,mf(b.n),mf(b.n),b.len*sd*.95,.2*k,'triangle');}
  else{
  const L=sec.leadAt[i];if(L)for(const e of L){const d=e.len*sd*.92;vNote(M,t,e.n,d,lv,sec.duty||def.duty||.25,{vib:1,echo:.6});
    if(o.plus)vNote(M,t,e.n-12,d,lv*.5,.5,{det:7,sus:.5});}
  const C=sec.cmAt[i];if(C)for(const e of C)vNote(M,t,e.n,e.len*sd*.85,lv*.6,.125,{echo:.4,vib:1});
  const b=sec.bassAt[i];if(b)vBass(M,t,b.n,b.len*sd*.9,def.bv||.3);
  const ar=sec.arpAt[i];if(ar)vArp(M,t,ar.t,ar.len*sd,(def.av||.04)*(o.plus?1.2:1));
  const p=sec.padAt[i];if(p)vPad(M,t,p.t,p.len*sd,def.pv||.035);}
  const lastBar=i>=sec.n-B,dn=sec.dr||'main',dk=lastBar&&sec.fill!==0&&(sec.fill||dn==='main')?'fill':(o.plus&&def.drums[dn+'+'])?dn+'+':dn,dp=def.drums[dk];
  if(dp)for(const k in dp){const c=dp[k][bi];if(c&&c!=='.')vDrum(M,t,k,c==='X');}}
function musAdvance(M){const S=M.song;M.step++;if(M.step<S.secs[M.order[M.pos].k].n)return;M.step=0;
  const w=musOrder(S,MUS.tier);
  if(w.order!==M.order){ // the player evolved: go straight to the first part they have not heard yet
    const had=new Set(M.order.map(o=>o.id));M.order=w.order;M.loop=w.loop;const p=M.order.findIndex(o=>!had.has(o.id));M.pos=p<0?M.loop:p;}
  else{M.pos++;if(M.pos>=M.order.length)M.pos=M.loop;}}
const MUS={M:null,back:null,tier:99};
function music(name){Snd.want=name;}
function musicTick(){const a=Snd.ac;if(!a||a.state!=='running')return;
  if(!MUS.M){MUS.M={ac:a,dest:Snd.mg,out:null};musBus(MUS.M);}
  const M=MUS.M;
  if(Snd.want!==Snd.tune){
    if(M.out){const g=M.out;g.gain.setTargetAtTime(0,a.currentTime,.06);setTimeout(()=>{try{g.disconnect();}catch(e){}},1500);}
    // after a boss, the stage song picks up again at the section it had reached
    const prev=Snd.tune;if(Snd.want==='boss'&&M.song)MUS.back={name:Snd.tune,pos:M.pos,order:M.order,loop:M.loop};
    Snd.tune=Snd.want;M.song=songC(Snd.tune);M.pos=0;M.step=0;if(M.song){const w=musOrder(M.song,MUS.tier);M.order=w.order;M.loop=w.loop;}
    // a boss win goes boss -> silence (the fall and the fanfare) -> stage song, and that return picks up the old place too
    const fromBoss=prev==='boss'||(prev===null&&MUS.hush);MUS.hush=Snd.tune===null&&fromBoss;
    if(fromBoss&&MUS.back&&MUS.back.name===Snd.tune&&M.song){M.pos=MUS.back.pos;M.order=MUS.back.order;M.loop=MUS.back.loop;}
    if(Snd.tune!=='boss'&&!MUS.hush)MUS.back=null; // only a return from the boss (straight, or through that silence) picks up the old place
    M.out=a.createGain();M.out.connect(Snd.mg);if(M.song)M.echo.delayTime.setValueAtTime(M.song.sd*3,a.currentTime);
    M.next=a.currentTime+.08;}
  if(!M.song||Snd.mute)return;
  if(M.next<a.currentTime-.3)M.next=a.currentTime+.05;
  while(M.next<a.currentTime+.2){musStep(M,M.next);musAdvance(M);M.next+=M.song.sd;}}
