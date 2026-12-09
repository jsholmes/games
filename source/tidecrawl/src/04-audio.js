// Audio: chiptune-style effects and three small loops, all synthesised with WebAudio.
const Snd={ac:null,g:null,mg:null,mute:false,nb:null,tune:null,want:null,step:0,next:0};
function audioInit(){if(Snd.ac)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  Snd.ac=new AC();Snd.g=Snd.ac.createGain();Snd.g.gain.value=Snd.mute?0:.55;Snd.g.connect(Snd.ac.destination);
  Snd.mg=Snd.ac.createGain();Snd.mg.gain.value=.5;Snd.mg.connect(Snd.g);
  const n=Snd.ac.sampleRate*.5|0,buf=Snd.ac.createBuffer(1,n,Snd.ac.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;Snd.nb=buf;}catch(e){Snd.ac=null;}}
function audioUnlock(){try{audioInit();if(Snd.ac&&Snd.ac.state==='suspended')Snd.ac.resume();}catch(e){}}
function setMute(m){Snd.mute=m;try{if(Snd.g)Snd.g.gain.value=m?0:.55;}catch(e){}}
function tone(type,f0,f1,dur,vol,delay,dest){if(!Snd.ac||Snd.mute||Snd.ac.state!=='running')return;
  try{const a=Snd.ac,t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type;
    o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(max(20,f1),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(dest||Snd.g);o.start(t);o.stop(t+dur+.03);}catch(e){}}
function noise(dur,vol,delay,freq){if(!Snd.ac||Snd.mute||Snd.ac.state!=='running')return;
  try{const a=Snd.ac,t=a.currentTime+(delay||0),s=a.createBufferSource(),g=a.createGain();s.buffer=Snd.nb;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    if(freq){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;s.connect(f);f.connect(g);}else s.connect(g);
    g.connect(Snd.g);s.start(t);s.stop(t+dur+.03);}catch(e){}}
const SFX={
  bite(){noise(.05,.22,0,2600);tone('square',240,110,.07,.12);},
  hit(){noise(.08,.3,0,1800);tone('square',180,70,.1,.16);},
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
  cp(){tone('triangle',660,990,.14,.14);tone('triangle',990,1320,.18,.12,.12);},
  warn(){tone('square',110,110,.18,.16);tone('square',110,110,.18,.16,.26);},
  boss(){[196,185,175,165].forEach((f,i)=>tone('sawtooth',f,f,.22,.13,i*.2));},
  clear(){[523,523,523,659,784,659,784,1047].forEach((f,i)=>tone('square',f,f,.13,.13,i*.12));},
  fire(){noise(.3,.12,0,700);},
  guide(){tone('triangle',880,1320,.08,.1);tone('triangle',1320,1760,.1,.08,.08);}
};
function sfx(n){if(SFX[n])SFX[n]();}
// tunes: steps are eighth notes, values are MIDI numbers (0 = rest)
const TUNES={
  ocean:{bpm:92,bass:[45,0,0,0,41,0,0,0,48,0,0,0,43,0,0,0,45,0,0,0,41,0,0,0,48,0,0,0,43,0,43,0],
    lead:[69,72,76,72,65,69,72,69,72,76,79,76,67,71,74,71,76,0,74,72,69,0,72,0,76,0,79,76,74,0,71,0]},
  land:{bpm:108,bass:[38,0,38,0,45,0,45,0,46,0,46,0,48,0,48,0,38,0,38,0,45,0,45,0,43,0,43,0,45,0,45,45],
    lead:[74,77,81,77,76,0,72,0,74,77,82,81,79,0,76,0,74,0,77,81,76,72,69,0,70,74,79,77,76,0,73,0]},
  boss:{bpm:138,bass:[40,40,52,40,40,40,52,40,43,43,55,43,45,45,46,46,40,40,52,40,40,40,52,40,43,43,55,43,47,47,46,45],
    lead:[64,0,67,0,70,0,69,67,64,0,67,0,71,70,69,0,76,0,75,0,72,0,70,69,67,0,70,0,69,67,66,0]}
};
function music(name){Snd.want=name;}
function musicTick(){const a=Snd.ac;if(!a||a.state!=='running')return;
  if(Snd.want!==Snd.tune){Snd.tune=Snd.want;Snd.step=0;Snd.next=a.currentTime+.08;}
  const tn=TUNES[Snd.tune];if(!tn||Snd.mute)return;const sd=30/tn.bpm;
  if(Snd.next<a.currentTime-.3)Snd.next=a.currentTime+.05;
  while(Snd.next<a.currentTime+.18){const i=Snd.step%tn.lead.length,d=Snd.next-a.currentTime;
    const b=tn.bass[i],l=tn.lead[i];
    if(b)tone('triangle',440*Math.pow(2,(b-69)/12),440*Math.pow(2,(b-69)/12),sd*1.9,.2,d,Snd.mg);
    if(l)tone('square',440*Math.pow(2,(l-69)/12),440*Math.pow(2,(l-69)/12),sd*.9,.045,d,Snd.mg);
    Snd.step++;Snd.next+=sd;}}
