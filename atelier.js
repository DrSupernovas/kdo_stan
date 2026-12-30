// matières et petites formes communes à toutes les énigmes
import * as T from './lib/three.module.js';

let STUDIO = null;
export function reglerStudio(t) {
  STUDIO = t;
} // reflets des métaux

export function creerAtelier(aniso) {
  const image = (largeur, hauteur, dessiner) => {
    const toile = document.createElement('canvas');
    toile.width = largeur;
    toile.height = hauteur;
    dessiner(toile.getContext('2d'), largeur, hauteur);
    const texture = new T.CanvasTexture(toile);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = aniso;
    return texture;
  };

  const poser = (objet) => {
    objet.castShadow = objet.receiveShadow = true;
    return objet;
  };
  const muet = (objet) => {
    objet.raycast = () => {};
    return objet;
  };
  const teinter = (hex, k) =>
    '#' + new T.Color(hex).lerp(new T.Color(k > 0 ? '#ffffff' : '#000000'), Math.abs(k)).getHexString();

  const veines = (bords, milieu, trait, nombre = 150) => {
    const t = image(1024, 1024, (ctx, largeur, hauteur) => {
      const degrade = ctx.createLinearGradient(0, 0, 0, hauteur);
      degrade.addColorStop(0, bords);
      degrade.addColorStop(0.5, milieu);
      degrade.addColorStop(1, bords);
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, largeur, hauteur);

      for (let i = 0; i < nombre; i++) {
        const y = Math.random() * hauteur;
        const phase = Math.random() * 6;
        const vagues = 1 + Math.floor(Math.random() * 3);
        const amplitude = 4 + Math.random() * 16;
        ctx.strokeStyle = trait;
        ctx.globalAlpha = 0.05 + Math.random() * 0.22;
        ctx.lineWidth = 0.8 + Math.random() * 4.5;
        ctx.beginPath();
        for (let u = 0; u <= largeur; u += 32) {
          ctx.lineTo(u, y + Math.sin((u / largeur) * Math.PI * 2 * vagues + phase) * amplitude);
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    });

    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  const NOYER = veines('#6b3516', '#8a4a20', '#2c1206');
  const ERABLE = veines('#e9c890', '#f3d9a8', '#a8743a', 90);
  const SOMBRE = veines('#3a1d0e', '#4a2712', '#1a0a03', 110);
  NOYER.repeat.set(0.75, 0.75);
  SOMBRE.repeat.set(0.7, 0.7);
  ERABLE.repeat.set(0.8, 0.8);

  const noyer = new T.MeshPhysicalMaterial({
    map: NOYER,
    roughness: 0.42,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
  });

  const erable = new T.MeshPhysicalMaterial({
    map: ERABLE,
    roughness: 0.5,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
    color: '#e8dcc8',
  });

  const sombre = new T.MeshStandardMaterial({
    map: SOMBRE,
    roughness: 0.7,
  });

  const laiton = new T.MeshPhysicalMaterial({
    color: '#e0a63c',
    metalness: 1,
    roughness: 0.27,
    envMap: STUDIO,
  });

  const acier = new T.MeshPhysicalMaterial({
    color: '#dfe3e8',
    metalness: 1,
    roughness: 0.16,
    envMap: STUDIO,
  });

  const laque = (color, options) =>
    new T.MeshPhysicalMaterial({
      color,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      ...options,
    });

  const rond = (largeur, hauteur, rayon) => {
    const forme = new T.Shape();
    const coinX = largeur / 2 - rayon;
    const coinY = hauteur / 2 - rayon;
    const quart = Math.PI / 2;
    forme.absarc(coinX, -coinY, rayon, -quart, 0);
    forme.absarc(coinX, coinY, rayon, 0, quart);
    forme.absarc(-coinX, coinY, rayon, quart, 2 * quart);
    forme.absarc(-coinX, -coinY, rayon, 2 * quart, 3 * quart);
    return forme;
  }; // pas de point en double sinon les coins buguent

  const pave = (largeur, hauteur, epaisseur, rayon = 0.03, biseau = 0.012) =>
    new T.ExtrudeGeometry(rond(largeur - 2 * biseau, hauteur - 2 * biseau, Math.max(0.005, rayon - biseau)), {
      depth: Math.max(0.001, epaisseur - 2 * biseau),
      bevelEnabled: true,
      bevelSize: biseau,
      bevelThickness: biseau,
      bevelSegments: 4,
      curveSegments: 8,
    }).translate(0, 0, biseau);

  function plaquer(geometrie, largeur, hauteur) {
    const positions = geometrie.attributes.position;
    const uvs = geometrie.attributes.uv;
    for (let i = 0; i < positions.count; i++) {
      uvs.setXY(i, positions.getX(i) / largeur + 0.5, positions.getY(i) / hauteur + 0.5);
    }
    return geometrie;
  } // cale l'image sur toute la face avant

  const LUEUR = image(128, 128, (ctx) => {
    const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    degrade.addColorStop(0, 'rgba(255,255,255,1)');
    degrade.addColorStop(0.25, 'rgba(255,255,255,.5)');
    degrade.addColorStop(0.6, 'rgba(255,255,255,.12)');
    degrade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, 128, 128);
  });

  const lueur = (couleur, t) =>
    muet(
      new T.Mesh(
        new T.PlaneGeometry(t, t),
        new T.MeshBasicMaterial({
          map: LUEUR,
          color: couleur,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: T.AdditiveBlending,
          toneMapped: false,
        }),
      ),
    );

  // cadre en bois avec les bords en laiton
  function cadre(
    groupe,
    { l: largeur = 1.24, h: hauteur = 1.12, arriere = -0.05, avant = 0.05, trou = null },
  ) {
    const bord = 0.085;
    const dedansX = largeur / 2 - 0.012;
    const dedansY = hauteur / 2 - 0.012;
    const dehorsX = largeur / 2 + bord;
    const dehorsY = hauteur / 2 + bord;
    const plein = rond(2 * dehorsX, 2 * dehorsY, 0.07);
    let forme = plein;

    if (trou) {
      const [bas, haut] = trou;
      const arrondi = 0.07;
      forme = new T.Shape();
      forme.moveTo(dehorsX, haut);
      forme.lineTo(dehorsX, haut + 0.02);
      forme.absarc(dehorsX - arrondi, dehorsY - arrondi, arrondi, 0, Math.PI / 2);
      forme.absarc(-dehorsX + arrondi, dehorsY - arrondi, arrondi, Math.PI / 2, Math.PI);
      forme.absarc(-dehorsX + arrondi, -dehorsY + arrondi, arrondi, Math.PI, Math.PI * 1.5);
      forme.absarc(dehorsX - arrondi, -dehorsY + arrondi, arrondi, -Math.PI / 2, 0);
      forme.lineTo(dehorsX, bas);
      forme.lineTo(dedansX, bas);
      forme.lineTo(dedansX, -dedansY);
      forme.lineTo(-dedansX, -dedansY);
      forme.lineTo(-dedansX, dedansY);
      forme.lineTo(dedansX, dedansY);
      forme.lineTo(dedansX, haut);
    } else {
      const decoupe = new T.Path();
      decoupe.moveTo(-dedansX, -dedansY);
      decoupe.lineTo(-dedansX, dedansY);
      decoupe.lineTo(dedansX, dedansY);
      decoupe.lineTo(dedansX, -dedansY);
      decoupe.closePath();
      plein.holes.push(decoupe);
    }

    const bois = poser(
      new T.Mesh(
        new T.ExtrudeGeometry(forme, {
          depth: avant - arriere - 0.032,
          bevelEnabled: true,
          bevelSize: 0.014,
          bevelThickness: 0.016,
          bevelSegments: 4,
          curveSegments: 10,
        }),
        noyer,
      ),
    );

    bois.position.z = arriere + 0.016;
    groupe.add(bois);

    for (const cote of arriere > -0.06 && avant < 0.06 ? [1, -1] : [1]) {
      const z = cote > 0 ? avant : arriere;

      for (const x of [-1, 1]) {
        for (const y of [-1, 1]) {
          const coin = poser(new T.Mesh(new T.SphereGeometry(0.03, 20, 12), laiton));
          coin.scale.z = 0.55;
          coin.position.set(x * (dehorsX - 0.045), y * (dehorsY - 0.045), z);
          groupe.add(coin);
        }
      }
    }

    const filet = (longueur, k, x, y) => {
      const barre = new T.Mesh(new T.BoxGeometry(longueur, k, 0.012), laiton);
      barre.position.set(x, y, avant);
      groupe.add(barre);
    };
    const i = 0.024;
    filet(2 * dedansX + 2 * i, 0.01, 0, dedansY + i);
    filet(2 * dedansX + 2 * i, 0.01, 0, -dedansY - i);
    filet(0.01, 2 * dedansY + 2 * i, -dedansX - i, 0);
    if (!trou) {
      filet(0.01, 2 * dedansY + 2 * i, dedansX + i, 0);
    }
    const fond = poser(new T.Mesh(new T.BoxGeometry(largeur, hauteur, 0.04), sombre));
    fond.position.z = 0;
    groupe.add(fond);
  }

  return {
    image,
    poser,
    muet,
    teinter,
    noyer,
    erable,
    sombre,
    laiton,
    acier,
    STUDIO,
    laque,
    rond,
    pave,
    plaquer,
    lueur,
    cadre,
  };
}

// dessins du cadenas et du puzzle (les mêmes, il faut les compter)
const TOUR = Math.PI * 2;
const clair = (couleur, k) =>
  '#' + new T.Color(couleur).lerp(new T.Color(k > 0 ? '#ffffff' : '#200800'), Math.abs(k)).getHexString();

export const dessins = {
  bougie(ctx, cx, cy, echelle, couleur = '#ff5fa2') {
    const degrade = ctx.createLinearGradient(cx - 15 * echelle, 0, cx + 15 * echelle, 0);
    degrade.addColorStop(0, clair(couleur, -0.22));
    degrade.addColorStop(0.35, clair(couleur, 0.4));
    degrade.addColorStop(1, clair(couleur, -0.18));
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.roundRect(cx - 15 * echelle, cy - 40 * echelle, 30 * echelle, 116 * echelle, 7 * echelle);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 8 * echelle;

    for (let i = -1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 22 * echelle, cy + (i * 30 - 20) * echelle);
      ctx.lineTo(cx + 22 * echelle, cy + (i * 30 - 44) * echelle);
      ctx.stroke();
    }

    ctx.restore();
    const reflet = ctx.createRadialGradient(cx, cy - 74 * echelle, 0, cx, cy - 74 * echelle, 62 * echelle);
    reflet.addColorStop(0, 'rgba(255,214,90,.75)');
    reflet.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = reflet;
    ctx.fillRect(cx - 62 * echelle, cy - 136 * echelle, 124 * echelle, 124 * echelle);

    const flamme = (teinte, demiLargeur, k, y) => {
      ctx.fillStyle = teinte;
      ctx.beginPath();
      ctx.moveTo(cx, cy + (y - k) * echelle);

      ctx.bezierCurveTo(
        cx + demiLargeur * echelle,
        cy + (y - k * 0.3) * echelle,
        cx + demiLargeur * echelle,
        cy + (y + k * 0.55) * echelle,
        cx,
        cy + (y + k * 0.6) * echelle,
      );

      ctx.bezierCurveTo(
        cx - demiLargeur * echelle,
        cy + (y + k * 0.55) * echelle,
        cx - demiLargeur * echelle,
        cy + (y - k * 0.3) * echelle,
        cx,
        cy + (y - k) * echelle,
      );

      ctx.fill();
    };

    flamme('#ff7a1a', 26, 42, -70);
    flamme('#ffd23f', 17, 28, -64);
    flamme('#fffbe0', 9, 15, -58);
  },
  soleil(ctx, cx, cy, echelle) {
    ctx.fillStyle = '#ff9d1f';

    for (let i = 0; i < 12; i++) {
      const angle = (i * TOUR) / 12;
      const pointe = i % 2 ? 58 : 66;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle - 0.17) * 38 * echelle, cy + Math.sin(angle - 0.17) * 38 * echelle);
      ctx.lineTo(cx + Math.cos(angle) * pointe * echelle, cy + Math.sin(angle) * pointe * echelle);
      ctx.lineTo(cx + Math.cos(angle + 0.17) * 38 * echelle, cy + Math.sin(angle + 0.17) * 38 * echelle);
      ctx.fill();
    }

    const degrade = ctx.createRadialGradient(cx - 12 * echelle, cy - 14 * echelle, 2, cx, cy, 42 * echelle);
    degrade.addColorStop(0, '#fff3a0');
    degrade.addColorStop(0.7, '#ffc928');
    degrade.addColorStop(1, '#ff9d1f');
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.arc(cx, cy, 40 * echelle, 0, 7);
    ctx.fill();
  },
  coeur(ctx, cx, cy, echelle) {
    const tracer = () => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 42 * echelle);

      ctx.bezierCurveTo(
        cx - 78 * echelle,
        cy - 8 * echelle,
        cx - 38 * echelle,
        cy - 58 * echelle,
        cx,
        cy - 18 * echelle,
      );

      ctx.bezierCurveTo(
        cx + 38 * echelle,
        cy - 58 * echelle,
        cx + 78 * echelle,
        cy - 8 * echelle,
        cx,
        cy + 42 * echelle,
      );
    };

    const degrade = ctx.createRadialGradient(cx - 16 * echelle, cy - 20 * echelle, 3, cx, cy, 58 * echelle);
    degrade.addColorStop(0, '#ff8fb0');
    degrade.addColorStop(0.45, '#f0245a');
    degrade.addColorStop(1, '#a80d38');
    tracer();
    ctx.fillStyle = degrade;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.ellipse(cx - 22 * echelle, cy - 20 * echelle, 9 * echelle, 5 * echelle, -0.7, 0, 7);
    ctx.fill();
  },
  ballon(ctx, cx, cy, echelle, couleur = '#25a9b8') {
    ctx.strokeStyle = '#8a5a2a';
    ctx.lineWidth = 4 * echelle;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 100 * echelle);

    ctx.bezierCurveTo(
      cx + 34 * echelle,
      cy + 125 * echelle,
      cx - 24 * echelle,
      cy + 145 * echelle,
      cx + 6 * echelle,
      cy + 172 * echelle,
    );

    ctx.stroke();
    const degrade = ctx.createRadialGradient(cx - 26 * echelle, cy - 34 * echelle, 4, cx, cy, 100 * echelle);
    degrade.addColorStop(0, clair(couleur, 0.75));
    degrade.addColorStop(0.4, couleur);
    degrade.addColorStop(1, clair(couleur, -0.45));
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 94 * echelle);

    ctx.bezierCurveTo(
      cx - 100 * echelle,
      cy + 30 * echelle,
      cx - 84 * echelle,
      cy - 92 * echelle,
      cx,
      cy - 92 * echelle,
    );

    ctx.bezierCurveTo(
      cx + 84 * echelle,
      cy - 92 * echelle,
      cx + 100 * echelle,
      cy + 30 * echelle,
      cx,
      cy + 94 * echelle,
    );

    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 88 * echelle);
    ctx.lineTo(cx - 13 * echelle, cy + 108 * echelle);
    ctx.lineTo(cx + 13 * echelle, cy + 108 * echelle);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(cx - 30 * echelle, cy - 40 * echelle, 11 * echelle, 23 * echelle, 0.5, 0, 7);
    ctx.fill();
  },
};

// le gâteau du puzzle
export function peindreGateau(ctx) {
  const TAILLE = 768;
  const hasard = (graine) => {
    const v = Math.sin(graine * 91.7) * 4375.3;
    return v - Math.floor(v);
  };
  let degrade = ctx.createRadialGradient(384, 330, 40, 384, 330, 600);
  degrade.addColorStop(0, '#fffbe9');
  degrade.addColorStop(0.55, '#ffe9b8');
  degrade.addColorStop(1, '#ffc871');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, TAILLE, TAILLE);
  ctx.fillStyle = 'rgba(255,255,255,.35)';

  for (let i = 0; i < 16; i++) {
    const angle = (i * TOUR) / 16;
    ctx.beginPath();
    ctx.moveTo(384, 330);
    ctx.lineTo(384 + Math.cos(angle) * 900, 330 + Math.sin(angle) * 900);
    ctx.lineTo(384 + Math.cos(angle + 0.18) * 900, 330 + Math.sin(angle + 0.18) * 900);
    ctx.fill();
  }

  for (let i = 0; i < 46; i++) {
    const px = hasard(i) * TAILLE;
    const py = 300 + hasard(i + 60) * 330;
    if (px > 130 && px < 640) continue;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(hasard(i + 9) * 6);
    ctx.fillStyle = ['#ff5fa2', '#2fae9b', '#ffb01f', '#e5342e'][i % 4];
    ctx.fillRect(-9, -3.5, 18, 7);
    ctx.restore();
  }

  ctx.fillStyle = '#e9b872';
  ctx.fillRect(0, 690, TAILLE, 78);
  ctx.fillStyle = 'rgba(120,60,10,.22)';
  ctx.beginPath();
  ctx.ellipse(384, 716, 300, 26, 0, 0, 7);
  ctx.fill();
  degrade = ctx.createLinearGradient(0, 650, 0, 712);
  degrade.addColorStop(0, '#ffffff');
  degrade.addColorStop(1, '#d9cdbb');
  ctx.fillStyle = degrade;
  ctx.beginPath();
  ctx.ellipse(384, 678, 330, 30, 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = '#e0a42c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(384, 678, 318, 25, 0, 0, 7);
  ctx.stroke();

  const etage = (largeur, y, hauteur, couleur) => {
    const gauche = 384 - largeur / 2;
    degrade = ctx.createLinearGradient(gauche, 0, gauche + largeur, 0);
    degrade.addColorStop(0, clair(couleur, -0.34));
    degrade.addColorStop(0.3, clair(couleur, 0.16));
    degrade.addColorStop(0.65, couleur);
    degrade.addColorStop(1, clair(couleur, -0.42));
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.moveTo(gauche, y);
    ctx.lineTo(gauche, y + hauteur - 16);
    ctx.quadraticCurveTo(384, y + hauteur + 24, gauche + largeur, y + hauteur - 16);
    ctx.lineTo(gauche + largeur, y);
    ctx.fill();
  };

  const creme = (largeur, y, vagues) => {
    const gauche = 384 - largeur / 2 - 8;
    const pas = (largeur + 16) / vagues;
    ctx.save();
    ctx.shadowColor = 'rgba(80,20,0,.35)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 7;
    degrade = ctx.createLinearGradient(gauche, 0, gauche + largeur, 0);
    degrade.addColorStop(0, '#e8d6bb');
    degrade.addColorStop(0.3, '#ffffff');
    degrade.addColorStop(1, '#ecd9bd');
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.moveTo(gauche, y);
    ctx.quadraticCurveTo(384, y - 44, gauche + largeur + 16, y);

    for (let i = vagues; i > 0; i--) {
      const goutte = 38 + 34 * hasard(i + vagues * 7);

      ctx.bezierCurveTo(
        gauche + i * pas,
        y + goutte * 1.3,
        gauche + (i - 1) * pas,
        y + goutte * 1.3,
        gauche + (i - 1) * pas,
        y + 6,
      );
    }

    ctx.fill();
    ctx.restore();
  };

  etage(530, 500, 178, '#e23a33');
  creme(530, 500, 8);

  [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
    const px = 164 + i * 73;
    const py = 640 + 17 * Math.sin(((i + 0.5) / 7) * Math.PI);
    degrade = ctx.createRadialGradient(px - 6, py - 6, 1, px, py, 17);
    const couleur = ['#ffd23f', '#2fae9b', '#ff8fc0'][i % 3];
    degrade.addColorStop(0, clair(couleur, 0.7));
    degrade.addColorStop(0.6, couleur);
    degrade.addColorStop(1, clair(couleur, -0.4));
    ctx.fillStyle = degrade;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, 7);
    ctx.fill();
  });

  etage(370, 340, 166, '#ff9a3d');
  creme(370, 340, 6);

  for (let i = 0; i < 26; i++) {
    const px = 220 + hasard(i + 3) * 328;
    const py = 322 + hasard(i + 31) * 28;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(hasard(i + 71) * 6);
    ctx.fillStyle = ['#e5342e', '#2fae9b', '#ffb01f', '#ff5fa2'][i % 4];
    ctx.beginPath();
    ctx.roundRect(-7, -2.5, 14, 5, 2.5);
    ctx.fill();
    ctx.restore();
  }

  [286, 384, 482].forEach((cx, i) => dessins.bougie(ctx, cx, 252, 1, ['#2fae9b', '#ff5fa2', '#e5342e'][i]));
  dessins.coeur(ctx, 384, 450, 0.92);
  dessins.soleil(ctx, 384, 74, 1);
  dessins.ballon(ctx, 108, 150, 1, '#ff4f93');
  dessins.ballon(ctx, 660, 168, 1, '#25a9b8');
}
