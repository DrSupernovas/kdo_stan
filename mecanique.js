// Le mécanisme en laiton qui relie les énigmes : il entre dans la boîte d'un côté et ressort d'un autre. Le même petit signe marque le départ et l'arrivée.
import * as T from './lib/three.module.js';
const TOUR = Math.PI * 2, QUART = Math.PI / 2, DEMI = .00835, NV = 12, borne = (x) => Math.min(1, Math.max(0, x)); // DEMI : rayon par dent, pour que toutes les roues s'emboîtent
const R1 = .25, lisse = (t) => { const V = 1 / (1 - R1); return t < R1 ? V * t * t / (2 * R1) : t < 1 - R1 ? V * (t - R1 / 2) : 1 - V * (1 - t) ** 2 / (2 * R1); }; // départ doux, vitesse constante, arrêt doux
export function creerMecanique({ paquet, S, A, son }) {
  const { image, poser, laiton, acier, pave, lueur } = A, tout = new T.Group(), liens = [], jets = []; paquet.add(tout);
  const cuivre = new T.MeshPhysicalMaterial({ color: '#dd8548', metalness: .55, roughness: .26, clearcoat: .5, clearcoatRoughness: .15 }), Z = new T.Vector3(0, 0, 1), v3 = (x, y, z) => new T.Vector3(x, y, z);
  const face = (k) => { const g = new T.Group(); g.rotation.y = k * QUART; tout.add(g); return g; };
  function contour(n, r, trous) { const f = new T.Shape(), p = TOUR / n, h = .0095; for (let i = 0; i < n; i++) for (const [a, d] of [[-.3, -h], [-.13, h], [.13, h], [.3, -h]]) { const w = (i + a) * p, q = r + d; f[i || a > -.3 ? 'lineTo' : 'moveTo'](Math.cos(w) * q, Math.sin(w) * q); } f.closePath();
    if (trous && r > .11) { const k = r > .14 ? 6 : 5, m = r * .56, e = r * .2; for (let i = 0; i < k; i++) { const w = (i + .5) * TOUR / k, t = new T.Path(); t.absarc(Math.cos(w) * m, Math.sin(w) * m, e, 0, TOUR, true); f.holes.push(t); } } return f; }
  const roue = (n, m, e = .036) => { const g = new T.Group(), r = n * DEMI, d = poser(new T.Mesh(new T.ExtrudeGeometry(contour(n, r, true), { depth: e - .008, bevelEnabled: true, bevelSize: .003, bevelThickness: .004, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, .004 - e / 2), m)), c = poser(new T.Mesh(new T.CylinderGeometry(.026, .03, e + .024, 26), acier)); c.rotation.x = QUART; g.add(d, c); return g; };
  /* les signes, en émail */
  const SIGNES = {
    eclair: ['#12a5a0', (x) => { x.moveTo(150, 34); x.lineTo(74, 142); x.lineTo(120, 142); x.lineTo(100, 222); x.lineTo(184, 108); x.lineTo(134, 108); }],
    lune: ['#ee4d86', (x) => { x.arc(122, 128, 84, -.95, .95, true); x.arc(166, 128, 72, 1.25, -1.25, false); }],
    trefle: ['#2f86d6', (x) => { for (const [a, b] of [[128, 82], [84, 140], [172, 140]]) { x.moveTo(a + 42, b); x.arc(a, b, 42, 0, 7); } x.moveTo(128, 120); x.lineTo(104, 222); x.lineTo(152, 222); }],
    losange: ['#f0762b', (x) => { x.moveTo(128, 30); x.lineTo(202, 128); x.lineTo(128, 226); x.lineTo(54, 128); }],
  };
  // un petit boîtier en laiton : l'axe y entre, et son signe est devant
  function boitier(g, x, y, z0, z1, c, signe) { const b = poser(new T.Mesh(pave(c, c, z1 - z0, .025, .008), laiton)), [fond, forme] = SIGNES[signe], m = new T.Mesh(new T.CircleGeometry(c * .41, 40), new T.MeshPhysicalMaterial({ roughness: .22, clearcoat: 1, color: '#e8e2da', map: image(256, 256, (q) => { const d = q.createRadialGradient(100, 90, 10, 128, 128, 150); d.addColorStop(0, A.teinter(fond, .3)); d.addColorStop(1, A.teinter(fond, -.25)); q.fillStyle = d; q.fillRect(0, 0, 256, 256); q.fillStyle = '#fff6dc'; q.beginPath(); forme(q); q.fill('nonzero'); }) })), r = poser(new T.Mesh(new T.TorusGeometry(c * .415, .006, 10, 40), laiton)); b.position.set(x, y, z0); m.position.set(x, y, z1 + .003); r.position.set(x, y, z1 + .002); g.add(b, m, r); }
  const axe = (g, p, q, r = .022) => { const m = new T.Group(), c = poser(new T.Mesh(new T.CylinderGeometry(r, r, p.distanceTo(q), 20), acier)); c.rotation.x = QUART; m.add(c); m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(Z, q.clone().sub(p).normalize()); g.add(m); return m; };
  return {
    tout,
    /* départ : une rangée de roues qui monte jusqu'à un boîtier ; arrivée : un boîtier, un axe, et le verrou d'une trappe (ou les plaquettes) */
    lier({ de, vers, signe, x, bas, dents, arrivee: { x: xs, y, z, z0, xb, pied, verrou = true }, tours = 3 }) {
      const F = face(de), G = face(vers), zr = S / 2 + .042, tournent = [], haut = bas + dents.reduce((s, n, i) => s + (i ? (n + dents[i - 1]) * DEMI : 0), 0), der = dents.at(-1);
      const plat = poser(new T.Mesh(pave(.1, haut - bas + .13, .016, .05, .004), A.noyer)); plat.position.set(x, (haut + bas) / 2, S / 2 + .002); F.add(plat); boitier(F, x, haut + der * DEMI + .068, S / 2 - .01, S / 2 + .085, .15, signe);
      let yy = bas, phi = QUART, s = 1, n0 = 0; dents.forEach((n, i) => { const g = roue(n, i % 2 ? cuivre : laiton); if (i) { yy += (n + n0) * DEMI; const p1 = TOUR / n0, p2 = TOUR / n; phi = QUART + Math.PI - p2 * (.5 - (QUART - phi) / p1); s *= -n0 / n; } g.position.set(x, yy, zr); F.add(g); const f0 = phi, k = s; tournent.push((w) => { g.rotation.z = f0 + k * w; }); n0 = n; });
      const X = v3(1, 0, 0), sens = Math.sign(xb - xs), fin = verrou ? xb + .2 * sens : xb, tige = axe(G, v3(xs, y, z), v3(fin, y, z)), filet = poser(new T.Mesh(new T.BoxGeometry(.012, .008, Math.abs(fin - xs) * .98), laiton)), q0 = new T.Quaternion().setFromUnitVectors(Z, v3(sens, 0, 0)); filet.position.y = .021; tige.add(filet); tournent.push((w) => { tige.quaternion.setFromAxisAngle(X, w).multiply(q0); }); // le filet en laiton montre qu'elle tourne
      boitier(G, xs, y, z0, z + .1, .19, signe);
      if (pied !== undefined) { const h = y - pied, p = poser(new T.Mesh(new T.BoxGeometry(.05, h, .07), laiton)), b = poser(new T.Mesh(new T.CylinderGeometry(.04, .04, .05, 24), laiton)); p.position.set(xb + .17 * sens, pied + h / 2, z - .035); b.rotation.z = QUART; b.position.set(xb + .17 * sens, y, z); G.add(p, b); }
      if (verrou) { const pas = TOUR * DEMI, pts = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * 4 * TOUR - 2 * TOUR; pts.push(v3(t / TOUR * pas, Math.cos(t) * .024, Math.sin(t) * .024)); } const h = new T.Group(), f = poser(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, .0105, 8), laiton)); h.add(f); h.position.set(xb, y, z); G.add(h);
        const g = roue(NV, cuivre, .04), yr = y - NV * DEMI - .03, bras = poser(new T.Mesh(pave(.06, .26, .024, .03, .006), laiton)), dos = poser(new T.Mesh(pave(.13, .2, .03, .03, .005), A.noyer)); g.position.set(xb, yr, z); g.children[0].rotation.z = QUART; bras.position.set(0, -.09, .038); g.add(bras); dos.position.set(xb, yr + .045, z - .056); G.add(g, dos); const bout = poser(new T.Mesh(new T.CylinderGeometry(.026, .03, .022, 26), acier)); bout.rotation.x = QUART; bout.position.z = .068; g.add(bout);
        tournent.push((w) => { h.rotation.x = w; g.rotation.z = w / NV; }); }
      const o = { t: -1, w: 0, attente: 0, duree: 1, tour: null, suite: null, cran: 0, muet: 0 }; o.poser = (w) => { o.w = w; for (const f of tournent) f(w); o.tour?.(w); }; o.poser(0); o.total = tours * TOUR;
      o.lancer = (attente, duree, suite) => { o.attente = attente; o.duree = duree; o.suite = suite; o.t = 0; }; o.fini = () => { o.t = -1; o.poser(o.total); }; liens.push(o); return o;
    },
    /* un tuyau en verre qui entre dans la boîte (ou qui en ressort), la lumière coule dedans */
    tuyau({ face: k, y, x0, x1, couleur, sort = false }) {
      const F = face(k), d = S / 2 + .085, r = .075, e = Math.sign(x1 - x0), L = [new T.LineCurve3(v3(x0, y, d), v3(x1 - e * r, y, d)), new T.CubicBezierCurve3(v3(x1 - e * r, y, d), v3(x1 - e * r * .4, y, d), v3(x1, y, d - r * .4), v3(x1, y, d - r)), new T.LineCurve3(v3(x1, y, d - r), v3(x1, y, S / 2 - .03))], c = new T.CurvePath();
      if (sort) L.reverse().forEach((q) => c.add(q.isLineCurve3 ? new T.LineCurve3(q.v2, q.v1) : new T.CubicBezierCurve3(q.v3, q.v2, q.v1, q.v0))); else L.forEach((q) => c.add(q));
      const N = 48, tube = (q, m) => new T.Mesh(new T.TubeGeometry(c, N, q, 18), m), verre = poser(tube(.036, new T.MeshPhysicalMaterial({ color: '#f4e9da', roughness: .06, clearcoat: 1, transparent: true, opacity: .42 }))), gris = tube(.015, new T.MeshStandardMaterial({ color: '#8d7a66', roughness: .7 })), plein = tube(.024, new T.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 1.1 })); plein.geometry.setDrawRange(0, 0); F.add(gris, plein, verre);
      const bagues = (px, l, r2, axeX) => { const b = poser(new T.Mesh(new T.CylinderGeometry(r2, r2, l, 28), laiton)); if (axeX) b.rotation.z = QUART; else b.rotation.x = QUART; b.position.set(px, y, axeX ? d : S / 2 + .012); F.add(b); }; bagues(x0, .05, .062, true); bagues((x0 + x1 - e * r) / 2 + e * .02, .028, .047, true); bagues(x1, .03, .075, false);
      const tete = new T.Sprite(new T.SpriteMaterial({ map: lueur(couleur, 1).material.map, color: couleur, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); tete.scale.setScalar(.3); tete.raycast = () => {}; F.add(tete);
      const o = { t: -1, attente: 0, duree: 1, image(k) { plein.geometry.setDrawRange(0, Math.round(k * N) * 18 * 6); tete.position.copy(c.getPointAt(k)); tete.material.opacity = k < 1 ? .9 : 0; } }; o.lancer = (attente, duree, suite) => { o.attente = attente; o.duree = duree; o.suite = suite; o.t = 0; }; o.fini = () => { o.t = -1; o.image(1); }; jets.push(o); return o;
    },
    image(dt) {
      for (const o of liens) { if (o.t < 0) continue; if (o.attente > 0) { o.attente -= dt; continue; } o.t = Math.min(1, o.t + dt / o.duree); o.poser(o.total * lisse(o.t)); const c = Math.floor(o.w / .9); if (c !== o.cran) { o.cran = c; if ((o.muet -= 1) <= 0) { o.muet = 2; son('pose', .13, 2.7); } } if (o.t >= 1) { o.t = -1; o.suite?.(); } }
      for (const o of jets) { if (o.t < 0) continue; if (o.attente > 0) { o.attente -= dt; continue; } o.t = Math.min(1, o.t + dt / o.duree); o.image(o.t); if (o.t >= 1) { o.t = -1; o.suite?.(); } }
    },
    tomber(d) { tout.position.y = -d; }, retirer() { tout.removeFromParent(); },
  };
}
