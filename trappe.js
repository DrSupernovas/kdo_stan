// une trappe qui tombe en avant quand le verrou a tourné
import * as T from './lib/three.module.js';

export function creerTrappe({ parent, z, sol, laiton, image, poser, son }) {
  const LARGEUR = 1.225;
  const HAUTEUR = 1.1;
  const axe = new T.Group();
  axe.position.set(0, -HAUTEUR / 2, z);
  parent.add(axe);

  const bois = (dedans) =>
    image(1024, 920, (ctx, largeur, hauteur) => {
      for (let i = 0; i < 5; i++) {
        const y = (i * hauteur) / 5;
        ctx.fillStyle = dedans ? ['#d9b27c', '#cfa66e'][i % 2] : ['#c9672a', '#bb5b22'][i % 2];
        ctx.fillRect(0, y, largeur, hauteur / 5);

        for (let k = 0; k < 34; k++) {
          const v = y + (Math.random() * hauteur) / 5;
          const decalage = Math.random() * 6;
          ctx.strokeStyle = `rgba(70,30,5,${0.05 + Math.random() * 0.16})`;
          ctx.lineWidth = 1 + Math.random() * 3;
          ctx.beginPath();
          for (let u = 0; u <= largeur; u += 64) {
            ctx.lineTo(u, v + Math.sin(u / 210 + decalage) * 5);
          }
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(50,20,0,.55)';
        ctx.fillRect(0, y, largeur, 5);
      }
    });

  const bord = new T.MeshStandardMaterial({
    color: '#9c4d1c',
    roughness: 0.8,
  });
  const face = (image2) =>
    new T.MeshStandardMaterial({
      map: bois(image2),
      roughness: 0.75,
    });
  const planche = poser(
    new T.Mesh(new T.BoxGeometry(LARGEUR, HAUTEUR, 0.045), [bord, bord, bord, bord, face(false), face(true)]),
  );
  planche.position.y = HAUTEUR / 2;
  axe.add(planche);

  for (const x of [-0.42, 0.42]) {
    const renfort = poser(new T.Mesh(new T.BoxGeometry(0.075, HAUTEUR * 0.92, 0.02), laiton));
    renfort.position.set(x, HAUTEUR / 2, 0.03);
    axe.add(renfort);
    for (const y of [0.12, 0.55, 0.98]) {
      const clou = new T.Mesh(new T.SphereGeometry(0.02, 12, 8), laiton);
      clou.position.set(x, y, 0.042);
      axe.add(clou);
    }
  }

  const anneau = poser(new T.Mesh(new T.TorusGeometry(0.085, 0.017, 12, 36), laiton));
  anneau.position.set(0, HAUTEUR * 0.6, 0.045);
  axe.add(anneau);
  const fond = Math.PI / 2 + Math.asin(Math.min(0.5, sol));
  let reste = Infinity;
  let t = 0;
  let angle = 0;
  let v = 0;
  let pose = false;

  return {
    axe,
    ouverte() {
      reste = 0;
      pose = true;
      axe.rotation.x = angle = fond;
    },
    // déjà ouverte (partie reprise)
    ouvrir(attente) {
      if (reste === Infinity) {
        reste = attente;
      }
    },
    image(dt) {
      if (pose || reste === Infinity) return;
      if (reste > 0) {
        reste -= dt;
        if (reste > 0) return;
        son('couvercle', 0.55, 1.5);
      }
      t += dt;
      if (t < 0.12) return;
      v += (1.1 + 7.5 * Math.sin(angle)) * dt;
      angle += v * dt;

      if (angle > fond) {
        angle = fond;
        son('pose', Math.min(0.8, v * 0.16), 0.75);
        if (v > 1.1) {
          v *= -0.3;
        } else {
          pose = true;
        }
      }

      axe.rotation.x = angle;
    },
  };
}
