// Les ballons de fête : accrochés au cadre de l'image, donc toujours entiers à l'écran. Ils flottent, se penchent, et s'écartent de la souris.
import * as T from './lib/three.module.js';
const COULEURS = ['#ff2f7e', '#10b3b8', '#ff5a2a', '#fff3dc', '#2b9fe6', '#ff7fb2'];
// x, y (de -1 à 1 dans l'écran), rayon (part de la hauteur, ou de la largeur sur un téléphone), profondeur.
// Les profondeurs sont assez écartées pour qu'un ballon ne touche jamais la ficelle d'un autre, même poussé par la souris.
const LARGE = [[-.84, .5, .2, .8], [.83, .52, .205, .8], [-.6, .7, .135, .885], [.6, .72, .14, .885], [-.635, -.06, .11, .7], [.665, -.02, .11, .7]], HAUT = [[-.62, .56, .2, .98], [.6, .6, .21, .98], [-.06, .8, .15, 1.07], [.24, .47, .1, 1.07], [-.86, .86, .11, 1.14], [.26, .93, .09, 1.14]];
function peau(c) { // le ballon peint sur une boule : ombre dessous, reflet de fenêtre, bord éclairé
  const q = document.createElement('canvas'); q.width = q.height = 256; const x = q.getContext('2d'), k = (n) => '#' + new T.Color(c).lerp(new T.Color(n > 0 ? '#ffffff' : c === '#fff3dc' ? '#b8772e' : '#3a0018'), Math.abs(n)).getHexString();
  let g = x.createRadialGradient(96, 84, 8, 128, 128, 132); g.addColorStop(0, k(.5)); g.addColorStop(.32, k(.1)); g.addColorStop(.68, c); g.addColorStop(.9, k(-.26)); g.addColorStop(1, k(-.1)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  g = x.createRadialGradient(170, 196, 4, 170, 196, 74); g.addColorStop(0, 'rgba(255,214,120,.5)'); g.addColorStop(1, 'rgba(255,214,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.save(); x.translate(86, 74); x.rotate(-.7); x.filter = 'blur(3px)'; x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(0, 0, 27, 13, 0, 0, 7); x.fill(); x.restore(); x.filter = 'blur(2px)'; x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(62, 108, 6, 0, 7); x.fill();
  const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; return t;
}
export function creerBallons(scene, calme) {
  const profil = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, y = -Math.cos(a); profil.push(new T.Vector2(Math.sin(a) * (1 - .13 * Math.max(0, -y) ** 1.5), y * (y < 0 ? 1.28 : 1.06))); }
  const corps = new T.LatheGeometry(profil, 48), noeud = new T.LatheGeometry([[0, .1], [.05, .07], [.045, 0], [.13, -.1], [.1, -.12], [0, -.1]].map(([a, b]) => new T.Vector2(a, b)), 24), N = 22, brin = new T.MeshBasicMaterial({ color: '#8a4a12', side: T.DoubleSide, toneMapped: false, transparent: true });
  const tous = COULEURS.map((c, i) => { const g = new T.Group(), p = new T.Group(), m = new T.MeshMatcapMaterial({ matcap: peau(c), toneMapped: false, transparent: true }), k = new T.Mesh(noeud, m), f = new T.BufferGeometry(), idx = []; k.position.y = -1.33; f.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * 6), 3)); for (let j = 0; j < N; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); f.setIndex(idx); const fil = new T.Mesh(f, brin); fil.frustumCulled = false; p.add(new T.Mesh(corps, m), k); g.add(p, fil); g.traverse((q) => { q.raycast = () => {}; q.renderOrder = 4; /* après la table, qui est transparente */ }); scene.add(g); return { g, p, f, i, x: 0, y: 0, vx: 0, vy: 0, a: 0 }; });
  const doigt = { x: 9, y: 9 }; addEventListener('pointermove', (e) => { doigt.x = e.clientX / innerWidth * 2 - 1; doigt.y = 1 - e.clientY / innerHeight * 2; });
  const v = new T.Vector3(), force = calme ? .35 : 1;
  return (dt, t, cam, dist) => {
    const large = cam.aspect > .9, places = large ? LARGE : HAUT, d = dist * 1.24, h = Math.tan(cam.fov * Math.PI / 360) * d, l = h * cam.aspect, base = Math.min(h, l), pas = Math.min(dt, .05);
    for (const o of tous) { const [x0, y0, r, pres] = places[o.i], n = o.i * 1.7, R = r * base, vent = .6 + .4 * Math.sin(t * .23 + n * .3); // des petits coups de vent
      const bx = (Math.sin(t * .62 + n) * .055 + Math.sin(t * 1.13 + n * 2) * .022) * base * vent * force, by = (Math.sin(t * .85 + n * 1.3) * .05 + Math.sin(t * .37 + n) * .025) * base * force;
      const ex = x0 * l + o.x - doigt.x * l, ey = y0 * h + o.y - doigt.y * h, e = Math.hypot(ex, ey) || 1, z = R * 2.1; if (e < z) { const f = (1 - e / z) * 9 * base * force; o.vx += ex / e * f * pas; o.vy += ey / e * f * pas; } // la souris les pousse
      o.vx += -o.x * 7 * pas; o.vy += -o.y * 7 * pas; o.vx *= Math.exp(-1.6 * pas); o.vy *= Math.exp(-1.6 * pas); o.x += o.vx * pas; o.y += o.vy * pas;
      const penche = -.16 * Math.cos(t * .62 + n) * vent * force - o.vx / base * .5; o.a += (penche - o.a) * Math.min(1, dt * 4);
      v.set(x0 * l + bx + o.x, y0 * h + by + o.y, -d).multiplyScalar(pres).applyQuaternion(cam.quaternion).add(cam.position); o.g.position.copy(v); o.g.quaternion.copy(cam.quaternion); o.g.scale.setScalar(R * pres); o.g.visible = !large || o.i < 4 || cam.aspect > 1.6; // pas la place pour les deux du bas sur un écran presque carré
      o.p.rotation.z = o.a;
      const p = o.f.attributes.position, X = Math.sin(o.a) * 1.44, Y = -Math.cos(o.a) * 1.44, L = 2.5; for (let j = 0; j <= N; j++) { const s = j / N, x = X * (1 - s * .5) + (.22 * Math.sin(s * 5.2 - t * 1.9 + n) + .06 * Math.sin(s * 11 - t * 2.7)) * s ** .8 * (.5 + .5 * force) - o.vx / base * s * 1.2, y = Y - s * L, w = .019; p.setXYZ(j * 2, x - w, y, 0); p.setXYZ(j * 2 + 1, x + w, y, 0); } p.needsUpdate = true; // la ficelle ondule et traîne derrière
    }
  };
}
