// L'ampoule : entoure le prochain coup à jouer, calculé d'après l'état du jeu à cet instant.
import * as T from './lib/three.module.js';
const cote = (t) => [t % 3 ? t - 1 : -1, t % 3 < 2 ? t + 1 : -1, t - 3, t + 3].filter((v) => v >= 0 && v < 9), cible = (x, y) => (v) => v.set(x, y, v.z);
export const COUPS = {
  circuit({ cases, solution }) { // le premier morceau mal tourné en suivant chaque lumière
    for (const depart of [0, 4]) { let r = depart, c = 0, par = 3; while (r >= 0 && c >= 0 && r < 5 && c < 5) { const i = r * 5 + c, o = cases[i], n = o.f === 'I' ? 2 : 4; if (((o.q - solution[i]) % n + n) % n) return { m: o.m, t: .3, z: .13 };
      const s = (o.f === 'I' ? [0, 2] : [0, 1]).map((d) => (d + solution[i]) % 4), va = s[0] === par ? s[1] : s[0]; r += [-1, 0, 1, 0][va]; c += [0, 1, 0, -1][va]; par = (va + 2) % 4; } } },
  boutons({ B }, E) { let mieux = null; for (let s = 1; s < 512; s++) { const e = B.map((b) => b.on), l = []; for (let i = 0; i < 9; i++) if (s >> i & 1) { l.push(i); for (let j = 0; j < 9; j++) if (Math.abs(i % 3 - j % 3) + Math.abs((i / 3 | 0) - (j / 3 | 0)) < 2) e[j] = !e[j]; } if (e.every((v, j) => v === !!E.motif[j]) && (!mieux || l.length < mieux.length)) mieux = l; } return mieux && { m: B[mieux[0]].dome.parent, t: .44, z: .22 }; },
  image({ T8 }) { const but = '012345678', d = Array(9); T8.forEach((o) => { d[o.n] = o.i; }); const vu = new Map([[but, null]]); let file = [but]; const fin = d.join(''); // en partant de l'image finie
    while (file.length && !vu.has(fin)) { const suite = []; for (const s of file) { const t = s.indexOf('8'); for (const v of cote(t)) { const a = [...s]; [a[t], a[v]] = [a[v], a[t]]; const n = a.join(''); if (!vu.has(n)) { vu.set(n, s); suite.push(n); } } } file = suite; }
    const s = vu.get(fin); if (!s) return; const o = T8[+s[fin.indexOf('8')]]; return { m: o.m, t: .42, z: .16, vers: cible(((T8[8].n % 3) - 1) * .352, (1 - (T8[8].n / 3 | 0)) * .352) }; },
  blocs({ blocs }) { const d = blocs.map((b) => b.p), vu = new Map([[d.join(''), null]]); let file = [d], fin = null;
    while (file.length && !fin) { const suite = []; for (const s of file) { if (s[0] === 4) { fin = s; break; } const pris = new Set(); blocs.forEach((b, i) => { for (let j = 0; j < b.L; j++) pris.add(b.v ? (s[i] + j) * 6 + b.c : b.r * 6 + s[i] + j); });
      blocs.forEach((b, i) => { for (const e of [-1, 1]) { let q = s[i]; for (;;) { q += e; const bout = e < 0 ? q : q + b.L - 1; if (bout < 0 || bout > 5 || pris.has(b.v ? bout * 6 + b.c : b.r * 6 + bout)) break; const x = [...s]; x[i] = q; if (!vu.has(x.join(''))) { vu.set(x.join(''), [s, i, q]); suite.push(x); } } } }); } file = suite; }
    let coup = null; for (let s = fin; s && vu.get(s.join('')); s = vu.get(s.join(''))[0]) coup = vu.get(s.join('')); if (!coup) return; const b = blocs[coup[1]], k = (coup[2] - b.p) * .168, p = b.m.position; return { m: b.m, t: .24, z: .16, vers: cible(p.x + (b.v ? 0 : k), p.y - (b.v ? k : 0)) }; },
  tubes({ tubes }) { const d = tubes.map((l) => l.map((b) => b.t)), cle = (s) => s.map((l) => l.join('')).sort().join('|'), vu = new Set([cle(d)]); let file = [[d, null]], ok = null;
    while (file.length && !ok) { const suite = []; for (const [s, un] of file) { if (s.every((l) => !l.length || (l.length === 4 && l.every((t) => t === l[0])))) { ok = un; break; } for (let a = 0; a < 6; a++) if (s[a].length) for (let b = 0; b < 6; b++) { if (a === b || s[b].length === 4 || (s[b].length && s[b].at(-1) !== s[a].at(-1))) continue; const n = s.map((l) => [...l]); n[b].push(n[a].pop()); const c = cle(n); if (!vu.has(c)) { vu.add(c); suite.push([n, un || [a, b]]); } } } file = suite; }
    if (!ok) return; const X = (i) => (i - 2.5) * .19, haut = tubes[ok[0]].at(-1).m; return { m: haut, t: .24, z: .28, vers: cible(X(ok[1]), -.375 + .152 * tubes[ok[1]].length) }; },
  anneaux({ anneaux, LIENS }) { let mieux = null; for (let s = 1; s < 512; s++) { const f = [s & 7, s >> 3 & 7, s >> 6], t = f[0] + f[1] + f[2]; if (anneaux.every((a, k) => (a.q + f.reduce((u, n, i) => u + n * LIENS[i][k], 0)) % 8 === 0) && (!mieux || t < mieux.t)) mieux = { f, t }; } if (!mieux) return; const i = mieux.f.findIndex((n) => n > 0); return { i, x: 0, y: 0, t: [1.07, .74, .42][i], z: .26 }; },
};
let rond = null, tour = 0;
function anneau(t) { const g = new T.Group(), r = t / 2; for (const [e, c, z] of [[.03, '#3a1c00', 0], [.017, '#fffbe8', .001]]) { const m = new T.Mesh(new T.RingGeometry(r - e / 2, r + e / 2, 64), new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.position.z = z; m.renderOrder = 50 + z * 1000; m.raycast = () => {}; g.add(m); } return g; }
export function cacherCoup() { tour++; rond?.removeFromParent(); }
export function montrerCoup(E, cle) { // vrai si un coup a été montré
  cacherCoup(); if (!COUPS[cle]) return false; const P = E.panneaux.find((p) => (E.n ? p.essai.type === cle : p.k === { circuit: 1, boutons: 2, image: 3 }[cle])), c = P && !P.fait && COUPS[cle](P.essai, E); if (!c) return false;
  rond = anneau(c.t); const a = c.m ? c.m.position.clone() : new T.Vector3(c.x, c.y, 0); a.z = c.z; const b = a.clone(); c.vers?.(b); P.g.add(rond); const ici = tour, t0 = performance.now();
  (function bouger() { if (ici !== tour) return; const t = (performance.now() - t0) / 1000; if (t > 4.8 || P.fait) { cacherCoup(); return; } const u = t % 1.6, k = c.vers ? Math.min(1, Math.max(0, (u - .45) / .7)) : 0; rond.position.lerpVectors(a, b, k * k * (3 - 2 * k)); rond.scale.setScalar(1 + .05 * Math.sin(t * 7)); for (const m of rond.children) m.material.opacity = Math.min(1, .3 + t * 5, (4.8 - t) * 3); requestAnimationFrame(bouger); })();
  return true;
}
