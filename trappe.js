// Une trappe en bois qui ferme un panneau : une fois le verrou tourné, elle tombe en avant comme un pont-levis, rebondit et reste ouverte.
import * as T from './lib/three.module.js';
export function creerTrappe({ parent, z, sol, laiton, image, poser, son }) {
  const L = 1.225, H = 1.1, axe = new T.Group(); axe.position.set(0, -H / 2, z); parent.add(axe);
  const bois = (dedans) => image(1024, 920, (x, l, h) => { for (let i = 0; i < 5; i++) { const y = i * h / 5; x.fillStyle = dedans ? ['#d9b27c', '#cfa66e'][i % 2] : ['#c9672a', '#bb5b22'][i % 2]; x.fillRect(0, y, l, h / 5); for (let k = 0; k < 34; k++) { const v = y + Math.random() * h / 5, a = Math.random() * 6; x.strokeStyle = `rgba(70,30,5,${.05 + Math.random() * .16})`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); for (let u = 0; u <= l; u += 64) x.lineTo(u, v + Math.sin(u / 210 + a) * 5); x.stroke(); } x.fillStyle = 'rgba(50,20,0,.55)'; x.fillRect(0, y, l, 5); } });
  const bord = new T.MeshStandardMaterial({ color: '#9c4d1c', roughness: .8 }), face = (d) => new T.MeshStandardMaterial({ map: bois(d), roughness: .75 }), planche = poser(new T.Mesh(new T.BoxGeometry(L, H, .045), [bord, bord, bord, bord, face(false), face(true)])); planche.position.y = H / 2; axe.add(planche);
  for (const x of [-.42, .42]) { const f = poser(new T.Mesh(new T.BoxGeometry(.075, H * .92, .02), laiton)); f.position.set(x, H / 2, .03); axe.add(f); for (const y of [.12, .55, .98]) { const c = new T.Mesh(new T.SphereGeometry(.02, 12, 8), laiton); c.position.set(x, y, .042); axe.add(c); } }
  const anneau = poser(new T.Mesh(new T.TorusGeometry(.085, .017, 12, 36), laiton)); anneau.position.set(0, H * .6, .045); axe.add(anneau);
  const fond = Math.PI / 2 + Math.asin(Math.min(.5, sol)); let reste = Infinity, t = 0, a = 0, v = 0, pose = false;
  return {
    ouverte() { reste = 0; pose = true; axe.rotation.x = a = fond; }, // déjà ouverte (partie reprise)
    ouvrir(attente) { if (reste === Infinity) reste = attente; },
    image(dt) {
      if (pose || reste === Infinity) return; if (reste > 0) { reste -= dt; if (reste > 0) return; son('couvercle', .55, 1.5); }
      t += dt;
      if (t < .12) return; v += (1.1 + 7.5 * Math.sin(a)) * dt; a += v * dt;
      if (a > fond) { a = fond; son('pose', Math.min(.8, v * .16), .75); if (v > 1.1) v *= -.3; else pose = true; } axe.rotation.x = a;
    },
  };
}
