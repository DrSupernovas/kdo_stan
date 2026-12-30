// énigmes du 2e et du 3e paquet, une par côté
import * as T from './lib/three.module.js';
import { creerTrappe } from './trappe.js';
import { creerAtelier } from './atelier.js';
import { creerMecanique } from './mecanique.js';
import { balance, chapeaux, ficelles, paires } from './cotes.js';

const TOUR = Math.PI * 2;
const QUART = Math.PI / 2;
const borne = (x) => Math.min(1, Math.max(0, x));
const doux = (x) => x * x * (3 - 2 * x);
const vers = (valeur, but, dt, v) => valeur + (but - valeur) * Math.min(1, dt * v);

export function creerCouche({ paquet, S: TAILLE, aniso, son, consigne, n: numero }) {
  const repos = paquet.rotation.y;
  const HAUTEUR_COULISSEAU = 0.86;
  const panneaux = [];
  const atelier = creerAtelier(aniso);
  const { image, poser, muet, laiton, acier, laque, pave, plaquer, lueur, teinter } = atelier;

  const mecanique = creerMecanique({
    paquet,
    S: TAILLE,
    A: atelier,
    son,
  });

  const relier = (de, vers, bas, dents, signe) =>
    mecanique.lier({
      de,
      vers,
      signe,
      x: 1,
      bas,
      dents,
      arrivee: {
        x: -0.72,
        y: 1.82,
        z: TAILLE / 2 + 0.435,
        z0: TAILLE / 2 + 0.2,
        xb: 0,
        pied: 1.7,
      },
    });

  const boisPeint = (color) =>
    new T.MeshPhysicalMaterial({
      map: atelier.erable.map,
      color,
      roughness: 0.38,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });

  function panneau(k, aide, trouDroite, profond) {
    const face = new T.Group();
    const cadre = new T.Group();
    face.rotation.y = k * QUART;
    paquet.add(face);
    cadre.position.set(0, HAUTEUR_COULISSEAU, TAILLE / 2 + 0.05);
    cadre.scale.setScalar(1.3);
    face.add(cadre);
    atelier.cadre(cadre, {
      avant: profond ? 0.27 : 0.06,
      trou: trouDroite,
    });

    const lui = {
      g: cadre,
      k,
      aide,
      fait: false,
      volet: null,
      ouvert: true,
      image() {},
      essai: {},
    };

    lui.gagne = () => {
      if (lui.fait) return;
      lui.fait = true;
      son('ding', 0.7);
      const suivant = panneaux.find((autre) => !autre.ouvert);

      if (suivant) {
        // ses roues tournent, et ouvrent la trappe d'un autre côté
        lui.lien.lancer(0.1, 4.5, () => {
          son('couvercle', 0.4, 1.7);
          suivant.ouvert = true;
          suivant.volet.ouvrir(0.01);
          dire();
        });
      } else {
        finDans = Math.max(...panneaux.map((autre) => autre.devisser?.() ?? 0));
      }

      dire();
    };

    lui.fermer = () => {
      lui.ouvert = false;

      lui.volet = creerTrappe({
        parent: cadre,
        z: 0.3,
        sol: (HAUTEUR_COULISSEAU - 0.55 * 1.3) / 1.43,
        laiton,
        image,
        poser,
        son,
      });
    };

    if (profond) {
      const vis = [];

      for (const x of [-0.66, 0.66]) {
        for (const y of [-0.6, 0.6]) {
          const vis2 = new T.Group();
          const tete = poser(new T.Mesh(new T.CylinderGeometry(0.04, 0.046, 0.024, 30), laiton));

          const fente = new T.Mesh(
            new T.BoxGeometry(0.062, 0.011, 0.004),
            new T.MeshStandardMaterial({
              color: '#5a3510',
              roughness: 0.8,
            }),
          );

          const tige = poser(new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.14, 16), acier));
          tete.rotation.x = tige.rotation.x = QUART;
          tete.position.z = 0.012;
          tige.position.z = -0.07;
          fente.position.z = 0.0245;
          vis2.add(tete, fente, tige);
          vis2.position.set(x, y, 0.272);
          vis2.rotation.z = x * 3 + y;
          cadre.add(vis2);

          vis.push({
            m: vis2,
            y,
            r: vis2.rotation.z,
            d: vis.length * 0.24,
            t: 0,
          });
        }
      }

      let t = -1;
      lui.devisser = () => {
        t = 0;
        return 1.95;
      };

      lui.vis = (dt) => {
        if (t < 0) return;
        t += dt;

        for (const v of vis) {
          const avant = v.t;
          v.t = Math.max(0, t - 0.25 - v.d);
          const k = borne(v.t / 0.6);
          const chute = Math.max(0, v.t - 0.62);
          if (!avant && v.t) {
            son('deplie', 0.22, 2.2);
          }
          v.m.rotation.z = v.r + 5 * Math.PI * k;
          v.m.position.z = 0.272 + 0.15 * k + chute * 0.5;
          v.m.position.y = v.y - 4 * chute * chute;
          v.m.visible = chute < 0.9;
          if (avant < 0.95 && v.t >= 0.95) {
            son('pose', 0.22, 2);
          }
        }
      };
    } // les 4 vis des panneaux à trappe

    panneaux.push(lui);
    return lui;
  }

  // un côté fermé, qu'une autre énigme doit ouvrir
  function panneauFerme(k, phrase) {
    const lui = panneau(
      k,
      () => (!lui.ouvert ? "C'est bien fermé…" : lui.fait ? '' : phrase),
      undefined,
      true,
    );
    return lui;
  }

  function ajouterCote(k, phrase, enigme) {
    const lui = panneauFerme(k, phrase);
    enigme(lui, { atelier, geste, son });
    lui.fermer();
    return lui;
  }

  const geste = (objet, action) => {
    objet.traverse((options) => {
      options.userData.geste = action;
    });
    return objet;
  };

  const ici = new T.Vector3();
  const plan = new T.Plane();
  const nor = new T.Vector3();

  const surPanneau = (rayon, groupe) => {
    groupe.updateWorldMatrix(true, false);
    nor.set(0, 0, 1).transformDirection(groupe.matrixWorld);
    plan.setFromNormalAndCoplanarPoint(nor, groupe.localToWorld(ici.set(0, 0, 0.09)));
    const visee = rayon.ray.intersectPlane(plan, ici);
    return visee ? groupe.worldToLocal(visee.clone()) : null;
  };

  if (numero === 1) {
    // derrière : les blocs, il faut sortir la pièce dorée
    const CASE = 0.168;
    const premier = panneau(2, () => (premier.fait ? '' : 'Fais sortir la pièce dorée'), [-0.004, 0.172]);

    const BLOCS = [
      [2, 0, 2, 0],
      [4, 0, 2, 0],
      [2, 5, 3, 1],
      [5, 2, 3, 0],
      [0, 3, 3, 0],
      [1, 4, 2, 1],
      [0, 2, 3, 1],
      [0, 0, 2, 1],
      [4, 2, 3, 0],
      [3, 1, 2, 0],
      [2, 3, 2, 1],
    ];

    const COUL = ['#f0453a', '#ff86b8', '#ff9a2e', '#fff6e6', '#ff6fae'];

    const damier = new T.Mesh(
      plaquer(new T.ShapeGeometry(atelier.rond(1.03, 1.03, 0.03)), 1.03, 1.03),
      new T.MeshPhysicalMaterial({
        roughness: 0.55,
        clearcoat: 0.3,
        map: image(1024, 1024, (ctx, longueur) => {
          ctx.drawImage(atelier.erable.map.image, 0, 0, longueur, longueur);
          const dessine = (longueur * (6 * CASE)) / 1.03;
          const marge = (longueur - dessine) / 2;

          for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 6; j++) {
              ctx.fillStyle = (i + j) % 2 ? 'rgba(110,55,15,.16)' : 'rgba(255,240,205,.16)';
              ctx.fillRect(marge + (i * dessine) / 6, marge + (j * dessine) / 6, dessine / 6, dessine / 6);
              ctx.fillStyle = 'rgba(90,40,8,.35)';
              ctx.beginPath();
              ctx.arc(marge + ((i + 0.5) * dessine) / 6, marge + ((j + 0.5) * dessine) / 6, 6, 0, 7);
              ctx.fill();
            }
          }
        }),
      }),
    );

    damier.position.z = 0.022;
    damier.receiveShadow = true;
    premier.g.add(damier);

    const fleche = poser(
      new T.Mesh(
        new T.ExtrudeGeometry(
          new T.Shape([new T.Vector2(0, 0.045), new T.Vector2(0.06, 0), new T.Vector2(0, -0.045)]),
          {
            depth: 0.012,
            bevelEnabled: false,
          },
        ),
        laiton,
      ),
    );

    fleche.position.set(0.548, 0.5 * CASE, 0.022);
    premier.g.add(fleche);
    const etoile = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const rotation = QUART + (i * TOUR) / 10;
      const creux = i % 2 ? 0.02 : 0.046;
      etoile[i ? 'lineTo' : 'moveTo'](Math.cos(rotation) * creux, Math.sin(rotation) * creux);
    }
    etoile.closePath();

    const or = new T.MeshPhysicalMaterial({
      color: '#ffb81f',
      metalness: 0.7,
      roughness: 0.16,
      clearcoat: 1,
      emissive: '#b86a00',
      emissiveIntensity: 0.4,
    });

    const halo = lueur('#ffcf5a', 0.62);

    const blocs = BLOCS.map(([ligne, col, longueur, v], i) => {
      const barre = new T.Group();
      const largeur = (v ? 1 : longueur) * CASE - 0.012;
      const hauteur = (v ? longueur : 1) * CASE - 0.012;
      barre.add(
        poser(
          new T.Mesh(pave(largeur, hauteur, 0.095, 0.04, 0.018), i ? boisPeint(COUL[(i * 2 + v) % 5]) : or),
        ),
      );

      if (!i) {
        const etoile2 = poser(
          new T.Mesh(
            new T.ExtrudeGeometry(etoile, {
              depth: 0.012,
              bevelEnabled: true,
              bevelSize: 0.004,
              bevelThickness: 0.004,
              bevelSegments: 2,
            }),
            laque('#fff3c4'),
          ),
        );

        etoile2.position.z = 0.1;
        halo.position.z = 0.0965;
        halo.material.opacity = 0.4;
        barre.add(etoile2, halo);
      } else {
        for (let k = 0; k < longueur; k++) {
          const clou = poser(new T.Mesh(new T.SphereGeometry(0.017, 16, 10), laiton));
          clou.scale.z = 0.5;
          clou.position.set(
            v ? 0 : (k - (longueur - 1) / 2) * CASE,
            v ? (k - (longueur - 1) / 2) * CASE : 0,
            0.095,
          );
          barre.add(clou);
        }
      }

      premier.g.add(barre);

      return {
        i,
        m: barre,
        r: ligne,
        c: col,
        L: longueur,
        v,
        p: v ? ligne : col,
        a: v ? ligne : col,
        prise: false,
      };
    });

    const libre = (bloc, pas) => {
      const pris = new Set();

      for (const autre of blocs) {
        if (autre !== bloc) {
          for (let i = 0; i < autre.L; i++) {
            pris.add(autre.v ? `${autre.p + i},${autre.c}` : `${autre.r},${autre.p + i}`);
          }
        }
      }

      let place = bloc.p;

      for (;;) {
        const arrivee = place + pas;
        const bout = pas < 0 ? arrivee : arrivee + bloc.L - 1;
        if (bout < 0 || bout > 5 || pris.has(bloc.v ? `${bout},${bloc.c}` : `${bloc.r},${bout}`))
          return place;
        place = arrivee;
      }
    };

    const caler = (bloc, place) => {
      const avant = bloc.p;
      bloc.p = place;
      if (avant !== place) {
        son('pose', 0.3, 1.3);
      }
      if (bloc.i === 0 && bloc.p === 4) {
        bloc.sort = 0;
        premier.gagne();
      }
    };

    for (const bloc of blocs) {
      bloc.m.traverse((place) => {
        place.userData.tire = {
          bas(point) {
            bloc.prise = true;
            bloc.d0 = point;
            bloc.min = libre(bloc, -1);
            bloc.max = libre(bloc, 1);
            bloc.p0 = bloc.p;
            bloc.but = bloc.p;
          },
          glisse(point) {
            bloc.but = Math.max(
              bloc.min,
              Math.min(bloc.max, bloc.p0 + (bloc.v ? bloc.d0.y - point.y : point.x - bloc.d0.x) / CASE),
            );
          },
          haut() {
            bloc.prise = false;
            caler(bloc, Math.round(bloc.but));
          },
        };
      });
    }

    premier.image = (dt) => {
      for (const bloc of blocs) {
        bloc.a = vers(bloc.a, bloc.prise ? bloc.but : bloc.p, dt, 22);
        let x = bloc.v ? bloc.c + 0.5 : bloc.a + bloc.L / 2;
        let y = bloc.v ? bloc.a + bloc.L / 2 : bloc.r + 0.5;
        let z = 0.024;

        if (bloc.sort !== undefined) {
          bloc.sort += dt;
          const k = doux(borne(bloc.sort / 1.1));
          x += 1.75 * k;
          halo.material.opacity = 0.4 + 0.5 * k;
        }

        bloc.m.position.set((x - 3) * CASE, (3 - y) * CASE, z);
      }
    };

    premier.lien = relier(2, 1, 1.235, [20, 14], 'trefle'); // la pièce fait tourner la première roue
    premier.etat = () => blocs.map((element) => element.p);

    premier.remet = (places, fait) => {
      blocs.forEach((bloc, i) => {
        bloc.p = bloc.a = places[i];
      });
      if (fait) {
        blocs[0].sort = 9;
      }
    };

    premier.essai = {
      type: 'blocs',
      blocs,
      libre,
      caler,
    };

    // les côtés
    ajouterCote(1, 'Équilibre la balance', balance).lien = relier(1, 3, 0.55, [14, 20, 16], 'lune');
    ajouterCote(3, 'Démêle les ficelles', ficelles).lien = relier(3, 0, 0.9, [18, 12, 16], 'eclair');

    // devant : ranger les billes par couleur
    const second = panneauFerme(0, 'Une seule couleur par tube');

    const REMPLISSAGE = [[1, 2, 1, 0], [3, 2, 3, 0], [2, 3, 2, 1], [0, 1, 0, 3], [], []];
    const TEINTES = ['#f0322c', '#ffbe1a', '#13a890', '#ff5fae'];

    const verre = new T.MeshPhysicalMaterial({
      color: '#e6f3f2',
      transparent: true,
      opacity: 0.3,
      roughness: 0.04,
      clearcoat: 1,
      depthWrite: false,
      side: T.DoubleSide,
    });

    const vide = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const billes = TEINTES.map(
      (couleur) =>
        new T.MeshPhysicalMaterial({
          roughness: 0.12,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          map: image(512, 256, (ctx, largeur, hauteur) => {
            ctx.fillStyle = couleur;
            ctx.fillRect(0, 0, largeur, hauteur);

            for (let k = 0; k < 16; k++) {
              ctx.strokeStyle = k % 3 ? teinter(couleur, k % 2 ? 0.55 : -0.3) : '#ffffff';
              ctx.globalAlpha = 0.28 + Math.random() * 0.35;
              ctx.lineWidth = 5 + Math.random() * 20;
              ctx.beginPath();
              const y = Math.random() * hauteur;
              const phase = Math.random() * 6;
              for (let u = -20; u <= largeur + 20; u += 20) {
                ctx.lineTo(u, y + Math.sin((u / 81.5) * 1 + phase) * 34 + Math.sin(u / 40.7 + phase) * 12);
              }
              ctx.stroke();
            }

            ctx.globalAlpha = 1;
          }),
        }),
    );

    const reflet = new T.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });

    {
      const mur = new T.Mesh(
        plaquer(new T.ShapeGeometry(atelier.rond(1.215, 1.095, 0.01)), 1.215, 1.095),
        new T.MeshStandardMaterial({
          roughness: 0.8,
          map: image(768, 700, (ctx, largeur, hauteur) => {
            const degrade = ctx.createRadialGradient(
              largeur / 2,
              hauteur * 0.45,
              30,
              largeur / 2,
              hauteur / 2,
              560,
            );

            degrade.addColorStop(0, '#fff3d2');
            degrade.addColorStop(1, '#f0c887');
            ctx.fillStyle = degrade;
            ctx.fillRect(0, 0, largeur, hauteur);
            ctx.fillStyle = 'rgba(190,120,40,.22)';

            for (let i = 0; i < 9; i++) {
              for (let j = 0; j < 9; j++) {
                ctx.beginPath();
                ctx.arc(i * 96 + (j % 2) * 48, j * 88 + 20, 6, 0, 7);
                ctx.fill();
              }
            }
          }),
        }),
      );

      mur.position.z = 0.022;
      mur.receiveShadow = true;
      second.g.add(mur);

      for (const [y, hauteur] of [
        [-0.49, 0.11],
        [0.2, 0.05],
      ]) {
        const planche = poser(new T.Mesh(pave(1.2, hauteur, 0.2, 0.02, 0.008), atelier.noyer));
        planche.position.set(0, y, 0.02);
        second.g.add(planche);
      }
    }

    let choisi = -1;
    const tubeX = (i) => (i - 2.5) * 0.19;
    const billeY = (j) => -0.375 + 0.152 * j;

    const tubes = REMPLISSAGE.map((tube, i) => {
      const eprouvette = new T.Mesh(new T.CylinderGeometry(0.087, 0.087, 0.7, 40, 1, true), verre);
      const fond = new T.Mesh(new T.SphereGeometry(0.087, 32, 14, 0, TOUR, QUART, QUART), verre);
      const anneau = poser(new T.Mesh(new T.TorusGeometry(0.089, 0.013, 14, 44), laiton));
      const fond2 = new T.Mesh(new T.CylinderGeometry(0.0885, 0.0885, 0.56, 6, 1, true, -0.62, 0.2), reflet);
      const zoneClic = new T.Mesh(new T.BoxGeometry(0.186, 1.05, 0.2), vide);
      eprouvette.position.set(tubeX(i), -0.02, 0.13);
      fond2.position.set(tubeX(i), -0.03, 0.13);
      second.g.add(muet(fond2));
      fond.position.set(tubeX(i), -0.37, 0.13);
      anneau.position.set(tubeX(i), 0.33, 0.13);
      anneau.rotation.x = QUART;
      zoneClic.position.set(tubeX(i), 0, 0.13);
      second.g.add(eprouvette, fond, anneau, zoneClic);
      geste(zoneClic, () => toucher(i));

      return tube.map((t, j) => {
        const boule = poser(new T.Mesh(new T.SphereGeometry(0.0745, 36, 24), billes[t]));
        boule.rotation.set(Math.random() * 6, Math.random() * 6, 0);
        boule.position.set(tubeX(i), billeY(j), 0.13);
        second.g.add(boule);
        return {
          t,
          m: boule,
          route: [],
        };
      });
    });

    const haut = (i) => tubes[i][tubes[i].length - 1];

    function toucher(i) {
      if (choisi < 0) {
        if (tubes[i].length) {
          choisi = i;
          haut(i).route = [[tubeX(i), 0.43]];
          son('pose', 0.25, 2);
        }
        return;
      }

      const depuis = choisi;
      const bille = haut(depuis);
      choisi = -1;

      if (i !== depuis && tubes[i].length < 4 && (!tubes[i].length || haut(i).t === bille.t)) {
        tubes[depuis].pop();
        tubes[i].push(bille);
        bille.route = [
          [tubeX(depuis), 0.43],
          [tubeX(i), 0.43],
          [tubeX(i), billeY(tubes[i].length - 1)],
        ];
        bille.son = true;
        if (second.bon()) {
          setTimeout(second.gagne, 700);
        }
      } else {
        bille.route = [[tubeX(depuis), billeY(tubes[depuis].length - 1)]];
        if (i !== depuis) {
          son('pose', 0.3, 0.7);
        }
      }
    }

    second.image = (dt) => {
      for (const tube of tubes) {
        for (const bille of tube) {
          let vitesse = dt * 3.6;

          while (bille.route.length && vitesse > 0) {
            const [x, y] = bille.route[0];
            const position = bille.m.position;
            const reste = Math.hypot(x - position.x, y - position.y);

            if (reste <= vitesse) {
              position.x = x;
              position.y = y;
              vitesse -= reste;
              bille.route.shift();
              if (!bille.route.length && bille.son) {
                bille.son = false;
                son('pose', 0.35, 1.8);
              }
            } else {
              position.x += ((x - position.x) / reste) * vitesse;
              position.y += ((y - position.y) / reste) * vitesse;
              bille.m.rotation.z -= ((x - position.x) / reste) * vitesse * 9;
              bille.m.rotation.x -= ((y - position.y) / reste) * vitesse * 9;
              vitesse = 0;
            }
          }
        }
      }
    };

    second.bon = () =>
      tubes.every(
        (tube) => !tube.length || (tube.length === 4 && tube.every((bille) => bille.t === tube[0].t)),
      );
    second.etat = () => tubes.map((tube) => tube.map((element) => element.t));

    second.remet = (rangement) => {
      const sac = tubes.flat();

      rangement.forEach((types, i) => {
        tubes[i] = types.map((t, j) => {
          const bille = sac.splice(
            sac.findIndex((x) => x.t === t),
            1,
          )[0];
          bille.route = [];
          bille.m.position.set(tubeX(i), billeY(j), 0.13);
          return bille;
        });
      });
    };

    second.essai = {
      type: 'tubes',
      tubes,
      toucher,
    };
    second.fermer();
  } else {
    // derrière : la chanson au xylophone
    const premier = panneau(2, () => (premier.fait ? '' : 'Joue la chanson du jour'));
    const AIR = [0, 0, 1, 0, 3, 2, 0, 0, 1, 0, 4, 3];
    const DEMI = [0, 2, 4, 5, 7, 9];
    const TEINTES = ['#f0322c', '#ff8a1f', '#ffc928', '#2fb866', '#1f9fd0', '#ff5fae'];

    {
      const mur = poser(new T.Mesh(pave(1.18, 1.06, 0.02, 0.04, 0.006), atelier.erable));
      mur.position.z = 0.018;
      premier.g.add(mur);

      for (const signe of [-1, 1]) {
        const rail = poser(new T.Mesh(pave(1.16, 0.06, 0.05, 0.02, 0.01), atelier.noyer));
        rail.position.set(0, -0.09 + signe * 0.24, 0.036);
        rail.rotation.z = -signe * 0.075;
        premier.g.add(rail);
      }
    }

    let position = 0;
    let faux = 0;

    const lames = TEINTES.map((couleur, i) => {
      const hauteur = 0.86 - i * 0.062;
      const lame = new T.Group();
      const plaque = poser(new T.Mesh(pave(0.158, hauteur, 0.05, 0.05, 0.016), laque(couleur)));
      const lueurCloche = lueur(couleur, 0.5);
      lame.add(plaque);

      for (const signe of [-1, 1]) {
        const clou = poser(new T.Mesh(new T.CylinderGeometry(0.021, 0.021, 0.014, 24), laiton));
        clou.rotation.x = QUART;
        clou.position.set(0, signe * (hauteur / 2 - 0.1), 0.056);
        lame.add(clou);
      }

      lueurCloche.scale.y = 2.2;
      lueurCloche.position.z = 0.07;
      lame.add(lueurCloche);
      lame.position.set((i - 2.5) * 0.185, -0.09, 0.085);
      premier.g.add(lame);

      const cloche = {
        m: lame,
        b: plaque,
        l2: lueurCloche,
        t: 9,
      };

      geste(lame, () => {
        cloche.t = 0;
        son('note', 0.9, 2 ** (DEMI[i] / 12));
        if (premier.fait || position >= AIR.length) return;

        if (AIR[position] === i) {
          if (++position === AIR.length) {
            setTimeout(premier.gagne, 700);
          }
        } else {
          faux = 0.5;
          position = i === AIR[0] ? 1 : 0;
        }
      });

      return cloche;
    });

    const lampes = AIR.map((rien, i) => {
      const anneau = poser(new T.Mesh(new T.TorusGeometry(0.026, 0.008, 10, 28), laiton));
      const ampoule = new T.Mesh(new T.SphereGeometry(0.024, 20, 14), laque('#8a6a4c'));
      const halo = lueur('#ffcf4a', 0.17);
      anneau.position.set((i - 5.5) * 0.092, 0.46, 0.042);
      ampoule.position.copy(anneau.position);
      halo.position.copy(anneau.position);
      halo.position.z += 0.03;
      ampoule.userData.h = halo;
      premier.g.add(anneau, ampoule, halo);
      return ampoule;
    });

    premier.image = (dt) => {
      faux -= dt;

      for (const lampe of lames) {
        lampe.t += dt;
        lampe.m.position.z =
          0.085 - 0.028 * Math.exp(-lampe.t * 14) + 0.008 * Math.sin(lampe.t * 90) * Math.exp(-lampe.t * 7);
        lampe.l2.material.opacity = 0.8 * Math.exp(-lampe.t * 4);
      }

      lampes.forEach((cloche, i) => {
        const couleur = faux > 0 ? '#f0322c' : i < position ? '#ffc928' : '#8a6a4c';
        cloche.userData.h.material.color.set(couleur);
        cloche.userData.h.material.opacity = faux > 0 || i < position ? 0.9 : 0;
        cloche.material.color.set(couleur);
        cloche.material.emissive.set(couleur);
        cloche.material.emissiveIntensity = faux > 0 || i < position ? 0.8 : 0;
      });
    };

    premier.lien = relier(2, 3, 0.55, [16, 22, 16, 14], 'losange');
    premier.bon = () => position >= AIR.length;
    premier.etat = () => position;

    premier.remet = (notes) => {
      position = notes;
    };

    premier.essai = {
      type: 'air',
      lames,
      AIR,
      coup() {
        const { x, y } = lames[AIR[position]].m.position;
        return { x, y, t: 0.3, z: 0.2 };
      },
    };

    // à gauche : les trois anneaux
    const second = panneauFerme(3, "Remets sa tête à l'endroit");

    const LIENS = [
      [1, 1, 0],
      [-1, 1, 1],
      [0, -1, 1],
    ];

    const tete = image(1536, 1536, (ctx) => {
      // l'image des anneaux
      ctx.scale(1.5, 1.5);
      const hasard = (graine) => {
        const v = Math.sin(graine * 47.3) * 9134.7;
        return v - Math.floor(v);
      };
      let degrade = ctx.createRadialGradient(512, 512, 120, 512, 512, 520);
      degrade.addColorStop(0, '#fff6d8');
      degrade.addColorStop(0.6, '#ffe0a0');
      degrade.addColorStop(1, '#ffb74a');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.fillStyle = 'rgba(255,255,255,.4)';

      for (let i = 0; i < 18; i++) {
        const rotation = (i * TOUR) / 18;
        ctx.beginPath();
        ctx.moveTo(512, 512);
        ctx.arc(512, 512, 540, rotation, rotation + TOUR / 36);
        ctx.fill();
      }

      for (let i = 0; i < 54; i++) {
        const rotation = i * 2.4;
        const distance = 318 + hasard(i) * 178;
        ctx.save();
        ctx.translate(512 + Math.cos(rotation) * distance, 512 + Math.sin(rotation) * distance);
        ctx.rotate(hasard(i + 80) * 6);
        ctx.fillStyle = ['#ff4f93', '#13a890', '#f0322c', '#ffffff', '#ff9a2e'][i % 5];

        if (i % 3) {
          ctx.beginPath();
          ctx.roundRect(-14, -5, 28, 10, 4);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, 7);
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = 'rgba(120,50,0,.45)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      degrade = ctx.createRadialGradient(430, 500, 30, 512, 600, 320);
      degrade.addColorStop(0, '#fff2a6');
      degrade.addColorStop(0.55, '#ffcb35');
      degrade.addColorStop(1, '#f08f12');
      ctx.fillStyle = degrade;
      ctx.beginPath();
      ctx.arc(512, 600, 285, 0, 7);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(512, 44);
      ctx.lineTo(322, 392);
      ctx.quadraticCurveTo(512, 462, 702, 392);
      ctx.closePath();
      degrade = ctx.createLinearGradient(330, 0, 700, 0);
      degrade.addColorStop(0, '#a3121c');
      degrade.addColorStop(0.38, '#ff5a50');
      degrade.addColorStop(1, '#b0141f');
      ctx.shadowColor = 'rgba(90,20,0,.5)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = degrade;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.clip();
      ctx.lineWidth = 30;
      ctx.strokeStyle = '#fff3d6';

      for (const y of [170, 262, 354]) {
        ctx.beginPath();
        ctx.moveTo(300, y);
        ctx.quadraticCurveTo(512, y + 62, 724, y);
        ctx.stroke();
      }

      ctx.restore();

      for (let i = 0; i < 26; i++) {
        const rotation = (i * TOUR) / 26;
        ctx.strokeStyle = i % 2 ? '#ffd84a' : '#ffa51f';
        ctx.lineWidth = 13;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(512, 58);
        ctx.lineTo(512 + Math.cos(rotation) * 46, 58 + Math.sin(rotation) * 46);
        ctx.stroke();
      }

      for (const rotation of [405, 619]) {
        ctx.fillStyle = '#3a1a08';
        ctx.beginPath();
        ctx.ellipse(rotation, 556, 36, 52, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(rotation - 11, 536, 13, 17, 0, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rotation + 13, 578, 6, 0, 7);
        ctx.fill();
      }

      for (const rotation of [318, 706]) {
        degrade = ctx.createRadialGradient(rotation, 662, 4, rotation, 662, 58);
        degrade.addColorStop(0, 'rgba(255,90,90,.75)');
        degrade.addColorStop(1, 'rgba(255,90,90,0)');
        ctx.fillStyle = degrade;
        ctx.fillRect(rotation - 60, 602, 120, 120);
      }

      ctx.beginPath();
      ctx.moveTo(382, 668);
      ctx.quadraticCurveTo(512, 706, 642, 668);
      ctx.quadraticCurveTo(622, 812, 512, 812);
      ctx.quadraticCurveTo(402, 812, 382, 668);
      ctx.fillStyle = '#7a1420';
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#ff6f7d';
      ctx.beginPath();
      ctx.ellipse(512, 806, 82, 46, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(380, 660, 264, 36);
      ctx.restore();
      ctx.strokeStyle = '#3a1a08';
      ctx.lineWidth = 13;
      ctx.lineJoin = 'round';
      ctx.stroke();
    });

    {
      const mur = poser(new T.Mesh(pave(1.19, 1.07, 0.02, 0.03, 0.005), atelier.erable));
      mur.position.z = 0.016;
      second.g.add(mur);

      for (let i = 0; i < 8; i++) {
        const rotation = (i * TOUR) / 8;
        const repere = poser(new T.Mesh(new T.ConeGeometry(0.018, 0.045, 3), laiton));
        repere.position.set(Math.sin(rotation) * 0.553, Math.cos(rotation) * 0.553, 0.05);
        repere.rotation.z = Math.PI - rotation;
        if (Math.abs(repere.position.y) < 0.53) {
          second.g.add(repere);
        }
      }
    }

    const PERLE = new T.SphereGeometry(0.0085, 8, 6);
    const RAYONS = [
      [0.36, 0.52],
      [0.2, 0.355],
      [0, 0.195],
    ];

    const anneaux = RAYONS.map(([dedans, dehors], i) => {
      const rondelle = new T.Group();
      const geometrie = new T.RingGeometry(dedans, dehors, 72);
      const positions = geometrie.attributes.position;
      const uvs = geometrie.attributes.uv;
      for (let k = 0; k < positions.count; k++) {
        uvs.setXY(k, positions.getX(k) / 1.04 + 0.5, positions.getY(k) / 1.04 + 0.5);
      }

      const disque = poser(
        new T.Mesh(
          geometrie,
          new T.MeshPhysicalMaterial({
            map: tete,
            color: '#e6dfd6',
            roughness: 0.4,
            clearcoat: 0.8,
            clearcoatRoughness: 0.12,
          }),
        ),
      );

      const z = 0.075 + i * 0.036;
      disque.position.z = z;
      const tranche = poser(new T.Mesh(new T.CylinderGeometry(dehors, dehors + 0.004, 0.048, 96), laiton));
      tranche.rotation.x = QUART;
      tranche.position.z = z - 0.025;
      const bord = poser(new T.Mesh(new T.TorusGeometry(dehors - 0.002, 0.0105, 14, 110), laiton));
      bord.position.z = z;

      for (let k = 0; k < Math.round(dehors * 90); k++) {
        const rotation = (k * TOUR) / Math.round(dehors * 90);
        const piece = new T.Mesh(PERLE, laiton);
        piece.position.set(
          Math.cos(rotation) * (dehors + 0.003),
          Math.sin(rotation) * (dehors + 0.003),
          z - 0.02,
        );
        rondelle.add(muet(piece));
      }

      rondelle.add(tranche, disque, bord);
      second.g.add(rondelle);
      const anneau = {
        m: rondelle,
        q: 0,
        a: 0,
      };

      geste(rondelle, () => {
        tourner(i);
        son('pose', 0.4, 1.1);
        if (anneaux.every((rayon) => rayon.q % 8 === 0)) {
          setTimeout(second.gagne, 600);
        }
      });

      return anneau;
    });

    function tourner(i) {
      LIENS[i].forEach((sens, k) => {
        anneaux[k].q += sens;
      });
    }

    for (const [i, fleche] of [
      [0, 3],
      [1, 5],
      [2, 6],
    ]) {
      for (let k = 0; k < fleche; k++) {
        tourner(i);
      }
    }

    for (const anneau of anneaux) {
      anneau.a = anneau.q;
    }

    second.image = (dt) => {
      for (const anneau of anneaux) {
        anneau.a = vers(anneau.a, anneau.q, dt, 9);
        anneau.m.rotation.z = (-anneau.a * TOUR) / 8;
      }
    };

    second.bon = () => anneaux.every((anneau) => anneau.q % 8 === 0);
    second.etat = () => anneaux.map((element) => ((element.q % 8) + 8) % 8);
    second.remet = (valeurs) =>
      anneaux.forEach((anneau, i) => {
        anneau.q = anneau.a = valeurs[i];
      });

    second.essai = {
      type: 'anneaux',
      anneaux,
      LIENS,
      tourner,
    };

    second.fermer();
    second.lien = relier(3, 1, 1.0, [22, 16], 'lune');

    // les deux derniers
    ajouterCote(1, 'Remets chaque chapeau sur sa couleur', chapeaux).lien = relier(
      1,
      0,
      0.7,
      [14, 14, 20],
      'trefle',
    );
    ajouterCote(0, 'Retrouve les paires', paires);
  }

  for (const lui of panneaux) {
    lui.image(1);
  }

  // souris et doigt
  const DEVANT = -0.3;
  let prise = null;
  let touche = null;
  let cote = 0;
  let angle = repos;
  let veut = DEVANT;
  let depart = 0;
  let departX = 0;
  let departY = 0;
  let bouge = false;
  let fin = -1;
  let k = 0;
  let vie = 0;
  let finDans = 0;
  let actif = true;

  function dire() {
    if (fin >= 0 || panneaux.every((autre) => autre.fait)) {
      consigne('');
      return;
    }
    const panneau2 = panneaux.find((autre) => autre.k === ((-cote % 4) + 4) % 4);
    const reste = panneaux.find((autre) => !autre.fait);

    consigne(!panneau2.fait ? panneau2.aide() : reste?.ouvert ? "Clac ! Quelque chose s'est ouvert…" : '');
  }

  const fait = (lui) => lui.fait || !!lui.bon?.();

  function ranger() {
    paquet.rotation.y = repos;
    k = 0;
    actif = false;
    mecanique.retirer();
    panneaux.forEach((lui) => lui.g.parent.removeFromParent());
  }

  return {
    // pour la sauvegarde
    get etat() {
      return {
        c: cote,
        p: panneaux.map((lui) => [lui.etat(), +fait(lui)]),
      };
    },
    get resolu() {
      return !actif || fin >= 0 || panneaux.every(fait);
    },
    ranger,
    remettre(sauvegarde) {
      k = 1;
      vie = 2;
      cote = sauvegarde.c;
      angle = veut = DEVANT + cote * QUART;
      panneaux.forEach((lui, i) => {
        const [jeu, fini] = sauvegarde.p[i];
        lui.fait = !!fini;
        lui.remet(jeu, lui.fait);
        if (i && panneaux[i - 1].fait) {
          panneaux[i - 1].lien.fini();
          lui.ouvert = true;
          lui.volet.ouverte();
        }
      });
    },
    get cle() {
      const courant = panneaux.find((autre) => autre.k === ((-cote % 4) + 4) % 4);
      const reste = panneaux.some((signature) => !signature.fait);

      return !reste ? 'papier' : courant.fait ? 'signe' : courant.ouvert ? courant.essai.type : 'trappe';
    },
    n: numero,
    panneaux,
    dire,
    get actif() {
      return actif;
    },
    get k() {
      return doux(k);
    },
    get fini() {
      return fin >= 0 || finDans > 0;
    },
    bas(rayon, x, y) {
      departX = x;
      departY = y;
      bouge = false;
      touche = null;
      prise = null;
      if (fin >= 0 || finDans > 0) return;

      const t = rayon
        .intersectObjects(
          panneaux.map((lui) => lui.g),
          true,
        )
        .find((autre) => autre.object.visible);

      const visee =
        t &&
        panneaux.find((autre) => {
          let objet = t.object;
          while (objet && objet !== autre.g) {
            objet = objet.parent;
          }
          return objet;
        });

      depart = veut;
      prise = 'paquet';

      if (visee && visee.ouvert && !visee.fait) {
        const donnees = t.object.userData;

        if (donnees.tire) {
          const lui = surPanneau(rayon, visee.g);

          if (lui) {
            prise = {
              d: donnees.tire,
              P: visee,
            };
            donnees.tire.bas(lui);
          }
        } else {
          touche = donnees.geste || null;
        }
      }
    },
    glisse(x, y, rayon) {
      if (!prise) return;
      if (Math.hypot(x - departX, y - departY) > 10) {
        bouge = true;
      }

      if (prise === 'paquet') {
        if (bouge) {
          veut = depart + (x - departX) * 0.008;
        }
      } else {
        const point = surPanneau(rayon, prise.P.g);
        if (point) {
          prise.d.glisse(point);
        }
      }
    },
    haut(x) {
      if (!prise) return;

      if (prise !== 'paquet') {
        prise.d.haut();
      } else if (!bouge) {
        touche?.();
      } else {
        const ecart = x - departX;
        if (Math.abs(ecart) > 35) {
          cote += Math.sign(ecart) * Math.max(1, Math.round((Math.abs(ecart) * 0.008) / QUART));
        }
        veut = DEVANT + cote * QUART;
        dire();
      }

      prise = null;
    },
    face(lui) {
      cote = lui;
      veut = DEVANT + lui * QUART;
      dire();
    },
    image(dt) {
      if (!actif) return;
      const vieAvant = vie;
      vie += dt;
      mecanique.image(dt);
      if (finDans > 0 && (finDans -= dt) <= 0) {
        fin = 0;
      }
      if (vieAvant < 1.9 && vie >= 1.9) {
        dire();
      }
      for (const lui of panneaux) {
        lui.image(dt);
        lui.volet?.image(dt);
        lui.vis?.(dt);
      }

      if (fin < 0) {
        k = Math.min(1, k + dt / 1.1);
        angle = vers(angle, veut, dt, 7);
        paquet.rotation.y = angle;
        return;
      }

      const avant = fin;
      fin += dt;
      const eclat = Math.max(0, fin - 0.5);
      if (avant < 0.95 && fin >= 0.95) {
        son('pose', 0.7, 0.85);
      }
      for (const { g: lumiere } of panneaux) {
        lumiere.position.y = HAUTEUR_COULISSEAU - 4 * eclat * eclat;
      }
      mecanique.tomber(4 * eclat * eclat);
      const but = repos + Math.round((angle - repos) / TOUR) * TOUR;
      if (fin > 0.9) {
        angle = vers(angle, but, dt, 4);
        k = Math.max(0, k - dt / 1.2);
      }
      paquet.rotation.y = angle;
      if (fin > 2.6) {
        ranger();
        consigne('Déchire le papier');
      }
    },
  };
}
