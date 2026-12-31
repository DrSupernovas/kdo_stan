// les énigmes des côtés, dans le 2e et le 3e paquet : balance, ficelles, chapeaux, paires
import * as T from './lib/three.module.js';
import { dessins } from './atelier.js';

const TOUR = Math.PI * 2;
const QUART = Math.PI / 2;
const borne = (x) => Math.min(1, Math.max(0, x));
const doux = (x) => x * x * (3 - 2 * x);
const vers = (valeur, but, dt, v) => valeur + (but - valeur) * Math.min(1, dt * v);

// le papier peint au fond du cadre
function tapisser(lui, atelier, [clair, fonce, motif]) {
  const mur = new T.Mesh(
    atelier.plaquer(new T.ShapeGeometry(atelier.rond(1.215, 1.095, 0.01)), 1.215, 1.095),
    new T.MeshStandardMaterial({
      roughness: 0.8,
      map: atelier.image(768, 700, (ctx, largeur, hauteur) => {
        const degrade = ctx.createRadialGradient(largeur / 2, 300, 30, largeur / 2, 350, 560);
        degrade.addColorStop(0, clair);
        degrade.addColorStop(1, fonce);
        ctx.fillStyle = degrade;
        ctx.fillRect(0, 0, largeur, hauteur);
        ctx.fillStyle = motif;
        for (let x = 0; x < largeur; x += 96) {
          ctx.fillRect(x, 0, 40, hauteur);
        }
      }),
    }),
  );
  mur.position.z = 0.022;
  mur.receiveShadow = true;
  lui.g.add(mur);
}

function ajouter(parent, atelier, geometrie, matiere, x = 0, y = 0, z = 0) {
  const piece = atelier.poser(new T.Mesh(geometrie, matiere));
  piece.position.set(x, y, z);
  parent.add(piece);
  return piece;
}

// tend une barre (longueur 1) entre deux points
function tendre(barre, ax, ay, bx, by) {
  barre.position.x = (ax + bx) / 2;
  barre.position.y = (ay + by) / 2;
  barre.rotation.z = Math.atan2(by - ay, bx - ax) - QUART;
  barre.scale.y = Math.hypot(bx - ax, by - ay);
}

// la balance : la même masse des deux côtés, on ne voit que la hauteur des poids
export function balance(lui, { atelier, geste, son }) {
  const MASSES = [8, 1, 7, 4, 3, 5];
  const COULEURS = ['#f0322c', '#ffc928', '#fff3dc', '#ff5fae', '#1f9fd0', '#ff8a1f'];
  const BRAS = 0.3;
  const PIVOT = 0.36;
  const PLATEAU = -0.62;
  const { laiton, acier, laque, noyer } = atelier;
  tapisser(lui, atelier, ['#b9ebe2', '#3fa598', 'rgba(255,255,255,.13)']);
  const tourner = (points, parts = 48) =>
    new T.LatheGeometry(points.map(([rayon, y]) => new T.Vector2(rayon, y)), parts);

  // le pied tourné, comme une vieille balance d'épicier
  const socle = ajouter(
    lui.g,
    atelier,
    tourner([[0, 0], [0.27, 0], [0.28, 0.012], [0.27, 0.03], [0.22, 0.038], [0.2, 0.062], [0.1, 0.075], [0, 0.076]]),
    noyer,
    0,
    -0.546,
    0.125,
  );
  socle.scale.z = 0.34;
  ajouter(
    lui.g,
    atelier,
    tourner([
      [0.075, 0], [0.078, 0.014], [0.05, 0.03], [0.03, 0.06], [0.026, 0.1], [0.046, 0.125], [0.046, 0.14],
      [0.024, 0.165], [0.019, 0.4], [0.019, 0.62], [0.034, 0.64], [0.034, 0.655], [0.02, 0.675], [0.02, 0.83], [0, 0.83],
    ]),
    laiton,
    0,
    -0.472,
    0.09,
  );
  ajouter(
    lui.g,
    atelier,
    tourner([[0, 0], [0.026, 0], [0.03, 0.012], [0.014, 0.026], [0.03, 0.05], [0.026, 0.072], [0.008, 0.09], [0, 0.098]]),
    laiton,
    0,
    PIVOT + 0.045,
    0.09,
  );

  // le cadran : l'aiguille est au milieu quand c'est équilibré
  const OUVERTURE = 0.5;
  const arc = (dedans, dehors) =>
    new T.RingGeometry(dedans, dehors, 48, 1, -QUART - OUVERTURE, OUVERTURE * 2);
  ajouter(lui.g, atelier, arc(0.196, 0.3), laiton, 0, PIVOT, 0.122);
  ajouter(lui.g, atelier, arc(0.204, 0.292), laque('#fff8e6'), 0, PIVOT, 0.124);
  const encre = new T.MeshStandardMaterial({ color: '#4a2408', roughness: 0.7 });
  const milieu = new T.MeshStandardMaterial({ color: '#d3202a', roughness: 0.5 });
  for (let i = -4; i <= 4; i++) {
    const angle = -QUART + i * 0.105;
    const long = i ? 0.026 : 0.044;
    const trait = new T.BoxGeometry(i ? 0.005 : 0.011, long, 0.002);
    const rayon = 0.286 - long / 2;
    ajouter(lui.g, atelier, trait, i ? encre : milieu, Math.cos(angle) * rayon, PIVOT + Math.sin(angle) * rayon, 0.126)
      .rotation.z = angle + QUART;
  }

  const fleau = new T.Group();
  fleau.position.set(0, PIVOT, 0.13);
  lui.g.add(fleau);

  // le bras, épais au milieu et fin au bout
  const bras = new T.Shape();
  bras.moveTo(-BRAS, -0.011);
  bras.bezierCurveTo(-0.2, -0.012, -0.12, -0.05, 0, -0.05);
  bras.bezierCurveTo(0.12, -0.05, 0.2, -0.012, BRAS, -0.011);
  bras.lineTo(BRAS, 0.011);
  bras.bezierCurveTo(0.2, 0.014, 0.12, 0.042, 0, 0.042);
  bras.bezierCurveTo(-0.12, 0.042, -0.2, 0.014, -BRAS, 0.011);
  const relief = { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 24 };
  ajouter(fleau, atelier, new T.ExtrudeGeometry(bras, relief), laiton, 0, 0, 0.006);
  for (const bout of [-1, 1]) {
    ajouter(fleau, atelier, new T.SphereGeometry(0.024, 24, 16), laiton, bout * (BRAS + 0.012), 0, 0.016);
  }
  const moyeu = ajouter(fleau, atelier, new T.CylinderGeometry(0.042, 0.046, 0.02, 36), acier, 0, 0, 0.042);
  moyeu.rotation.x = QUART;
  ajouter(fleau, atelier, new T.SphereGeometry(0.018, 20, 14), laiton, 0, 0, 0.05).scale.z = 0.6;
  const aiguille = new T.Shape();
  aiguille.moveTo(-0.011, 0);
  aiguille.lineTo(0.011, 0);
  aiguille.lineTo(0.0025, -0.262);
  aiguille.lineTo(-0.0025, -0.262);
  ajouter(fleau, atelier, new T.ExtrudeGeometry(aiguille, { depth: 0.004, bevelEnabled: false }), milieu, 0, -0.02, 0.028);

  const perle = new T.SphereGeometry(0.0085, 12, 8);
  const coupelle = tourner([
    [0, -0.022], [0.1, -0.021], [0.215, -0.012], [0.25, 0.012], [0.262, 0.04], [0.268, 0.043], [0.27, 0.037],
    [0.256, 0.006], [0.22, -0.02], [0.1, -0.03], [0, -0.031],
  ].reverse());
  const plateaux = [-1, 1].map((cote) => {
    const plateau = new T.Group();
    lui.g.add(plateau);
    ajouter(plateau, atelier, coupelle, laiton, 0, PLATEAU + 0.02, 0.015).scale.z = 0.31;
    ajouter(plateau, atelier, new T.TorusGeometry(0.018, 0.005, 10, 28), acier, 0, -0.018, -0.012);
    ajouter(plateau, atelier, new T.SphereGeometry(0.015, 18, 12), laiton, 0, -0.044, -0.012);

    // deux chaînes de petites perles
    const PERLES = 34;
    const chaine = atelier.poser(new T.InstancedMesh(perle, laiton, PERLES * 2));
    const repere = new T.Matrix4();
    for (let i = 0; i < PERLES * 2; i++) {
      const k = (i % PERLES) / (PERLES - 1);
      const bout = i < PERLES ? -1 : 1;
      repere.setPosition(bout * 0.258 * k, -0.048 + (PLATEAU + 0.108) * k, -0.012 + 0.027 * k);
      chaine.setMatrixAt(i, repere);
    }
    plateau.add(chaine);
    return { g: plateau, cote };
  });

  const poids = MASSES.map((masse, i) => {
    const hauteur = 0.07 + masse * 0.021;
    const g = new T.Group();
    const h = hauteur;
    const corps = tourner([[0, 0], [0.036, 0], [0.041, 0.006], [0.041, h - 0.018], [0.037, h - 0.006], [0.026, h], [0, h]]);
    ajouter(g, atelier, corps, laque(COULEURS[i]));
    ajouter(g, atelier, new T.TorusGeometry(0.041, 0.0045, 10, 40), laiton, 0, 0.014).rotation.x = QUART;
    ajouter(g, atelier, new T.TorusGeometry(0.041, 0.0045, 10, 40), laiton, 0, h - 0.022).rotation.x = QUART;
    const bouton = tourner([[0, 0], [0.02, 0], [0.012, 0.007], [0.01, 0.014], [0.021, 0.027], [0.021, 0.036], [0.012, 0.046], [0, 0.048]], 28);
    ajouter(g, atelier, bouton, laiton, 0, h - 0.001);
    lui.g.add(g);

    const lui2 = { masse, g, hauteur, cote: i < 4 ? 0 : 1, x: 0, vol: 1, depart: null };
    geste(g, () => {
      changer(lui2);
      if (lui.bon()) {
        setTimeout(lui.gagne, 1300);
      }
    });
    return lui2;
  });

  const ecart = () => poids.reduce((total, { masse, cote }) => total + (cote ? masse : -masse), 0);
  let penche = 0;
  let vitesse = 0;

  // les poids se rangent côte à côte, au milieu du plateau
  const place = (objet) => {
    const voisins = poids.filter(({ cote }) => cote === objet.cote);
    return (voisins.indexOf(objet) - (voisins.length - 1) / 2) * 0.088;
  };

  function changer(objet) {
    objet.depart = objet.g.position.clone();
    objet.cote = 1 - objet.cote;
    objet.vol = 0;
    son('pose', 0.25, 2);
  }

  lui.image = (dt) => {
    const but = -Math.max(-0.27, Math.min(0.27, ecart() * 0.028));
    const pas = Math.min(dt, 0.05);
    vitesse += ((but - penche) * 38 - vitesse * 4.2) * pas; // elle se balance un peu avant de se poser
    penche += vitesse * pas;
    if (dt >= 1) {
      penche = but;
      vitesse = 0;
    }
    fleau.rotation.z = penche;

    for (const { g, cote } of plateaux) {
      g.position.set(cote * BRAS * Math.cos(penche), PIVOT + cote * BRAS * Math.sin(penche), 0.17);
    }

    for (const objet of poids) {
      const { g } = plateaux[objet.cote];
      const avant = objet.vol;
      objet.vol = Math.min(1, objet.vol + dt / 0.55);
      objet.x = dt >= 1 || avant === 0 ? place(objet) : vers(objet.x, place(objet), dt, 10);
      const x = g.position.x + objet.x;
      const y = g.position.y + PLATEAU;

      if (objet.vol < 1) {
        const k = doux(objet.vol);
        const saut = Math.sin(Math.PI * objet.vol);
        objet.g.position.set(
          objet.depart.x + (x - objet.depart.x) * k,
          objet.depart.y + (y - objet.depart.y) * k + 0.2 * saut,
          0.185,
        );
      } else {
        objet.g.position.set(x, y, 0.185);
        if (avant < 1 && dt < 1) {
          son('pose', 0.45, 1.7 - objet.masse * 0.09);
        }
      }
    }
  };

  lui.bon = () => ecart() === 0;
  lui.etat = () => poids.map(({ cote }) => cote);
  lui.remet = (cotes) => {
    poids.forEach((objet, i) => {
      objet.cote = cotes[i];
      objet.vol = 1;
    });
    lui.image(1);
  };

  // le poids à changer de côté pour être au plus près de l'équilibre exact
  const coup = () => {
    let mieux = null;
    for (let essai = 0; essai < 64; essai++) {
      const cotes = MASSES.map((masse, i) => (essai >> i) & 1);
      if (MASSES.reduce((total, masse, i) => total + (cotes[i] ? masse : -masse), 0)) continue;
      const bouge = poids.filter((objet, i) => objet.cote !== cotes[i]);
      if (!mieux || bouge.length < mieux.length) {
        mieux = bouge;
      }
    }
    return mieux[0];
  };

  lui.essai = {
    type: 'balance',
    jouer: () => coup().g.children[0].userData.geste(),
    coup() {
      const { g, cote, hauteur } = coup();
      const autre = plateaux[1 - cote].g.position;
      const milieu = hauteur / 2;
      return {
        x: g.position.x,
        y: g.position.y + milieu,
        t: 0.26,
        z: 0.27,
        vers: (v) => v.set(autre.x, autre.y + PLATEAU + milieu, v.z),
      };
    },
  };
}

// les ficelles : déplacer les boutons pour que plus rien ne se croise
export function ficelles(lui, { atelier, son }) {
  const LIENS = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 3],
    [1, 4],
    [2, 4],
    [3, 5],
    [4, 5],
    [4, 6],
    [5, 6],
    [3, 4],
  ];
  const RANGE = [0, 1, 2, 3, 4, 6, 7];
  const COULEURS = ['#f0322c', '#ffc928', '#13a890', '#ff5fae', '#1f9fd0', '#ff8a1f', '#fff3dc'];
  const { laiton, laque, erable, pave } = atelier;
  let places = [5, 6, 1, 0, 8, 7, 3];

  ajouter(lui.g, atelier, pave(1.19, 1.07, 0.02, 0.03, 0.005), erable, 0, 0, 0.016);
  const trouX = (trou) => ((trou % 3) - 1) * 0.42;
  const trouY = (trou) => (1 - Math.floor(trou / 3)) * 0.37;

  for (let trou = 0; trou < 9; trou++) {
    const anneau = new T.TorusGeometry(0.036, 0.009, 12, 32);
    ajouter(lui.g, atelier, anneau, laiton, trouX(trou), trouY(trou), 0.042);
    const creux = new T.MeshStandardMaterial({ color: '#5a3010', roughness: 0.9 });
    ajouter(lui.g, atelier, new T.CircleGeometry(0.034, 24), creux, trouX(trou), trouY(trou), 0.04);
  }

  const boutons = COULEURS.map((couleur, i) => {
    const g = new T.Group();
    const tige = ajouter(g, atelier, new T.CylinderGeometry(0.022, 0.022, 0.1, 18), laiton, 0, 0, 0.05);
    const socle = ajouter(g, atelier, new T.CylinderGeometry(0.062, 0.066, 0.022, 32), laiton, 0, 0, 0.1);
    tige.rotation.x = socle.rotation.x = QUART;
    const boule = ajouter(g, atelier, new T.SphereGeometry(0.058, 32, 20), laque(couleur), 0, 0, 0.115);
    boule.scale.z = 0.75;
    g.position.set(trouX(places[i]), trouY(places[i]), 0.03);
    lui.g.add(g);
    return { g, prise: false };
  });

  const libre = new T.MeshStandardMaterial({ color: '#fff3dc', roughness: 0.85 });
  const croise = new T.MeshStandardMaterial({ color: '#d3202a', roughness: 0.85 });
  const cordes = LIENS.map((lien, i) => {
    const corde = new T.CylinderGeometry(0.0115, 0.0115, 1, 12);
    return ajouter(lui.g, atelier, corde, libre, 0, 0, 0.078 + (i % 4) * 0.007);
  });

  const cote = ([ax, ay], [bx, by], [cx, cy]) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  const point = (trou) => [trou % 3, Math.floor(trou / 3)];
  const entre = (a, b, c) =>
    cote(a, b, c) === 0 && (c[0] - a[0]) * (c[0] - b[0]) + (c[1] - a[1]) * (c[1] - b[1]) < 0;

  function seCroisent([a, b], [c, d]) {
    const [pa, pb, pc, pd] = [a, b, c, d].map((bouton) => point(places[bouton]));
    if (entre(pa, pb, pc) || entre(pa, pb, pd) || entre(pc, pd, pa) || entre(pc, pd, pb)) return true;
    if (a === c || a === d || b === c || b === d) return false;
    return cote(pa, pb, pc) * cote(pa, pb, pd) < 0 && cote(pc, pd, pa) * cote(pc, pd, pb) < 0;
  }

  const emmelees = () =>
    LIENS.map((lien) => LIENS.some((autre) => autre !== lien && seCroisent(lien, autre)));

  function colorer() {
    emmelees().forEach((oui, i) => {
      cordes[i].material = oui ? croise : libre;
    });
  }

  function deplacer(i, trou) {
    const occupant = places.indexOf(trou);
    if (occupant >= 0) {
      places[occupant] = places[i]; // deux boutons échangent leur place
    }
    places[i] = trou;
    colorer();
    son('pose', 0.4, 1.5);
    if (lui.bon()) {
      setTimeout(lui.gagne, 900);
    }
  }

  boutons.forEach((bouton, i) => {
    const { position } = bouton.g;
    const tire = {
      bas() {
        bouton.prise = true;
      },
      glisse({ x, y }) {
        position.x = Math.max(-0.52, Math.min(0.52, x));
        position.y = Math.max(-0.46, Math.min(0.46, y));
      },
      haut() {
        bouton.prise = false;
        const colonne = Math.round(borne(position.x / 0.84 + 0.5) * 2);
        const ligne = Math.round(borne(0.5 - position.y / 0.74) * 2);
        const trou = ligne * 3 + colonne;
        if (trou !== places[i]) {
          deplacer(i, trou);
        }
      },
    };
    bouton.g.traverse((objet) => {
      objet.userData.tire = tire;
    });
  });

  lui.image = (dt) => {
    boutons.forEach(({ g, prise }, i) => {
      if (!prise) {
        g.position.x = vers(g.position.x, trouX(places[i]), dt, 12);
        g.position.y = vers(g.position.y, trouY(places[i]), dt, 12);
      }
      g.position.z = vers(g.position.z, prise ? 0.09 : 0.03, dt, 16);
    });

    LIENS.forEach(([a, b], i) => {
      const [debut, fin] = [boutons[a].g.position, boutons[b].g.position];
      tendre(cordes[i], debut.x, debut.y, fin.x, fin.y);
    });
  };

  lui.bon = () => !emmelees().includes(true);
  lui.etat = () => [...places];
  lui.remet = (rangement) => {
    places = [...rangement];
    colorer();
    lui.image(1);
  };
  colorer();

  const mauvais = () => places.findIndex((trou, i) => trou !== RANGE[i]);
  lui.essai = {
    type: 'ficelles',
    jouer: () => deplacer(mauvais(), RANGE[mauvais()]),
    coup() {
      const i = mauvais();
      return {
        x: trouX(places[i]),
        y: trouY(places[i]),
        t: 0.22,
        z: 0.2,
        vers: (v) => v.set(trouX(RANGE[i]), trouY(RANGE[i]), v.z),
      };
    },
  };
}

// les chapeaux : chacun sur sa couleur, en sautant par-dessus un voisin (31 coups au mieux)
export function chapeaux(lui, { atelier, geste, son }) {
  const BUT = '1112.2333';
  const COULEURS = { 1: '#f0322c', 2: '#ffc928', 3: '#1f9fb0', '.': '#fff3dc' };
  const { laiton, laque, noyer, pave, image, lueur } = atelier;
  let rang = [...'3332.2111'];
  tapisser(lui, atelier, ['#dff5ee', '#8fd3c4', 'rgba(255,255,255,.3)']);

  const placeX = (i) => (i - 4) * 0.131;
  const placeY = (i) => -0.33 + 0.02 * (i - 4) ** 2;

  // chaque socle a la couleur du chapeau qu'il attend
  for (let i = 0; i < BUT.length; i++) {
    const couleur = COULEURS[BUT[i]];
    const bas = placeY(i);
    ajouter(
      lui.g,
      atelier,
      pave(0.116, 0.55 + bas, 0.13, 0.015, 0.006),
      noyer,
      placeX(i),
      (bas - 0.55) / 2,
      0.02,
    );
    ajouter(lui.g, atelier, pave(0.123, 0.03, 0.15, 0.012, 0.005), laiton, placeX(i), bas - 0.005, 0.02);
    const pastille = ajouter(
      lui.g,
      atelier,
      new T.CylinderGeometry(0.036, 0.036, 0.014, 28),
      laque(couleur),
      placeX(i),
      bas - 0.08,
      0.153,
    );
    pastille.rotation.x = QUART;
  }

  const rayures = (fond, trait) =>
    laque('#ffffff', {
      map: image(256, 256, (ctx) => {
        ctx.fillStyle = fond;
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = trait;
        ctx.lineWidth = 17;
        for (let x = -256; x < 512; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, 270);
          ctx.lineTo(x + 128, -14);
          ctx.stroke();
        }
      }),
    });
  const tissus = {
    1: rayures('#e8232c', '#ffe9c4'),
    2: rayures('#ffc21f', '#f0641f'),
    3: rayures('#1f9fb0', '#d9fbff'),
  };
  const halo = lueur('#ffe9a0', 0.9);
  halo.position.set(0, 0.1, 0.03);
  lui.g.add(halo);

  const chapeau = (sorte, i) => {
    const g = new T.Group();
    ajouter(g, atelier, new T.ConeGeometry(0.069, 0.25, 40), tissus[sorte], 0, 0.133);
    const bord = ajouter(g, atelier, new T.TorusGeometry(0.066, 0.011, 12, 36), laque('#fff3dc'), 0, 0.016);
    bord.rotation.x = QUART;
    ajouter(g, atelier, new T.SphereGeometry(0.026, 20, 14), laque('#fff3dc'), 0, 0.262);
    g.scale.setScalar(0.86);
    lui.g.add(g);
    const objet = { g, sorte, i, vol: 1, depart: i, refus: 9 };
    geste(g, () => sauter(objet));
    return objet;
  };
  const tous = rang.map((sorte, i) => (sorte === '.' ? null : chapeau(sorte, i))).filter(Boolean);

  function sauter(objet) {
    const vide = rang.indexOf('.');
    if (Math.abs(vide - objet.i) > 2) {
      objet.refus = 0;
      son('pose', 0.3, 0.7);
      return;
    }
    rang[vide] = objet.sorte;
    rang[objet.i] = '.';
    objet.depart = objet.i;
    objet.i = vide;
    objet.vol = 0;
    son('pose', 0.25, 2.1);
    if (lui.bon()) {
      setTimeout(lui.gagne, 1000);
    }
  }

  lui.image = (dt) => {
    for (const objet of tous) {
      const avant = objet.vol;
      objet.vol = Math.min(1, objet.vol + dt / 0.42);
      objet.refus += dt;
      const k = doux(objet.vol);
      const loin = Math.abs(objet.i - objet.depart);
      const secoue = 0.012 * Math.sin(objet.refus * 45) * Math.exp(-objet.refus * 9);
      objet.g.position.set(
        placeX(objet.depart) + (placeX(objet.i) - placeX(objet.depart)) * k + secoue,
        placeY(objet.depart) +
          (placeY(objet.i) - placeY(objet.depart)) * k +
          0.012 +
          Math.sin(Math.PI * objet.vol) * (loin > 1 ? 0.33 : 0.1),
        0.1 + (loin > 1 ? 0.06 * Math.sin(Math.PI * objet.vol) : 0),
      );
      objet.g.rotation.z = (objet.depart - objet.i) * 0.16 * Math.sin(TOUR * objet.vol);
      if (avant < 1 && objet.vol === 1 && dt < 1) {
        son('pose', 0.4, 1.2);
      }
    }
    halo.material.opacity = vers(halo.material.opacity, lui.bon() ? 0.22 : 0, dt, 3);
  };

  lui.bon = () => rang.join('') === BUT;
  lui.etat = () => rang.join('');
  lui.remet = (rangement) => {
    rang = [...rangement];
    const restent = [...tous];
    rang.forEach((sorte, i) => {
      if (sorte === '.') return;
      const [objet] = restent.splice(
        restent.findIndex((autre) => autre.sorte === sorte),
        1,
      );
      objet.i = objet.depart = i;
      objet.vol = 1;
    });
    lui.image(1);
  };

  // le chemin le plus court : on part de la fin et on remonte
  const coup = () => {
    const ici = rang.join('');
    const suite = new Map([[BUT, null]]);
    for (const etape of suite.keys()) {
      if (etape === ici) break;
      const vide = etape.indexOf('.');
      for (const i of [vide - 2, vide - 1, vide + 1, vide + 2]) {
        if (i < 0 || i >= BUT.length) continue;
        const cases = [...etape];
        [cases[vide], cases[i]] = [cases[i], '.'];
        if (!suite.has(cases.join(''))) {
          suite.set(cases.join(''), vide);
        }
      }
    }
    return tous.find(({ i }) => i === suite.get(ici));
  };

  lui.essai = {
    type: 'chapeaux',
    jouer: () => sauter(coup()),
    coup() {
      const { i } = coup();
      const vide = rang.indexOf('.');
      return {
        x: placeX(i),
        y: placeY(i) + 0.11,
        t: 0.17,
        z: 0.14,
        vers: (v) => v.set(placeX(vide), placeY(vide) + 0.11, v.z),
      };
    },
  };
}

function etoile(ctx, cx, cy, rayon, couleur) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -QUART + (i * TOUR) / 10;
    const distance = i % 2 ? rayon * 0.47 : rayon;
    ctx.lineTo(cx + Math.cos(angle) * distance, cy + Math.sin(angle) * distance);
  }
  ctx.closePath();
  ctx.fillStyle = couleur;
  ctx.fill();
}

function paquetCadeau(ctx) {
  ctx.fillStyle = '#e2231a';
  ctx.beginPath();
  ctx.roundRect(62, 120, 132, 92, 8);
  ctx.fill();
  ctx.fillStyle = '#f5402c';
  ctx.beginPath();
  ctx.roundRect(52, 92, 152, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#ffc928';
  ctx.fillRect(115, 92, 26, 120);
  ctx.strokeStyle = '#ffc928';
  ctx.lineWidth = 13;
  for (const sens of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(128 + sens * 27, 70, 27, 17, sens * 0.45, 0, 7);
    ctx.stroke();
  }
}

// les paires : retourner les tuiles deux par deux
export function paires(lui, { atelier, geste, son }) {
  const IMAGES = [
    ['#d9f3ee', (ctx) => dessins.bougie(ctx, 128, 124, 1.25)],
    ['#ffe3ea', (ctx) => dessins.soleil(ctx, 128, 128, 1.35)],
    ['#fff0c2', (ctx) => dessins.coeur(ctx, 128, 134, 1.6)],
    ['#ffe0b8', (ctx) => dessins.ballon(ctx, 128, 104, 0.8)],
    ['#cfeaf7', (ctx) => etoile(ctx, 128, 132, 84, '#ff8a1f')],
    ['#e4f5cf', paquetCadeau],
  ];
  const ORDRE = [2, 5, 0, 3, 4, 1, 5, 2, 3, 0, 1, 4];
  const { laiton, laque, pave, image, plaquer, rond } = atelier;
  tapisser(lui, atelier, ['#ffd9a0', '#ee9a4a', 'rgba(255,255,255,.16)']);

  const carre = plaquer(new T.ShapeGeometry(rond(0.235, 0.285, 0.026)), 0.235, 0.285);
  const face = (couleur, dessiner) =>
    laque('#e9e3da', {
      map: image(256, 310, (ctx) => {
        ctx.fillStyle = couleur;
        ctx.fillRect(0, 0, 256, 310);
        ctx.translate(0, 27);
        dessiner(ctx);
      }),
    });
  const faces = IMAGES.map(([couleur, dessiner]) => face(couleur, dessiner));
  const dos = face('#c9182a', (ctx) => {
    for (let ligne = 0; ligne < 7; ligne++) {
      for (let colonne = 0; colonne < 6; colonne++) {
        etoile(ctx, colonne * 51 + (ligne % 2) * 25, ligne * 47 - 14, 13, '#ff6a4a');
      }
    }
    etoile(ctx, 128, 128, 62, '#ffc928');
  });

  let ouvertes = [];
  let attente = 0;

  const tuiles = ORDRE.map((sorte, i) => {
    const g = new T.Group();
    ajouter(g, atelier, pave(0.255, 0.305, 0.024, 0.034, 0.006), laiton, 0, 0, -0.012);
    ajouter(g, atelier, carre, dos, 0, 0, 0.0135);
    const dessous = ajouter(g, atelier, carre, faces[sorte], 0, 0, -0.0135);
    dessous.rotation.y = Math.PI;
    g.position.set(((i % 4) - 1.5) * 0.288, (1 - Math.floor(i / 4)) * 0.345, 0.06);
    lui.g.add(g);
    const tuile = { g, sorte, trouvee: false, tour: 0, saut: 9 };
    geste(g, () => retourner(tuile));
    return tuile;
  });

  const cacher = () => {
    ouvertes = [];
    attente = 0;
  };

  function retourner(tuile) {
    if (attente > 0) {
      cacher();
    }
    if (tuile.trouvee || ouvertes.includes(tuile)) return;
    ouvertes.push(tuile);
    son('pose', 0.16, 2.3);
    son('pose', 0.3, 1.55, 0.16);
    if (ouvertes.length < 2) return;

    if (ouvertes[0].sorte !== tuile.sorte) {
      attente = 1.15;
      return;
    }
    for (const autre of ouvertes) {
      autre.trouvee = true;
      autre.saut = -0.4;
    }
    ouvertes = [];
    setTimeout(() => son('note', 0.6, 1 + tuile.sorte * 0.12), 400);
    if (lui.bon()) {
      setTimeout(lui.gagne, 1300);
    }
  }

  lui.image = (dt) => {
    if (attente > 0 && (attente -= dt) <= 0) {
      cacher();
      son('pose', 0.22, 1.35, 0.14);
    }
    for (const tuile of tuiles) {
      const but = tuile.trouvee || ouvertes.includes(tuile) ? 1 : 0;
      tuile.tour = vers(tuile.tour, but, dt, 9);
      tuile.saut += dt;
      tuile.g.rotation.y = tuile.tour * Math.PI;
      tuile.g.position.z = 0.06 + 0.1 * Math.sin(Math.PI * borne(tuile.tour));
      const fete = tuile.saut > 0 && tuile.saut < 0.35 ? Math.sin((tuile.saut / 0.35) * Math.PI) : 0;
      tuile.g.scale.setScalar(1 + 0.09 * fete);
    }
  };

  lui.bon = () => tuiles.every(({ trouvee }) => trouvee);
  lui.etat = () => tuiles.map(({ trouvee }) => +trouvee);
  lui.remet = (trouvees) => {
    tuiles.forEach((tuile, i) => {
      tuile.trouvee = !!trouvees[i];
    });
    lui.image(1);
  };

  const coup = () => {
    const premiere = (attente <= 0 && ouvertes[0]) || tuiles.find(({ trouvee }) => !trouvee);
    return [premiere, tuiles.find((autre) => autre !== premiere && autre.sorte === premiere.sorte)];
  };
  lui.essai = {
    type: 'paires',
    jouer: () => retourner(coup()[ouvertes.length === 1 ? 1 : 0]),
    coup() {
      const [{ g }, { g: jumelle }] = coup();
      return {
        x: g.position.x,
        y: g.position.y,
        t: 0.33,
        z: 0.2,
        vers: (v) => v.set(jumelle.position.x, jumelle.position.y, v.z),
      };
    },
  };
}
