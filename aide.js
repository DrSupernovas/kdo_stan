// bouton indice : montre le prochain coup à jouer
import * as T from './lib/three.module.js';

const cote = (t) => [t % 3 ? t - 1 : -1, t % 3 < 2 ? t + 1 : -1, t - 3, t + 3].filter((v) => v >= 0 && v < 9);
const cible = (x, y) => (v) => v.set(x, y, v.z);

// le puzzle du gâteau : les morceaux à toucher, par le chemin le plus court
export function cheminImage(debut) {
  const but = '012345678';
  const reste = (cases) => {
    let total = 0;
    for (let i = 0; i < 9; i++) {
      const n = +cases[i];
      if (n < 8) {
        total += Math.abs((n % 3) - (i % 3)) + Math.abs(((n / 3) | 0) - ((i / 3) | 0));
      }
    }
    return total;
  };
  const vus = new Map([[debut, { avant: null, coups: 0 }]]);
  // rangés par longueur estimée, la plus courte d'abord
  const files = [];
  const ranger = (cases, coups) => (files[coups + reste(cases)] ??= []).push([cases, coups]);
  ranger(debut, 0);

  for (let total = 0; total < files.length; total++) {
    while (files[total]?.length) {
      const [actuel, coups] = files[total].pop();
      if (actuel === but) {
        const chemin = [];
        for (let etape = vus.get(but); etape.avant; etape = vus.get(etape.avant)) {
          chemin.unshift(etape.morceau);
        }
        return chemin;
      }
      if (coups > vus.get(actuel).coups) continue;
      const t = actuel.indexOf('8');
      for (const v of cote(t)) {
        const cases = [...actuel];
        [cases[t], cases[v]] = [cases[v], cases[t]];
        const suivant = cases.join('');
        if (!(vus.get(suivant)?.coups <= coups + 1)) {
          vus.set(suivant, { avant: actuel, morceau: +actuel[v], coups: coups + 1 });
          ranger(suivant, coups + 1);
        }
      }
    }
  }
  return [];
}

export const COUPS = {
  circuit({ cases, solution }) {
    // le premier tuyau mal tourné
    for (const depart of [0, 4]) {
      let ligne = depart;
      let colonne = 0;
      let par = 3;

      while (ligne >= 0 && colonne >= 0 && ligne < 5 && colonne < 5) {
        const i = ligne * 5 + colonne;
        const tuyau = cases[i];
        const tours = tuyau.f === 'I' ? 2 : 4;

        if ((((tuyau.q - solution[i]) % tours) + tours) % tours)
          return {
            m: tuyau.m,
            t: 0.3,
            z: 0.13,
          };

        const sorties = (tuyau.f === 'I' ? [0, 2] : [0, 1]).map((voisin) => (voisin + solution[i]) % 4);
        const sortie = sorties[0] === par ? sorties[1] : sorties[0];
        ligne += [-1, 0, 1, 0][sortie];
        colonne += [0, 1, 0, -1][sortie];
        par = (sortie + 2) % 4;
      }
    }
  },
  boutons({ B: boutons }, enigme) {
    let mieux = null;

    for (let essai = 1; essai < 512; essai++) {
      const allumes = boutons.map((bouton) => bouton.on);
      const appuis = [];

      for (let i = 0; i < 9; i++) {
        if ((essai >> i) & 1) {
          appuis.push(i);
          for (let j = 0; j < 9; j++) {
            if (Math.abs((i % 3) - (j % 3)) + Math.abs(((i / 3) | 0) - ((j / 3) | 0)) < 2) {
              allumes[j] = !allumes[j];
            }
          }
        }
      }

      if (allumes.every((v, j) => v === !!enigme.motif[j]) && (!mieux || appuis.length < mieux.length)) {
        mieux = appuis;
      }
    }

    return (
      mieux && {
        m: boutons[mieux[0]].dome.parent,
        t: 0.44,
        z: 0.22,
      }
    );
  },
  image({ T8: voisins }) {
    const depart = Array(9);
    voisins.forEach((ordre) => {
      depart[ordre.n] = ordre.i;
    });
    const [premier] = cheminImage(depart.join(''));
    if (premier === undefined) return;
    const coups = voisins[premier];

    return {
      m: coups.m,
      t: 0.42,
      z: 0.16,
      vers: cible(((voisins[8].n % 3) - 1) * 0.352, (1 - ((voisins[8].n / 3) | 0)) * 0.352),
    };
  },
  blocs({ blocs }) {
    const depart = blocs.map((planche) => planche.p);
    const vus = new Map([[depart.join(''), null]]);
    let file = [depart];
    let fin = null;

    while (file.length && !fin) {
      const suite = [];

      for (const actuel of file) {
        if (actuel[0] === 4) {
          fin = actuel;
          break;
        }
        const pris = new Set();
        blocs.forEach((planche, i) => {
          for (let j = 0; j < planche.L; j++) {
            pris.add(planche.v ? (actuel[i] + j) * 6 + planche.c : planche.r * 6 + actuel[i] + j);
          }
        });

        blocs.forEach((planche, i) => {
          for (const place of [-1, 1]) {
            let valeur = actuel[i];

            for (;;) {
              valeur += place;
              const bout = place < 0 ? valeur : valeur + planche.L - 1;
              if (bout < 0 || bout > 5 || pris.has(planche.v ? bout * 6 + planche.c : planche.r * 6 + bout))
                break;
              const x = [...actuel];
              x[i] = valeur;
              if (!vus.has(x.join(''))) {
                vus.set(x.join(''), [actuel, i, valeur]);
                suite.push(x);
              }
            }
          }
        });
      }

      file = suite;
    }

    let coup = null;
    for (let etape = fin; etape && vus.get(etape.join('')); etape = vus.get(etape.join(''))[0]) {
      coup = vus.get(etape.join(''));
    }
    if (!coup) return;
    const bloc = blocs[coup[1]];
    const k = (coup[2] - bloc.p) * 0.168;
    const position = bloc.m.position;

    return {
      m: bloc.m,
      t: 0.24,
      z: 0.16,
      vers: cible(position.x + (bloc.v ? 0 : k), position.y - (bloc.v ? k : 0)),
    };
  },
  tubes({ tubes }) {
    const depart = tubes.map((tube) => tube.map((bille) => bille.t));
    const cle = (tubes2) =>
      tubes2
        .map((tube) => tube.join(''))
        .sort()
        .join('|');
    const vus = new Set([cle(depart)]);
    let file = [[depart, null]];
    let gagne = null;

    while (file.length && !gagne) {
      const suite = [];

      for (const [actuel, coups] of file) {
        if (actuel.every((tube) => !tube.length || (tube.length === 4 && tube.every((t) => t === tube[0])))) {
          gagne = coups;
          break;
        }

        for (let de = 0; de < 6; de++) {
          if (actuel[de].length) {
            for (let vers = 0; vers < 6; vers++) {
              if (
                de === vers ||
                actuel[vers].length === 4 ||
                (actuel[vers].length && actuel[vers].at(-1) !== actuel[de].at(-1))
              )
                continue;

              const suivant = actuel.map((tube) => [...tube]);
              suivant[vers].push(suivant[de].pop());
              const signature = cle(suivant);
              if (!vus.has(signature)) {
                vus.add(signature);
                suite.push([suivant, coups || [de, vers]]);
              }
            }
          }
        }
      }

      file = suite;
    }

    if (!gagne) return;
    const abscisse = (i) => (i - 2.5) * 0.19;
    const haut = tubes[gagne[0]].at(-1).m;

    return {
      m: haut,
      t: 0.24,
      z: 0.28,
      vers: cible(abscisse(gagne[1]), -0.375 + 0.152 * tubes[gagne[1]].length),
    };
  },
  anneaux({ anneaux, LIENS }) {
    let mieux = null;

    for (let numero = 1; numero < 512; numero++) {
      const angles = [numero & 7, (numero >> 3) & 7, numero >> 6];
      const t = angles[0] + angles[1] + angles[2];

      if (
        anneaux.every(
          (anneau2, k) =>
            (anneau2.q + angles.reduce((u, valeur, i) => u + valeur * LIENS[i][k], 0)) % 8 === 0,
        ) &&
        (!mieux || t < mieux.t)
      ) {
        mieux = {
          f: angles,
          t,
        };
      }
    }

    if (!mieux) return;
    const i = mieux.f.findIndex((valeur) => valeur > 0);

    return {
      i,
      x: 0,
      y: 0,
      t: [1.07, 0.74, 0.42][i],
      z: 0.26,
    };
  },
};

let rond = null;
let tour = 0;

function anneau(t) {
  const groupe = new T.Group();
  const rayon = t / 2;

  for (const [epaisseur, couleur, z] of [
    [0.03, '#3a1c00', 0],
    [0.017, '#fffbe8', 0.001],
  ]) {
    const halo = new T.Mesh(
      new T.RingGeometry(rayon - epaisseur / 2, rayon + epaisseur / 2, 64),
      new T.MeshBasicMaterial({
        color: couleur,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );

    halo.position.z = z;
    halo.renderOrder = 50 + z * 1000;
    halo.raycast = () => {};
    groupe.add(halo);
  }

  return groupe;
}

// la main : elle touche, ou elle attrape et fait glisser
let image = null;
function main(taille) {
  if (!image) {
    const toile = document.createElement('canvas');
    toile.width = 256;
    toile.height = 320;
    const ctx = toile.getContext('2d');
    ctx.lineJoin = ctx.lineCap = 'round';
    const contour = new Path2D(
      'M104 32 C104 8 146 8 146 32 L146 132 C152 116 182 118 184 138 C192 126 216 130 218 150 C228 142 246 150 246 170 L246 226 C246 276 216 306 172 306 L144 306 C112 306 94 292 78 266 L28 188 C14 164 42 146 62 166 L104 208 Z',
    );
    ctx.shadowColor = 'rgba(40,16,0,.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fffaf0';
    ctx.fill(contour);
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#3a1c00';
    ctx.stroke(contour);
    ctx.lineWidth = 7;
    ctx.stroke(new Path2D('M146 132 L146 196 M184 140 L184 200 M218 152 L218 204'));
    image = new T.CanvasTexture(toile);
    image.colorSpace = T.SRGBColorSpace;
    image.anisotropy = 4;
  }
  const geometrie = new T.PlaneGeometry(taille, taille * 1.25);
  geometrie.translate(taille * 0.012, -taille * 0.575, 0); // le bout du doigt est au point montré
  const objet = new T.Mesh(
    geometrie,
    new T.MeshBasicMaterial({ map: image, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  objet.renderOrder = 60;
  objet.raycast = () => {};
  return objet;
}

const GLISSE = ['blocs', 'ficelles']; // on attrape et on fait glisser
const DEUX = ['tubes', 'paires']; // on touche ici, puis là
const doux = (x) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

// où est la main, et si elle appuie, au temps u
function geste(cle, u) {
  if (GLISSE.includes(cle)) {
    return { duree: 2.5, chemin: doux((u - 0.6) / 0.95), appui: doux((u - 0.3) / 0.2) - doux((u - 1.75) / 0.2) };
  }
  const tape = (t) => doux((u - t) / 0.14) - doux((u - t - 0.2) / 0.16);
  if (DEUX.includes(cle)) {
    return { duree: 2.6, chemin: doux((u - 0.8) / 0.55), appui: tape(0.35) + tape(1.5) };
  }
  return { duree: 1.5, chemin: 0, appui: tape(0.4) };
}

export function cacherCoup() {
  tour++;
  rond?.removeFromParent();
}

// les énigmes longues ont droit à plusieurs coups par indice, les autres à un seul
const SUITE = { image: 4, circuit: 3, tubes: 3, chapeaux: 3, air: 3, blocs: 2 };

// la main montre un petit bout de la solution, puis elle s'en va
export function montrerCoup(enigmes, cle, reste = SUITE[cle] ?? 1) {
  // vrai si un coup a été montré
  cacherCoup();
  const panneau = enigmes.panneaux.find((panneau2) =>
    enigmes.n
      ? panneau2.essai.type === cle
      : panneau2.k ===
        {
          circuit: 1,
          boutons: 2,
          image: 3,
        }[cle],
  );

  if (!panneau || panneau.fait || panneau.bon?.()) return false;
  const coup = panneau.essai.coup ? panneau.essai.coup() : COUPS[cle]?.(panneau.essai, enigmes);
  if (!coup) return false;
  const debut = coup.m ? coup.m.position.clone() : new T.Vector3(coup.x, coup.y, 0);
  debut.z = coup.z;
  const arrivee = debut.clone();
  coup.vers?.(arrivee);
  rond = new T.Group();
  rond.userData = { debut, arrivee };
  const depuis = anneau(coup.t);
  for (const halo of [...depuis.children]) {
    halo.position.add(debut);
    rond.add(halo);
  }
  const but = (GLISSE.includes(cle) || DEUX.includes(cle)) && coup.vers ? anneau(coup.t) : null;
  if (but) {
    but.position.copy(arrivee);
    rond.add(but);
  }
  const doigt = main(0.3);
  if (cle === 'anneaux') {
    debut.y += (coup.t / 2) * 0.85; // on touche l'anneau, pas son milieu
    rond.userData.debut = debut.clone().setY(debut.y - (coup.t / 2) * 0.85);
  }
  rond.add(doigt);
  panneau.g.add(rond);
  const ici = tour;
  const depart = performance.now();
  const etat = JSON.stringify(panneau.etat());
  let change = 0;

  (function bouger() {
    if (ici !== tour) return;
    const t = (performance.now() - depart) / 1000;
    if (panneau.fait) {
      cacherCoup();
      return;
    }
    rond.visible = !change && enigmes.cle === cle;
    if (!change && JSON.stringify(panneau.etat()) !== etat) {
      change = t;
    }
    // il a joué : on laisse la pièce arriver, puis on montre la suite s'il en reste
    if (change && t > change + 0.45) {
      if (reste > 1) {
        montrerCoup(enigmes, cle, reste - 1);
      } else {
        cacherCoup();
      }
      return;
    }
    const { duree } = geste(cle, 0);
    const { chemin, appui } = geste(cle, t % duree);
    doigt.position.lerpVectors(debut, arrivee, chemin);
    doigt.position.z += 0.03;
    doigt.scale.setScalar(1.12 - 0.17 * appui);
    doigt.material.opacity = Math.min(1, t * 4, (duree - (t % duree)) * 6, (t % duree) * 8);
    if (but) {
      but.scale.setScalar(0.94 + 0.06 * Math.sin(t * 6));
    }
    requestAnimationFrame(bouger);
  })();

  return true;
}
