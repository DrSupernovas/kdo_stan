import { lireSecret } from './secret.js';

const trouver = (id) => document.getElementById(id);

// le son
const pret = {};

const son = {
  sorties: {},
  muet: false,
  a: null,
  general: null,
};

const NOMS = [
  'musique',
  'anniversaire',
  'note',
  'ruban',
  'tombe',
  'dechire1',
  'dechire2',
  'dechire3',
  'dechire4',
  'froisse',
  'couvercle',
  'pose',
  'deplie',
  'ding',
];

for (const nom of NOMS) {
  son[nom] = fetch(`sons/${nom}.m4a`)
    .then((reponse) => reponse.arrayBuffer())
    .catch(() => null);
}

function reveiller() {
  if (!son.a) {
    const Contexte = window.AudioContext || window.webkitAudioContext;
    if (!Contexte) return;
    son.a = new Contexte();
    son.general = son.a.createGain();
    son.general.gain.value = son.muet ? 0 : 1;
    son.general.connect(son.a.destination);
  }

  if (son.a.state !== 'running') {
    son.a.resume().catch(() => {});
  }
}

function enBoucle(tampon, queue = 4.8) {
  const longueur = tampon.length;
  const fondu = Math.round(queue * tampon.sampleRate);
  const duree = longueur - fondu;
  const boucle = son.a.createBuffer(tampon.numberOfChannels, longueur, tampon.sampleRate);

  for (let v = 0; v < tampon.numberOfChannels; v++) {
    const x = tampon.getChannelData(v);
    const y = boucle.getChannelData(v);
    y.set(x);
    for (let i = 0; i < fondu; i++) {
      y[duree + i] += x[i];
    }
  }

  return [boucle, queue, tampon.duration];
}

async function jouer(nom, volume = 1, dans = 0, vitesse = 1) {
  if (!son.a) return;
  const debut = son.a.currentTime + dans;

  try {
    const tampon = await (pret[nom] ??= son[nom].then((octets) => octets && son.a.decodeAudioData(octets)));
    if (!tampon) return;
    const source = son.a.createBufferSource();
    const gain = son.a.createGain();

    if (nom === 'musique') {
      [source.buffer, source.loopStart, source.loopEnd] = enBoucle(tampon);
      source.loop = true;
    } else {
      source.buffer = tampon;
    }

    source.playbackRate.value = vitesse;
    gain.gain.value = volume;
    source.connect(gain).connect(son.general);
    source.start(Math.max(debut, son.a.currentTime));
    son.sorties[nom] = {
      s: source,
      g: gain,
      volume,
    };
  } catch (erreur) {}
}

function baisser(nom, duree) {
  const sortie = son.sorties[nom];
  if (!sortie) return;
  const t = son.a.currentTime;
  sortie.g.gain.setValueAtTime(sortie.volume, t);
  sortie.g.gain.linearRampToValueAtTime(0, t + duree);
  sortie.s.stop(t + duree + 0.1);
  delete son.sorties[nom];
}

trouver('son').onclick = () => {
  son.muet = !son.muet;
  trouver('son').classList.toggle('muet', son.muet);
  reveiller();
  son.general?.gain.setTargetAtTime(son.muet ? 0 : 1, son.a.currentTime, 0.05);
};

for (const evenement of ['pointerdown', 'click']) {
  addEventListener(evenement, reveiller, {
    once: false,
  });
}

// le paquet 3D
let scene = null;
let table = {};

const charger = (nom) =>
  new Promise((reussi, rate) => {
    const i = new Image();
    i.onload = () => reussi(i);
    i.onerror = rate;
    i.src = `mots/${nom}`;
  });

// un indice de plus à chaque clic
let indices = {};
const vus = {};

// pour ces énigmes, le dernier indice est une main qui montre un petit bout
const COUPS = [
  'circuit',
  'boutons',
  'image',
  'blocs',
  'balance',
  'ficelles',
  'tubes',
  'air',
  'chapeaux',
  'paires',
  'anneaux',
];
let finPapier = 0;
function cacher() {
  clearTimeout(finPapier);
  trouver('papier').classList.remove('la');
}

function indice() {
  const cle = scene?.indice;
  const liste = indices[cle];
  if (!liste) return;
  if (cle in vus) {
    vus[cle] = Math.min(vus[cle], liste.length - 1); // il y avait plus d'indices avant
  }
  const papier = trouver('papier');
  if (papier.classList.contains('la') && papier.dataset.c === cle && liste.length === 1) {
    cacher();
    return;
  }

  const numero =
    papier.classList.contains('la') || !(cle in vus)
      ? (vus[cle] = COUPS.includes(cle)
          ? Math.min((vus[cle] ?? -1) + 1, liste.length - 1)
          : ((vus[cle] ?? -1) + 1) % liste.length)
      : vus[cle];

  papier.dataset.c = cle;
  papier.classList.remove('la');
  void papier.offsetWidth;
  const i = new Image();
  i.src = `mots/i_${cle}_${numero}.png`;
  i.alt = liste[numero];
  const t = document.createElement('span');

  for (let k = 0; k < liste.length; k++) {
    const barre = document.createElement('i');
    if (k <= numero) {
      barre.className = 'vu';
    }
    t.append(barre);
  }

  papier.replaceChildren(i, liste.length > 1 ? t : '');
  papier.classList.add('la');
  jouer('froisse', 0.2, 0, 1.6);
  scene.cacherCoup();
  // la main suffit : le papier s'en va pour laisser voir le jeu
  clearTimeout(finPapier);
  const guide = COUPS.includes(cle) && numero === liste.length - 1;
  finPapier = setTimeout(cacher, guide ? 2800 : 9000);
  if (guide) {
    scene.montrer();
  }
}

trouver('ampoule').onclick = indice;
trouver('zone').addEventListener('pointerdown', cacher);
trouver('papier').onclick = cacher;

function consigne(t) {
  const zone = trouver('consigne');
  const phrase = table[t];
  zone.replaceChildren();
  if (!t) return;
  if (!phrase) {
    zone.textContent = t;
    return;
  }
  const i = new Image();
  i.src = `mots/${phrase[0]}`;
  i.alt = t;
  if (phrase[1] > 1) {
    i.className = 'deux';
  }
  zone.append(i);
}

// sauvegarde dans le navigateur
const CLE = 'kdo_stan';
let garde = null;
let stop = false;

const relire = () => {
  try {
    const sauvegarde = JSON.parse(localStorage.getItem(CLE));
    // le 3e paquet a changé d'ordre après la version 2
    const bonne = sauvegarde?.v === 3 || (sauvegarde?.v < 3 && sauvegarde.e.n < 2);
    return bonne ? sauvegarde : null;
  } catch {
    return null;
  }
};

const effacer = () => {
  stop = true;
  try {
    localStorage.removeItem(CLE);
  } catch {}
  location.reload();
};

function garder() {
  if (stop || !scene) return;
  const etat = scene.etat;
  trouver('refaire').hidden = !etat;
  if (!etat) return;
  const texte = JSON.stringify({
    v: 3,
    e: etat,
    vus,
  });
  if (texte !== garde) {
    try {
      localStorage.setItem(CLE, (garde = texte));
    } catch {}
  }
}

let sur = 0;

trouver('refaire').onclick = () => {
  if (sur) return effacer();
  cacher();
  consigne('Tout recommencer ? Touche encore la flèche');
  sur = setTimeout(() => {
    sur = 0;
    scene.redire();
  }, 4500);
};

async function lancerCadeau() {
  [table, indices] = await Promise.all(
    ['mots.json', 'indices.json'].map(async (fichier) => (await fetch(fichier)).json()),
  );
  const mots = await Promise.all(['etiquette.png', 'etiquette2.png'].map(charger));
  const [dos, cultura, cadeau, stan] = await Promise.all(
    ['dos.png', 'carte_cultura.png', 'carte_cadeau.png', 'carte_stan.png'].map(charger),
  );
  const secret = await lireSecret();
  for (const [nom] of Object.values(table)) {
    charger(nom).catch(() => {});
  }

  try {
    scene = await (await import('./scene3d.js')).creerScene(trouver('scene'), mots);
    sessionStorage.removeItem('relance');
  } catch (erreur) {
    console.error(erreur);
    // souvent c'est juste internet qui a coupé : on recharge une fois
    if (!sessionStorage.getItem('relance')) {
      sessionStorage.setItem('relance', '1');
      location.reload();
      return;
    }
    trouver('consigne').textContent = "Le paquet ne peut pas s'ouvrir sur cet appareil.";
    return;
  }

  document.body.classList.add('pret');
  let musique = false;
  const avant = relire();
  Object.assign(vus, avant?.vus);

  try {
    scene.jouer({
      reprise: avant?.e,
      zone: trouver('zone'),
      consigne,
      carte: {
        mots: { dos, cultura, cadeau, stan },
        secret,
      },
      carteTournee: (auDos) => {
        if (!auDos) return consigne('');
        consigne(secret ? 'Prends-la en photo !' : 'Il manque la fin du lien, redemande-le');
      },
      fini: () => {
        setTimeout(finir, 600);
      },
      son: (nom, v, vitesse = 1, dans = 0) => {
        reveiller();
        jouer(nom, v, dans, vitesse);
        if (!musique) {
          musique = true;
          jouer('musique', 0.32, 1);
        }
      },
    });
  } catch (erreur) {
    console.error(erreur);
    if (avant) return effacer();
    throw erreur;
  } // sauvegarde cassée = on repart de zéro

  garder();
  setInterval(garder, 700);
  addEventListener('pagehide', garder);
  document.addEventListener('visibilitychange', garder);
}

function finir() {
  cacher();
  trouver('ampoule').hidden = true;
  baisser('musique', 0.5);
  jouer('anniversaire', 0.7, 0.5);
  consigne('Retourne la carte');
  confetti();
}

// confettis
function confetti() {
  const toile = trouver('cf');
  toile.hidden = false;
  const ctx = toile.getContext('2d');
  toile.width = innerWidth;
  toile.height = innerHeight;
  const cols = ['#ffd86b', '#4dd6c4', '#ff5fa2', '#7a5cff', '#67e6a6', '#ff7a1a'];
  const papiers = [];

  for (let i = 0; i < 180; i++) {
    papiers.push({
      x: Math.random() * toile.width,
      y: -20 - Math.random() * toile.height,
      s: 4 + Math.random() * 7,
      c: cols[i % cols.length],
      v: 2 + Math.random() * 4,
      a: Math.random() * 6,
      r: (Math.random() - 0.5) * 0.3,
    });
  }

  const depart = Date.now();

  (function loop() {
    ctx.clearRect(0, 0, toile.width, toile.height);

    for (const papier of papiers) {
      papier.y += papier.v;
      papier.a += papier.r;
      papier.x += Math.sin(papier.a) * 1.2;
      if (papier.y > toile.height + 20) {
        papier.y = -20;
      }
      ctx.save();
      ctx.translate(papier.x, papier.y);
      ctx.rotate(papier.a);
      ctx.fillStyle = papier.c;
      ctx.fillRect(-papier.s / 2, -papier.s / 2, papier.s, papier.s * 1.6);
      ctx.restore();
    }

    if (Date.now() - depart < 10000) {
      requestAnimationFrame(loop);
    } else {
      toile.hidden = true;
    }
  })();
}

lancerCadeau();
