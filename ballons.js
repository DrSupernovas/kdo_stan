// ballons accrochés à la caméra, comme ça ils sont toujours entiers à l'écran
import * as T from './lib/three.module.js';

const COULEURS = ['#ff2f7e', '#10b3b8', '#ff5a2a', '#fff3dc', '#2b9fe6', '#ff7fb2'];

// x, y (-1 à 1), taille, profondeur
// profondeurs différentes pour qu'une ficelle ne traverse jamais un autre ballon
const LARGE = [
  [-0.84, 0.5, 0.2, 0.8],
  [0.83, 0.52, 0.205, 0.8],
  [-0.6, 0.7, 0.135, 0.885],
  [0.6, 0.72, 0.14, 0.885],
  [-0.635, -0.06, 0.11, 0.7],
  [0.665, -0.02, 0.11, 0.7],
];

const HAUT = [
  [-0.62, 0.56, 0.2, 0.98],
  [0.6, 0.6, 0.21, 0.98],
  [-0.06, 0.8, 0.15, 1.07],
  [0.24, 0.47, 0.1, 1.07],
  [-0.86, 0.86, 0.11, 1.14],
  [0.26, 0.93, 0.09, 1.14],
];

function peau(couleur) {
  // la texture du ballon
  const toile = document.createElement('canvas');
  toile.width = toile.height = 256;
  const ctx = toile.getContext('2d');

  const k = (lumiere) =>
    '#' +
    new T.Color(couleur)
      .lerp(
        new T.Color(lumiere > 0 ? '#ffffff' : couleur === '#fff3dc' ? '#b8772e' : '#3a0018'),
        Math.abs(lumiere),
      )
      .getHexString();

  let degrade = ctx.createRadialGradient(96, 84, 8, 128, 128, 132);
  degrade.addColorStop(0, k(0.5));
  degrade.addColorStop(0.32, k(0.1));
  degrade.addColorStop(0.68, couleur);
  degrade.addColorStop(0.9, k(-0.26));
  degrade.addColorStop(1, k(-0.1));
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, 256, 256);
  degrade = ctx.createRadialGradient(170, 196, 4, 170, 196, 74);
  degrade.addColorStop(0, 'rgba(255,214,120,.5)');
  degrade.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(86, 74);
  ctx.rotate(-0.7);
  ctx.filter = 'blur(3px)';
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 27, 13, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.filter = 'blur(2px)';
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.beginPath();
  ctx.arc(62, 108, 6, 0, 7);
  ctx.fill();
  const texture = new T.CanvasTexture(toile);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function creerBallons(scene, calme) {
  const profil = [];

  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * Math.PI;
    const y = -Math.cos(angle);
    profil.push(
      new T.Vector2(Math.sin(angle) * (1 - 0.13 * Math.max(0, -y) ** 1.5), y * (y < 0 ? 1.28 : 1.06)),
    );
  }

  const corps = new T.LatheGeometry(profil, 48);

  const noeud = new T.LatheGeometry(
    [
      [0, 0.1],
      [0.05, 0.07],
      [0.045, 0],
      [0.13, -0.1],
      [0.1, -0.12],
      [0, -0.1],
    ].map(([angle, point]) => new T.Vector2(angle, point)),
    24,
  );

  const POINTS = 22;

  const brin = new T.MeshBasicMaterial({
    color: '#8a4a12',
    side: T.DoubleSide,
    toneMapped: false,
    transparent: true,
  });

  const tous = COULEURS.map((couleur, i) => {
    const groupe = new T.Group();
    const flotteur = new T.Group();
    const matiere = new T.MeshMatcapMaterial({
      matcap: peau(couleur),
      toneMapped: false,
      transparent: true,
    });
    const boucle = new T.Mesh(noeud, matiere);
    const poussee = new T.BufferGeometry();
    const idx = [];
    boucle.position.y = -1.33;
    poussee.setAttribute('position', new T.BufferAttribute(new Float32Array((POINTS + 1) * 6), 3));
    for (let j = 0; j < POINTS; j++) {
      idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    }
    poussee.setIndex(idx);
    const fil = new T.Mesh(poussee, brin);
    fil.frustumCulled = false;
    flotteur.add(new T.Mesh(corps, matiere), boucle);
    groupe.add(flotteur, fil);
    groupe.traverse((quantite) => {
      quantite.raycast = () => {};
      quantite.renderOrder = 4; // à dessiner après la table (transparente)
    });
    scene.add(groupe);

    return {
      g: groupe,
      p: flotteur,
      f: poussee,
      i,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      a: 0,
    };
  });

  const doigt = {
    x: 9,
    y: 9,
  };
  addEventListener('pointermove', (ecart) => {
    doigt.x = (ecart.clientX / innerWidth) * 2 - 1;
    doigt.y = 1 - (ecart.clientY / innerHeight) * 2;
  });
  const vecteur = new T.Vector3();
  const force = calme ? 0.35 : 1;

  return (dt, t, cam, dist) => {
    const large = cam.aspect > 0.9;
    const places = large ? LARGE : HAUT;
    const distance = dist * 1.24;
    const demiHauteur = Math.tan((cam.fov * Math.PI) / 360) * distance;
    const demiLargeur = demiHauteur * cam.aspect;
    const base = Math.min(demiHauteur, demiLargeur);
    const pas = Math.min(dt, 0.05);

    for (const ballon of tous) {
      const [departX, departY, taille, pres] = places[ballon.i];
      const phase = ballon.i * 1.7;
      const rayon = taille * base;
      const vent = 0.6 + 0.4 * Math.sin(t * 0.23 + phase * 0.3); // vent
      const balanceX =
        (Math.sin(t * 0.62 + phase) * 0.055 + Math.sin(t * 1.13 + phase * 2) * 0.022) * base * vent * force;
      const balanceY =
        (Math.sin(t * 0.85 + phase * 1.3) * 0.05 + Math.sin(t * 0.37 + phase) * 0.025) * base * force;
      const ecartX = departX * demiLargeur + ballon.x - doigt.x * demiLargeur;
      const ecartY = departY * demiHauteur + ballon.y - doigt.y * demiHauteur;
      const ecart = Math.hypot(ecartX, ecartY) || 1;
      const z = rayon * 2.1;
      if (ecart < z) {
        const poussee = (1 - ecart / z) * 9 * base * force;
        ballon.vx += (ecartX / ecart) * poussee * pas;
        ballon.vy += (ecartY / ecart) * poussee * pas;
      } // la souris les pousse
      ballon.vx += -ballon.x * 7 * pas;
      ballon.vy += -ballon.y * 7 * pas;
      ballon.vx *= Math.exp(-1.6 * pas);
      ballon.vy *= Math.exp(-1.6 * pas);
      ballon.x += ballon.vx * pas;
      ballon.y += ballon.vy * pas;
      const penche = -0.16 * Math.cos(t * 0.62 + phase) * vent * force - (ballon.vx / base) * 0.5;
      ballon.a += (penche - ballon.a) * Math.min(1, dt * 4);

      vecteur
        .set(
          departX * demiLargeur + balanceX + ballon.x,
          departY * demiHauteur + balanceY + ballon.y,
          -distance,
        )
        .multiplyScalar(pres)
        .applyQuaternion(cam.quaternion)
        .add(cam.position);

      ballon.g.position.copy(vecteur);
      ballon.g.quaternion.copy(cam.quaternion);
      ballon.g.scale.setScalar(rayon * pres);

      // sur un écran presque carré on enlève les deux du bas
      ballon.g.visible = !large || ballon.i < 4 || cam.aspect > 1.6;
      ballon.p.rotation.z = ballon.a;
      const positions = ballon.f.attributes.position;
      const noeudX = Math.sin(ballon.a) * 1.44;
      const noeudY = -Math.cos(ballon.a) * 1.44;
      const longueur = 2.5;

      for (let j = 0; j <= POINTS; j++) {
        const avance = j / POINTS;

        const x =
          noeudX * (1 - avance * 0.5) +
          (0.22 * Math.sin(avance * 5.2 - t * 1.9 + phase) + 0.06 * Math.sin(avance * 11 - t * 2.7)) *
            avance ** 0.8 *
            (0.5 + 0.5 * force) -
          (ballon.vx / base) * avance * 1.2;

        const y = noeudY - avance * longueur;
        const epaisseur = 0.019;
        positions.setXYZ(j * 2, x - epaisseur, y, 0);
        positions.setXYZ(j * 2 + 1, x + epaisseur, y, 0);
      }

      positions.needsUpdate = true; //
    }
  };
}
