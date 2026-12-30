// les matières : papier cadeau, satin, bois
import * as T from './lib/three.module.js';
import { entre, toile } from './calculs.js';

//
function etoile(ctx, centreX, centreY, rayon, branches = 8) {
  for (let i = 0; i < branches; i++) {
    const angle = (i * Math.PI * 2) / branches;
    const portee = i % 2 ? rayon * 0.56 : rayon;
    const epaisseur = rayon * 0.085;
    ctx.beginPath();
    ctx.moveTo(centreX + Math.cos(angle) * portee, centreY + Math.sin(angle) * portee);
    ctx.lineTo(centreX + Math.cos(angle + 1.57) * epaisseur, centreY + Math.sin(angle + 1.57) * epaisseur);
    ctx.lineTo(centreX - Math.cos(angle + 1.57) * epaisseur, centreY - Math.sin(angle + 1.57) * epaisseur);
    ctx.fill();

    if (!(i % 2)) {
      for (const k of [0.52, 0.74]) {
        for (const signe of [-1, 1]) {
          ctx.beginPath();

          ctx.ellipse(
            centreX + Math.cos(angle) * rayon * k + Math.cos(angle + signe * 0.8) * rayon * 0.09,
            centreY + Math.sin(angle) * rayon * k + Math.sin(angle + signe * 0.8) * rayon * 0.09,
            rayon * 0.095,
            rayon * 0.026,
            angle + signe * 0.8,
            0,
            7,
          );

          ctx.fill();
        }
      }
    }
  }
}

function motif(ctx, taille) {
  const pas = taille / 2;

  for (let i = -1; i < 3; i++) {
    for (let j = -1; j < 5; j++) {
      const centreX = i * pas + (j % 2 ? pas / 2 : 0) + pas / 4;
      const centreY = (j * pas) / 2 + pas / 4;
      etoile(ctx, centreX, centreY, pas * 0.23);

      for (const [decalageX, decalageY, rayon] of [
        [0.25, 0, 0.016],
        [0.25, 0.1, 0.009],
        [0.25, -0.1, 0.009],
        [0.17, 0.16, 0.007],
        [0.33, -0.16, 0.007],
      ]) {
        ctx.beginPath();
        ctx.arc(centreX + decalageX * pas, centreY + decalageY * pas, rayon * pas, 0, 7);
        ctx.fill();
      }
    }
  }
}

function etoile5(ctx, centreX, centreY, rayon) {
  ctx.beginPath();

  for (let i = 0; i < 5; i++) {
    const pointe = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ctx.lineTo(centreX + Math.cos(pointe) * rayon, centreY + Math.sin(pointe) * rayon);
    const creux = pointe + Math.PI / 5;
    ctx.lineTo(centreX + Math.cos(creux) * rayon * 0.42, centreY + Math.sin(creux) * rayon * 0.42);
  }

  ctx.closePath();
  ctx.fill();
}

function confetti(ctx, taille, couleurs) {
  // étoiles et points
  const pas = taille / 4;
  const cols = couleurs || ['#ffd34d'];

  for (let i = -1; i < 6; i++) {
    for (let j = -1; j < 6; j++) {
      const centreX = i * pas + (j % 2 ? pas / 2 : 0) + entre(-pas * 0.06, pas * 0.06);
      const centreY = j * pas + entre(-pas * 0.06, pas * 0.06);
      const k = (i * 5 + j * 3 + 99) % 2;
      ctx.fillStyle = cols[(((i * 3 + j * 7) % cols.length) + cols.length) % cols.length];

      if (k === 0) {
        etoile5(ctx, centreX, centreY, pas * 0.2);
      } else {
        ctx.beginPath();
        ctx.arc(centreX, centreY, pas * 0.06, 0, 7);
        ctx.fill();
      }
    }
  }
}

export const confettiCol = (x, taille) =>
  confetti(x, taille, ['#ffd34d', '#ffffff', '#4dd6c4', '#5ec8ff', '#ff5fa2', '#ffffff']);

export function matierePapier(
  maxAniso,
  fondCouleur = '#8c0e24',
  dore = '#ffdf96',
  fondReglage = 'rgb(0,112,0)',
  dessin = motif,
  reglageDessin = 'rgb(0,78,170)',
  taille = 1024,
) {
  const tex = (support, srgb) => {
    const texture = new T.CanvasTexture(support);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = maxAniso;
    if (srgb) {
      texture.colorSpace = T.SRGBColorSpace;
    }
    return texture;
  };

  const couleur = tex(
    toile(taille, taille, (ctx) => {
      ctx.fillStyle = fondCouleur;
      ctx.fillRect(0, 0, taille, taille);
      ctx.fillStyle = dore;
      dessin(ctx, taille);
    }),
    true,
  );

  const reglage = tex(
    toile(taille, taille, (ctx) => {
      ctx.fillStyle = fondReglage;
      ctx.fillRect(0, 0, taille, taille);
      ctx.fillStyle = reglageDessin;
      dessin(ctx, taille);
    }),
  );

  const relief = tex(
    toile(256, 256, (ctx) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 900; i++) {
        const gris = 128 + entre(-9, 9);
        ctx.fillStyle = `rgba(${gris},${gris},${gris},.5)`;
        ctx.beginPath();
        ctx.arc(entre(0, 256), entre(0, 256), entre(4, 26), 0, 7);
        ctx.fill();
      }
    }),
  );

  return new T.MeshPhysicalMaterial({
    map: couleur,
    metalnessMap: reglage,
    roughnessMap: reglage,
    metalness: 1,
    roughness: 1,
    bumpMap: relief,
    bumpScale: 0.6,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });
}

export function matiereSatin(couleur) {
  const fils = new T.CanvasTexture(
    toile(64, 64, (ctx) => {
      for (let i = 0; i < 64; i++) {
        const gris = 118 + (i % 4) * 7;
        ctx.fillStyle = `rgb(${gris},${gris},${gris})`;
        ctx.fillRect(0, i, 64, 1);
      }
    }),
  );

  fils.wrapS = fils.wrapT = T.RepeatWrapping;
  fils.repeat.set(5, 14);

  return new T.MeshPhysicalMaterial({
    color: couleur,
    roughness: 0.34,
    metalness: 0.18,
    sheen: 1,
    sheenColor: new T.Color('#fff1cf'),
    sheenRoughness: 0.35,
    bumpMap: fils,
    bumpScale: 0.12,
    side: T.DoubleSide,
  });
}

export function matiereBois(maxAniso) {
  const TAILLE = 1024;

  const support = toile(TAILLE, TAILLE, (ctx) => {
    for (let planche = 0; planche < 5; planche++) {
      const haut = (planche * TAILLE) / 5;
      const hauteur = TAILLE / 5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, haut, TAILLE, hauteur);
      ctx.clip();
      ctx.fillStyle = `hsl(${entre(19, 26)} ${entre(38, 48)}% ${entre(13, 18)}%)`;
      ctx.fillRect(0, haut, TAILLE, hauteur);

      for (let i = 0; i < 90; i++) {
        let y = haut + entre(0, hauteur);
        ctx.strokeStyle = `hsla(${entre(16, 30)} 45% ${entre(6, 30)}% / ${entre(0.08, 0.3)})`;
        ctx.lineWidth = entre(0.6, 3.4);
        ctx.beginPath();
        const frequence = entre(1, 3);
        const phase = entre(1, 9);
        const decalage = entre(0, 6);
        for (let u = 0; u <= TAILLE; u += 32) {
          ctx.lineTo(u, y + Math.sin((u / TAILLE) * Math.PI * 2 * Math.round(frequence) + decalage) * phase);
        }
        ctx.stroke();
      }

      ctx.fillStyle = '#080403';
      ctx.fillRect(0, haut, TAILLE, 4);
      ctx.restore();
    }
  });

  const texture = new T.CanvasTexture(support);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(1.8, 1.8);
  texture.anisotropy = maxAniso;
  texture.colorSpace = T.SRGBColorSpace;
  const relief = texture.clone();
  relief.colorSpace = T.NoColorSpace;

  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: relief,
    bumpScale: 1.2,
    roughness: 0.42,
    metalness: 0,
  });
}
