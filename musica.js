/* ---------------------------------------------------------------
   Sottofondo: "Jingle Bells" (J. Pierpont, 1857, pubblico dominio),
   suonata dal browser come un carillon. Nessun file audio da scaricare
   e nessun diritto da pagare.
   --------------------------------------------------------------- */
const VOLUME = 0.14;           // da 0 a 1
const BATTITO = 60 / 100;      // 100 battiti al minuto

// melodia: [nota, durata in battiti], una riga per battuta
const MELODIA = [
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5],
  ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1],
  ['D5', 2], ['G5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5],
  ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5],
  ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1],
  ['C5', 4]
];
// accompagnamento: un accordo per battuta
const ACCORDI = {
  C: ['C3', 'E4', 'G4'], F: ['F3', 'F4', 'A4'], G: ['G2', 'D4', 'B3'], D: ['D3', 'F#4', 'C4']
};
const GIRO = ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'];

function frequenza(nota) {
  const [, lettera, diesis, ottava] = nota.match(/^([A-G])(#?)(\d)$/);
  const semitono = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[lettera] + (diesis ? 1 : 0);
  return 440 * 2 ** ((semitono + (Number(ottava) + 1) * 12 - 69) / 12);
}

// tutti gli eventi del brano, in ordine di tempo (in battiti)
function spartito() {
  const eventi = [];
  let t = 0;
  for (const [nota, durata] of MELODIA) {
    eventi.push({ t, tipo: 'carillon', f: frequenza(nota), forza: 1 });
    t += durata;
  }
  GIRO.forEach((sigla, battuta) => {
    const [basso, ...resto] = ACCORDI[sigla].map(frequenza);
    const inizio = battuta * 4;
    for (const b of [0, 2]) eventi.push({ t: inizio + b, tipo: 'morbido', f: basso, forza: .5 });
    for (const b of [1, 3]) resto.forEach(f => eventi.push({ t: inizio + b, tipo: 'morbido', f, forza: .16 }));
    for (let b = 0; b < 4; b++) eventi.push({ t: inizio + b, tipo: 'sonaglio', forza: b % 2 ? .1 : .06 });
  });
  return { eventi: eventi.sort((a, b) => a.t - b.t), lunghezza: GIRO.length * 4 };
}

function creaSuonatore(ctx) {
  const uscita = ctx.createGain();
  uscita.gain.value = VOLUME;
  uscita.connect(ctx.destination);

  // fruscio per i sonagli della slitta
  const fruscio = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate);
  fruscio.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1);

  const inviluppo = (quando, picco, coda) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, quando);
    g.gain.linearRampToValueAtTime(picco, quando + .008);
    g.gain.exponentialRampToValueAtTime(.001, quando + coda);
    g.connect(uscita);
    return g;
  };
  const tono = (f, quando, picco, coda) => {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    o.connect(inviluppo(quando, picco, coda));
    o.start(quando);
    o.stop(quando + coda);
  };

  return function suona(evento, quando) {
    if (evento.tipo === 'carillon') {
      tono(evento.f, quando, .55 * evento.forza, 1.4);
      tono(evento.f * 2, quando, .14, .7);
      tono(evento.f * 4.02, quando, .06, .25);
    } else if (evento.tipo === 'morbido') {
      tono(evento.f, quando, evento.forza * .6, 1);
    } else {
      const s = ctx.createBufferSource();
      const filtro = ctx.createBiquadFilter();
      s.buffer = fruscio;
      filtro.type = 'highpass';
      filtro.frequency.value = 7500;
      s.connect(filtro).connect(inviluppo(quando, evento.forza, .12));
      s.start(quando);
      s.stop(quando + .12);
    }
  };
}

(function sottofondo() {
  const bottone = document.getElementById('musica');
  const Contesto = window.AudioContext || window.webkitAudioContext;
  if (!Contesto) { bottone.hidden = true; return; }

  const ctx = new Contesto();
  const suona = creaSuonatore(ctx);
  const { eventi, lunghezza } = spartito();
  let voluta = true, indice = 0, inizioGiro = .1;

  // programma le note poco prima che vadano suonate; finito il giro ricomincia
  setInterval(() => {
    for (;;) {
      const e = eventi[indice];
      const quando = inizioGiro + e.t * BATTITO;
      if (quando > ctx.currentTime + .3) break;
      suona(e, Math.max(quando, ctx.currentTime));
      if (++indice === eventi.length) {
        indice = 0;
        inizioGiro += lunghezza * BATTITO;
      }
    }
  }, 80);

  function mostraStato() {
    const accesa = voluta && ctx.state === 'running';
    bottone.setAttribute('aria-pressed', accesa);
    bottone.setAttribute('aria-label', accesa ? 'Spegni la musica' : 'Accendi la musica');
  }
  ctx.addEventListener('statechange', mostraStato);

  // i browser non fanno partire l'audio da soli: si avvia al primo tocco o tasto
  const sblocca = e => {
    if (voluta && ctx.state !== 'running' && !bottone.contains(e.target)) ctx.resume();
  };
  addEventListener('click', sblocca, true);
  addEventListener('keydown', sblocca, true);

  bottone.addEventListener('click', () => {
    voluta = !(voluta && ctx.state === 'running');
    (voluta ? ctx.resume() : ctx.suspend()).then(mostraStato);
  });

  // in silenzio quando la scheda non è in primo piano
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.suspend();
    else if (voluta) ctx.resume();
  });

  mostraStato();
})();
