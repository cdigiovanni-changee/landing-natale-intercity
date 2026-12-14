const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const attendi = ms => new Promise(r => setTimeout(r, ms));
const radice = document.documentElement;
const fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
radice.classList.toggle('fermo', fermo);

/* ---------- testi di esempio (dallo storyboard) ---------- */
const ESEMPIO = {
  saluto: 'Cara',
  destinatario: 'Marta',
  mittente: 'Luca',
  messaggio: 'Tanti auguri dal tuo fratellone! Ci vediamo per il pranzo di Natale!'
};
let dati = { ...ESEMPIO };

/* ---------- busta: componente usato nell'hero e sullo schermo ---------- */
const ALBERO = '<svg viewBox="0 0 40 50"><path fill="#1f5c3d" d="M20 6 29 19h-4l8 11h-5l7 10H5l7-10H7l8-11h-4z"/><path fill="#6b4423" d="M17 40h6v5h-6z"/></svg>';
const AGRIFOGLIO = '<svg class="agrifoglio" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M19 22C12 22 5 17 3 9c5 1 5-2 8-3 1 4 5 2 6 6 3 1 4 6 2 10zM21 22c1-7 7-14 16-15-1 4 2 5 0 8-3 0-2 4-6 4 0 3-5 5-10 3z"/><circle cx="18" cy="27" r="3"/><circle cx="24" cy="27" r="3"/><circle cx="21" cy="32" r="3"/></svg>';

const MODELLO = `
<div class="busta">
  <div class="faccia fronte">
    <div class="francobollo">${ALBERO}</div>
    <p class="augurio">Tanti auguri di Natale</p>
    <p class="a-chi">a <b data-campo="destinatario"></b></p>
  </div>
  <div class="faccia retro">
    <div class="interno"></div>
    <div class="lettera">
      ${AGRIFOGLIO}
      <div class="testo">
        <p><span data-campo="intestazione"></span><br><span data-campo="messaggio"></span></p>
        <p class="firma" data-campo="firma"></p>
      </div>
      <span class="marchio">inter<span>C</span>ity</span>
    </div>
    <div class="tasca">
      <svg viewBox="0 0 840 490" preserveAspectRatio="none">
        <path fill="#0f87d4" d="M0 0 400 300 0 490Z"/>
        <path fill="#0f87d4" d="M840 0 440 300 840 490Z"/>
        <path fill="#1592e0" d="M0 490 372 250Q420 220 468 250L840 490Z"/>
        <path fill="none" stroke="#5cb8f0" stroke-width="2" d="M0 490 372 250Q420 220 468 250L840 490"/>
      </svg>
    </div>
    <div class="lembo">
      <div class="lembo-forma"></div>
      <div class="lembo-testo"><b data-campo="da"></b><span class="marchio">inter<span>C</span>ity</span></div>
    </div>
  </div>
</div>`;

// grassetto su "auguri" e "Natale", come nella reference; solo nodi di testo, niente HTML dall'utente
function evidenzia(el, testo) {
  el.replaceChildren(...testo.split(/(tanti auguri|auguri|natale)/gi).map((pezzo, i) => {
    if (i % 2 === 0) return document.createTextNode(pezzo);
    const s = document.createElement('strong');
    s.textContent = pezzo;
    return s;
  }));
}

// i nomi lunghi rimpiccioliscono per restare nella busta
const dimensione = (nome, max) => Math.min(max, 105 / Math.max(nome.length, 1)) + 'cqw';

function compila(palco) {
  const campo = n => $(`[data-campo="${n}"]`, palco);
  campo('destinatario').textContent = dati.destinatario;
  campo('destinatario').style.setProperty('--dim', dimensione(dati.destinatario, 9));
  campo('da').textContent = 'Da ' + dati.mittente;
  campo('da').style.setProperty('--dim', dimensione('Da ' + dati.mittente, 8));
  campo('intestazione').textContent = `${dati.saluto} ${dati.destinatario},`;
  evidenzia(campo('messaggio'), dati.messaggio);
  campo('firma').textContent = dati.mittente;
  adatta(palco);
}

// riduce il carattere finché testo e firma stanno sopra la tasca della busta
function adatta(palco) {
  const lettera = $('.lettera', palco), testo = $('.testo', palco);
  for (let dim = 4.2; dim >= 2.6; dim -= .2) {
    lettera.style.setProperty('--testo', dim.toFixed(1) + 'cqw');
    if (testo.offsetHeight <= lettera.offsetWidth * .43) break;
  }
}

function creaBusta(palco, onScena = () => {}) {
  palco.innerHTML = MODELLO;
  palco.tabIndex = 0;
  palco.setAttribute('role', 'button');
  palco.setAttribute('aria-label', 'Busta di auguri: premi per passare alla scena successiva');
  // le scene si attraversano una alla volta: giro della busta, apertura del lembo,
  // uscita del biglietto (e al contrario in chiusura), senza mai sovrapporle
  const PASSI = [1550, 950, 1450];        // ms tra le scene 0-1, 1-2, 2-3
  const SOSTE = { 0: 2400, 1: 1500, 3: 6500 };
  let timer, scena = 0, meta = 0, libera = 0;

  const imposta = n => { scena = n; palco.dataset.scena = n; };
  const ferma = () => clearTimeout(timer);
  const vai = (n, poi) => {
    ferma();
    const attesa = libera - performance.now();
    if (attesa > 0) { timer = setTimeout(vai, attesa, n, poi); return; }
    if (scena === n) { poi?.(); return; }
    const prossima = scena + Math.sign(n - scena);
    const durata = PASSI[Math.min(scena, prossima)];
    libera = performance.now() + durata;
    imposta(prossima);
    timer = setTimeout(vai, durata, n, poi);
  };
  // porta la busta alla scena richiesta e restituisce quanti ms serviranno
  const mostra = (n, poi) => {
    meta = n;
    onScena(n);
    if (fermo) { ferma(); imposta(n); return 0; }
    let ms = Math.max(0, libera - performance.now());
    for (let s = Math.min(scena, n); s < Math.max(scena, n); s++) ms += PASSI[s];
    vai(n, poi);
    return ms;
  };
  const ciclo = n => mostra(n, () => {
    timer = setTimeout(ciclo, SOSTE[n], n === 0 ? 1 : n === 1 ? 3 : 0);
  });
  const riproduci = () => fermo ? mostra(3) : ciclo(0);
  const avanti = () => mostra(meta === 0 ? 1 : meta === 1 ? 3 : 0);

  palco.addEventListener('click', avanti);
  palco.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); avanti(); }
  });
  compila(palco);
  imposta(0);
  onScena(0);
  return { palco, mostra, riproduci };
}

const bottoniScena = $$('.scene button');
const hero = creaBusta($('#bustaHero'));
const schermo = creaBusta($('#bustaSchermo'), n => {
  bottoniScena.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.scena) === n));
});

bottoniScena.forEach(b => b.addEventListener('click', () => schermo.mostra(Number(b.dataset.scena))));
$('#rivedi').addEventListener('click', () => schermo.riproduci());
hero.riproduci();
// ricalcola le misure quando arrivano i font
document.fonts.ready.then(() => { compila(hero.palco); compila(schermo.palco); });

// lo schermo parte quando entra in vista
const guarda = new IntersectionObserver(([voce]) => {
  if (voce.isIntersecting) { schermo.riproduci(); guarda.disconnect(); }
}, { threshold: .5 });
guarda.observe($('#bustaSchermo'));

// la busta dell'hero segue il puntatore
const heroSez = $('.hero');
heroSez.addEventListener('pointermove', e => {
  if (fermo || e.pointerType !== 'mouse') return;
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  hero.palco.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 12}deg)`;
});
heroSez.addEventListener('pointerleave', () => hero.palco.style.transform = '');

/* ---------- modulo ---------- */
const modulo = $('#modulo');
const campi = ['saluto', 'destinatario', 'mittente', 'messaggio'];

function aggiorna(e) {
  campi.forEach(c => dati[c] = $('#' + c).value.trim() || ESEMPIO[c]);
  $('#conta').textContent = $('#messaggio').value.length;
  compila(hero.palco);
  compila(schermo.palco);
  if (!e) return;
  e.target.removeAttribute('aria-invalid');
  // mostra la faccia della busta che si sta modificando
  const scena = { destinatario: 0, mittente: 1, messaggio: 3, saluto: 3 }[e.target.id];
  if (scena !== undefined) schermo.mostra(scena);
}
modulo.addEventListener('input', aggiorna);

$$('.idee button').forEach(b => b.addEventListener('click', () => {
  $('#messaggio').value = b.textContent;
  $('#messaggio').dispatchEvent(new Event('input', { bubbles: true }));
}));

modulo.addEventListener('submit', async e => {
  e.preventDefault();
  const richiesti = $$('[required]', modulo);
  richiesti.forEach(c => c.setAttribute('aria-invalid', !c.value.trim() || !c.checkValidity()));
  const primo = richiesti.find(c => c.getAttribute('aria-invalid') === 'true');
  if (primo) {
    const nome = primo.closest('label').firstChild.textContent.trim().toLowerCase();
    $('#errore').textContent = primo.id === 'data' && primo.value
      ? 'Il biglietto può viaggiare solo dal 22 al 25 dicembre.'
      : `Controlla il campo "${nome}" per spedire il biglietto.`;
    primo.focus();
    return;
  }
  $('#errore').textContent = '';

  const invio = $('[type="submit"]', modulo);
  invio.disabled = true;
  await spedisci();
  invio.disabled = false;

  const giorno = new Date($('#data').value + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  $('#riepilogo').textContent = `${dati.destinatario} lo vedrà il ${giorno} sul treno InterCity ${$('#numero').value}.`;
  $('#spedito').showModal();
});

$('#chiudi').addEventListener('click', () => {
  $('#spedito').close();
  modulo.reset();
  aggiorna();
  schermo.riproduci();
  $('#destinatario').focus();
});

// la busta si richiude, si stacca dallo schermo e vola via lasciando scintille
async function spedisci() {
  if (fermo) return;
  await attendi(schermo.mostra(0) + 400);

  const r = schermo.palco.getBoundingClientRect();
  const volo = document.createElement('div');
  volo.className = 'volante';
  volo.dataset.scena = 0;
  volo.innerHTML = MODELLO;
  compila(volo);
  Object.assign(volo.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  document.body.append(volo);
  $('.busta', schermo.palco).style.visibility = 'hidden';

  const scia = setInterval(() => {
    const b = volo.firstElementChild.getBoundingClientRect();
    scintille(b.left + b.width / 2, b.top + b.height / 2, 4, 60);
  }, 80);

  await volo.animate([
    { transform: 'translate(0,0) scale(1) rotate(0)' },
    { transform: 'translate(-12%, 8%) scale(.85) rotate(-8deg)', offset: .25 },
    { transform: `translate(${innerWidth - r.left}px, ${-r.bottom - 100}px) scale(.2) rotate(28deg)` }
  ], { duration: 2300, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished;

  clearInterval(scia);
  volo.remove();
  scintille(innerWidth / 2, innerHeight / 2.5, 60, 320);
  $('.busta', schermo.palco).style.visibility = '';
}

function scintille(x, y, quante, raggio) {
  if (fermo) return;
  const colori = ['#ffcd68', '#ffffff', '#1190df', '#ffe7b0'];
  for (let i = 0; i < quante; i++) {
    const s = document.createElement('i');
    s.className = 'scintilla';
    s.style.cssText = `left:${x}px;top:${y}px;--c:${colori[i % colori.length]}`;
    document.body.append(s);
    const a = Math.random() * Math.PI * 2, d = Math.random() * raggio;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(1.4)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 40}px) scale(0) rotate(180deg)`, opacity: 0 }
    ], { duration: 900 + Math.random() * 900, easing: 'ease-out' }).onfinish = () => s.remove();
  }
}

/* ---------- ghirlanda: festoni di pino, fiocchi blu InterCity, luci bianche ---------- */
function disegnaGhirlanda() {
  const contenitore = $('#ghirlanda');
  const W = contenitore.clientWidth;
  const k = W < 700 ? .72 : 1;                 // più piccola su telefono
  const w = W / k;
  const campate = Math.max(2, Math.round(w / 440));
  const margine = 44, passo = (w - margine * 2) / campate;
  let seme = 11;
  const caso = () => (seme = (seme * 48271) % 2147483647) / 2147483647;

  const punto = (x0, x1, t, freccia) => [x0 + (x1 - x0) * t, 26 + freccia * 4 * t * (1 - t)];
  const verdi = ['#1f5a41', '#2c7352', '#3d8a63', '#245f49'];
  const rametto = (x, y, ang, lung) =>
    `<path transform='translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(0)})' fill='${verdi[Math.floor(caso() * 4)]}' d='M0 0Q${lung * .45} -6 ${lung} 0Q${lung * .45} 6 0 0Z'/>`;

  let pino = '', luci = '', palline = '', fiocchi = '';
  // tratti: due code ai bordi più le campate
  const tratti = [[-50, margine, 12], ...Array.from({ length: campate }, (_, i) => [margine + i * passo, margine + (i + 1) * passo, 52]), [w - margine, w + 50, 12]];

  tratti.forEach(([x0, x1, freccia]) => {
    const n = Math.ceil((x1 - x0) / 6);
    let filo = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = punto(x0, x1, t, freccia);
      const pendenza = Math.atan2(freccia * 4 * (1 - 2 * t), x1 - x0) * 180 / Math.PI;
      for (const lato of [-1, 1]) {
        pino += rametto(x, y + lato * 3, pendenza + lato * (18 + caso() * 55) + (caso() < .5 ? 180 : 0), 20 + caso() * 16);
      }
      const onda = y + Math.sin(i * .75) * 9;
      filo += `${i ? 'L' : 'M'}${x.toFixed(1)} ${onda.toFixed(1)}`;
      if (i % 4 === 2) {
        luci += `<g class='luce' style='animation-delay:${(-caso() * 4).toFixed(2)}s'><circle cx='${x}' cy='${onda}' r='10' fill='url(#alone)'/><circle cx='${x}' cy='${onda}' r='2.8' fill='#fff'/></g>`;
      }
    }
    pino += `<path d='${filo}' fill='none' stroke='#0d2b22' stroke-width='1.2'/>`;

    if (freccia > 20) [.24, .5, .76].forEach((t, i) => {
      const [x, y] = punto(x0, x1, t, freccia);
      const r = i === 1 ? 11 : 8.5, giu = i === 1 ? 20 : 15;
      const tinta = i === 1 ? 'url(#blu)' : 'url(#argento)';
      palline += `<g class='pallina' style='animation-delay:${(-caso() * 6).toFixed(2)}s'>
        <path d='M${x} ${y + 4}v${giu}' stroke='#c9d8ec' stroke-width='1'/>
        <rect x='${x - 3.5}' y='${y + giu + 1}' width='7' height='5' rx='1' fill='#c9d8ec'/>
        <circle cx='${x}' cy='${y + giu + 5 + r}' r='${r}' fill='${tinta}'/></g>`;
    });
  });

  for (let i = 0; i <= campate; i++) {
    fiocchi += `<g transform='translate(${margine + i * passo} 28) scale(1.18)'>
      <path fill='#0a6cba' d='M-5 4C-10 22-17 36-24 48l10-3 5 9C-4 40 0 22 3 6ZM5 4C10 22 17 36 24 48l-10-3-5 9C4 40 0 22-3 6Z'/>
      <path fill='url(#blu)' d='M-3-2C-16-22-40-24-42-10S-32 16-4 5ZM3-2C16-22 40-24 42-10S32 16 4 5Z'/>
      <path fill='#07579a' d='M-5 0C-14-8-27-11-30-5-24 2-14 4-5 4ZM5 0C14-8 27-11 30-5 24 2 14 4 5 4Z'/>
      <rect x='-8' y='-7' width='16' height='16' rx='5' fill='#1a9aee'/></g>`;
  }

  contenitore.innerHTML = `<svg width='${W}' height='${144 * k}' viewBox='0 0 ${w} 144'>
    <defs>
      <radialGradient id='alone'><stop offset='0' stop-color='#fff' stop-opacity='.85'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient>
      <radialGradient id='blu' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#6cc6ff'/><stop offset='.5' stop-color='#1190df'/><stop offset='1' stop-color='#0764ac'/></radialGradient>
      <radialGradient id='argento' cx='.35' cy='.3' r='.8'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#a9bfdc'/></radialGradient>
    </defs>${pino}${palline}${luci}${fiocchi}</svg>`;
}
disegnaGhirlanda();
let larghezza = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== larghezza) { larghezza = innerWidth; disegnaGhirlanda(); }
});

/* ---------- paesaggio e treno ---------- */
const svg = (w, h, corpo) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${corpo}</svg>`)}")`;

$('.monti').style.backgroundImage = svg(1600, 280,
  `<path fill='#1d4f8f' d='M0 190 160 80l110 80L420 40l180 140 120-70 150 90 170-150 170 130 130-60 160 80V280H0Z'/>
   <path fill='#dcebff' d='M420 40 372 77l30-8 18 16 22-14 30 14ZM1040 50l-44 39 28-9 18 15 20-13 28 12ZM160 80l-38 26 26-5 14 12 18-11 22 9Z'/>`);

(function paese() {
  let corpo = `<path fill='#9cc3ec' d='M0 150q200-45 400-8t420-6 420 10 360 4V190H0Z'/>`;
  let seme = 7;
  const caso = () => (seme = (seme * 48271) % 2147483647) / 2147483647;
  for (let x = 20; x < 1560; x += 46 + caso() * 40) {
    if (caso() < .45) {
      const h = 40 + caso() * 45;
      corpo += `<path fill='#0f3d6e' d='M${x} 150 ${x + 16} ${150 - h} ${x + 32} 150Z'/><path fill='#eaf4ff' d='M${x + 16} ${150 - h} ${x + 10} ${166 - h}l6-4 6 4Z'/>`;
    } else {
      const w = 30 + caso() * 28, h = 24 + caso() * 28, y = 152 - h;
      corpo += `<path fill='#143a6b' d='M${x} ${y}h${w}v${h}h-${w}Z'/><path fill='#f3f8ff' d='M${x - 5} ${y + 3} ${x + w / 2} ${y - 18} ${x + w + 5} ${y + 3}Z'/>`;
      for (let i = x + 6; i < x + w - 8; i += 14) corpo += `<rect fill='#ffcd68' x='${i}' y='${y + 9}' width='7' height='9'/>`;
    }
  }
  corpo += `<path fill='#cfe3fb' d='M0 158q300-22 640-4t960 0V190H0Z'/>`;
  $('.paese').style.backgroundImage = svg(1600, 190, corpo);
})();

$('.primo-piano').style.backgroundImage = svg(800, 46,
  `<path fill='#f3f8ff' d='M0 18q100-18 200-4t210 0 200 6 190-2V46H0Z'/>`);

// treno base: corpo in tinta unita, solo porte e finestrini (nessuna grafica InterCity)
const CORPO = '#c4cfdd', SCURO = '#1d2c4c', VETRO = '#1b2b47', LUCE = '#ffd98a';
const ruote = xs => xs.map(x => `<circle cx='${x}' cy='120' r='11' fill='#0b1730'/><circle cx='${x}' cy='120' r='4' fill='#7389ad'/>`).join('');

// carrozza: livrea dalla foto di riferimento (tetto grigio-blu, fiancata blu con cuneo grigio a sinistra,
// fascia grigia con striscia chiara che finisce a diagonale, sottocassa scuro), porta e cinque finestrini lunghi
const BLU = '#0a77c4', TETTO = '#37506a', GRIGIO = '#c9ccd0', CHIARO = '#e6e8ea', SOTTO = '#3a4452';
function carrozza(x) {
  let s = `<g transform='translate(${x} 0)'>
    <rect x='340' y='40' width='8' height='66' fill='${SCURO}'/>
    <rect y='26' width='340' height='86' rx='7' fill='${GRIGIO}'/>
    <path d='M0 33q0-7 7-7h326q7 0 7 7V37H0Z' fill='${TETTO}'/>
    <path d='M0 37H340V93H266L250 80H0Z' fill='${BLU}'/>
    <path d='M0 37H74L58 59H0Z' fill='${GRIGIO}'/>
    <path d='M284 37H340V46H292Z' fill='${CHIARO}'/>
    <path d='M122 80H250L266 93H122Z' fill='${CHIARO}'/>
    <path d='M0 98H340v7q0 7-7 7H7q-7 0-7-7Z' fill='${SOTTO}'/>
    <rect x='8' y='34' width='34' height='75' rx='3' fill='#aeb6c0'/>
    <rect x='9.5' y='35.5' width='31' height='38' rx='2' fill='${BLU}'/>
    <rect x='9.5' y='73.5' width='31' height='34' rx='2' fill='${GRIGIO}'/>
    <rect x='17' y='41' width='16' height='26' rx='4' fill='${LUCE}'/>
    <text x='300' y='90' text-anchor='middle' font-family='Poppins,sans-serif' font-weight='500' font-size='8.5' fill='#fff'>inter<tspan font-size='11'>C</tspan>ity</text>`;
  for (let i = 0; i < 5; i++) s += `<rect x='${64 + i * 54}' y='48' width='44' height='24' rx='5' fill='${LUCE}' stroke='#aeb6c0' stroke-width='2.5'/>`;
  return s + ruote([44, 72, 268, 296]) + `</g>`;
}

// locomotiva: livrea della foto di riferimento, specchiata perché il muso guarda a destra.
// Dal retro (a sinistra, attaccato alla carrozza): cuneo chiaro, fascia blu e sottocassa come sulle carrozze;
// al centro il blu sale a trapezio sopra il logo; il resto è grigio come le carrozze.
const SAGOMA = 'M0 33q0-7 7-7h283q24 0 44 12l74 36q28 15 31 26 2 12-14 12H7q-7 0-7-7Z';
function locomotiva(x) {
  return `<g transform='translate(${x} 0)'>
    <path d='M120 26 142 8l22 12M142 8l-8-5h26' fill='none' stroke='#34496b' stroke-width='2.5'/>
    <clipPath id='sagoma'><path d='${SAGOMA}'/></clipPath>
    <g clip-path='url(#sagoma)'>
      <rect y='26' width='440' height='86' fill='${GRIGIO}'/>
      <rect y='26' width='440' height='15' fill='${TETTO}'/>
      <path d='M0 41.6H72L30 63.5H0Z' fill='${CHIARO}'/>
      <path d='M167.6 41.6H68.6L30 63.5 0 64.4V86H163.9V100H285.5V86H440V64.4H205.7Z' fill='${BLU}'/>
      <rect y='100' width='440' height='12' fill='${SOTTO}'/>
      <text x='228' y='91' text-anchor='middle' font-family='Poppins,sans-serif' font-weight='500' font-size='25' fill='#fff'>inter<tspan font-size='32' font-weight='400'>C</tspan>ity</text>
      <text x='388' y='84' text-anchor='middle' font-family='Poppins,sans-serif' font-style='italic' font-weight='500' fill='#fff'><tspan font-size='6' font-weight='600'>fs</tspan><tspan dx='1.5' font-size='3.6'>TRENITALIA</tspan></text>
      <text x='400' y='78' text-anchor='middle' font-family='Poppins,sans-serif' font-weight='500' font-size='9' fill='#fff'>i<tspan font-size='11'>C</tspan></text>
    </g>
    <path d='M302 31q16-1 32 8l44 23q4 4-2 5l-42-4q-8-1-14-8Z' fill='${VETRO}' stroke='#34496b' stroke-width='4' stroke-linejoin='round'/>
    <rect x='8' y='34' width='34' height='75' rx='3' fill='#aeb6c0'/>
    <rect x='9.5' y='35.5' width='31' height='38' rx='2' fill='${BLU}'/>
    <rect x='9.5' y='73.5' width='31' height='34' rx='2' fill='${GRIGIO}'/>
    <rect x='17' y='41' width='16' height='26' rx='4' fill='${LUCE}'/>
    <ellipse cx='414' cy='90' rx='8' ry='3.6' fill='${SCURO}' transform='rotate(30 414 90)'/>
    <circle cx='415' cy='90' r='2.6' fill='#ffe9ae'/>
    ${ruote([46, 82, 322, 358])}
  </g>`;
}

const disegnaTreno = (vista = '0 0 1478 132') =>
  `<svg viewBox='${vista}' xmlns='http://www.w3.org/2000/svg'>${carrozza(0)}${carrozza(348)}${carrozza(696)}${locomotiva(1036)}</svg>`;
$('#treno').innerHTML = disegnaTreno();

/* ---------- bacheca ---------- */
const BIGLIETTI = [
  ['Giulia, la nonna ha già messo su il brodo. Corri!', 'Mamma'],
  ['Buon Natale Paolo, quest\'anno il panettone te lo tengo da parte.', 'Sara'],
  ['Cara Anna, il tuo cane aspetta alla porta da stamattina.', 'Papà'],
  ['Auguri Davide! Alla stazione ci sono io, col maglione brutto.', 'Fede'],
  ['Buon viaggio, Lucia! Il camino è acceso e il letto è rifatto.', 'Nonna Rosa'],
  ['Ciao Matteo, i bambini fanno il conto alla rovescia. Sbrigati!', 'Elena'],
  ['Nonno, buon viaggio. Abbiamo fatto il presepe senza di te solo a metà.', 'Emma'],
  ['Chiara, torna presto: le carte sono già sul tavolo.', 'Zio Beppe'],
  ['Amore, questo è il primo Natale nella casa nuova. Ti aspetto.', 'Marco'],
  ['Tanti auguri Ale, la tua stanza è rimasta uguale. Più o meno.', 'Tommy'],
  ['Cara Sofia, ti ho tenuto l\'ultima fetta di pandoro. Non dirlo a nessuno.', 'Gigi'],
  ['Auguri Pietro, si pranza alle 13. Ti aspettiamo in tutti i sensi.', 'Zia Lina']
];

// Ogni nastro è fatto di due metà identiche: scorre di una metà sola, quindi
// ogni metà deve essere larga almeno quanto lo schermo. Così non restano mai spazi vuoti.
function cartoline(lista) {
  return lista.map(([testo, firma]) => {
    const c = document.createElement('article');
    c.className = 'cartolina';
    const d = c.appendChild(document.createElement('div'));
    d.appendChild(document.createElement('p')).textContent = testo;
    d.appendChild(document.createElement('span')).textContent = firma;
    return c;
  });
}
function riempi(nastro, lista) {
  const giro = nastro.firstElementChild;
  giro.replaceChildren(...cartoline(lista));
  const una = giro.scrollWidth;
  const volte = Math.max(1, Math.ceil((innerWidth + 340) / una));
  const meta = [];
  for (let i = 0; i < volte; i++) meta.push(...cartoline(lista));
  const copia = meta.map(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); return k; });
  giro.replaceChildren(...meta, ...copia);
}
const NASTRI = [[$('#nastroA').parentElement, BIGLIETTI.slice(0, 6)], [$('#nastroB').parentElement, BIGLIETTI.slice(6)]];
let larghezzaNastri = 0;
function riempiNastri() {
  if (innerWidth <= larghezzaNastri) return;
  larghezzaNastri = innerWidth;
  NASTRI.forEach(([nastro, lista]) => riempi(nastro, lista));
}
riempiNastri();
addEventListener('resize', riempiNastri);

/* ---------- neve con vento: reagisce a scroll e puntatore ---------- */
const tela = $('#neve'), ctx = tela.getContext('2d');
let fiocchi = [], vento = 1, ventoAttuale = 1, spinta = 0, ultimoY = scrollY, prima;

function misura() {
  const d = Math.min(devicePixelRatio, 2);
  tela.width = innerWidth * d;
  tela.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  fiocchi = Array.from({ length: Math.min(220, innerWidth / 6) }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    z: Math.random() ** 2,
    f: Math.random() * 6
  }));
}

function nevica(t) {
  // velocità legata al tempo: uguale su schermi a 60 e 120 Hz
  const passo = Math.min(3, (t - (prima ?? t)) / (1000 / 60));
  prima = t;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  spinta *= .94 ** passo;
  ventoAttuale += (vento - ventoAttuale) * .02 * passo;
  for (const p of fiocchi) {
    p.y += (.22 + p.z * .9 + spinta * p.z * .03) * passo;
    p.x -= (ventoAttuale * (.08 + p.z * .55) + Math.sin(t / 1600 + p.f) * .15) * passo;
    if (p.y > innerHeight + 8) p.y = -8;
    if (p.y < -8) p.y = innerHeight + 8;
    if (p.x < -8) p.x = innerWidth + 8;
    if (p.x > innerWidth + 8) p.x = -8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, .9 + p.z * 2.8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${.45 + p.z * .5})`;
    ctx.fill();
  }
  requestAnimationFrame(nevica);
}

addEventListener('resize', misura);
addEventListener('scroll', () => { spinta += (scrollY - ultimoY) * .2; ultimoY = scrollY; }, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') vento = 1 + (e.clientX / innerWidth - .5) * 1.8; });

misura();
if (!fermo) requestAnimationFrame(nevica);
