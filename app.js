const $ = (id) => document.getElementById(id);

/* ---------- le son ---------- */
const pret = {}, son = { sorties: {}, muet: false, a: null, general: null };
const NOMS = ['musique', 'anniversaire', 'note', 'ruban', 'tombe', 'dechire1', 'dechire2', 'dechire3', 'dechire4', 'froisse', 'couvercle', 'pose', 'lettre', 'deplie', 'ding'];
for (const n of NOMS) son[n] = fetch(`sons/${n}.m4a`).then((r) => r.arrayBuffer()).catch(() => null);
function reveiller() {
  if (!son.a) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; son.a = new A(); son.general = son.a.createGain(); son.general.gain.value = son.muet ? 0 : 1; son.general.connect(son.a.destination); }
  if (son.a.state !== 'running') son.a.resume().catch(() => {});
}
function enBoucle(b, queue = 4.8) {
  const n = b.length, q = Math.round(queue * b.sampleRate), P = n - q, c = son.a.createBuffer(b.numberOfChannels, n, b.sampleRate);
  for (let v = 0; v < b.numberOfChannels; v++) { const x = b.getChannelData(v), y = c.getChannelData(v); y.set(x); for (let i = 0; i < q; i++) y[P + i] += x[i]; }
  return [c, queue, b.duration];
}
async function jouer(nom, volume = 1, dans = 0, vitesse = 1) {
  if (!son.a) return; const debut = son.a.currentTime + dans;
  try {
    const b = await (pret[nom] ??= son[nom].then((o) => o && son.a.decodeAudioData(o))); if (!b) return;
    const s = son.a.createBufferSource(), g = son.a.createGain();
    if (nom === 'musique') { [s.buffer, s.loopStart, s.loopEnd] = enBoucle(b); s.loop = true; } else s.buffer = b;
    s.playbackRate.value = vitesse; g.gain.value = volume; s.connect(g).connect(son.general); s.start(Math.max(debut, son.a.currentTime)); son.sorties[nom] = { s, g, volume };
  } catch (e) {}
}
function baisser(nom, duree) { const o = son.sorties[nom]; if (!o) return; const t = son.a.currentTime; o.g.gain.setValueAtTime(o.volume, t); o.g.gain.linearRampToValueAtTime(0, t + duree); o.s.stop(t + duree + .1); delete son.sorties[nom]; }
$('son').onclick = () => { son.muet = !son.muet; $('son').classList.toggle('muet', son.muet); reveiller(); son.general?.gain.setTargetAtTime(son.muet ? 0 : 1, son.a.currentTime, .05); };
for (const e of ['pointerdown', 'click']) addEventListener(e, reveiller, { once: false });

/* ---------- la carte Cultura : le devant et le dos ---------- */
const POLICE = '"Trebuchet MS", Verdana, sans-serif';
const fond = (x, l, h, a, b) => { const g = x.createLinearGradient(0, 0, l, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, l, h); };
function recto(x, l, h) {
  fond(x, l, h, '#e8200c', '#a80a24'); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  x.font = `bold 190px ${POLICE}`; x.fillText('Cultura', 90, 270); x.font = `bold 74px ${POLICE}`; x.fillText('CARTE CADEAU', 96, 640); x.font = `66px ${POLICE}`; x.fillText('pour Stan', 96, 740);
}
function verso(x, l, h) {
  fond(x, l, h, '#fff9ea', '#ffe9bd'); x.translate(l / 2, h / 2); x.rotate(-.05); const e = 1180 / dos.width; x.drawImage(dos, -590, -dos.height * e / 2, 1180, dos.height * e);
}

/* ---------- le paquet 3D ---------- */
let scene = null, dos, table = {};
const charger = (n) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = `mots/${n}`; });
/* l'ampoule : un indice de plus à chaque appui, sur un bout de papier */
let indices = {}; const vus = {};
const COUPS = ['circuit', 'boutons', 'image', 'blocs', 'tubes', 'anneaux']; // leur dernier indice entoure le prochain coup
function cacher() { $('papier').classList.remove('la'); }
function indice() {
  const c = scene?.indice, l = indices[c]; if (!l) return; const p = $('papier'); if (p.classList.contains('la') && p.dataset.c === c && l.length === 1) { cacher(); return; }
  const n = p.classList.contains('la') || !(c in vus) ? (vus[c] = COUPS.includes(c) ? Math.min((vus[c] ?? -1) + 1, l.length - 1) : ((vus[c] ?? -1) + 1) % l.length) : vus[c]; p.dataset.c = c; p.classList.remove('la'); void p.offsetWidth;
  const i = new Image(); i.src = `mots/i_${c}_${n}.png`; i.alt = l[n]; const t = document.createElement('span'); for (let k = 0; k < l.length; k++) { const b = document.createElement('i'); if (k <= n) b.className = 'vu'; t.append(b); } p.replaceChildren(i, l.length > 1 ? t : ''); p.classList.add('la'); jouer('froisse', .2, 0, 1.6); scene.cacherCoup(); if (COUPS.includes(c) && n === l.length - 1) scene.montrer();
}
$('ampoule').onclick = indice; $('zone').addEventListener('pointerdown', cacher); $('papier').onclick = cacher;
function consigne(t) { const c = $('consigne'), m = table[t]; c.replaceChildren(); if (!t) return; if (!m) { c.textContent = t; return; } const i = new Image(); i.src = `mots/${m[0]}`; i.alt = t; if (m[1] > 1) i.className = 'deux'; c.append(i); }
/* la partie est gardée dans ce navigateur : on peut fermer la page et revenir */
const CLE = 'kdo_stan'; let garde = null, stop = false;
const relire = () => { try { const s = JSON.parse(localStorage.getItem(CLE)); return s?.v === 1 ? s : null; } catch { return null; } }, effacer = () => { stop = true; try { localStorage.removeItem(CLE); } catch {} location.reload(); };
function garder() { if (stop || !scene) return; const e = scene.etat; $('refaire').hidden = !e; if (!e) return; const s = JSON.stringify({ v: 1, e, vus }); if (s !== garde) try { localStorage.setItem(CLE, garde = s); } catch {} }
let sur = 0; $('refaire').onclick = () => { if (sur) return effacer(); cacher(); consigne('Tout recommencer ? Touche encore la flèche'); sur = setTimeout(() => { sur = 0; scene.redire(); }, 4500); };
async function lancerCadeau() {
  [table, indices] = await Promise.all(['mots.json', 'indices.json'].map(async (f) => (await fetch(f)).json())); const mots = await Promise.all(['etiquette.png', 'etiquette2.png', 'dos.png'].map(charger)); dos = mots[2]; for (const [n] of Object.values(table)) charger(n).catch(() => {});
  try { scene = await (await import('./scene3d.js')).creerScene($('scene'), mots); }
  catch (e) { console.error(e); $('consigne').textContent = 'Le paquet ne peut pas s\'ouvrir sur cet appareil.'; return; }
  document.body.classList.add('pret');
  let musique = false; const avant = relire(); Object.assign(vus, avant?.vus);
  try { scene.jouer({
    reprise: avant?.e,
    zone: $('zone'),
    consigne,
    carte: { recto, verso },
    fini: () => { setTimeout(finir, 600); },
    son: (n, v, vitesse = 1, dans = 0) => { reveiller(); jouer(n, v, dans, vitesse); if (!musique) { musique = true; jouer('musique', .32, 1); } },
  }); } catch (e) { console.error(e); if (avant) return effacer(); throw e; } // une sauvegarde abîmée ne doit jamais bloquer le cadeau
  garder(); setInterval(garder, 700); addEventListener('pagehide', garder); document.addEventListener('visibilitychange', garder);
}
function finir() { cacher(); $('ampoule').hidden = true; baisser('musique', .5); jouer('anniversaire', .7, .5); consigne(''); confetti(); }

/* ---------- confettis ---------- */
function confetti() {
  const cv = $('cf'); cv.hidden = false; const x = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ffd86b', '#4dd6c4', '#ff5fa2', '#7a5cff', '#67e6a6', '#ff7a1a'], ps = [];
  for (let i = 0; i < 180; i++) ps.push({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height, s: 4 + Math.random() * 7, c: cols[i % cols.length], v: 2 + Math.random() * 4, a: Math.random() * 6, r: (Math.random() - .5) * .3 });
  const t0 = Date.now();
  (function loop() {
    x.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.y += p.v; p.a += p.r; p.x += Math.sin(p.a) * 1.2; if (p.y > cv.height + 20) p.y = -20; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 1.6); x.restore(); }
    if (Date.now() - t0 < 10000) requestAnimationFrame(loop); else cv.hidden = true;
  })();
}

lancerCadeau();
