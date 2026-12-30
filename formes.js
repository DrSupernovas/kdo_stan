// les formes : boîte arrondie, ruban, papier froissé
import * as T from './lib/three.module.js';
import { V, entre, toile } from './calculs.js';

//
export function boiteArrondie(largeur, hauteur, profondeur, rayon, tuile, ouverte = false) {
  // pour que le motif continue d'une face à l'autre
  const COINS = 5;

  const geometrie = new T.BoxGeometry(
    largeur,
    hauteur,
    profondeur,
    COINS * 2 + 1,
    COINS * 2 + 1,
    COINS * 2 + 1,
  );

  const pos = geometrie.attributes.position;
  const nor = geometrie.attributes.normal;
  const uvs = geometrie.attributes.uv;
  const v = V();
  const centre = V();

  const pas = (x, mesure) => {
    const k = Math.round((x / mesure + 0.5) * (COINS * 2 + 1));
    const position =
      k <= COINS
        ? -mesure / 2 + rayon * (1 - Math.cos(((k / COINS) * Math.PI) / 2)) * 1
        : mesure / 2 - rayon * (1 - Math.cos((((COINS * 2 + 1 - k) / COINS) * Math.PI) / 2));
    return position;
  };

  for (let i = 0; i < pos.count; i++) {
    const sommet = V().fromBufferAttribute(nor, i);
    v.set(pas(pos.getX(i), largeur), pas(pos.getY(i), hauteur), pas(pos.getZ(i), profondeur));
    centre.set(
      T.MathUtils.clamp(v.x, -largeur / 2 + rayon, largeur / 2 - rayon),
      T.MathUtils.clamp(v.y, -hauteur / 2 + rayon, hauteur / 2 - rayon),
      T.MathUtils.clamp(v.z, -profondeur / 2 + rayon, profondeur / 2 - rayon),
    );
    const direction = v.clone().sub(centre);
    if (direction.lengthSq() > 1e-9) {
      direction.normalize();
      v.copy(centre).addScaledVector(direction, rayon);
      nor.setXYZ(i, direction.x, direction.y, direction.z);
    }
    pos.setXYZ(i, v.x, v.y, v.z);

    if (Math.abs(sommet.x) > 0.5) {
      uvs.setXY(i, (v.z / tuile) * -sommet.x, v.y / tuile);
    } else if (Math.abs(sommet.y) > 0.5) {
      uvs.setXY(i, v.x / tuile, -v.z / tuile);
    } else {
      uvs.setXY(i, (v.x / tuile) * sommet.z, v.y / tuile);
    }
  }

  if (ouverte) {
    const idx = [...geometrie.index.array];
    const parFace = (COINS * 2 + 1) ** 2 * 6;
    geometrie.setIndex(idx.slice(0, parFace * 2).concat(idx.slice(parFace * 3)));
  } // sans le dessus
  return geometrie;
}

export function bande(
  chemin,
  axe,
  largeur,
  { n: longueurs = 90, m: largeurs = 10, plis = 0, fente = 0, g0: geometrieAvant = null } = {},
) {
  const pos = [];
  const coordonnees = [];
  const idx = [];

  for (let i = 0; i <= longueurs; i++) {
    const t = i / longueurs;
    const point = chemin(t);
    const apres = chemin(Math.min(1, t + 0.004));
    const avant = chemin(Math.max(0, t - 0.004));
    const cote = axe(t).normalize();
    const normale = apres.clone().sub(avant).cross(cote).normalize();
    const large = largeur(t);
    const pince = (1 - Math.sin(Math.PI * Math.min(1, t))) ** 2;
    const dir = apres.clone().sub(avant).normalize();

    for (let j = 0; j <= largeurs; j++) {
      const travers = (j / largeurs) * 2 - 1;

      const k = point
        .clone()
        .addScaledVector(cote, (travers * large) / 2)
        .addScaledVector(
          normale,
          plis * pince * Math.cos(travers * Math.PI * 2.5) + 0.012 * (1 - travers * travers),
        );

      if (fente && t > 0.9) {
        k.addScaledVector(dir, -fente * (t - 0.9) * 10 * (1 - Math.abs(travers)));
      }
      pos.push(k.x, k.y, k.z);
      coordonnees.push(t * 3, j / largeurs);

      if (i < longueurs && j < largeurs) {
        const sommet = i * (largeurs + 1) + j;

        idx.push(
          sommet,
          sommet + largeurs + 1,
          sommet + 1,
          sommet + 1,
          sommet + largeurs + 1,
          sommet + largeurs + 2,
        );
      }
    }
  }

  if (geometrieAvant) {
    geometrieAvant.attributes.position.array.set(pos);
    geometrieAvant.attributes.position.needsUpdate = true;
    geometrieAvant.computeVertexNormals();
    return geometrieAvant;
  }

  const geometrie = new T.BufferGeometry();
  geometrie.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometrie.setAttribute('uv', new T.Float32BufferAttribute(coordonnees, 2));
  geometrie.setIndex(idx);
  geometrie.computeVertexNormals();
  return geometrie;
}

export function froissures() {
  // papier froissé
  const TAILLE = 160;

  const centres = Array.from(
    {
      length: 120,
    },
    () => [entre(0, TAILLE), entre(0, TAILLE), entre(-1, 1), entre(-1, 1)],
  );

  const texture = new T.CanvasTexture(
    toile(TAILLE, TAILLE, (x) => {
      const pixels = x.createImageData(TAILLE, TAILLE);
      const donnees = pixels.data;

      for (let j = 0; j < TAILLE; j++) {
        for (let i = 0; i < TAILLE; i++) {
          let proche = 1e9;
          let second = 1e9;
          let centre = centres[0];
          let voisin = centre;

          for (const point of centres) {
            let ecartX = Math.abs(i - point[0]);
            let ecartY = Math.abs(j - point[1]);
            if (ecartX > TAILLE / 2) {
              ecartX = TAILLE - ecartX;
            }
            if (ecartY > TAILLE / 2) {
              ecartY = TAILLE - ecartY;
            }
            const carre = ecartX * ecartX + ecartY * ecartY;

            if (carre < proche) {
              second = proche;
              voisin = centre;
              proche = carre;
              centre = point;
            } else if (carre < second) {
              second = carre;
              voisin = point;
            }
          }

          const ombrage = 0.5 * Math.max(0, 1 - (Math.sqrt(second) - Math.sqrt(proche)) / 5);
          const k = (j * TAILLE + i) * 4;
          donnees[k] = 128 + (centre[2] * (1 - ombrage) + voisin[2] * ombrage) * 62;
          donnees[k + 1] = 128 + (centre[3] * (1 - ombrage) + voisin[3] * ombrage) * 62;
          donnees[k + 2] = 235;
          donnees[k + 3] = 255;
        }
      }

      x.putImageData(pixels, 0, 0);
    }),
  );

  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.channel = 1;
  return texture;
}

export function boutPlie(papier, TAILLE, HAUT, maxAniso, longueur = 1024) {
  // un côté avec ses rabats pliés et le scotch
  const faire = (image, ombre, srgb) => {
    const papierPeint = new T.CanvasTexture(
      toile(longueur, longueur, (ctx) => {
        const motifPapier = ctx.createPattern(image, 'repeat');
        const echelleX = 1.35 / TAILLE;
        const echelleY = 1.35 / HAUT;

        const remplir = (points, decalageX, decalageY, angle) => {
          ctx.save();
          ctx.beginPath();
          points.forEach(([u, v], i) =>
            i ? ctx.lineTo(u * longueur, v * longueur) : ctx.moveTo(u * longueur, v * longueur),
          );
          ctx.closePath();

          if (ombre) {
            ctx.save();
            ctx.shadowColor = 'rgba(20,0,4,.75)';
            ctx.shadowBlur = 26;
            ctx.shadowOffsetY = angle ? -7 : 7;
            ctx.fillStyle = '#5c0716';
            ctx.fill();
            ctx.restore();
          }

          ctx.clip();
          ctx.setTransform(echelleX, 0, 0, angle ? -echelleY : echelleY, decalageX, decalageY);
          ctx.fillStyle = motifPapier;
          ctx.fillRect(-3 * longueur, -3 * longueur, 8 * longueur, 8 * longueur);
          ctx.restore();

          if (ombre) {
            ctx.strokeStyle = 'rgba(255,190,190,.28)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            points.forEach(([u, v], i) =>
              i ? ctx.lineTo(u * longueur, v * longueur) : ctx.moveTo(u * longueur, v * longueur),
            );
            ctx.closePath();
            ctx.stroke();
          }
        };

        remplir(
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          130,
          60,
          false,
        );

        remplir(
          [
            [0, 0],
            [1, 0],
            [0.64, 0.57],
            [0.36, 0.57],
          ],
          0,
          0,
          false,
        );

        remplir(
          [
            [0, 1],
            [1, 1],
            [0.66, 0.47],
            [0.34, 0.47],
          ],
          210,
          40,
          true,
        );

        if (ombre) {
          ctx.fillStyle = 'rgba(255,246,232,.17)';
          ctx.fillRect(longueur * 0.44, longueur * 0.42, longueur * 0.12, longueur * 0.1);
          ctx.strokeStyle = 'rgba(255,255,255,.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(longueur * 0.44, longueur * 0.42, longueur * 0.12, longueur * 0.1);
        } else {
          ctx.fillStyle = 'rgb(0,60,0)';
          ctx.fillRect(longueur * 0.44, longueur * 0.42, longueur * 0.12, longueur * 0.1);
        }
      }),
    );

    papierPeint.wrapS = papierPeint.wrapT = T.RepeatWrapping;
    papierPeint.anisotropy = maxAniso;
    if (srgb) {
      papierPeint.colorSpace = T.SRGBColorSpace;
    }
    return papierPeint;
  };

  const matierePliee = papier.clone();
  const resultat = faire(papier.metalnessMap.image, false);
  matierePliee.map = faire(papier.map.image, true, true);
  matierePliee.metalnessMap = matierePliee.roughnessMap = resultat;
  return matierePliee;
}
