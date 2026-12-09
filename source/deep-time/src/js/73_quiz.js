// ---------- bonus questions: "how did it really happen?" A right answer masters the change: a permanent bonus points cannot buy ----------
// Facts reused from the checked question set of the sister game. The first answer in each list is the right one; the order shown is shuffled.
// q[1], where present, is asked on a retry. m: stat changes applied in computeStats while the lineage owns the innovation.
const QUIZ_RETRY = 30;
const QUIZ = {
  cranium: { bonus: 'Sturdy skull: health +12%.', m: { hpM: 1.12 }, q: [
    { q: 'The first fishes had a skull, eyes and gills. What did they not have yet?', a: ['Jaws', 'A tail', 'Muscles'], why: 'For tens of millions of years fishes had no jaws. They sucked, scraped or filtered their food.' },
    { q: 'Many animals evolved eyes in the Cambrian seas. Why were eyes such an advantage?', a: ['You can find food and spot hunters from far away', 'They make you swim faster', 'They let you breathe'], why: 'Once some animals could see, others that could not were easy to catch or easy to lose. Sight spread fast.' }] },
  jaws: { bonus: 'Strong hinge: bite +15%.', m: { biteM: 1.15 }, q: [
    { q: 'Jaws evolved from a body part that fishes already had. Which one?', a: ['The front gill arches', 'The front fins', 'The eyes'], why: 'The front pair of gill arches hinged forward and became the upper and lower jaws.' },
    { q: 'What do gill arches do in a fish?', a: ['They hold the gills open so water can flow over them', 'They store food', 'They pump the blood'], why: 'Gill arches are hoops of gristle or bone behind the mouth. The front pair found another use: as jaws.' }] },
  bone: { bonus: 'Dense bone: health +10%, swim speed +4%.', m: { hpM: 1.1, swimM: 1.04 }, q: [
    { q: 'Sharks have skeletons of rubbery cartilage. What did the bony fishes grow instead?', a: ['A skeleton of hard bone', 'A shell', 'A second tail'], why: 'Bone is stronger and stiffer than cartilage. Most fishes alive today are bony fishes.' }] },
  lobefins: { bonus: 'Muscular fins: turning +15%.', m: { turnM: 1.15 }, q: [
    { q: 'What is inside a lobe fin that an ordinary fish fin does not have?', a: ['Bones and muscles', 'Air', 'Extra gills'], why: 'One bone, then two, then many: the same pattern as the bones in your own arm.' }] },
  wrists: { bonus: 'Supple neck: your bite reaches 25% further.', m: { reachM: 1.25 }, q: [
    { q: 'Tiktaalik could do something no fish before it could. What?', a: ['Turn its head: it had a neck', 'Breathe underwater', 'Lay eggs'], why: 'In fishes the skull is joined to the shoulders. Tiktaalik lost that link, so its head could move on its own.' }] },
  digits: { bonus: 'Sure-footed: walking speed +12%.', m: { landM: 1.12 }, q: [
    { q: 'Acanthostega was one of the first animals with fingers. How many did it have on each hand?', a: ['Eight', 'Five', 'Two'], why: 'The earliest limbs had seven or eight digits. Five became the usual number later.' },
    { q: 'Where did legs with toes first evolve?', a: ['In the water, among weedy shallows', 'On dry land', 'Up in the trees'], why: 'The first legs were paddles for pushing through weeds and shallows. Walking on land came afterwards.' }] },
  ribcage: { bonus: 'Strong frame: health +10%, walking speed +5%.', m: { hpM: 1.1, landM: 1.05 }, q: [
    { q: 'Why did the early four-legged animals still have to go back to the water?', a: ['Their soft eggs would dry out on land', 'They could not breathe air', 'They could not see on land'], why: 'Like frog spawn, their eggs had no shell and had to be laid in water.' }] },
  amnion: { bonus: 'Safe nest: health +8%, and a death costs 5% less of your points.', m: { hpM: 1.08, deathD: -0.05 }, q: [
    { q: 'Why can a shelled egg be laid on dry land?', a: ['It holds its own water and food inside', 'It is too hard to break', 'It can float'], why: 'Inside the shell, thin membranes wrap the embryo in fluid: a private pond.' },
    { q: 'Which animals alive today descend from the first amniotes?', a: ['Reptiles, birds and mammals', 'Frogs and newts', 'Sharks and rays'], why: 'Every reptile, bird and mammal, people included, descends from those small egg-layers.' }] },
  shield: { bonus: 'Thicker shield: 6% more of every bite is turned.', m: { armourA: 0.06 }, q: [
    { q: 'Where did bone first appear in the history of fishes?', a: ['As armour plates in the skin', 'Inside the fins', 'In the backbone'], why: 'The earliest bone was on the outside: shields and scales on jawless fishes. Bony skeletons inside came later.' }] },
  lung: { bonus: 'Rich blood: wounds heal 30% faster.', m: { regenM: 1.3 }, q: [
    { q: 'Lungs first appeared in fishes. What were they for?', a: ['Gulping air when the water ran low on oxygen', 'Making sounds', 'Storing food'], why: 'Warm, still water holds little oxygen. A pouch off the gut let a fish swallow air at the surface.' },
    { q: 'In most fishes alive today, the air pouch turned into something else. What?', a: ['A swim bladder that keeps them afloat', 'A second stomach', 'A new set of gills'], why: 'Lungs came first. The swim bladder that lets modern fishes hover in the water evolved from them.' }] },
  dryskin: { bonus: 'Tough scales: 5% more of every bite is turned.', m: { armourA: 0.05 }, q: [
    { q: 'What does waterproof, scaly skin protect a land animal from?', a: ['Drying out', 'Getting wet', 'The dark'], why: 'Skin sealed with tough keratin keeps the water inside the body, so the animal can live far from a pond.' }] },
  lateral: { bonus: 'Fine-tuned: the lateral line reaches 60% further.', m: { lateralM: 1.6 }, q: [
    { q: 'What does the lateral line of a fish sense?', a: ['Movement and pressure in the water', 'Light', 'Smells'], why: 'A row of tiny sensors along each side feels the ripples made by anything moving nearby.' }] },
};
const Quiz = {
  state: {}, cur: null,     // state[id] = { s: 1 mastered | 2 missed, at: points earned when missed, n: tries }
  won(id) { const s = this.state[id]; return !!s && s.s === 1; },
  wait(id) { const s = this.state[id]; return s && s.s === 2 ? Math.max(0, s.at + QUIZ_RETRY - (G.stats.earned || 0)) : 0; },
  ready(id) { return !!QUIZ[id] && !this.won(id) && this.wait(id) <= 0; },
  apply(st, I) { for (const id in QUIZ) { if (!I[id] || !this.won(id)) continue; const m = QUIZ[id].m;
      if (m.hpM) st.hp *= m.hpM; if (m.biteM) st.bite *= m.biteM; if (m.swimM) { st.swim *= m.swimM; st.swimBL *= m.swimM; } if (m.turnM) st.turn *= m.turnM; if (m.landM) { st.land *= m.landM; st.landBL *= m.landM; }
      if (m.armourA) st.armour = Math.min(0.7, st.armour + m.armourA); if (m.regenM) st.regen *= m.regenM; if (m.lateralM) st.lateral *= m.lateralM; if (m.deathD) st.deathLoss = Math.max(0.05, st.deathLoss + m.deathD); if (m.reachM) st.reach = m.reachM; } },
  // one line for the innovation card
  line(id, owned) { const Q = QUIZ[id]; if (!Q) return '';
    if (this.won(id)) return `<div class="qz won">★ Mastered. ${Q.bonus}</div>`;
    const w = this.wait(id); if (w > 0) return `<div class="qz">Bonus question: try again after ${w} more points. Prize: ${Q.bonus}</div>`;
    return owned ? `<div class="qz"><button class="qb" data-act="quiz:${id}">Bonus question</button> Answer it to master this. Prize: ${Q.bonus}</div>` : `<div class="qz">Evolve this and a bonus question follows. Prize for a right answer: ${Q.bonus}</div>`; },
  open(id, done) {
    const Q = QUIZ[id]; if (!Q || !this.ready(id)) return false; const st = this.state[id], item = Q.q[st && st.n ? st.n % Q.q.length : 0];
    const order = [0, 1, 2].sort(() => Math.random() - 0.5); this.cur = { id, item, order, done, phase: 1 };
    const c = $('#quiz'); c.classList.remove('hidden');
    c.innerHTML = `<div class="box"><div class="cap">Bonus question &middot; ${INN[id].name}</div><div class="prize"><span class="cap">Prize for a right answer</span>${Q.bonus}<br><small>A permanent bonus that points cannot buy. A wrong answer costs nothing.</small></div>
      <h3>${item.q}</h3><div class="ans">${order.map((k, i) => `<button class="an" data-k="${k}"><kbd>${i + 1}</kbd>${item.a[k]}</button>`).join('')}</div><div class="center"><button class="btn sec" id="qz-skip">Not now</button></div></div>`;
    c.querySelector('.ans').onclick = e => { const b = e.target.closest('.an'); if (b) this.answer(+b.dataset.k); }; $('#qz-skip').onclick = () => this.close();
    Audio_.play('card'); return true;
  },
  answer(k) {
    const c = this.cur; if (!c || c.phase !== 1) return; c.phase = 2; const Q = QUIZ[c.id], right = k === 0, prev = this.state[c.id] || { n: 0 };
    this.state[c.id] = right ? { s: 1, n: prev.n + 1 } : { s: 2, at: G.stats.earned || 0, n: prev.n + 1 };
    const box = $('#quiz .box'); Audio_.play(right ? 'breed' : 'tick');
    box.innerHTML = `<div class="cap">Bonus question &middot; ${INN[c.id].name}</div><h3 class="${right ? 'ok' : 'no'}">${right ? '★ Mastered' : 'Not quite'}</h3>
      <p class="qa">${right ? '' : 'The answer: '}<b>${c.item.a[0]}.</b></p><p>${c.item.why}</p>
      <div class="prize">${right ? `<span class="cap">Yours for good</span>${Q.bonus}` : `Nothing is lost. You can try again once you have earned ${QUIZ_RETRY} more points.<br><small>Prize still on offer: ${Q.bonus}</small>`}</div>
      <div class="center"><button class="btn go" id="qz-ok">Continue</button></div>`;
    $('#qz-ok').onclick = () => this.close(); if (right) Narr.say('quiz_first'); Game.save();
  },
  close() { const c = this.cur; this.cur = null; $('#quiz').classList.add('hidden'); $('#quiz').innerHTML = ''; if (c && c.done) c.done(); },
  key(code) { const c = this.cur; if (!c) return false; if (c.phase === 1) { const i = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(code) % 3; if (code.startsWith('Digit') || code.startsWith('Numpad')) { if (i >= 0) this.answer(c.order[i]); } else if (code === 'Escape') this.close(); }
    else if (code === 'Enter' || code === 'Space' || code === 'Escape') this.close(); return true; },
};
