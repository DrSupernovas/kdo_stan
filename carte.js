// La carte cadeau en 3D : épaisse, brillante, avec un vrai ruban et un nœud en relief.
import * as T from './lib/three.module.js';
export function creerCarte({ aniso, recto, verso }) {
  const L = 1.56, H = .98, R = .09, E = .035, carte = new T.Group();
  const forme = () => { const f = new T.Shape(), a = L / 2, b = H / 2; f.moveTo(-a + R, -b); f.lineTo(a - R, -b); f.absarc(a - R, -b + R, R, -Math.PI / 2, 0); f.lineTo(a, b - R); f.absarc(a - R, b - R, R, 0, Math.PI / 2); f.lineTo(-a + R, b); f.absarc(-a + R, b - R, R, Math.PI / 2, Math.PI); f.lineTo(-a, -b + R); f.absarc(-a + R, -b + R, R, Math.PI, Math.PI * 1.5); return f; };
  const poser = (m) => { m.castShadow = true; return m; }, or = new T.MeshPhysicalMaterial({ color: '#f0a818', metalness: .6, roughness: .28, clearcoat: .6 });
  const corps = poser(new T.Mesh(new T.ExtrudeGeometry(forme(), { depth: E, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 3, curveSegments: 12 }), new T.MeshStandardMaterial({ color: '#fff4dc', roughness: .5 }))); corps.position.z = -E / 2; carte.add(corps);
  for (const [dessin, s] of [[recto, 1], [verso, -1]]) { const c = document.createElement('canvas'); c.width = 1560; c.height = 980; dessin(c.getContext('2d'), 1560, 980); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; const g = new T.ShapeGeometry(forme(), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / L + .5, p.getY(i) / H + .5);
    const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ map: t, color: s > 0 ? '#c9c2be' : '#cfc8be', roughness: .55, clearcoat: .3, clearcoatRoughness: .25 })); m.position.z = s * (E / 2 + .0095); if (s < 0) m.rotation.y = Math.PI; carte.add(m); }
  const Z = E / 2 + .02, X = .47, Y = .12; // le ruban et le nœud, posés sur le devant
  for (const [l, h, x, y] of [[.13, H, X, 0], [L, .13, 0, Y]]) { const m = poser(new T.Mesh(new T.BoxGeometry(l, h, .022), or)); m.position.set(x, y, Z); carte.add(m); }
  for (const s of [-1, 1]) {
    const b = poser(new T.Mesh(new T.TorusGeometry(.115, .034, 14, 40), or)); b.scale.set(1.15, .72, 1); b.rotation.z = s * .5; b.position.set(X + s * .14, Y + .075, Z + .05); carte.add(b);
    const q = poser(new T.Mesh(new T.CapsuleGeometry(.03, .17, 6, 12), or)); q.rotation.z = s * .55; q.position.set(X + s * .085, Y - .12, Z + .035); carte.add(q); }
  const n = poser(new T.Mesh(new T.SphereGeometry(.058, 24, 16), or)); n.position.set(X, Y, Z + .055); carte.add(n);
  return carte;
}
