// le papier cadeau : 5 faces, et des bandes qu'on arrache où on veut
import * as T from './lib/three.module.js';
import { Tissu } from './tissu.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const borne = (t) => Math.min(1, Math.max(0, t));
const doux = (t) => t * t * (3 - 2 * t);
const entre = (mini, maxi) => mini + (maxi - mini) * Math.random();
const PIXELS = 512;
const CASES = 64;
const PLI = 0.035;
const TUILE = 1.35;

const toile = (largeur, hauteur) => {
  const support = document.createElement('canvas');
  support.width = largeur;
  support.height = hauteur;
  return support.getContext('2d', {
    willReadFrequently: largeur === CASES,
  });
};

const suite = (debut, fin, nombre) =>
  Array.from(
    {
      length: nombre,
    },
    (rien, i) => debut + ((fin - debut) * i) / (nombre - 1),
  );

function ligne(ampleur, rude = 0.5) {
  // bord déchiré
  const points = new Float32Array(257);
  points[0] = entre(-0.4, 0.4) * ampleur;
  points[256] = entre(-0.4, 0.4) * ampleur;
  for (let pas = 256, force = ampleur; pas > 1; pas /= 2, force *= rude) {
    for (let i = pas / 2; i < 256; i += pas) {
      points[i] = (points[i - pas / 2] + points[i + pas / 2]) / 2 + entre(-1, 1) * force;
    }
  }
  return points;
}

const franges = (mini, maxi) => {
  const grandes = ligne(1, 0.62);
  const petites = ligne(1, 0.8);
  return grandes.map(
    (v, i) => mini + (maxi - mini) * Math.min(1, Math.abs(v) * 0.8 + Math.abs(petites[i]) * 0.25),
  );
}; // le blanc qu'on voit au bord de la déchirure

export class Emballage {
  constructor({ S: TAILLE, HT: HAUT, largeur, papier, cotes, blanc, tourne }) {
    Object.assign(this, {
      S: TAILLE,
      HT: HAUT,
      largeur,
      papier,
      cotes,
      blanc,
      tourne,
    });

    this.bandes = [];
    this.rang = 0;
    this.petite = toile(CASES, CASES);
    this.plein = new T.Box3(V(-TAILLE / 2, 0, -TAILLE / 2), V(TAILLE / 2, HAUT, TAILLE / 2));

    const masque = () => {
      const x = toile(PIXELS, PIXELS);
      x.fillStyle = '#fff';
      x.fillRect(0, 0, PIXELS, PIXELS);
      return {
        x,
        t: this.texture(x),
      };
    };

    this.faces = [0, 1, 2, 3, 4].map((k) => {
      // devant, droite, derrière, gauche, dessus
      const cosinus = Math.round(Math.cos((k * Math.PI) / 2));
      const sinus = Math.round(Math.sin((k * Math.PI) / 2));
      const normale = k < 4 ? V(sinus, 0, cosinus) : V(0, 1, 0);
      const axeU = k < 4 ? V(cosinus, 0, -sinus) : V(1, 0, 0);
      const axeV = k < 4 ? V(0, 1, 0) : V(0, 0, -1);

      return {
        k,
        N: normale,
        U: axeU,
        W: axeV,
        O:
          k < 4
            ? normale
                .clone()
                .multiplyScalar(TAILLE / 2)
                .addScaledVector(axeU, -TAILLE / 2)
            : V(-TAILLE / 2, HAUT, TAILLE / 2),
        lv: k < 4 ? HAUT : TAILLE,
        rouge: masque(),
        blanc: masque(),
        grille: new Uint8Array(CASES * CASES).fill(1),
        qui: new Array(CASES * CASES).fill(null),
        aire: CASES * CASES,
      };
    });

    this.coque = new T.Group();
    tourne.add(this.coque);

    for (const face of this.faces) {
      const colonnes = [0, PLI, TAILLE / 2, TAILLE - PLI, TAILLE];
      const rangees = [0, PLI, face.lv / 2, face.lv - PLI, face.lv];
      const geometrie = new T.BufferGeometry();
      const points = [];
      const normales = [];
      const uvMotif = [];
      const uvTrous = [];
      const index = [];
      const vecteur = V();

      rangees.forEach((v, j) =>
        colonnes.forEach((u, i) => {
          points.push(...this.point(face.k, u, v, vecteur).toArray());
          normales.push(...this.normale(face.k, u, v, vecteur).toArray());
          uvMotif.push(...this.dessin(face.k, u, v));
          uvTrous.push(u / TAILLE, v / face.lv);
          if (i < 4 && j < 4) {
            const coin = j * 5 + i;
            index.push(coin, coin + 1, coin + 5, coin + 1, coin + 6, coin + 5);
          }
        }),
      );

      geometrie.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      geometrie.setAttribute('normal', new T.Float32BufferAttribute(normales, 3));
      geometrie.setAttribute('uv', new T.Float32BufferAttribute(uvMotif, 2));
      geometrie.setAttribute('uv1', new T.Float32BufferAttribute(uvTrous, 2));
      geometrie.setIndex(index);

      for (const mur of [
        this.matiere(blanc, face.blanc.t),
        this.matiere(this.papierDe(face.k), face.rouge.t),
      ]) {
        const carton = new T.Mesh(geometrie, mur);
        carton.castShadow = carton.receiveShadow = true;
        this.coque.add(carton);
      }
    }
  }

  texture(x) {
    const texture = new T.CanvasTexture(x.canvas);
    texture.channel = 1;
    texture.generateMipmaps = false;
    texture.minFilter = T.LinearFilter;
    return texture;
  }

  matiere(base, masque) {
    const copie = base.clone();
    copie.alphaMap = masque;
    copie.alphaTest = 0.5;
    return copie;
  }

  papierDe(k) {
    return k === 1 || k === 3 ? this.cotes : this.papier;
  }
  point(k, u, v, resultat) {
    const face = this.faces[k];
    return resultat.copy(face.O).addScaledVector(face.U, u).addScaledVector(face.W, v);
  }

  normale(k, u, v, resultat) {
    // arêtes un peu rondes pour la lumière
    const { S: TAILLE, HT: HAUT, faces: faces } = this;
    const plus = (distance, direction) => {
      if (distance < PLI) {
        resultat.addScaledVector(faces[direction].N, 1 - Math.max(0, distance) / PLI);
      }
    };
    resultat.copy(faces[k].N);

    if (k < 4) {
      plus(u, (k + 3) % 4);
      plus(TAILLE - u, (k + 1) % 4);
      plus(HAUT - v, 4);
    } else {
      plus(v, 0);
      plus(TAILLE - v, 2);
      plus(u, 3);
      plus(TAILLE - u, 1);
    }

    return resultat.normalize();
  }

  dessin(k, u, v) {
    return k === 4
      ? [u / TUILE, (this.HT + v) / TUILE]
      : k % 2
        ? [u / this.S, v / this.HT]
        : [(k * this.S + u) / TUILE, v / TUILE];
  } //

  // deux faces dépliées à plat (p = en travers, m = dans la longueur)
  montant(k) {
    // un côté, puis le dessus
    const { S: TAILLE, HT: HAUT } = this;

    return {
      LE: TAILLE,
      M1: HAUT,
      M2: TAILLE,
      f: [k, 4],
      N: [this.faces[k].N, this.faces[4].N],
      mir: 1,
      uv: (large, haut, dessus) => {
        if (!dessus) return [large, haut];
        const reste = haut - HAUT;

        return [
          [large, reste],
          [TAILLE - reste, large],
          [TAILLE - large, TAILLE - reste],
          [reste, TAILLE - large],
        ][k];
      },
      de: (face, u, v) =>
        face === k
          ? [u, v]
          : [
              [u, HAUT + v],
              [v, HAUT + TAILLE - u],
              [TAILLE - u, HAUT + TAILLE - v],
              [TAILLE - v, HAUT + u],
            ][k],
    };
  }

  tour(k, deux) {
    // un côté, puis son voisin de droite
    const { S: TAILLE, HT: HAUT } = this;
    const suivante = (k + 1) % 4;

    return {
      LE: HAUT,
      M1: TAILLE,
      M2: deux ? TAILLE : 0,
      f: [k, suivante],
      N: [this.faces[k].N, this.faces[deux ? suivante : k].N],
      mir: -1,
      uv: (large, haut, cote) => [cote ? haut - TAILLE : haut, large],
      de: (face, u, v) => [v, face === k ? u : TAILLE + u],
    };
  }

  sur(chemin, large, haut, resultat) {
    const cote = haut > chemin.M1 && chemin.M2 ? 1 : 0;
    const [u, v] = chemin.uv(large, haut, cote);
    return this.point(chemin.f[cote], u, v, resultat);
  }

  reste(chemin, large, haut) {
    if (large < 0 || large >= chemin.LE || haut < 0 || haut >= chemin.M1 + chemin.M2) return 0;
    const cote = haut >= chemin.M1 ? 1 : 0;
    const [u, v] = chemin.uv(large, haut, cote);
    const face = this.faces[chemin.f[cote]];
    return face.grille[
      Math.min(CASES - 1, Math.floor((v / face.lv) * CASES)) * CASES +
        Math.min(CASES - 1, Math.floor((u / this.S) * CASES))
    ];
  }

  toucher(ray) {
    // sur quelle face est le doigt, et est-ce qu'il reste du papier
    const point = V();
    if (!ray.intersectBox(this.plein, point)) return null;
    const colle = (x) => Math.abs(x) < 0.002;
    const { S: TAILLE, HT: HAUT } = this;

    const k = colle(point.y - HAUT)
      ? 4
      : colle(point.z - TAILLE / 2)
        ? 0
        : colle(point.x - TAILLE / 2)
          ? 1
          : colle(point.z + TAILLE / 2)
            ? 2
            : 3;

    const face = this.faces[k];
    const loin = point.distanceTo(ray.origin);
    point.sub(face.O);
    const u = point.dot(face.U);
    const v = point.dot(face.W);
    const i = Math.floor((u / TAILLE) * CASES);
    const j = Math.floor((v / face.lv) * CASES);
    let papier = false;
    let trouve = null;
    let procheU = u;
    let procheV = v;

    for (const [colonne, rangee] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = i + colonne;
      const y = j + rangee;
      if (x < 0 || y < 0 || x >= CASES || y >= CASES) continue;
      const numero = y * CASES + x;
      if (face.grille[numero]) {
        papier = true;
      } else if (face.qui[numero]?.etat === 1 && !face.qui[numero].auto) {
        trouve ??= face.qui[numero];
      }
    }

    if (!papier && !trouve) {
      let mieux = 7;

      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const x = i + dx;
          const y = j + dy;
          const distance = Math.hypot(dx, dy);

          if (distance < mieux && x >= 0 && y >= 0 && x < CASES && y < CASES && face.grille[y * CASES + x]) {
            mieux = distance;
            papier = true;
            trouve = null;
            procheU = ((x + 0.5) / CASES) * TAILLE;
            procheV = ((y + 0.5) / CASES) * face.lv;
          }
        }
      }
    }

    return {
      k,
      u: procheU,
      v: procheV,
      papier,
      q: trouve,
      loin,
    };
  }

  versPlan(ray, k) {
    const face = this.faces[k];
    const point = ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(face.N, face.O), V());
    if (!point) return null;
    point.sub(face.O);
    return [point.dot(face.U), point.dot(face.W)];
  }

  // arrache une bande sous le doigt, dans le sens du geste
  arracher({ k, u, v }, sensU, sensV, vues) {
    let chemin;
    let versLarge;
    let versHaut;
    const faces = this.faces;

    if (k < 4 && Math.abs(sensV) >= 0.8 * Math.abs(sensU)) {
      chemin = this.montant(k);
      versLarge = sensU;
      versHaut = sensV;
    } else if (k < 4) {
      const droite = (k + 1) % 4;
      const gauche = (k + 3) % 4;
      chemin = vues(droite)
        ? this.tour(k, true)
        : vues(gauche)
          ? this.tour(gauche, true)
          : this.tour(k, false);
      versLarge = sensV;
      versHaut = sensU;
    } else {
      const vise = V().addScaledVector(faces[4].U, sensU).addScaledVector(faces[4].W, sensV);

      const voisines =
        [0, 1, 2, 3]
          .filter(vues)
          .sort(
            (faceA, faceB) => Math.abs(vise.dot(faces[faceB].N)) - Math.abs(vise.dot(faces[faceA].N)),
          )[0] ?? 0;

      chemin = this.montant(voisines);
      versHaut = -vise.dot(faces[voisines].N);
      versLarge = vise.dot(faces[voisines].U);
    }

    const [departLarge, departHaut] = chemin.de(k, u, v);
    const sens = versHaut < 0 ? -1 : 1;
    const pente =
      Math.max(-1.1, Math.min(1.1, versLarge / (versHaut || 1e-3))) *
      (Math.abs(versLarge) < Math.abs(versHaut) * 0.16 ? 0 : 1);
    const milieu = (haut) => departLarge + pente * (haut - departHaut);
    const largeur = Math.min(chemin.LE, this.largeur * entre(0.92, 1.08));
    let bordA = -largeur / 2;
    let bordB = largeur / 2;
    if (departLarge + bordA < 0.4) {
      bordA = -departLarge;
      bordB = Math.max(bordA + largeur, largeur * 0.35);
    }
    if (departLarge + bordB > chemin.LE - 0.4) {
      bordB = chemin.LE - departLarge;
      bordA = Math.min(bordA, bordB - largeur);
    }

    const part = (haut) => {
      let compte = 0;
      for (let i = 0; i <= 8; i++) {
        compte += this.reste(chemin, milieu(haut) + bordA + ((bordB - bordA) * (i + 0.5)) / 9, haut);
      }
      return compte / 9;
    };

    const bout = chemin.M1 + chemin.M2;
    let hautA = departHaut;
    let hautB = departHaut;
    while (hautA > 0 && part(hautA - 0.04) >= 0.16) {
      hautA -= 0.04;
    }
    while (hautB < bout && part(hautB + 0.04) >= 0.16) {
      hautB += 0.04;
    }
    hautA = hautA < 0.09 ? 0 : hautA - 0.05;
    hautB = hautB > bout - 0.09 ? bout : hautB + 0.05;
    if (hautB - hautA < 0.12) {
      hautA = Math.max(0, departHaut - 0.1);
      hautB = Math.min(bout, departHaut + 0.1);
    }

    const plein = (ecart) => {
      let compte = 0;
      for (let i = 0; i < 24; i++) {
        const haut = hautA + ((hautB - hautA) * (i + 0.5)) / 24;
        compte += this.reste(chemin, milieu(haut) + ecart, haut);
      }
      return compte / 24;
    };

    for (const cote of [-1, 1]) {
      // si le bout qui reste à côté est trop fin on le prend aussi
      const depart = cote < 0 ? bordA : bordB;
      let fin = null;

      for (let pas = 0.02; pas <= 0.66; pas += 0.04) {
        if (plein(depart + cote * pas) < 0.06) {
          fin = pas;
          break;
        }
      }

      let ecart = depart;

      if (fin !== null) {
        ecart = depart + cote * (fin + 0.1);
        let x = 0;
        while (x < (bordB - bordA) * 0.4 && plein(depart - cote * x) < 0.04 && fin < 0.03) {
          x += 0.04;
        }
        if (x) {
          ecart = depart - cote * (x - 0.04);
        }
      }

      if (cote < 0) {
        bordA = ecart;
      } else {
        bordB = ecart;
      }
    }

    if (departLarge + bordA < 0.1) {
      bordA = Math.min(bordA, -departLarge - 0.12);
    }
    if (departLarge + bordB > chemin.LE - 0.1) {
      bordB = Math.max(bordB, chemin.LE - departLarge + 0.12);
    }
    const ligneA = ligne(0.055);
    const ligneB = ligne(0.055);
    const frangeA = franges(0.004, 0.032);
    const frangeB = franges(0.004, 0.032);
    const PAS = 128;
    const hauteurDe = (i) => hautA + ((hautB - hautA) * i) / PAS;

    const tracer = (ctx, marge, frange) => {
      ctx.beginPath();
      ctx.moveTo(milieu(hautA) + bordA + ligneA[0] - marge, hautA - 0.03);

      for (let i = 0; i <= PAS; i++) {
        ctx.lineTo(
          milieu(hauteurDe(i)) + bordA + ligneA[i * 2] - marge - frange * frangeA[i * 2],
          hauteurDe(i),
        );
      }

      ctx.lineTo(milieu(hautB) + bordA + ligneA[256] - marge, hautB + 0.03);
      ctx.lineTo(milieu(hautB) + bordB + ligneB[256] + marge, hautB + 0.03);

      for (let i = PAS; i >= 0; i--) {
        ctx.lineTo(
          milieu(hauteurDe(i)) + bordB + ligneB[i * 2] + marge + frange * frangeB[i * 2],
          hauteurDe(i),
        );
      }

      ctx.lineTo(milieu(hautA) + bordB + ligneB[0] + marge, hautA - 0.03);
      ctx.closePath();
    };

    const colonnes = Math.max(4, Math.min(9, Math.round((bordB - bordA + 0.2) / 0.17) + 1));

    const morceau = this.decouper(chemin, {
      mA: hautA,
      mB: hautB,
      tracer,
      pmin: Math.max(0, Math.min(milieu(hautA), milieu(hautB)) + bordA - 0.1),
      pmax: Math.min(chemin.LE, Math.max(milieu(hautA), milieu(hautB)) + bordB + 0.1),
      rangee: (haut) => suite(milieu(haut) + bordA - 0.1, milieu(haut) + bordB + 0.1, colonnes),
      nx: colonnes,
    });

    const norme = Math.hypot(pente, 1);
    const direction = [(pente / norme) * sens, sens / norme];
    morceau.d = direction;
    morceau.l0 = -milieu(departHaut) * direction[1] + departHaut * direction[0];
    return morceau;
  }

  decouper(chemin, { mA: hautA, mB: hautB, pmin, pmax, tracer, rangee, nx: colonnes }) {
    const { S: TAILLE } = this;
    const faces = this.faces;
    const parts = [0, 1].filter((cote) =>
      cote ? chemin.M2 && hautB > chemin.M1 + 0.004 : hautA < chemin.M1 - 0.004,
    );
    const k = Math.min(230, 1000 / (hautB - hautA));
    const largeur = Math.max(16, Math.ceil((pmax - pmin) * k));
    const hauteur = Math.max(16, Math.ceil((hautB - hautA) * k));

    const reperes = (cote) => {
      const origine = cote ? chemin.M1 : 0;
      const longueur = faces[chemin.f[cote]].lv;
      const pixel = (large, haut) => {
        const [u, v] = chemin.uv(large, haut, cote);
        return [(u / TAILLE) * PIXELS, (1 - v / longueur) * PIXELS];
      };
      const depart = [pixel(0, origine), pixel(1, origine), pixel(0, origine + 1)];

      const arrivee = [
        [0, origine],
        [1, origine],
        [0, origine + 1],
      ].map(([large, haut]) => [
        ((large - pmin) / (pmax - pmin)) * largeur,
        (1 - (haut - hautA) / (hautB - hautA)) * hauteur,
      ]);

      return {
        o: origine,
        f: depart,
        g: arrivee,
      };
    };

    const copie = (nom, marge, frange) => {
      const x = toile(largeur, hauteur);
      x.fillStyle = '#000';
      x.fillRect(0, 0, largeur, hauteur);
      x.save();
      const echelleX = largeur / (pmax - pmin);
      const echelleY = -hauteur / (hautB - hautA);
      x.setTransform(echelleX, 0, 0, echelleY, -pmin * echelleX, hauteur - hautA * echelleY);
      tracer(x, marge, frange);
      x.clip();

      for (const cote of parts) {
        const { f: depart, g: arrivee } = reperes(cote);
        const ax = depart[1][0] - depart[0][0];
        const ay = depart[1][1] - depart[0][1];
        const bx = depart[2][0] - depart[0][0];
        const by = depart[2][1] - depart[0][1];
        const determinant = ax * by - bx * ay;
        const matrice = [0, 1].map((i) => {
          const ecart1 = arrivee[1][i] - arrivee[0][i];
          const ecart2 = arrivee[2][i] - arrivee[0][i];
          return [(ecart1 * by - ecart2 * ay) / determinant, (ecart2 * ax - ecart1 * bx) / determinant];
        });

        x.setTransform(
          matrice[0][0],
          matrice[1][0],
          matrice[0][1],
          matrice[1][1],
          arrivee[0][0] - matrice[0][0] * depart[0][0] - matrice[0][1] * depart[0][1],
          arrivee[0][1] - matrice[1][0] * depart[0][0] - matrice[1][1] * depart[0][1],
        );

        x.drawImage(faces[chemin.f[cote]][nom].x.canvas, 0, 0);
      }

      x.restore();
      return this.texture(x);
    };

    const rouge = copie('rouge', 0.007, 0);
    const blanc = copie('blanc', 0, 1);

    for (const cote of parts) {
      for (const [nom, marge, frange] of [
        ['rouge', -0.003, 0],
        ['blanc', 0, -1],
      ]) {
        const { o: origine, f: coins } = reperes(cote);
        const { x, t } = faces[chemin.f[cote]][nom];
        const ax = coins[1][0] - coins[0][0];
        const ay = coins[1][1] - coins[0][1];
        const bx = coins[2][0] - coins[0][0];
        const by = coins[2][1] - coins[0][1];
        x.save();
        x.setTransform(ax, ay, bx, by, coins[0][0] - bx * origine, coins[0][1] - by * origine);
        tracer(x, marge, frange);
        x.fillStyle = '#000';
        x.fill();
        x.restore();
        t.needsUpdate = true;
      }
    }

    const rangs = [];

    for (const cote of parts) {
      const bas = cote ? Math.max(hautA, chemin.M1) : hautA;
      const haut = cote ? hautB : Math.min(hautB, chemin.M1);
      const liste = suite(bas, haut, Math.max(2, Math.round((haut - bas) / 0.17) + 1));
      if (!cote && haut === chemin.M1 && haut - PLI > liste[liste.length - 2] + 0.02) {
        liste.splice(-1, 0, haut - PLI);
      }
      if (cote && bas === chemin.M1 && bas + PLI < liste[1] - 0.02) {
        liste.splice(1, 0, bas + PLI);
      }

      liste.forEach((niveau) =>
        rangs.push({
          m: niveau,
          s: cote,
        }),
      );
    }

    const lignes = rangs.length;
    const total = colonnes * lignes;
    const points = new Float32Array(total);
    const hauts = new Float32Array(total);
    const vecteur = V();
    const normales = new Float32Array(total * 3);
    const uvMotif = [];
    const uvTrous = [];

    rangs.forEach(({ m: niveau, s: cote }, j) => {
      const bords = rangee(niveau);
      if (chemin.mir < 0) {
        bords.reverse();
      }

      bords.forEach((large, i) => {
        const sommet = j * colonnes + i;
        points[sommet] = Math.max(pmin, Math.min(pmax, large));
        hauts[sommet] = niveau;
        const [u, v] = chemin.uv(points[sommet], niveau, cote);
        this.normale(chemin.f[cote], u, v, vecteur).toArray(normales, sommet * 3);
        uvMotif.push(...this.dessin(chemin.f[cote], u, v));
        uvTrous.push((points[sommet] - pmin) / (pmax - pmin), (niveau - hautA) / (hautB - hautA));
      });
    });

    const t = new Tissu(
      colonnes,
      lignes,
      (i, j) => {
        const sommet = j * colonnes + i;
        return this.point(
          chemin.f[rangs[j].s],
          ...chemin.uv(points[sommet], hauts[sommet], rangs[j].s),
          vecteur,
        ).toArray();
      },
      null,
      null,
      0.85,
      (i, j) => [points[j * colonnes + i], hauts[j * colonnes + i]],
    );

    t.uv('uv', (i, j) => uvMotif.slice((j * colonnes + i) * 2, (j * colonnes + i) * 2 + 2));
    t.uv('uv1', (i, j) => uvTrous.slice((j * colonnes + i) * 2, (j * colonnes + i) * 2 + 2));
    const coupe = rangs.filter((x) => !x.s).length;
    const quads = (colonnes - 1) * 6;
    const mats = parts.map((cote) => this.matiere(this.papierDe(chemin.f[cote]), rouge));
    if (parts.length > 1) {
      t.g.addGroup(0, coupe * quads, 0);
      t.g.addGroup(coupe * quads, (lignes - 1 - coupe) * quads, 1);
    }
    const groupe = new T.Group();

    for (const maille of [this.matiere(this.blanc, blanc), mats.length > 1 ? mats : mats[0]]) {
      const papier = new T.Mesh(t.g, maille);
      papier.castShadow = papier.receiveShadow = true;
      papier.frustumCulled = false;
      groupe.add(papier);
    }

    this.tourne.add(groupe);

    const morceau = {
      s: t,
      g: groupe,
      c: chemin,
      P: points,
      M: hauts,
      N0: normales,
      etat: 1,
      k: 0,
      t: 0,
      rang: this.rang++,
      sur: (large, haut, x) => this.sur(chemin, large, haut, x),
      mir: chemin.mir,
      N: chemin.N,
      M1: chemin.M1,
    };

    this.bandes.push(morceau);
    this.dessiner(morceau);
    for (const cote of parts) {
      this.compter(faces[chemin.f[cote]], morceau);
    }
    for (const cote of parts) {
      this.nettoyer(faces[chemin.f[cote]]);
    }
    return morceau;
  }

  nettoyer(face) {
    // enlève le blanc quand il n'y a plus de papier autour
    const grille = face.grille;

    const loin = (i, j) => {
      for (let dy = -1; dy < 2; dy++) {
        for (let dx = -1; dx < 2; dx++) {
          const x = i + dx;
          const y = j + dy;
          if (x >= 0 && y >= 0 && x < CASES && y < CASES && grille[y * CASES + x]) return false;
        }
      }

      return true;
    };

    const cote = PIXELS / CASES;
    for (const { x } of [face.rouge, face.blanc]) {
      x.fillStyle = '#000';
    }

    for (let j = 0; j < CASES; j++) {
      for (let i = 0; i < CASES; i++) {
        if (!loin(i, j)) continue;
        let change = 1;
        while (i + change < CASES && loin(i + change, j)) {
          change++;
        }
        for (const { x } of [face.rouge, face.blanc]) {
          x.fillRect(i * cote, (CASES - 1 - j) * cote, change * cote, cote);
        }
        i += change;
      }
    }

    face.rouge.t.needsUpdate = face.blanc.t.needsUpdate = true;
  }

  compter(face, options) {
    // compte ce qui reste
    const x = this.petite;
    x.drawImage(face.rouge.x.canvas, 0, 0, CASES, CASES);
    const pixels = x.getImageData(0, 0, CASES, CASES).data;
    face.aire = 0;

    for (let j = 0; j < CASES; j++) {
      for (let i = 0; i < CASES; i++) {
        const numero = j * CASES + i;
        const y = pixels[((CASES - 1 - j) * CASES + i) * 4] > 127 ? 1 : 0;
        if (face.grille[numero] && !y) {
          face.qui[numero] = options;
        }
        face.grille[numero] = y;
        face.aire += y;
      }
    }
  }

  dessiner(options) {
    // même lumière que le papier collé
    options.s.dessiner();
    if (options.etat === 2) return;
    const normales = options.s.g.attributes.normal;

    for (let k = 0; k < options.s.n; k++) {
      if (options.s.fixe[k] && !options.pris?.[k]) {
        normales.array[k * 3] = options.N0[k * 3];
        normales.array[k * 3 + 1] = options.N0[k * 3 + 1];
        normales.array[k * 3 + 2] = options.N0[k * 3 + 2];
      }
    }

    normales.needsUpdate = true;
  }

  dehors(chemin, haut, marge) {
    const k = doux(borne((haut - chemin.M1 + 0.22) / 0.44));
    return marge
      .copy(chemin.N[0])
      .multiplyScalar(1 - k)
      .addScaledVector(chemin.N[1], k)
      .normalize();
  }

  voisin(k, i, j) {
    // la case voisine, même sur la face d'à côté
    const DERNIERE = CASES - 1;
    if (i >= 0 && j >= 0 && i < CASES && j < CASES) return [k, i, j];

    if (k === 4)
      return j < 0
        ? [0, i, DERNIERE]
        : j >= CASES
          ? [2, DERNIERE - i, DERNIERE]
          : i < 0
            ? [3, DERNIERE - j, DERNIERE]
            : [1, j, DERNIERE];

    if (j < 0) return null;

    if (j >= CASES)
      return [
        4,
        ...[
          [i, 0],
          [DERNIERE, i],
          [DERNIERE - i, DERNIERE],
          [0, DERNIERE - i],
        ][k],
      ];

    return i < 0 ? [(k + 3) % 4, DERNIERE, j] : [(k + 1) % 4, 0, j];
  }

  miettes(seuil, coin) {
    // les petits bouts qui ne tiennent plus tombent
    const faces = this.faces;
    const TAILLE = this.S;
    const sortie = [];
    const pris = new Set();

    for (const [limite, passe] of [
      [seuil, true],
      [coin, false],
    ]) {
      const vus = faces.map(() => new Uint8Array(CASES * CASES));

      faces.forEach((premiere) => {
        for (let numero = 0; numero < CASES * CASES; numero++) {
          if (!premiere.grille[numero] || vus[premiere.k][numero]) continue;
          const pile = [[premiere.k, numero % CASES, Math.floor(numero / CASES)]];
          const tas = [];
          vus[premiere.k][numero] = 1;
          let aire = 0;

          while (pile.length) {
            const [k, i, j] = pile.pop();
            tas.push([k, i, j]);
            aire += (TAILLE * faces[k].lv) / (CASES * CASES);

            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const v = this.voisin(k, i + dx, j + dy);
              if (!v || (!passe && v[0] !== k)) continue;
              const voisine = v[2] * CASES + v[1];
              if (faces[v[0]].grille[voisine] && !vus[v[0]][voisine]) {
                vus[v[0]][voisine] = 1;
                pile.push(v);
              }
            }
          }

          if (aire < limite) {
            const reste = tas.filter(([k, i, j]) => {
              const place = (k * CASES + j) * CASES + i;
              if (pris.has(place)) return false;
              pris.add(place);
              return true;
            });

            if (reste.length) {
              sortie.push(reste);
            }
          }
        }
      });
    }

    const morceaux = [];

    for (const tas of sortie) {
      for (const k of new Set(tas.map((x) => x[0]))) {
        const cases = tas.filter((x) => x[0] === k);
        const face = faces[k];
        const chemin = this.montant(k === 4 ? 0 : k);
        const origine = k === 4 ? this.HT : 0;
        const pasU = TAILLE / CASES;
        const pasV = face.lv / CASES;
        const gauche = Math.min(...cases.map((x) => x[1]));
        const droite = Math.max(...cases.map((x) => x[1])) + 1;
        const bas = Math.min(...cases.map((x) => x[2]));
        const haut = Math.max(...cases.map((x) => x[2])) + 1;
        const pmin = Math.max(0, (gauche - 1) * pasU);
        const pmax = Math.min(TAILLE, (droite + 1) * pasU);
        const hautA = origine + Math.max(0, (bas - 1) * pasV);
        const hautB = origine + Math.min(face.lv, (haut + 1) * pasV);
        const colonnes = Math.max(3, Math.round((pmax - pmin) / 0.16) + 1);

        const morceau = this.decouper(chemin, {
          mA: hautA,
          mB: hautB,
          pmin,
          pmax,
          nx: colonnes,
          rangee: () => suite(pmin, pmax, colonnes),
          tracer: (ctx) => {
            ctx.beginPath();
            for (const [, i, j] of cases) {
              ctx.rect((i - 1) * pasU, origine + (j - 1) * pasV, pasU * 3, pasV * 3);
            }
          },
        });

        if (cases.length > 5) {
          morceaux.push(morceau);
        } else {
          morceau.etat = 3;
          this.bandes.splice(this.bandes.indexOf(morceau), 1);
          morceau.g.removeFromParent();
          this.jeter(morceau);
        }
      }
    }

    return morceaux;
  }

  vider() {
    this.coque.visible = false;
    for (const face of this.faces) {
      face.grille.fill(0);
      face.aire = 0;
    }
  } // tout enlever (reprise de la partie)

  jeter(morceau) {
    morceau.g.children.forEach((options) => {
      for (const maille of [].concat(options.material)) {
        maille.alphaMap?.dispose();
        maille.dispose();
      }
    });

    morceau.s.g.dispose();
  }

  aire(filtre = () => true) {
    return this.faces.reduce((somme, face) => somme + (filtre(face.k) ? face.aire : 0), 0);
  }

  prochain(vues) {
    const face = this.faces
      .filter((x) => vues(x.k) && x.aire)
      .sort((faceA, faceB) => faceB.aire - faceA.aire)[0];
    if (!face) return null;
    let numero = face.grille.indexOf(1);
    let j = Math.floor(face.grille.lastIndexOf(1) / CASES / 2 + numero / CASES / 2);
    const liste = [];
    for (let i = 0; i < CASES; i++) {
      if (face.grille[j * CASES + i]) {
        liste.push(i);
      }
    }
    if (liste.length) {
      numero = j * CASES + liste[Math.min(liste.length - 1, 8)];
    }
    return {
      k: face.k,
      u: (((numero % CASES) + 0.5) / CASES) * this.S,
      v: ((Math.floor(numero / CASES) + 0.5) / CASES) * face.lv,
    };
  }
}
