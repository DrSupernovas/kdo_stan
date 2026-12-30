// les engrenages qui relient les énigmes (le même signe au départ et à l'arrivée)
import * as T from './lib/three.module.js';

const TOUR = Math.PI * 2;
const QUART = Math.PI / 2;
const DEMI = 0.00835;
const DENTS_VIS = 12; // rayon par dent, pour que toutes les roues s'emboîtent
const RAYON = 0.25;

const lisse = (t) => {
  const V = 1 / (1 - RAYON);
  return t < RAYON
    ? (V * t * t) / (2 * RAYON)
    : t < 1 - RAYON
      ? V * (t - RAYON / 2)
      : 1 - (V * (1 - t) ** 2) / (2 * RAYON);
}; // accélère, vitesse constante, freine

export function creerMecanique({ paquet, S: TAILLE, A: atelier, son }) {
  const { image, poser, laiton, acier, pave, lueur } = atelier;
  const tout = new T.Group();
  const liens = [];
  const jets = [];
  paquet.add(tout);

  const cuivre = new T.MeshPhysicalMaterial({
    color: '#dd8548',
    metalness: 0.55,
    roughness: 0.26,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
  });

  const AXE_Z = new T.Vector3(0, 0, 1);
  const vecteur = (x, y, z) => new T.Vector3(x, y, z);

  const face = (k) => {
    const devant = new T.Group();
    devant.rotation.y = k * QUART;
    tout.add(devant);
    return devant;
  };

  function contour(dents, rayon, trous) {
    const forme = new T.Shape();
    const pas = TOUR / dents;
    const hauteurDent = 0.0095;

    for (let i = 0; i < dents; i++) {
      for (const [avance, decalage] of [
        [-0.3, -hauteurDent],
        [-0.13, hauteurDent],
        [0.13, hauteurDent],
        [0.3, -hauteurDent],
      ]) {
        const angle = (i + avance) * pas;
        const distance = rayon + decalage;
        forme[i || avance > -0.3 ? 'lineTo' : 'moveTo'](
          Math.cos(angle) * distance,
          Math.sin(angle) * distance,
        );
      }
    }

    forme.closePath();

    if (trous && rayon > 0.11) {
      const k = rayon > 0.14 ? 6 : 5;
      const milieu = rayon * 0.56;
      const trou = rayon * 0.2;

      for (let i = 0; i < k; i++) {
        const angle = ((i + 0.5) * TOUR) / k;
        const decoupe = new T.Path();
        decoupe.absarc(Math.cos(angle) * milieu, Math.sin(angle) * milieu, trou, 0, TOUR, true);
        forme.holes.push(decoupe);
      }
    }

    return forme;
  }

  const roue = (dents, matiere, epaisseur = 0.036) => {
    const roue2 = new T.Group();
    const rayon = dents * DEMI;

    const disque = poser(
      new T.Mesh(
        new T.ExtrudeGeometry(contour(dents, rayon, true), {
          depth: epaisseur - 0.008,
          bevelEnabled: true,
          bevelSize: 0.003,
          bevelThickness: 0.004,
          bevelSegments: 2,
          curveSegments: 14,
        }).translate(0, 0, 0.004 - epaisseur / 2),
        matiere,
      ),
    );

    const moyeu = poser(new T.Mesh(new T.CylinderGeometry(0.026, 0.03, epaisseur + 0.024, 26), acier));
    moyeu.rotation.x = QUART;
    roue2.add(disque, moyeu);
    return roue2;
  };

  // les signes
  const SIGNES = {
    eclair: [
      '#12a5a0',
      (x) => {
        x.moveTo(150, 34);
        x.lineTo(74, 142);
        x.lineTo(120, 142);
        x.lineTo(100, 222);
        x.lineTo(184, 108);
        x.lineTo(134, 108);
      },
    ],
    lune: [
      '#ee4d86',
      (x) => {
        x.arc(122, 128, 84, -0.95, 0.95, true);
        x.arc(166, 128, 72, 1.25, -1.25, false);
      },
    ],
    trefle: [
      '#2f86d6',
      (x) => {
        for (const [debut, fin] of [
          [128, 82],
          [84, 140],
          [172, 140],
        ]) {
          x.moveTo(debut + 42, fin);
          x.arc(debut, fin, 42, 0, 7);
        }

        x.moveTo(128, 120);
        x.lineTo(104, 222);
        x.lineTo(152, 222);
      },
    ],
    losange: [
      '#f0762b',
      (x) => {
        x.moveTo(128, 30);
        x.lineTo(202, 128);
        x.lineTo(128, 226);
        x.lineTo(54, 128);
      },
    ],
  };

  // le boîtier où l'axe rentre
  function boitier(groupe, x, y, arriere, avant, cote, signe) {
    const boite = poser(new T.Mesh(pave(cote, cote, avant - arriere, 0.025, 0.008), laiton));
    const [fond, forme] = SIGNES[signe];

    const pastille = new T.Mesh(
      new T.CircleGeometry(cote * 0.41, 40),
      new T.MeshPhysicalMaterial({
        roughness: 0.22,
        clearcoat: 1,
        color: '#e8e2da',
        map: image(256, 256, (ctx) => {
          const degrade = ctx.createRadialGradient(100, 90, 10, 128, 128, 150);
          degrade.addColorStop(0, atelier.teinter(fond, 0.3));
          degrade.addColorStop(1, atelier.teinter(fond, -0.25));
          ctx.fillStyle = degrade;
          ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#fff6dc';
          ctx.beginPath();
          forme(ctx);
          ctx.fill('nonzero');
        }),
      }),
    );

    const cercle = poser(new T.Mesh(new T.TorusGeometry(cote * 0.415, 0.006, 10, 40), laiton));
    boite.position.set(x, y, arriere);
    pastille.position.set(x, y, avant + 0.003);
    cercle.position.set(x, y, avant + 0.002);
    groupe.add(boite, pastille, cercle);
  }

  const axe = (groupe, debut, fin, rayon = 0.022) => {
    const barre = new T.Group();
    const tige = poser(new T.Mesh(new T.CylinderGeometry(rayon, rayon, debut.distanceTo(fin), 20), acier));
    tige.rotation.x = QUART;
    barre.add(tige);
    barre.position.copy(debut).lerp(fin, 0.5);
    barre.quaternion.setFromUnitVectors(AXE_Z, fin.clone().sub(debut).normalize());
    groupe.add(barre);
    return barre;
  };

  return {
    tout,
    // roues au départ, puis un axe et un verrou à l'arrivée
    lier({
      de: depart,
      vers,
      signe,
      x,
      bas,
      dents,
      arrivee: { x: positions, y, z, z0: profondeur, xb: sortieX, pied, verrou = true },
      tours = 3,
    }) {
      const faceDepart = face(depart);
      const faceArrivee = face(vers);
      const roueZ = TAILLE / 2 + 0.042;
      const tournent = [];
      const haut =
        bas + dents.reduce((bord, nbDents, i) => bord + (i ? (nbDents + dents[i - 1]) * DEMI : 0), 0);
      const der = dents.at(-1);
      const plat = poser(new T.Mesh(pave(0.1, haut - bas + 0.13, 0.016, 0.05, 0.004), atelier.noyer));
      plat.position.set(x, (haut + bas) / 2, TAILLE / 2 + 0.002);
      faceDepart.add(plat);
      boitier(faceDepart, x, haut + der * DEMI + 0.068, TAILLE / 2 - 0.01, TAILLE / 2 + 0.085, 0.15, signe);
      let hauteur = bas;
      let phi = QUART;
      let direction = 1;
      let dentsAvant = 0;

      dents.forEach((nbDents, i) => {
        const pignon = roue(nbDents, i % 2 ? cuivre : laiton);

        if (i) {
          hauteur += (nbDents + dentsAvant) * DEMI;
          const pasAvant = TOUR / dentsAvant;
          const pasPignon = TOUR / nbDents;
          phi = QUART + Math.PI - pasPignon * (0.5 - (QUART - phi) / pasAvant);
          direction *= -dentsAvant / nbDents;
        }

        pignon.position.set(x, hauteur, roueZ);
        faceDepart.add(pignon);
        const phaseAvant = phi;
        const k = direction;
        tournent.push((angle) => {
          pignon.rotation.z = phaseAvant + k * angle;
        });
        dentsAvant = nbDents;
      });

      const axeX = vecteur(1, 0, 0);
      const sens = Math.sign(sortieX - positions);
      const fin = verrou ? sortieX + 0.2 * sens : sortieX;
      const tige = axe(faceArrivee, vecteur(positions, y, z), vecteur(fin, y, z));
      const filet = poser(
        new T.Mesh(new T.BoxGeometry(0.012, 0.008, Math.abs(fin - positions) * 0.98), laiton),
      );
      const rotationDepart = new T.Quaternion().setFromUnitVectors(AXE_Z, vecteur(sens, 0, 0));
      filet.position.y = 0.021;
      tige.add(filet);
      tournent.push((angle) => {
        tige.quaternion.setFromAxisAngle(axeX, angle).multiply(rotationDepart);
      }); // le filet pour voir qu'elle tourne
      boitier(faceArrivee, positions, y, profondeur, z + 0.1, 0.19, signe);

      if (pied !== undefined) {
        const longueur = y - pied;
        const tige2 = poser(new T.Mesh(new T.BoxGeometry(0.05, longueur, 0.07), laiton));
        const bague = poser(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.05, 24), laiton));
        tige2.position.set(sortieX + 0.17 * sens, pied + longueur / 2, z - 0.035);
        bague.rotation.z = QUART;
        bague.position.set(sortieX + 0.17 * sens, y, z);
        faceArrivee.add(tige2, bague);
      }

      if (verrou) {
        const pas = TOUR * DEMI;
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * 4 * TOUR - 2 * TOUR;
          pts.push(vecteur((t / TOUR) * pas, Math.cos(t) * 0.024, Math.sin(t) * 0.024));
        }
        const visSansFin = new T.Group();
        const spirale = poser(
          new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.0105, 8), laiton),
        );
        visSansFin.add(spirale);
        visSansFin.position.set(sortieX, y, z);
        faceArrivee.add(visSansFin);
        const petiteRoue = roue(DENTS_VIS, cuivre, 0.04);
        const roueY = y - DENTS_VIS * DEMI - 0.03;
        const bras = poser(new T.Mesh(pave(0.06, 0.26, 0.024, 0.03, 0.006), laiton));
        const dos = poser(new T.Mesh(pave(0.13, 0.2, 0.03, 0.03, 0.005), atelier.noyer));
        petiteRoue.position.set(sortieX, roueY, z);
        petiteRoue.children[0].rotation.z = QUART;
        bras.position.set(0, -0.09, 0.038);
        petiteRoue.add(bras);
        dos.position.set(sortieX, roueY + 0.045, z - 0.056);
        faceArrivee.add(petiteRoue, dos);
        const bout = poser(new T.Mesh(new T.CylinderGeometry(0.026, 0.03, 0.022, 26), acier));
        bout.rotation.x = QUART;
        bout.position.z = 0.068;
        petiteRoue.add(bout);
        tournent.push((angle) => {
          visSansFin.rotation.x = angle;
          petiteRoue.rotation.z = angle / DENTS_VIS;
        });
      }

      const liaison = {
        t: -1,
        w: 0,
        attente: 0,
        duree: 1,
        tour: null,
        suite: null,
        cran: 0,
        muet: 0,
      };

      liaison.poser = (angle) => {
        liaison.w = angle;
        for (const action of tournent) {
          action(angle);
        }
        liaison.tour?.(angle);
      };

      liaison.poser(0);
      liaison.total = tours * TOUR;

      liaison.lancer = (attente, duree, suite) => {
        liaison.attente = attente;
        liaison.duree = duree;
        liaison.suite = suite;
        liaison.t = 0;
      };

      liaison.fini = () => {
        liaison.t = -1;
        liaison.poser(liaison.total);
      };
      liens.push(liaison);
      return liaison;
    },
    // tuyau en verre, la lumière coule dedans
    tuyau({ face: k, y, x0: debutX, x1: finX, couleur, sort = false }) {
      const devant = face(k);
      const profondeur = TAILLE / 2 + 0.085;
      const courbure = 0.075;
      const sens = Math.sign(finX - debutX);

      const morceaux = [
        new T.LineCurve3(vecteur(debutX, y, profondeur), vecteur(finX - sens * courbure, y, profondeur)),
        new T.CubicBezierCurve3(
          vecteur(finX - sens * courbure, y, profondeur),
          vecteur(finX - sens * courbure * 0.4, y, profondeur),
          vecteur(finX, y, profondeur - courbure * 0.4),
          vecteur(finX, y, profondeur - courbure),
        ),
        new T.LineCurve3(vecteur(finX, y, profondeur - courbure), vecteur(finX, y, TAILLE / 2 - 0.03)),
      ];

      const courbe = new T.CurvePath();

      if (sort) {
        morceaux
          .reverse()
          .forEach((avance) =>
            courbe.add(
              avance.isLineCurve3
                ? new T.LineCurve3(avance.v2, avance.v1)
                : new T.CubicBezierCurve3(avance.v3, avance.v2, avance.v1, avance.v0),
            ),
          );
      } else {
        morceaux.forEach((avance) => courbe.add(avance));
      }

      const ETAPES = 48;
      const tube = (rayon, matiere) => new T.Mesh(new T.TubeGeometry(courbe, ETAPES, rayon, 18), matiere);

      const verre = poser(
        tube(
          0.036,
          new T.MeshPhysicalMaterial({
            color: '#f4e9da',
            roughness: 0.06,
            clearcoat: 1,
            transparent: true,
            opacity: 0.42,
          }),
        ),
      );

      const gris = tube(
        0.015,
        new T.MeshStandardMaterial({
          color: '#8d7a66',
          roughness: 0.7,
        }),
      );

      const plein = tube(
        0.024,
        new T.MeshStandardMaterial({
          color: couleur,
          emissive: couleur,
          emissiveIntensity: 1.1,
        }),
      );

      plein.geometry.setDrawRange(0, 0);
      devant.add(gris, plein, verre);

      const bagues = (positionX, longueur, rayonBague, axeX) => {
        const bague = poser(new T.Mesh(new T.CylinderGeometry(rayonBague, rayonBague, longueur, 28), laiton));
        if (axeX) {
          bague.rotation.z = QUART;
        } else {
          bague.rotation.x = QUART;
        }
        bague.position.set(positionX, y, axeX ? profondeur : TAILLE / 2 + 0.012);
        devant.add(bague);
      };

      bagues(debutX, 0.05, 0.062, true);
      bagues((debutX + finX - sens * courbure) / 2 + sens * 0.02, 0.028, 0.047, true);
      bagues(finX, 0.03, 0.075, false);

      const tete = new T.Sprite(
        new T.SpriteMaterial({
          map: lueur(couleur, 1).material.map,
          color: couleur,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: T.AdditiveBlending,
          toneMapped: false,
        }),
      );

      tete.scale.setScalar(0.3);
      tete.raycast = () => {};
      devant.add(tete);

      const liaison = {
        t: -1,
        attente: 0,
        duree: 1,
        image(k) {
          plein.geometry.setDrawRange(0, Math.round(k * ETAPES) * 18 * 6);
          tete.position.copy(courbe.getPointAt(k));
          tete.material.opacity = k < 1 ? 0.9 : 0;
        },
      };

      liaison.lancer = (attente, duree, suite) => {
        liaison.attente = attente;
        liaison.duree = duree;
        liaison.suite = suite;
        liaison.t = 0;
      };

      liaison.fini = () => {
        liaison.t = -1;
        liaison.image(1);
      };
      jets.push(liaison);
      return liaison;
    },
    image(dt) {
      for (const liaison of liens) {
        if (liaison.t < 0) continue;
        if (liaison.attente > 0) {
          liaison.attente -= dt;
          continue;
        }
        liaison.t = Math.min(1, liaison.t + dt / liaison.duree);
        liaison.poser(liaison.total * lisse(liaison.t));
        const cran = Math.floor(liaison.w / 0.9);

        if (cran !== liaison.cran) {
          liaison.cran = cran;
          if ((liaison.muet -= 1) <= 0) {
            liaison.muet = 2;
            son('pose', 0.13, 2.7);
          }
        }

        if (liaison.t >= 1) {
          liaison.t = -1;
          liaison.suite?.();
        }
      }

      for (const liaison of jets) {
        if (liaison.t < 0) continue;
        if (liaison.attente > 0) {
          liaison.attente -= dt;
          continue;
        }
        liaison.t = Math.min(1, liaison.t + dt / liaison.duree);
        liaison.image(liaison.t);
        if (liaison.t >= 1) {
          liaison.t = -1;
          liaison.suite?.();
        }
      }
    },
    tomber(duree) {
      tout.position.y = -duree;
    },
    retirer() {
      tout.removeFromParent();
    },
  };
}
