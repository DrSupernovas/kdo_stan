// la carte cadeau en 3D : un gâteau en relief devant, le code derrière
import * as T from './lib/three.module.js';

export const LARGEUR = 1.56;
export const HAUTEUR = 0.98;
const EPAISSEUR = 0.035;
const DEVANT = EPAISSEUR / 2 + 0.01;
const QUART = Math.PI / 2;

// le gâteau est un peu à droite, les rayons partent de lui
const GATEAU = [0.41, -0.38];
const CREME = '#fff3dc';

const brillant = (color, options) =>
  new T.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
    ...options,
  });

const dore = new T.MeshPhysicalMaterial({ color: '#f2b233', metalness: 1, roughness: 0.24 });

function arrondi(largeur, hauteur, rayon, forme = new T.Shape()) {
  const x = largeur / 2 - rayon;
  const y = hauteur / 2 - rayon;
  forme.absarc(x, -y, rayon, -QUART, 0);
  forme.absarc(x, y, rayon, 0, QUART);
  forme.absarc(-x, y, rayon, QUART, 2 * QUART);
  forme.absarc(-x, -y, rayon, 2 * QUART, 3 * QUART);
  return forme;
}

function ajouter(parent, geometrie, matiere, x, y, z) {
  const piece = new T.Mesh(geometrie, matiere);
  piece.position.set(x, y, z);
  piece.castShadow = piece.receiveShadow = true;
  parent.add(piece);
  return piece;
}

function peinture(largeur, hauteur, aniso, dessiner) {
  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  dessiner(toile.getContext('2d'), largeur, hauteur);
  const texture = new T.CanvasTexture(toile);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = aniso;
  return texture;
}

function rayons(ctx, cx, cy, couleur, nombre = 22) {
  ctx.fillStyle = couleur;
  for (let i = 0; i < nombre; i++) {
    const angle = (i / nombre) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 2000, angle, angle + Math.PI / nombre);
    ctx.fill();
  }
}

function peindreDevant(ctx, largeur, hauteur) {
  const cx = (GATEAU[0] / LARGEUR + 0.5) * largeur;
  const cy = (0.5 - (GATEAU[1] + 0.32) / HAUTEUR) * hauteur;
  const soleil = ctx.createRadialGradient(cx, cy, 40, cx, cy, 1180);
  soleil.addColorStop(0, '#ffd34d');
  soleil.addColorStop(0.22, '#ff9d12');
  soleil.addColorStop(0.45, '#e8340f');
  soleil.addColorStop(0.72, '#b80a1a');
  soleil.addColorStop(1, '#84061a');
  ctx.fillStyle = soleil;
  ctx.fillRect(0, 0, largeur, hauteur);
  rayons(ctx, cx, cy, 'rgba(255,236,170,.17)');
}

function peindreDos(ctx, pixels, mot, secret) {
  const largeur = 1560;
  const hauteur = 980;
  const echelle = pixels / largeur;
  ctx.scale(echelle, echelle);
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(0, 0, largeur, hauteur);
  rayons(ctx, largeur / 2, hauteur / 2, 'rgba(255,190,70,.16)');

  const taille = secret ? 700 : 1180;
  const haut = (mot.height * taille) / mot.width;
  ctx.drawImage(mot, (largeur - taille) / 2, secret ? 78 : (hauteur - haut) / 2, taille, haut);
  if (!secret) return;

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(60, 262, largeur - 120, 330, 24);
  ctx.fill();

  // le code-barres en taille exacte x3, sinon les barres ne sont plus régulières
  const { barres } = secret;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const x = Math.round((pixels - barres.width * 3) / 2);
  ctx.drawImage(barres, x, Math.round(292 * echelle), barres.width * 3, Math.round(270 * echelle));
  ctx.restore();

  const police = '"Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#3a1c00';
  ctx.textAlign = 'center';
  ctx.font = `bold 88px ${police}`;
  ctx.fillText(secret.numero.match(/.{4}/g).join(' '), largeur / 2, 694, 1360);
  ctx.font = `bold 62px ${police}`;
  ctx.fillText(`Code internet : ${secret.code}`, largeur / 2, 794);
  ctx.font = `44px ${police}`;
  ctx.fillText(
    `${secret.montant} € jusqu'au ${secret.date}, en magasin ou sur cultura.com`,
    largeur / 2,
    880,
    1380,
  );
}

function plaque(carte, texture, cote) {
  const geometrie = new T.ShapeGeometry(arrondi(LARGEUR - 0.02, HAUTEUR - 0.02, 0.08), 16);
  const positions = geometrie.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i) / LARGEUR + 0.5;
    geometrie.attributes.uv.setXY(i, u, positions.getY(i) / HAUTEUR + 0.5);
  }

  const matiere =
    cote > 0
      ? brillant('#b5aaa6', { map: texture, roughness: 0.6, clearcoat: 0.25, envMapIntensity: 0.35 })
      : new T.MeshStandardMaterial({ map: texture, color: '#d2cbc2', roughness: 0.85, envMapIntensity: 0.8 });
  const face = ajouter(carte, geometrie, matiere, 0, 0, cote * DEVANT);
  face.rotation.y = cote > 0 ? 0 : Math.PI;
  face.castShadow = false;

  // le bord doré qui dépasse un peu
  const contour = arrondi(LARGEUR, HAUTEUR, 0.09);
  contour.holes.push(arrondi(LARGEUR - 0.05, HAUTEUR - 0.05, 0.066, new T.Path()));
  const bord = new T.ExtrudeGeometry(contour, {
    depth: 0.006,
    bevelSize: 0.004,
    bevelThickness: 0.005,
    bevelSegments: 3,
    curveSegments: 16,
  });
  ajouter(carte, bord, dore, 0, 0, cote > 0 ? DEVANT : -DEVANT - 0.006);
}

// des lettres épaisses : le même mot empilé, doré dessous et clair dessus
function lettres(carte, image, x, y, largeur, aniso, couches = 8) {
  const hauteur = (largeur * image.height) / image.width;
  const texture = new T.Texture(image);
  texture.needsUpdate = true;
  texture.anisotropy = aniso;
  const forme = new T.PlaneGeometry(largeur, hauteur);

  for (let i = 0; i < couches; i++) {
    const dessus = i === couches - 1;
    const matiere = new T.MeshPhysicalMaterial({
      map: texture,
      alphaTest: dessus ? 0.02 : 0.5,
      transparent: dessus, // bords lisses
      color: dessus ? CREME : '#b8660a',
      metalness: dessus ? 0 : 0.6,
      roughness: 0.35,
      clearcoat: dessus ? 0.7 : 0,
    });
    const couche = ajouter(carte, forme, matiere, x + largeur / 2, y, DEVANT + 0.004 + i * 0.0042);
    couche.castShadow = i === couches - 2;
  }
}

function creerGateau(carte) {
  const gateau = new T.Group();
  gateau.position.set(...GATEAU, DEVANT);
  gateau.scale.set(0.92, 1, 0.42); // un relief, pas un gâteau entier
  carte.add(gateau);

  const demi = (rayon, hauteur) =>
    new T.CylinderGeometry(rayon, rayon, hauteur, 56, 1, false, -QUART, Math.PI);
  const creme = brillant(CREME, { roughness: 0.45, clearcoat: 0.4 });
  const perles = ['#ffb400', '#068c80', '#f0306a'].map((couleur) => brillant(couleur));
  ajouter(gateau, demi(0.37, 0.022), dore, 0, 0, 0);

  const etages = [
    [0.31, 0.2, '#cf0c1a', 9],
    [0.225, 0.165, '#068c80', 7],
    [0.145, 0.135, '#f0306a', 5],
  ];
  let bas = 0.011;

  etages.forEach(([rayon, hauteur, couleur, coulures], n) => {
    const haut = bas + hauteur;
    ajouter(gateau, demi(rayon, hauteur), brillant(couleur), 0, bas + hauteur / 2, 0);

    // la crème : un bourrelet, puis des coulures plus ou moins longues
    ajouter(gateau, demi(rayon + 0.004, 0.03), creme, 0, haut - 0.013, 0);
    const bourrelet = ajouter(
      gateau,
      new T.TorusGeometry(rayon, 0.017, 12, 48, Math.PI),
      creme,
      0,
      haut - 0.004,
      0,
    );
    bourrelet.rotation.x = QUART;

    for (let i = 0; i < coulures; i++) {
      const angle = ((i + 0.5) / coulures - 0.5) * Math.PI;
      const longueur = 0.018 + 0.036 * Math.abs(Math.sin(i * 2.3 + n));
      const goutte = new T.CapsuleGeometry(0.0195, longueur, 6, 14);
      ajouter(
        gateau,
        goutte,
        creme,
        Math.sin(angle) * rayon,
        haut - 0.025 - longueur / 2,
        Math.cos(angle) * rayon,
      );
    }

    for (let i = 0; i <= coulures; i++) {
      const angle = (i / coulures - 0.5) * Math.PI * 0.94;
      const perle = new T.SphereGeometry(0.0145, 18, 14);
      const matiere =
        perles[(i + n) % 3].color.getHexString() === couleur.slice(1) ? dore : perles[(i + n) % 3];
      ajouter(gateau, perle, matiere, Math.sin(angle) * rayon, bas + 0.026, Math.cos(angle) * rayon);
    }

    bas = haut;
  });

  return creerBougies(carte, GATEAU[1] + bas);
}

function creerBougies(carte, bas) {
  const rayures = peinture(64, 64, 1, (ctx) => {
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#e8323a';
    ctx.lineWidth = 15;
    for (const x of [-64, 0, 64]) {
      ctx.beginPath();
      ctx.moveTo(x - 10, 74);
      ctx.lineTo(x + 74, -10);
      ctx.stroke();
    }
  });
  rayures.wrapS = rayures.wrapT = T.RepeatWrapping;
  rayures.repeat.set(1, 2);

  const lumiere = peinture(128, 128, 1, (ctx) => {
    const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    degrade.addColorStop(0, 'rgba(255,170,50,.5)');
    degrade.addColorStop(0.35, 'rgba(255,130,20,.16)');
    degrade.addColorStop(1, 'rgba(255,140,20,0)');
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, 128, 128);
  });

  // une goutte : ronde en bas, pointue en haut
  const profil = [];
  for (let i = 0; i <= 18; i++) {
    const h = i / 18;
    profil.push(new T.Vector2(0.0165 * Math.sin(Math.PI * h ** 0.62) * (1 - h * 0.25), h * 0.062));
  }
  const goutte = new T.LatheGeometry(profil, 20);
  const flammes = [];

  for (const [x, hauteur] of [
    [-0.075, 0.085],
    [0, 0.11],
    [0.075, 0.085],
  ]) {
    const px = GATEAU[0] + x;
    const haut = bas + hauteur;
    const cire = new T.CylinderGeometry(0.0115, 0.0115, hauteur, 18);
    ajouter(carte, cire, brillant('#ffffff', { map: rayures }), px, bas + hauteur / 2, DEVANT + 0.024);

    const flamme = ajouter(
      carte,
      goutte,
      new T.MeshBasicMaterial({ color: '#ff9a1a', toneMapped: false }),
      px,
      haut + 0.004,
      DEVANT + 0.024,
    );
    const coeur = new T.Mesh(goutte, new T.MeshBasicMaterial({ color: '#fff1a8', toneMapped: false }));
    coeur.scale.set(0.58, 0.6, 0.9);
    coeur.position.set(0, 0.003, 0.008);
    flamme.add(coeur);
    flamme.castShadow = false;

    const halo = new T.Mesh(
      new T.PlaneGeometry(0.21, 0.21),
      new T.MeshBasicMaterial({
        map: lumiere,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    halo.position.set(px, haut + 0.03, DEVANT + 0.05);
    carte.add(halo);
    flammes.push([flamme, halo, px * 40]);
  }

  return (t) => {
    for (const [flamme, halo, decalage] of flammes) {
      const souffle = Math.sin(t * 9 + decalage) * 0.5 + Math.sin(t * 14.3 + decalage * 2) * 0.5;
      flamme.scale.set(1 - souffle * 0.05, 1 + souffle * 0.12, 1);
      flamme.rotation.z = Math.sin(t * 3.1 + decalage) * 0.09;
      halo.material.opacity = 0.8 + souffle * 0.14;
    }
  };
}

function creerBallons(carte) {
  const fil = new T.MeshStandardMaterial({ color: '#fff3dc', roughness: 0.6 });

  // celui du coin dépasse un peu de la carte
  for (const [x, y, rayon, couleur, penche] of [
    [0.69, 0.36, 0.105, '#0797a0', -0.14],
    [0.645, 0.13, 0.066, '#f5286f', -0.2],
    [0.13, 0.335, 0.078, '#ffb400', 0.16],
  ]) {
    const ballon = new T.Group();
    ballon.position.set(x, y, DEVANT + rayon * 0.42);
    ballon.rotation.z = penche;
    carte.add(ballon);

    const matiere = brillant(couleur, { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 });
    const boule = ajouter(ballon, new T.SphereGeometry(rayon, 40, 30), matiere, 0, 0, 0);
    boule.scale.set(1, 1.16, 0.55);
    const noeud = ajouter(
      ballon,
      new T.ConeGeometry(rayon * 0.17, rayon * 0.24, 16),
      matiere,
      0,
      -rayon * 1.24,
      0,
    );
    noeud.scale.z = 0.6;

    const depart = new T.Vector3(0, -rayon * 1.3, 0).applyEuler(ballon.rotation).add(ballon.position);
    const sens = Math.sign(x - GATEAU[0]);
    const chemin = new T.CatmullRomCurve3([
      depart,
      new T.Vector3(depart.x + 0.015 * sens, depart.y - 0.09, DEVANT + 0.012),
      new T.Vector3((depart.x + GATEAU[0] + 0.24 * sens) / 2, depart.y - 0.2, DEVANT + 0.006),
      new T.Vector3(GATEAU[0] + 0.2 * sens, GATEAU[1] + 0.12, DEVANT + 0.004), // derrière le gâteau
    ]);
    ajouter(carte, new T.TubeGeometry(chemin, 32, 0.0028, 6), fil, 0, 0, 0);
  }
}

function creerConfettis(carte) {
  const couleurs = [
    dore,
    ...['#ffc21f', '#0fa596', '#ff4d86', '#fff3dc'].map((couleur) => brillant(couleur)),
  ];
  const forme = new T.BoxGeometry(0.03, 0.012, 0.005);
  const rond = new T.CylinderGeometry(0.0085, 0.0085, 0.005, 16).rotateX(QUART);

  // placés à la main, pour ne pas tomber sur les lettres
  const places = [
    [-0.68, 0.4],
    [-0.52, 0.43],
    [-0.33, 0.4],
    [-0.15, 0.43],
    [-0.03, 0.4],
    [0.24, 0.42],
    [0.42, 0.41],
    [0.53, 0.42],
    [-0.7, -0.02],
    [-0.45, 0.33],
    [0.04, -0.06],
    [0.03, -0.2],
    [-0.7, -0.4],
    [-0.5, -0.43],
    [-0.3, -0.41],
    [-0.12, -0.43],
    [-0.01, -0.33],
    [0.2, 0.16],
    [0.71, 0.03],
    [0.72, -0.17],
    [0.7, -0.4],
    [0.17, 0.02],
    [0.63, -0.08],
    [-0.08, 0.26],
  ];
  places.forEach(([x, y], i) => {
    const confetti = ajouter(carte, i % 3 ? forme : rond, couleurs[i % 5], x, y, DEVANT + 0.004);
    confetti.rotation.z = i * 1.9;
  });
}

export function creerCarte({ aniso, mots, secret }) {
  const carte = new T.Group();
  const tranche = new T.ExtrudeGeometry(arrondi(LARGEUR, HAUTEUR, 0.09), {
    depth: EPAISSEUR,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 4,
    curveSegments: 16,
  });
  ajouter(carte, tranche, dore, 0, 0, -EPAISSEUR / 2);

  plaque(carte, peinture(1560, 980, aniso, peindreDevant), 1);
  const dos = peinture(2048, Math.round((2048 * HAUTEUR) / LARGEUR), aniso, (ctx, pixels) =>
    peindreDos(ctx, pixels, mots.dos, secret),
  );
  plaque(carte, dos, -1);

  lettres(carte, mots.cultura, -0.68, 0.17, 0.7, aniso);
  lettres(carte, mots.cadeau, -0.675, 0.015, 0.69, aniso, 5);
  lettres(carte, mots.stan, -0.675, -0.23, 0.63, aniso, 5);

  creerBallons(carte);
  creerConfettis(carte);
  carte.userData.vivre = creerGateau(carte);
  return carte;
}
