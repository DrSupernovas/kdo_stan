// Une feuille souple (ruban ou papier) : des points reliés entre eux, qui tombent, se plient et se posent sur la boîte et la table.
import * as T from './lib/three.module.js';

export class Tissu {
  constructor(colonnes, lignes, place, pasU, pasV, pli, plat = null) {
    // du, dv : un pas régulier, ou la liste des positions, plat(i, j) : la place de chaque point sur la feuille à plat
    const total = colonnes * lignes;
    const liens = [];
    const idx = [];
    this.nx = colonnes;
    this.ny = lignes;
    this.n = total;
    this.p = new Float32Array(total * 3);
    this.fixe = new Uint8Array(total).fill(1);
    this.etire = 1;
    this.actif = false;
    this.calme = 0;
    const posU = (i) => (pasU.length ? pasU[i] : i * pasU);
    const posV = (j) => (pasV.length ? pasV[j] : j * pasV);

    const lie = (i, j, k, ligne, force, long) => {
      if (k >= 0 && k < colonnes && ligne < lignes) {
        const pointA = plat?.(i, j);
        const pointB = plat?.(k, ligne);
        const ecartX = plat ? pointB[0] - pointA[0] : posU(k) - posU(i);
        const ecartY = plat ? pointB[1] - pointA[1] : posV(ligne) - posV(j);

        liens.push([
          (j * colonnes + i) * 3,
          (ligne * colonnes + k) * 3,
          Math.hypot(ecartX, ecartY),
          force,
          long,
          ecartX,
          ecartY,
        ]);
      }
    };

    for (let j = 0; j < lignes; j++) {
      for (let i = 0; i < colonnes; i++) {
        this.p.set(place(i, j), (j * colonnes + i) * 3);
        lie(i, j, i + 1, j, 1, 0);
        lie(i, j, i, j + 1, 1, 1);
        lie(i, j, i + 1, j + 1, 0.6, 1);
        lie(i, j, i - 1, j + 1, 0.6, 1);
        lie(i, j, i + 2, j, pli, 0);
        lie(i, j, i, j + 2, pli, 1);
        if (i < colonnes - 1 && j < lignes - 1) {
          const point = j * colonnes + i;
          idx.push(point, point + 1, point + colonnes, point + 1, point + colonnes + 1, point + colonnes);
        }
      }
    }

    this.o = this.p.slice();
    this.repos = this.p.slice();
    this.c = liens;
    this.g = new T.BufferGeometry();
    this.g.setAttribute('position', new T.BufferAttribute(this.p.slice(), 3));
    this.g.setIndex(idx);
    this.g.computeVertexNormals();
  }

  uv(nom, calcul) {
    const u = new Float32Array(this.n * 2);
    for (let k = 0; k < this.n; k++) {
      u.set(calcul(k % this.nx, Math.floor(k / this.nx)), k * 2);
    }
    this.g.setAttribute(nom, new T.BufferAttribute(u, 2));
  }

  lancer(k, vitesseX, vitesseY, vitesseZ, duree) {
    this.fixe[k] = 0;
    const debut = k * 3;
    this.o[debut] = this.p[debut] - vitesseX * duree;
    this.o[debut + 1] = this.p[debut + 1] - vitesseY * duree;
    this.o[debut + 2] = this.p[debut + 2] - vitesseZ * duree;
  }

  froisser(lignes, force) {
    // des plis qui restent : la feuille garde la marque
    for (const lien of this.c) {
      if (lien[3] < 0.5) {
        const pointA = lien[0] / 3;
        const pointB = lien[1] / 3;
        const x = ((pointA % this.nx) + (pointB % this.nx)) / 2 / (this.nx - 1);
        const y = (Math.floor(pointA / this.nx) + Math.floor(pointB / this.nx)) / 2 / (this.ny - 1);
        let pli = 1;
        for (const [normaleX, normaleY, decalage] of lignes) {
          if (Math.abs(x * normaleX + y * normaleY - decalage) < 0.06) {
            pli = Math.min(pli, force);
          }
        }
        lien[2] *= pli;
      }
    }
  }

  poser(k, x, y, z) {
    const debut = k * 3;
    this.o.set([this.p[debut], this.p[debut + 1], this.p[debut + 2]], debut);
    this.p[debut] = x;
    this.p[debut + 1] = y;
    this.p[debut + 2] = z;
  }

  pas(duree, { gravite, air, boite, sol, relief }) {
    // boite : { e: demi-côté, y: hauteur, c et s : cosinus et sinus si elle est tournée }
    const { p: points, o: avant, fixe, c: liens, n: nombre } = this;
    const chute = gravite * duree * duree;
    const cosinus = boite?.c ?? 1;
    const sinus = boite?.s ?? 0;
    let agite = 0;

    for (let k = 0, n1 = 0; k < nombre; k++, n1 += 3) {
      if (!fixe[k]) {
        const vitesseX = (points[n1] - avant[n1]) * air;
        const vitesseY = (points[n1 + 1] - avant[n1 + 1]) * air;
        const vitesseZ = (points[n1 + 2] - avant[n1 + 2]) * air;
        avant[n1] = points[n1];
        avant[n1 + 1] = points[n1 + 1];
        avant[n1 + 2] = points[n1 + 2];
        points[n1] += vitesseX;
        points[n1 + 1] += vitesseY - chute;
        points[n1 + 2] += vitesseZ;
        agite = Math.max(agite, Math.abs(vitesseX) + Math.abs(vitesseY) + Math.abs(vitesseZ));
      }
    }

    for (let t = 0; t < 9; t++) {
      for (const [pointA, pointB, repos, force, long, liberteX, liberteY] of liens) {
        const fixeA = fixe[pointA / 3];
        const fixeB = fixe[pointB / 3];
        if (fixeA && fixeB) continue;
        const ecartX = points[pointB] - points[pointA];
        const ecartY = points[pointB + 1] - points[pointA + 1];
        const ecartZ = points[pointB + 2] - points[pointA + 2];
        const distance = Math.sqrt(ecartX * ecartX + ecartY * ecartY + ecartZ * ecartZ) || 1e-6;
        const longueur = long && this.etire !== 1 ? Math.hypot(liberteX, liberteY * this.etire) : repos;
        const correction = (((distance - longueur) / distance) * force) / (fixeA || fixeB ? 1 : 2);
        if (!fixeA) {
          points[pointA] += ecartX * correction;
          points[pointA + 1] += ecartY * correction;
          points[pointA + 2] += ecartZ * correction;
        }
        if (!fixeB) {
          points[pointB] -= ecartX * correction;
          points[pointB + 1] -= ecartY * correction;
          points[pointB + 2] -= ecartZ * correction;
        }
      }

      if (t % 3 === 2) {
        for (let k = 0, n1 = 0; k < nombre; k++, n1 += 3) {
          if (!fixe[k]) {
            if (boite) {
              const localX = sinus ? points[n1] * cosinus - points[n1 + 2] * sinus : points[n1];
              const localZ = sinus ? points[n1] * sinus + points[n1 + 2] * cosinus : points[n1 + 2];
              const bordX = boite.e - Math.abs(localX);
              const bordZ = boite.e - Math.abs(localZ);
              const bordY = boite.y - points[n1 + 1];

              if (bordX > 0 && bordZ > 0 && bordY > 0) {
                if (bordY < bordX && bordY < bordZ) {
                  points[n1 + 1] = boite.y;
                  avant[n1] += (points[n1] - avant[n1]) * 0.12;
                  avant[n1 + 2] += (points[n1 + 2] - avant[n1 + 2]) * 0.12;
                  avant[n1 + 1] = points[n1 + 1];
                } else if (sinus) {
                  const x = bordX < bordZ ? Math.sign(localX) * boite.e : localX;
                  const z = bordX < bordZ ? localZ : Math.sign(localZ) * boite.e;
                  points[n1] = avant[n1] = x * cosinus + z * sinus;
                  points[n1 + 2] = avant[n1 + 2] = z * cosinus - x * sinus;
                } else if (bordX < bordZ) {
                  points[n1] = Math.sign(points[n1]) * boite.e;
                  avant[n1] = points[n1];
                } else {
                  points[n1 + 2] = Math.sign(points[n1 + 2]) * boite.e;
                  avant[n1 + 2] = points[n1 + 2];
                }
              }
            }

            let bas = sol;

            if (relief) {
              const i = Math.floor(points[n1] / relief.pas + relief.n / 2);
              const j = Math.floor(points[n1 + 2] / relief.pas + relief.n / 2);
              if (i >= 0 && j >= 0 && i < relief.n && j < relief.n) {
                bas = Math.max(sol, Math.min(relief.h[j * relief.n + i], points[n1 + 1] + 0.014));
              }
            } // ce qui traîne déjà par terre

            if (points[n1 + 1] < bas) {
              points[n1 + 1] = bas;
              avant[n1 + 1] = bas;
              avant[n1] += (points[n1] - avant[n1]) * 0.35;
              avant[n1 + 2] += (points[n1 + 2] - avant[n1 + 2]) * 0.35;
            }
          }
        }
      }
    }

    this.calme = agite < 0.0009 ? this.calme + 1 : 0;
  }

  dessiner(fente) {
    const positions = this.g.attributes.position;
    positions.array.set(this.p);

    if (fente) {
      const colonnes = this.nx;
      const milieu = ((this.ny - 1) * colonnes + (colonnes >> 1)) * 3;
      const debut = milieu - colonnes * 3;
      for (let i = 0; i < 3; i++) {
        positions.array[milieu + i] += (this.p[debut + i] - this.p[milieu + i]) * 1.3;
      }
    }

    positions.needsUpdate = true;
    this.g.computeVertexNormals();
  }
}
