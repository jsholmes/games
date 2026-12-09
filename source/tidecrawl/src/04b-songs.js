// Songs for the music player in 04-audio.js. Each song: tempo (bpm), steps per bar (16 for 4/4,
// 12 for 6/8), default bass and arpeggio style, drum patterns (one row per drum, one character per
// step: x hit, X loud hit), sections (A, B, C...) and the order they play in. After the last section
// the song goes back to the section at position `loop` (so the intro plays only once).
// Section fields: ch chords, one per bar ("|" between bars, two in a bar split it in half); lead the
// melody; cm a quieter counter-melody; pad 1 for soft held chords; dr drum pattern name; bass, arp to
// change style for this section; fill 1/0 to force or stop the drum fill on its last bar.
const SONGS={
// Title and map: hopeful, the start of a long journey.
title:{bpm:120,bar:16,bass:'eighth',arp:'chip',
  drums:{
    main:{k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx'},
    'main+':{k:'x.....x.x.x.....',s:'....x.......x..x',h:'x.xxx.xxx.xxx.xx'},
    soft:{k:'x.......x.......',h:'....x.......x...'},
    fill:{k:'x.....x.x.......',s:'....x...x.xxXxXX',h:'x.x.x.x.........'}},
  sec:{
    I:{ch:'C | D',bass:'long',dr:'soft',pad:1,fill:1},
    A:{ch:'C | Em | F | G | C | Em | F G | C',
      lead:'G4/2 C5/2 E5/2 G5/6 E5/2 G5/2 | B5/6 A5/2 G5/4 E5/4 | A5/4 C6/4 A5/2 G5/2 F5/4 | G5/12 r/4 | G4/2 C5/2 E5/2 G5/6 E5/2 G5/2 | B5/6 C6/2 D6/4 B5/4 | C6/4 A5/4 D6/4 B5/4 | C6/12 r/4'},
    B:{ch:'Am | Em | F | C | Dm | G | Em Am | D',pad:1,
      lead:'E5/4 A5/4 C6/6 B5/2 | B5/4 G5/4 E5/8 | F5/4 A5/4 C6/6 A5/2 | G5/16 | D5/4 F5/4 A5/6 G5/2 | G5/4 B5/4 D6/8 | E6/4 D6/4 C6/4 B5/4 | A5/8 F#5/4 D5/4'},
    C:{ch:'Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | G',pad:1,dr:'soft',bass:'half',arp:'roll',fill:1,
      lead:'A5/12 G5/4 | E5/12 D5/4 | F5/8 A5/8 | G5/16 | C6/12 B5/4 | G5/12 E5/4 | F5/4 A5/4 C6/4 D6/4 | B5/8 D6/8',
      cm:'C5/8 E5/8 | B4/8 G4/8 | A4/8 C5/8 | E5/16 | A4/8 C5/8 | B4/8 E5/8 | A4/8 F4/8 | G4/8 B4/8'}},
  order:'I A B A+ C B+ A+',loop:1},

// First seas (Cambrian to Silurian): a rocking 6/8 with rolling arpeggios like waves.
ocean:{bpm:132,bar:12,bass:'six8',arp:'up',av:.032,
  drums:{
    main:{k:'x.........x.',s:'......x.....',h:'x.x.x.x.x.x.'},
    'main+':{k:'x.....x...x.',s:'......x.....',h:'x.xxx.x.xxx.'},
    soft:{k:'x...........',h:'......x.....'},
    fill:{k:'x.........x.',s:'......x.xxXX',h:'x.x.x.......'}},
  sec:{
    I:{ch:'Am7 | D',dr:'soft',pad:1,fill:1},
    A:{ch:'Am7 | D | Am7 | D | Fmaj7 | G | Em7 | Am',
      lead:'E5/6 D5/2 C5/2 D5/2 | E5/4 F#5/2 A5/6 | G5/2 E5/2 D5/2 E5/6 | r/6 A4/2 B4/2 C5/2 | A5/6 G5/2 E5/2 C5/2 | D5/6 B4/2 D5/2 G5/2 | E5/4 D5/2 B4/6 | A4/12'},
    A2:{ch:'Am7 | D | Am7 | D | Fmaj7 | G | Em7 | E',
      lead:'E5/6 D5/2 C5/2 D5/2 | E5/4 F#5/2 A5/4 B5/2 | C6/2 B5/2 A5/2 G5/6 | F#5/4 E5/2 D5/6 | C5/2 E5/2 A5/2 G5/2 F5/2 E5/2 | D5/2 G5/2 B5/2 D6/6 | B5/4 A5/2 G5/2 E5/4 | G#5/6 B5/6'},
    B:{ch:'Fmaj7 | G | Em7 | Am7 | Dm7 | G | Cmaj7 | E7',pad:1,
      lead:'A5/2 C6/2 A5/2 G5/6 | B5/2 D6/2 B5/2 A5/6 | G5/2 B5/2 G5/2 E5/6 | C5/4 E5/2 A5/6 | F5/2 A5/2 C6/2 A5/2 F5/2 D5/2 | B4/2 D5/2 G5/2 F5/2 D5/2 B4/2 | E5/6 G5/2 B5/2 C6/2 | B5/6 G#5/6'},
    C:{ch:'Fmaj7 | Fmaj7 | Em7 | Em7 | Dm7 | Dm7 | Esus | E',dr:'soft',pad:1,bass:'six8long',arp:'roll',fill:1,
      lead:'A5/12 | C6/6 B5/6 | G5/12 | B5/6 A5/6 | F5/6 A5/6 | C6/6 D6/6 | E6/12 | G#5/12'}},
  order:'I A A2 B A+ C B+ A2+',loop:1},

// Devonian reef and estuary: busier, with a funky bass and a call and answer in the break.
reef:{bpm:116,bar:16,bass:'funk',arp:'chip',
  drums:{
    main:{k:'x..x..x...x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x...',o:'..............x.'},
    'main+':{k:'x..x..x...x..x..',s:'....x.......x..x',h:'x.xxx.xxx.xxx...',o:'..............x.'},
    soft:{k:'x.......x.......',h:'....x.......x...'},
    brk:{k:'x..x......x..x..',s:'....x.......X...',h:'x...x...x...x...'},
    fill:{k:'x..x..x.........',s:'....x...x.x.xxXX',h:'x.x.x.x.........'}},
  sec:{
    I:{ch:'F | F',dr:'soft',fill:1},
    A:{ch:'Fmaj7 | Gm7 | Am7 | Bb | Fmaj7 | Gm7 | Bb | C',
      lead:'C5/2 F5/2 A5/2 C6/4 A5/2 G5/4 | F5/2 G5/2 Bb5/4 A5/2 G5/2 F5/4 | E5/4 C5/2 E5/2 G5/8 | F5/2 D5/2 F5/2 Bb5/10 | C5/2 F5/2 A5/2 C6/4 D6/2 C6/4 | Bb5/2 A5/2 G5/4 F5/2 G5/2 Bb5/4 | D6/4 C6/4 Bb5/4 F5/4 | G5/8 E5/4 C5/4'},
    B:{ch:'Dm7 | Am7 | Bbmaj7 | F | Dm7 | Am7 | Gm7 | C7',pad:1,
      lead:'A5/6 F5/2 D5/8 | E5/2 G5/2 A5/2 C6/10 | D6/6 C6/2 A5/8 | C6/2 A5/2 F5/12 | D5/2 F5/2 A5/2 C6/2 D6/8 | E6/4 C6/4 A5/8 | Bb5/4 A5/4 G5/4 F5/4 | E5/4 G5/4 Bb5/4 C6/4'},
    C:{ch:'Bb | C | Am7 | Dm7 | Bb | C | F | F',dr:'brk',arp:'up',fill:1,
      lead:'r/8 F5/2 G5/2 A5/4 | G5/2 E5/2 C5/12 | r/8 E5/2 G5/2 C6/4 | A5/16 | r/8 D6/2 C6/2 Bb5/4 | C6/2 Bb5/2 G5/12 | A5/16 | r/16',
      cm:'D5/2 F5/2 Bb4/4 r/8 | r/16 | C5/2 E5/2 A4/4 r/8 | r/8 D5/2 F5/2 A5/4 | F5/2 D5/2 Bb4/4 r/8 | r/16 | r/8 C5/2 F5/2 A5/4 | C6/2 A5/2 F5/2 C5/2 r/8'}},
  order:'I A B A+ C B+ A+',loop:1},

// First steps on land: a bouncy walking tune.
land:{bpm:126,bar:16,bass:'pump',arp:'chip',
  drums:{
    main:{k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},
    'main+':{k:'x...x...x...x.x.',s:'....x.......x...',h:'xxx.xxx.xxx.xxx.'},
    soft:{k:'x.......x.......',h:'..x...x...x...x.'},
    brk:{k:'x..x..x...x.....',s:'....x.......x...',h:'x...x...x...x...'},
    fill:{k:'x...x...x.......',s:'....x...xxx.XxXX',h:'..x...x.........'}},
  sec:{
    I:{ch:'D | A',dr:'soft',fill:1},
    A:{ch:'D | D | G | A | Bm | G | Em | A',
      lead:'F#5/2 A5/2 r/2 A5/2 B5/2 A5/2 F#5/4 | D5/4 E5/2 F#5/2 E5/4 D5/4 | B5/2 D6/2 r/2 D6/2 E6/2 D6/2 B5/4 | A5/8 E5/4 C#5/4 | D5/2 F#5/2 B5/4 A5/2 F#5/2 D5/4 | G5/2 B5/2 D6/4 B5/4 G5/4 | E5/4 G5/4 B5/4 E6/4 | C#6/8 A5/4 r/4'},
    B:{ch:'Bm | F#m | G | D | Em | Bm | C | A',pad:1,
      lead:'B4/4 D5/4 F#5/8 | E5/2 F#5/2 E5/2 C#5/2 A4/8 | B4/4 D5/4 G5/6 F#5/2 | F#5/4 E5/4 D5/8 | E5/2 G5/2 B5/4 A5/2 G5/2 E5/4 | F#5/4 D5/4 B4/8 | C5/2 E5/2 G5/2 C6/2 B5/2 G5/2 E5/4 | A5/4 C#6/4 E6/8'},
    C:{ch:'G | A | F#m | Bm | G | A | D | D',dr:'brk',bass:'walk',arp:'',fill:1,
      lead:'D6/2 r/2 B5/2 r/2 G5/2 r/6 | E6/2 r/2 C#6/2 r/2 A5/2 r/6 | F#6/2 r/2 C#6/2 r/2 A5/2 r/6 | B5/2 A5/2 F#5/2 D5/2 B4/8 | G5/2 A5/2 B5/2 D6/2 B5/4 G5/4 | A5/2 B5/2 C#6/2 E6/2 C#6/4 A5/4 | D6/12 r/4 | r/8 A5/2 B5/2 C#6/4',
      cm:'r/8 G5/2 B5/2 D6/4 | r/8 A5/2 C#6/2 E6/4 | r/8 F#5/2 A5/2 C#6/4 | r/16 | r/16 | r/16 | r/4 A5/2 F#5/2 D5/8 | r/16'}},
  order:'I A B A+ C B+ A+',loop:1},

// Coal swamp and deep forest: slow, damp and a little mysterious.
swamp:{bpm:96,bar:16,bass:'half',arp:'roll',duty:.5,lv:.065,
  drums:{
    main:{k:'x.....x...x.....',s:'........x.......',h:'x.x.x.x.x.x.x.x.'},
    'main+':{k:'x.....x...x..x..',s:'........x......x',h:'x.xxx.xxx.xxx.xx'},
    soft:{k:'x...............',t:'..........x.....',h:'........x.......'},
    fill:{k:'x.....x.........',s:'........x...xxXX',h:'x.x.x.x.........'}},
  sec:{
    I:{ch:'Em | Em',dr:'soft',pad:1,fill:1},
    A:{ch:'Em | Cmaj7 | Am7 | B7 | Em | Cmaj7 | Am7 | B7',pad:1,
      lead:'B4/2 E5/2 G5/2 B5/10 | A5/2 G5/2 E5/2 B4/10 | C5/2 E5/2 G5/4 F#5/4 E5/4 | D#5/12 r/4 | B4/2 E5/2 G5/2 B5/6 C6/2 B5/2 | G5/4 E5/2 G5/2 B5/8 | A5/4 G5/4 E5/4 C5/4 | B4/8 A4/4 D#5/4'},
    B:{ch:'Am | D | G | Cmaj7 | Am | B7 | Em | Em',
      lead:'E5/4 A5/4 C6/8 | B5/4 A5/4 F#5/8 | G5/4 B5/4 D6/8 | E6/6 D6/2 B5/8 | C6/4 B5/4 A5/4 E5/4 | F#5/4 A5/4 D#6/8 | E6/16 | r/16'},
    C:{ch:'Em | Em | C | C | Am | Am | B | B',dr:'soft',bass:'long',arp:'up',pad:1,fill:1,
      lead:'r/16 | G5/2 F#5/2 E5/12 | r/16 | G5/2 A5/2 B5/12 | r/16 | C6/2 B5/2 A5/12 | r/8 F#5/8 | D#5/16'}},
  order:'I A B A+ C B+',loop:1},

// Boss fights: fast and driving.
boss:{bpm:152,bar:16,bass:'drive',arp:'chip',lv:.07,bv:.26,
  drums:{
    main:{k:'x.x...x.x.x...x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
    'main+':{k:'x.x.x.x.x.x.x.x.',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx'},
    soft:{k:'x.......x.......',h:'x...x...x...x...'},
    tense:{k:'x.......x.......',t:'..............x.',h:'..x...x...x...x.'},
    fill:{k:'x.x...x.........',s:'....x...xxxxXXXX'}},
  sec:{
    I:{ch:'Em | Em',dr:'soft',fill:1},
    A:{ch:'Em | Em | C | D | Em | Em | F | B',
      lead:'E5/2 E5/2 G5/2 E5/2 A5/2 E5/2 B5/4 | C6/2 B5/2 A5/2 G5/2 F#5/4 G5/4 | E5/2 G5/2 C6/4 B5/4 G5/4 | A5/2 F#5/2 D5/4 F#5/4 A5/4 | E5/2 E5/2 G5/2 E5/2 A5/2 E5/2 B5/4 | E6/4 D6/4 B5/4 G5/4 | F5/2 A5/2 C6/4 A5/4 F5/4 | D#6/8 B5/8'},
    B:{ch:'Am | Em | Am | B | C | D | B | B',pad:1,
      lead:'A5/6 C6/6 E6/4 | D6/4 B5/4 G5/8 | A5/6 C6/6 E6/4 | F#6/8 D#6/8 | C6/2 B5/2 C6/2 E6/2 G6/4 E6/4 | D6/2 C#6/2 D6/2 F#6/2 A6/4 F#6/4 | B5/2 A5/2 B5/2 D#6/2 F#6/8 | F#6/2 E6/2 D#6/2 B5/2 A5/2 G5/2 F#5/4'},
    C:{ch:'Em | F | Em | F | C | B | Em | B',dr:'tense',bass:'long',arp:'up',pad:1,fill:1,
      lead:'B5/16 | C6/16 | B5/8 G5/8 | A5/16 | E5/8 G5/8 | F#5/16 | E5/16 | D#5/16'}},
  order:'I A B A+ C B+ A+',loop:1}
};
