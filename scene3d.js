// toute la scène : le paquet, le ruban, le papier, la caméra
import * as T from './lib/three.module.js';
import { Tissu } from './tissu.js';
import { Emballage } from './emballage.js';
import { reglerStudio } from './atelier.js';
import { creerBallons } from './ballons.js';
import { montrerCoup, cacherCoup } from './aide.js';
import { creerEnigmes } from './enigmes.js';
import { creerCarte, HAUTEUR as CARTE_H, LARGEUR as CARTE_L } from './carte.js';
import { creerCouche } from './couches.js';
import { V, entre, doux, borne, toile } from './calculs.js';
import { confettiCol, matierePapier, matiereSatin, matiereBois } from './matieres.js';
import { boiteArrondie, bande, froissures, boutPlie } from './formes.js';

export async function creerScene(canvas, mots) {
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rendu = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  rendu.toneMapping = T.ACESFilmicToneMapping;
  rendu.toneMappingExposure = 1.5;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = T.PCFSoftShadowMap;
  const aniso = Math.min(8, rendu.capabilities.getMaxAnisotropy());
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 60); // les lampes qui se reflètent dans le ruban

  {
    const decor = new T.Scene();
    decor.background = new T.Color('#4a2838');

    const lampe = (couleur, force, largeur, hauteur, position) => {
      const panneau = new T.Mesh(
        new T.PlaneGeometry(largeur, hauteur),
        new T.MeshBasicMaterial({
          color: new T.Color(couleur).multiplyScalar(force),
          side: T.DoubleSide,
        }),
      );

      panneau.position.copy(position);
      panneau.lookAt(0, 0, 0);
      decor.add(panneau);
    };

    lampe('#ffe8c8', 8, 7, 4, V(-3, 8, 4));
    lampe('#ffc98a', 12, 1.6, 7, V(-9, 2, 2));
    lampe('#ffe3bd', 5, 3, 4, V(4, 5, 9));
    lampe('#a9c6ff', 3, 2, 7, V(9, 3, -3));
    lampe('#ffd9a8', 2.4, 9, 3, V(2, 1, 10));
    const petite = new T.SphereGeometry(0.13, 8, 6);

    for (let i = 0; i < 70; i++) {
      const rotation = entre(0, 6.283);

      const ampoule = new T.Mesh(
        petite,
        new T.MeshBasicMaterial({
          color: new T.Color(i % 6 ? '#ffcf85' : '#ff8d75').multiplyScalar(entre(14, 40)),
        }),
      );

      ampoule.position.set(Math.cos(rotation) * 8, entre(-0.5, 6), Math.sin(rotation) * 8);
      decor.add(ampoule);
    }

    const generateur = new T.PMREMGenerator(rendu);
    scene.environment = generateur.fromScene(decor, 0.015).texture;
    scene.environmentIntensity = 0.55;
    const salon = new T.Scene();
    salon.background = new T.Color('#2b1c12');

    const pan = (couleur, force, largeur, hauteur, position) => {
      const lampe2 = new T.Mesh(
        new T.PlaneGeometry(largeur, hauteur),
        new T.MeshBasicMaterial({
          color: new T.Color(couleur).multiplyScalar(force),
          side: T.DoubleSide,
        }),
      );

      lampe2.position.copy(position);
      lampe2.lookAt(0, 0, 0);
      salon.add(lampe2);
    };

    pan('#fff6e6', 5.5, 6, 2.6, V(-3, 8, 5));
    pan('#fff1d8', 4.5, 1.3, 9, V(-8, 2, 6));
    pan('#ffffff', 3.2, 0.7, 9, V(6.5, 2, 7));
    pan('#ffc45a', 1.1, 8, 3, V(0, 1.6, 10));
    pan('#ffb040', 0.9, 16, 7, V(0, -6, 6));
    pan('#ffd98a', 1.3, 5, 8, V(9, 1, -2));
    pan('#ffd98a', 1.3, 5, 8, V(-8, 1, -6));
    pan('#fff0d0', 3, 6, 2, V(3, 7, -6));
    reglerStudio(generateur.fromScene(salon, 0.01).texture);
    generateur.dispose();
  }

  const soleil = new T.SpotLight('#fff4e0', 200, 30, 0.5, 0.9, 2);
  soleil.position.set(-4.2, 7.6, 5.4);
  soleil.target.position.set(0, 0.6, 0);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  soleil.shadow.radius = 7;
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.02;
  soleil.shadow.camera.near = 3;
  soleil.shadow.camera.far = 18;
  scene.add(soleil, soleil.target);
  const contre = new T.SpotLight('#ff7ab0', 85, 24, 0.7, 1, 2);
  contre.position.set(5, 4, -5.5);
  contre.target.position.set(0, 0.8, 0);
  scene.add(contre, contre.target);
  scene.add(new T.HemisphereLight('#ffe8d0', '#ff9a6a', 0.35)); // un peu de lumière partout

  const bois = matiereBois(aniso);
  bois.transparent = true;

  {
    const ombre = new T.CanvasTexture(
      toile(256, 256, (ctx) => {
        const degrade = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
        degrade.addColorStop(0, '#fff');
        degrade.addColorStop(0.45, '#bbb');
        degrade.addColorStop(1, '#000');
        ctx.fillStyle = degrade;
        ctx.fillRect(0, 0, 256, 256);
      }),
    );

    bois.alphaMap = ombre;
  }

  const solMat = new T.MeshStandardMaterial({
    color: '#e89a46',
    roughness: 0.9,
    transparent: true,
    alphaMap: bois.alphaMap,
  });

  const table = new T.Mesh(new T.CircleGeometry(11, 64), solMat);
  table.rotation.x = -Math.PI / 2;
  table.rotation.z = 0.24;
  table.receiveShadow = true;
  scene.add(table);

  // trois paquets l'un dans l'autre
  const COTE = 2.1;
  const HAUTEUR = 1.4;
  const COTE_COUVERCLE = 2.14;
  const LARGEUR_RUBAN = 0.4;
  const TAILLE = 2.19;
  const HAUT = 1.79; // boîte, couvercle, ruban, côté et hauteur du papier
  const satin = matiereSatin('#e9cf9c');
  const dore = new T.MeshStandardMaterial({
    color: '#e6bd6a',
    metalness: 0.7,
    roughness: 0.42,
  });
  const pose = (objet, ombre = true) => {
    objet.castShadow = ombre;
    objet.receiveShadow = true;
    return objet;
  };

  const lin = new T.CanvasTexture(
    toile(256, 256, (ctx) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 256; i += 2) {
        ctx.fillStyle = `rgba(255,255,255,${entre(0.02, 0.16)})`;
        ctx.fillRect(i, 0, 1, 256);
        ctx.fillStyle = `rgba(0,0,0,${entre(0.02, 0.16)})`;
        ctx.fillRect(0, i, 256, 1);
      }
    }),
  );

  lin.wrapS = lin.wrapT = T.RepeatWrapping;
  lin.repeat.set(2.2, 2.2);

  const cartons = ['#f58220', '#f7e6c4', '#f58220'].map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.66,
        bumpMap: lin,
        bumpScale: 0.5,
      }),
  );

  const creme = new T.MeshStandardMaterial({
    color: '#94714a',
    roughness: 0.94,
    bumpMap: lin,
    bumpScale: 0.3,
  });

  const plis = froissures();
  plis.repeat.set(1, 2.4);

  const blanc = new T.MeshStandardMaterial({
    color: '#f4eee3',
    roughness: 0.95,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 2,
    normalMap: plis,
    normalScale: new T.Vector2(0.3, 0.3),
  });

  const papiers = [
    matierePapier(aniso, '#e5342e', '#ffd34d', 'rgb(0,112,0)', confettiCol, 'rgb(0,78,170)'),
    matierePapier(aniso, '#d12850', '#ffd34d', 'rgb(0,112,0)', confettiCol, 'rgb(0,84,150)', 768),
    matierePapier(aniso, '#e5342e', '#ffffff', 'rgb(0,122,0)', confettiCol, 'rgb(0,112,0)', 768),
  ];

  const niveaux = [
    [1, 0.75, 0.86, 0],
    [0.6, 0.75, 1.2, 0.034],
    [0.36, HAUTEUR, 1.5, 0.056],
  ].map(([ech, hauteurMurs, largeur, y], numero) => {
    // échelle, hauteur des murs, largeur des bandes, hauteur du sol
    const paquet = new T.Group();
    const tourne = new T.Group();
    const boite = new T.Group();
    const couvercle = new T.Group();
    const murs = [];
    const base = hauteurMurs - 0.06;
    const hauteurLevre = HAUT - 0.03 - base;
    const carton = cartons[numero];
    paquet.rotation.y = -0.56;
    paquet.scale.setScalar(ech);
    paquet.position.y = y;
    paquet.visible = !numero;
    scene.add(paquet);
    paquet.add(tourne);
    tourne.add(boite); // tout ce qui tourne avec le paquet

    if (numero < 2) {
      // quatre murs qui tomberont à plat
      const fond2 = pose(new T.Mesh(new T.BoxGeometry(COTE - 0.03, 0.028, COTE - 0.03), creme));
      fond2.position.y = 0.016;
      boite.add(fond2);

      for (let k = 0; k < 4; k++) {
        const axe5 = new T.Group();
        const axe = new T.Group();

        const mur = pose(
          new T.Mesh(new T.BoxGeometry(k % 2 ? COTE - 0.061 : COTE, hauteurMurs, 0.03), [
            carton,
            carton,
            carton,
            carton,
            carton,
            creme,
          ]),
        );

        axe5.rotation.y = (k * Math.PI) / 2;
        axe.position.set(0, 0.016, COTE / 2 - 0.015);
        mur.position.y = hauteurMurs / 2;
        axe.add(mur);
        axe5.add(axe);
        boite.add(axe5);

        murs.push({
          axe,
          a: 0,
          v: 0,
          retard: [0, 0.1, 0.05, 0.14][k],
          pose: false,
          n: [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ][k],
        });
      }
    } else {
      const caisse = pose(new T.Mesh(boiteArrondie(COTE, HAUTEUR, COTE, 0.02, 0.8, true), carton));
      caisse.position.y = HAUTEUR / 2;
      boite.add(caisse);

      const interieur = new T.Mesh(
        new T.BoxGeometry(COTE - 0.06, HAUTEUR - 0.03, COTE - 0.06),
        new T.MeshStandardMaterial({
          color: '#e6d9bf',
          roughness: 0.9,
          vertexColors: true,
          side: T.BackSide,
        }),
      );

      {
        const positions = interieur.geometry.attributes.position;
        const couleurs = new Float32Array(positions.count * 3).map((rien, i) =>
          positions.getY(Math.floor(i / 3)) < 0 ? 0.3 : 0.95,
        );
        interieur.geometry.setAttribute('color', new T.BufferAttribute(couleurs, 3));
        const i = [...interieur.geometry.index.array];
        interieur.geometry.setIndex(i.slice(0, 12).concat(i.slice(18)));
      }

      interieur.receiveShadow = true;
      interieur.position.y = HAUTEUR / 2 + 0.015;
      boite.add(interieur);

      {
        const forme = new T.Shape();
        const ecart = COTE / 2 - 0.004;
        const i = COTE / 2 - 0.03;
        forme.moveTo(-ecart, -ecart);
        forme.lineTo(ecart, -ecart);
        forme.lineTo(ecart, ecart);
        forme.lineTo(-ecart, ecart);
        forme.closePath();
        const trou = new T.Path();
        trou.moveTo(-i, -i);
        trou.lineTo(-i, i);
        trou.lineTo(i, i);
        trou.lineTo(i, -i);
        trou.closePath();
        forme.holes.push(trou);

        const levre = pose(
          new T.Mesh(
            new T.ShapeGeometry(forme),
            new T.MeshStandardMaterial({
              color: '#d8cbb0',
              roughness: 0.9,
            }),
          ),
        );

        levre.rotation.x = -Math.PI / 2;
        levre.position.y = HAUTEUR - 0.001;
        boite.add(levre);
      }

      {
        const nombre = 30;
        const papierSoie = new T.PlaneGeometry(COTE - 0.07, COTE - 0.07, nombre, nombre);
        const positions = papierSoie.attributes.position;

        const copeaux = Array.from(
          {
            length: 16,
          },
          () => {
            const phase = entre(0, 6.283);
            return [Math.cos(phase), Math.sin(phase), entre(-0.9, 0.9), entre(0.05, 0.16)];
          },
        );

        const demi = (COTE - 0.07) / 2; // le papier de soie au fond

        for (let k = 0; k < positions.count; k++) {
          const x = positions.getX(k);
          const niveau = positions.getY(k);
          let creux = 0;
          copeaux.forEach(([pointA, pointB, largeurCreux, poids], i) => {
            creux += Math.abs(x * pointA + niveau * pointB - largeurCreux) * poids * (i % 2 ? 1 : -1);
          });

          // le bord touche les parois et descend jusqu'au fond : rien à voir dessous
          const bord = Math.max(Math.abs(x), Math.abs(niveau)) / demi;
          const colle = (v) => (Math.abs(v) > demi - 0.001 ? (Math.sign(v) * (COTE - 0.06)) / 2 : v);
          const calme = 1 - bord ** 4;
          if (bord > 0.999) {
            positions.setXYZ(k, colle(x), colle(niveau), 0.42 - HAUTEUR + 0.02);
          } else {
            const reste = demi - (2 * demi) / nombre;
            const large = (v) => (Math.abs(v) > reste - 0.001 ? Math.sign(v) * (demi - 0.004) : v);
            const pli = Math.max(-0.12, Math.min(0.13, creux * 0.5)) * calme + entre(-0.012, 0.012);
            positions.setXYZ(k, large(x), large(niveau), pli);
          }
        }

        const plat = papierSoie.toNonIndexed();
        plat.computeVertexNormals();

        const soie = pose(
          new T.Mesh(
            plat,
            new T.MeshStandardMaterial({
              color: '#fffaf0',
              roughness: 0.85,
              side: T.DoubleSide,
              emissive: '#3a2a1c',
              emissiveIntensity: 0.25,
            }),
          ),
        );

        soie.rotation.x = -Math.PI / 2;
        soie.position.y = HAUTEUR - 0.42;
        boite.add(soie);
      }
    }

    couvercle.position.y = base;
    boite.add(couvercle);
    const capot = pose(
      new T.Mesh(boiteArrondie(COTE_COUVERCLE, hauteurLevre, COTE_COUVERCLE, 0.02, 0.8), carton),
    );
    capot.position.y = hauteurLevre / 2;
    couvercle.add(capot);

    for (const [signe, longueur] of [[COTE_COUVERCLE / 2 - 0.1, 0.012]]) {
      const forme = new T.Shape();
      const i = signe - longueur;
      forme.moveTo(-signe, -signe);
      forme.lineTo(signe, -signe);
      forme.lineTo(signe, signe);
      forme.lineTo(-signe, signe);
      forme.closePath();
      const trou = new T.Path();
      trou.moveTo(-i, -i);
      trou.lineTo(-i, i);
      trou.lineTo(i, i);
      trou.lineTo(i, -i);
      trou.closePath();
      forme.holes.push(trou);
      const filet = new T.Mesh(new T.ShapeGeometry(forme), dore);
      filet.receiveShadow = true;
      filet.rotation.x = -Math.PI / 2;
      filet.position.y = hauteurLevre + 0.003;
      couvercle.add(filet);
    }

    {
      const forme = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const angle = Math.PI / 2 + (i * Math.PI) / 5;
        const rayon = i % 2 ? 0.17 : 0.37;
        forme[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * rayon, Math.sin(angle) * rayon);
      }
      forme.closePath();
      const etoile = new T.Mesh(new T.ShapeGeometry(forme), dore);
      etoile.receiveShadow = true;
      etoile.rotation.set(-Math.PI / 2, 0, 0.56);
      etoile.position.set(0, hauteurLevre + 0.003, 0);
      couvercle.add(etoile);
    } // une étoile dorée imprimée

    const papier = papiers[numero];
    papier.bumpMap = null;

    return {
      paquet,
      tourne,
      couvercle,
      murs,
      Y0: base,
      Hm: hauteurMurs,
      ech,
      y,
      souples: [],
      emb: new Emballage({
        S: TAILLE,
        HT: HAUT,
        largeur,
        papier,
        cotes: boutPlie(papier, TAILLE, HAUT, aniso, numero ? 768 : 1024),
        blanc,
        tourne,
      }),
    };
  });

  let niv = 0;
  let { paquet, tourne, couvercle, emb, Y0: baseCouvercle } = niveaux[0];
  const passerA = (numero) => {
    niv = numero;
    enigmes = etages[numero];
    ({ paquet, tourne, couvercle, emb, Y0: baseCouvercle } = niveaux[numero]);
  };

  // le ruban : 4 bandes, un nœud, deux bouts qui pendent
  const longueurBande = TAILLE / 2 + HAUT - 0.03;
  const rubans = [];
  const tourner = (point, rotation) => [
    point[0] * Math.cos(rotation) + point[2] * Math.sin(rotation),
    point[1],
    -point[0] * Math.sin(rotation) + point[2] * Math.cos(rotation),
  ];

  const bandeSouple = (largeur, longueur, lignes, chemin, origine, pli, largeurs = null) => {
    const demiLargeurs =
      largeurs ||
      Array.from(
        {
          length: lignes,
        },
        (rien, j) => (j / (lignes - 1)) * longueur,
      );

    const tissu = new Tissu(
      3,
      lignes,
      (i, j) => tourner(chemin(demiLargeurs[j], ((i - 1) * largeur) / 2), origine),
      largeur / 2,
      largeurs || longueur / (lignes - 1),
      pli,
    );

    tissu.uv('uv', (i, j) => [demiLargeurs[j] * 1.2, i / 2]);
    const mesh = pose(new T.Mesh(tissu.g, satin));
    mesh.frustumCulled = false;
    paquet.add(mesh);
    return {
      s: tissu,
      m: mesh,
    };
  };

  const pliR = TAILLE / 2 + 0.014;

  const pas = Array.from(
    {
      length: 25,
    },
    (rien, j) => (j < 10 ? (j / 9) * pliR : pliR + ((j - 9) / 15) * (longueurBande - pliR)),
  ); // le point 9 est sur l'arête, c'est là que le ruban se plie

  for (let k = 0; k < 4; k++) {
    rubans.push(
      bandeSouple(
        LARGEUR_RUBAN,
        longueurBande,
        25,
        (direction, x) => {
          const epaisseur = 0.014 + (x ? 0 : 0.008);
          const demi = TAILLE / 2;
          return direction < pliR - 1e-6
            ? [x, HAUT + epaisseur, direction]
            : direction < pliR + 1e-6
              ? [x, HAUT + epaisseur, demi + epaisseur]
              : [x, HAUT + 0.014 - (direction - pliR), demi + epaisseur];
        },
        (k * Math.PI) / 2,
        0.3,
        pas,
      ),
    );
  }

  const bouts = [
    [0.56, 2.15, 0],
    [-0.54, 1.85, Math.PI / 2],
  ].map(([cote, longueur, origine]) => {
    // les deux bouts
    const pente = Math.atan(cote / (TAILLE / 2));
    const cosinus = Math.cos(pente);
    const sinus = Math.sin(pente);

    const pan = bandeSouple(
      0.3,
      longueur,
      20,
      (distance, x) => {
        const posX = distance * sinus + x * cosinus;
        const posZ = distance * cosinus - x * sinus;
        const bas = posZ - TAILLE / 2 - 0.045;
        return bas > 0
          ? [posX, HAUT + 0.045 - bas, TAILLE / 2 + 0.045]
          : [posX, HAUT + 0.045 + 0.09 * Math.sin(borne(distance / 1.15) * Math.PI), posZ];
      },
      origine,
      0.22,
    );

    pan.fente = true;
    pan.poses = [];
    for (let k = 0; k < pan.s.n; k++) {
      if (k < 6 || pan.s.p[k * 3 + 1] > HAUT + 0.044) {
        pan.poses.push(k);
      }
    }
    return pan;
  });

  // un vrai nœud : on tire un bout, la boucle passe dedans et tout lâche
  const ruban = new T.Group();
  const LBO = 0.58;
  const ANGLE = 0.56;
  paquet.add(ruban);
  ruban.position.y = HAUT + 0.012;

  const boucle = (k) => (u) => {
    const bosse = Math.sin(Math.PI * u);

    return V(
      1.12 * k * bosse ** 0.8,
      0.1 +
        0.34 * k * bosse ** 1.3 +
        0.78 * k ** 0.85 * Math.sin(2 * Math.PI * u) * 0.5 * (0.3 + 0.7 * bosse),
      0,
    );
  };

  const largeurB = (u) => LBO * (0.36 + 0.64 * Math.sin(Math.PI * u) ** 0.6);
  const axeB = () => V(0, 0.1, 1);
  const optB = {
    n: 56,
    m: 8,
    plis: 0.03,
  };

  const nouer = (k) => (u) => {
    const rotation = u * Math.PI * 2 + 0.6;
    return V(
      0,
      0.135 + 0.03 * k + Math.cos(rotation) * (0.135 + 0.05 * k),
      Math.sin(rotation) * (0.2 + 0.1 * k),
    );
  };

  const axeN = () => V(1, 0, 0);
  const largeurN = (u) => 0.34 - 0.05 * Math.cos(u * 6.283 + 0.6);
  const optN = {
    n: 40,
    m: 8,
    plis: 0.012,
  };
  const boucleA = pose(new T.Mesh(bande(boucle(1), axeB, largeurB, optB), satin));
  const boucleB = pose(new T.Mesh(bande(boucle(1), axeB, largeurB, optB), satin));
  const noeud = pose(new T.Mesh(bande(nouer(0), axeN, largeurN, optN), satin));
  boucleA.rotation.y = ANGLE + 0.16;
  boucleB.rotation.y = ANGLE + Math.PI - 0.16;
  noeud.rotation.y = ANGLE;
  ruban.add(boucleA, boucleB, noeud);
  boucleA.frustumCulled = noeud.frustumCulled = false;

  const assouplir = (mesh, chemin, axe, largeur, pleine, lignes, dir) => {
    // la même chose en tissu, pour quand le nœud lâche
    mesh.updateMatrixWorld();
    const deplacement = new T.Matrix4().makeRotationY(mesh.rotation.y).setPosition(0, ruban.position.y, 0);

    const chaine = Array.from(
      {
        length: lignes,
      },
      (rien, j) => chemin(j / (lignes - 1)),
    );

    const longueurs = [0];
    for (let j = 1; j < lignes; j++) {
      longueurs.push(longueurs[j - 1] + chaine[j].distanceTo(chaine[j - 1]));
    }

    const tissu = new Tissu(
      3,
      lignes,
      (point, j) =>
        chaine[j]
          .clone()
          .addScaledVector(axe().normalize(), ((point - 1) * largeur(j / (lignes - 1))) / 2)
          .applyMatrix4(deplacement)
          .toArray(),
      [0, pleine / 2, pleine],
      longueurs,
      0.12,
    );

    tissu.uv('uv', (point, j) => [longueurs[j] * 1.2, point / 2]);
    const mesh2 = pose(new T.Mesh(tissu.g, satin));
    mesh2.frustumCulled = false;
    mesh2.visible = false;
    paquet.add(mesh2);
    return {
      s: tissu,
      m: mesh2,
      dir,
    };
  };

  const souples = [
    ...rubans.map((bout2, k) => ({
      ...bout2,
      dir: [Math.sin((k * Math.PI) / 2), Math.cos((k * Math.PI) / 2)],
    })),
    {
      ...bouts[0],
      dir: [0.25, 0.97],
    },
    {
      ...bouts[1],
      dir: [0.97, 0.25],
    },
    assouplir(boucleB, boucle(1), axeB, largeurB, LBO, 30, [0.97, 0.25]),
    assouplir(noeud, nouer(1), axeN, largeurN, 0.3, 16, [0.25, 0.97]),
  ];

  niveaux[0].souples = souples;

  let enigmes = creerEnigmes({
    paquet: niveaux[0].paquet,
    S: TAILLE,
    HT: HAUT,
    aniso,
    mots,
    son: (...options) => jeu.son(...options),
    consigne: (x) => jeu.consigne(x),
  });

  const etages = [
    enigmes,
    ...[1, 2].map((nom) =>
      creerCouche({
        paquet: niveaux[nom].paquet,
        S: TAILLE,
        aniso,
        n: nom,
        son: (...options) => jeu.son(...options),
        consigne: (x) => jeu.consigne(x),
      }),
    ),
  ];

  const flotter = creerBallons(scene, calme); //

  // lumières floues et poussière dorée
  const rond = new T.CanvasTexture(
    toile(128, 128, (ctx) => {
      const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
      degrade.addColorStop(0, 'rgba(255,255,255,.62)');
      degrade.addColorStop(0.8, 'rgba(255,255,255,.7)');
      degrade.addColorStop(0.91, 'rgba(255,255,255,1)');
      degrade.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, 128, 128);
    }),
  );

  const flou = new T.CanvasTexture(
    toile(128, 128, (ctx) => {
      const degrade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      degrade.addColorStop(0, '#fff');
      degrade.addColorStop(0.25, 'rgba(255,255,255,.55)');
      degrade.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, 128, 128);
    }),
  );

  const lampions = [];

  for (let i = 0; i < 150; i++) {
    const lampion = new T.Sprite(
      new T.SpriteMaterial({
        map: rond,
        color: new T.Color(['#ffb650', '#ffa53f', '#ffcf80', '#ff6a45', '#ffe0ae'][i % 5]),
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );

    const famille = i % 6;
    const u = (Math.floor(i / 6) + 0.5) / 25 - 0.5;
    lampion.position.set(
      u * 24 + entre(-0.35, 0.35),
      -0.5 + famille * 1.25 + Math.cos(u * 14 + famille * 2.1) * 0.55 + entre(-0.22, 0.22),
      -8.5 - (famille % 3) * 1.3,
    );
    lampion.scale.setScalar(entre(0.28, 0.95));
    lampion.userData = {
      b: entre(0.1, 0.42),
      p: entre(0, 6.28),
      v: entre(0.4, 1.5),
    };
    scene.add(lampion);
    lampions.push(lampion);
  }

  const GRAINS = 70;
  const geometrie = new T.BufferGeometry();
  const positionsGrains = new Float32Array(GRAINS * 3);
  const couleursGrains = new Float32Array(GRAINS * 3);
  const grains = [];

  for (let i = 0; i < GRAINS; i++) {
    grains.push(
      i < 70
        ? {
            x: entre(-4, 4),
            y: entre(0.2, 4.5),
            z: entre(-3.4, -1.7),
            a: entre(0, 6),
            v: entre(0.04, 0.14),
            libre: true,
          }
        : {
            a: entre(0, 6.283),
            r: entre(0.1, 0.95),
            h: entre(1.3, 4.4),
            d: entre(0, 0.9),
            s: entre(-1.6, 1.6),
            f: entre(4, 13),
          },
    );
  }

  geometrie.setAttribute('position', new T.BufferAttribute(positionsGrains, 3));
  geometrie.setAttribute('color', new T.BufferAttribute(couleursGrains, 3));

  const poudre = new T.Points(
    geometrie,
    new T.PointsMaterial({
      map: flou,
      size: 0.13,
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  poudre.frustumCulled = false;
  scene.add(poudre);

  // fond peint à la taille de l'écran
  let finesse = 1;
  let fond;

  const taille = () => {
    const largeur = canvas.clientWidth || innerWidth;
    const hauteur = canvas.clientHeight || innerHeight;
    if (!largeur || !hauteur) return;
    rendu.setPixelRatio(Math.min(devicePixelRatio, largeur * hauteur > 9e5 ? 1.5 : 2) * finesse);
    rendu.setSize(largeur, hauteur, false);
    cam.aspect = largeur / hauteur;
    cam.updateProjectionMatrix();
    fond?.dispose();

    fond = new T.CanvasTexture(
      toile(256, Math.round((256 * hauteur) / largeur), (ctx, large, haute) => {
        const degrade = ctx.createLinearGradient(0, 0, 0, haute);
        degrade.addColorStop(0, '#ffd23f');
        degrade.addColorStop(0.5, '#ffbe36');
        degrade.addColorStop(1, '#ffa82a');
        ctx.fillStyle = degrade;
        ctx.fillRect(0, 0, large, haute);

        const reflet = ctx.createRadialGradient(
          large / 2,
          haute * 0.4,
          0,
          large / 2,
          haute * 0.4,
          large * 0.85,
        );

        reflet.addColorStop(0, 'rgba(255,248,200,.45)');
        reflet.addColorStop(1, 'rgba(255,225,150,0)');
        ctx.fillStyle = reflet;
        ctx.fillRect(0, 0, large, haute);
      }),
    );

    fond.colorSpace = T.SRGBColorSpace;
    scene.background = fond;
  };

  taille();
  addEventListener('resize', taille);

  // mouvement
  // étapes : 0 tirer le ruban, 1 il tombe, 2 déchirer le papier, 3 boîte fermée, 4 couvercle enlevé, 7 fini, 8 les murs tombent (puis retour à 2)
  let etape = 0;
  let t = 0;
  let tEtape = 0;
  let tCouvercle = -1;
  let levee = 0;
  let veutLevee = 0;
  let main = null;
  let avant = performance.now();
  let sourisX = 0;
  let sourisY = 0;
  let cameraX = 0;
  let cameraY = 0;
  let reste = 0;
  let manuel = false;
  let arretImage = false;
  let vite = 1; // plusieurs pas de jeu par image dessinée
  let encore = 0;
  let surDessus = 0;
  let suit = 1;
  let posee = false;
  let jeu = {
    consigne() {},
    son() {},
    fini() {},
  };
  const bouge = (evenement) => {
    sourisX = (evenement.clientX / innerWidth) * 2 - 1;
    sourisY = (evenement.clientY / innerHeight) * 2 - 1;
  };
  addEventListener('pointermove', bouge);
  const PAS = 1 / 75;
  const rayon = new T.Raycaster();
  const souris = new T.Vector2();
  const plan = new T.Plane();
  const vibre = (motif2) => {
    if (navigator.userActivation?.hasBeenActive) {
      navigator.vibrate?.(motif2);
    }
  };
  const bout = bouts[0];
  const finBout = V();
  const depart = V();
  const cible = V();
  const tenu = V();
  let tire = 0;
  let tire0 = 0;
  let prise = 0;
  let auto = -1; // prise : 0 rien, 1 le doigt, 2 tout seul
  const milieuFin = (v) => v.fromArray(bout.s.p, ((bout.s.ny - 1) * 3 + 1) * 3);
  const detendre = () => {
    for (let k = 6; k < bout.s.n; k++) {
      bout.s.fixe[k] = 0;
    }
  }; // dès qu'on tire, il glisse sur le paquet

  for (const lambeau of bouts) {
    lambeau.s.fixe.fill(0);
    for (const k of lambeau.poses) {
      lambeau.s.fixe[k] = 1;
    }
    lambeau.s.actif = true;

    for (let i = 0; i < 170; i++) {
      lambeau.s.pas(PAS, {
        gravite: 7,
        air: 0.96,
        boite: {
          e: TAILLE / 2 + 0.035,
          y: HAUT + 0.035,
        },
        sol: 0.02,
      });
    }

    lambeau.s.dessiner(true);
  }

  const viser = (x, y) => {
    const cadre = canvas.getBoundingClientRect();
    souris.set(((x - cadre.left) / cadre.width) * 2 - 1, 1 - ((y - cadre.top) / cadre.height) * 2);
    rayon.setFromCamera(souris, cam);
  };

  function saisir(x, y) {
    milieuFin(depart);
    plan.setFromNormalAndCoplanarPoint(
      cam.getWorldDirection(V()).negate(),
      paquet.localToWorld(depart.clone()),
    );
    viser(x, y);
    const touche = rayon.ray.intersectPlane(plan, V());
    if (!touche) return;
    tenu.copy(touche);
    cible.copy(depart);
    tire0 = tire;
    prise = 1;
    detendre();
  }

  function suivre(x, y) {
    viser(x, y);
    const touche = rayon.ray.intersectPlane(plan, V());
    if (!touche) return;
    const ecart = touche.sub(tenu);
    cible.copy(depart).add(ecart.applyAxisAngle(V(0, 1, 0), -paquet.rotation.y));
    if (cible.y < 0.1) {
      cible.y = 0.1;
    }
  }

  function lacherRuban() {
    // le nœud lâche
    etape = 1;
    tEtape = 0;
    if (prise !== 1) {
      prise = 0;
    }
    ruban.visible = false;
    jeu.consigne('');
    jeu.son('tombe', 0.7);
    vibre(15);

    for (const { s: tissu, m: mesh } of souples) {
      mesh.visible = true;
      tissu.actif = true;
      tissu.calme = 0;
      tissu.fixe.fill(0);
      for (let k = 0; k < tissu.n; k++) {
        const debut = k * 3;
        const force = Math.max(0, 1 - Math.hypot(tissu.p[debut], tissu.p[debut + 2]) / 1.1);
        tissu.lancer(k, 0, 0.9 * force, 0, PAS);
      }
    }
  }

  function glisser(lambeau, duree) {
    // ce qui reste dessus glisse de son côté
    const { s: tissu, dir } = lambeau;
    const v = 2.9 * doux(borne((tEtape - 0.15) / 0.7)) + Math.max(0, tEtape - 1.6) * 4;
    let reste3 = false;

    for (let k = 0; k < tissu.n; k++) {
      const debut = k * 3;

      if (
        tissu.p[debut + 1] > HAUT - 0.04 &&
        Math.abs(tissu.p[debut]) < TAILLE / 2 + 0.04 &&
        Math.abs(tissu.p[debut + 2]) < TAILLE / 2 + 0.04
      ) {
        reste3 = true;
        if (!tissu.fixe[k]) {
          tissu.o[debut] = tissu.p[debut] - dir[0] * v * duree;
          tissu.o[debut + 2] = tissu.p[debut + 2] - dir[1] * v * duree;
        }
      }
    }

    if (reste3) {
      tissu.calme = 0;
    }
    return reste3;
  }

  // déchirer le papier
  const devantNous = (normale) => {
    const rotation = paquet.rotation.y + tourne.rotation.y;
    return normale.y > 0.5 || normale.z * Math.cos(rotation) - normale.x * Math.sin(rotation) > 0.2;
  };
  const vues = (k) => devantNous(emb.faces[k].N);
  const pendantes = () => emb.bandes.filter((lambeau) => lambeau.etat === 1 && !lambeau.auto);
  const enVue = (lambeau) =>
    lambeau.s.fixe.some(
      (face2, k) => face2 && vues(lambeau.c.f[lambeau.M[k] >= lambeau.M1 && lambeau.c.M2 ? 1 : 0]),
    );
  const axe1 = V();
  const axe2 = V();
  const axe3 = V();
  const axe4 = V();
  const rayonLocal = (x, y) => {
    viser(x, y);
    return rayon.ray.clone().applyMatrix4(tourne.matrixWorld.clone().invert());
  };

  const sousLeDoigt = (x, y) => {
    const touche = emb.toucher(rayonLocal(x, y));
    viser(x, y);
    let mieux = touche ? touche.loin * ech + 0.03 : 1e9;
    let trouvee = null;

    for (const lambeau of pendantes()) {
      lambeau.s.g.boundingSphere ??= new T.Sphere(V(), 50);
      const choc = rayon.intersectObject(lambeau.g.children[0], false)[0];
      if (choc && choc.distance < mieux) {
        mieux = choc.distance;
        trouvee = lambeau;
      }
    } // on peut rattraper un morceau qui pend

    return trouvee
      ? {
          ...touche,
          papier: false,
          q: trouvee,
        }
      : touche;
  };

  function dechirer(endroit, sens2, doigt) {
    // ou = l'endroit touché, sens2 = la direction du doigt
    const lambeau = emb.arracher(endroit, sens2[0], sens2[1], vues);
    const { s: morceau } = lambeau;
    const [sensLarge, sensHaut] = lambeau.d;
    morceau.actif = true;
    lambeau.auto = !doigt;
    lambeau.veut = 0;
    lambeau.bruit = 0;
    jeu.consigne('');
    lambeau.a = 1e9;
    lambeau.b = -1e9;
    lambeau.sl = new Float32Array(morceau.n);
    lambeau.la = new Float32Array(morceau.n);
    lambeau.br = new Float32Array(morceau.n);

    for (let k = 0; k < morceau.n; k++) {
      lambeau.sl[k] = lambeau.P[k] * sensLarge + lambeau.M[k] * sensHaut;
      lambeau.la[k] = -lambeau.P[k] * sensHaut + lambeau.M[k] * sensLarge;
      lambeau.br[k] = Math.random() * 0.1;
      lambeau.a = Math.min(lambeau.a, lambeau.sl[k]);
      lambeau.b = Math.max(lambeau.b, lambeau.sl[k]);
    }

    lambeau.tenus = [];
    for (let k = 0; k < morceau.n; k++) {
      if (Math.hypot(lambeau.sl[k] - lambeau.a, (lambeau.la[k] - lambeau.l0) * 0.8) < 0.27) {
        lambeau.tenus.push(k);
      }
    }

    if (lambeau.tenus.length < 3) {
      lambeau.tenus = [...lambeau.sl.keys()]
        .sort(
          (x, y) =>
            Math.hypot(lambeau.sl[x] - lambeau.a, lambeau.la[x] - lambeau.l0) -
            Math.hypot(lambeau.sl[y] - lambeau.a, lambeau.la[y] - lambeau.l0),
        )
        .slice(0, 4);
    }

    lambeau.pris = new Uint8Array(morceau.n);
    for (const k of lambeau.tenus) {
      lambeau.pris[k] = 1;
    }

    morceau.froisser(
      Array.from(
        {
          length: 3,
        },
        () => {
          const rotation = Math.random() * 6.283;
          const cosinus = Math.cos(rotation);
          const sinus = Math.sin(rotation);
          return [
            cosinus,
            sinus,
            cosinus * (0.15 + Math.random() * 0.7) + sinus * (0.15 + Math.random() * 0.7),
          ];
        },
      ),
      0.84,
    );

    craquer(0.9);
    return lambeau;
  }

  let dechires = 0;
  let dernier = -9;
  const craquer = (v) => {
    dernier = t;
    jeu.son('dechire' + (1 + (dechires++ % 4)), v);
    vibre([10, 20, 14, 20, 10]);
  };
  const coin1 = V();

  function surLeTrace(lambeau, x, y) {
    // où en est le doigt sur la bande (0 début, 1 fin)
    const [sensLarge, sensHaut] = lambeau.d;
    const cadre = canvas.getBoundingClientRect();
    const trace = [];
    let longueur = 0;
    let mieux = 1e9;
    let ici = 0;

    for (let i = 0; i <= 24; i++) {
      const milieu = lambeau.a + ((lambeau.b - lambeau.a) * i) / 24;
      lambeau.sur(
        milieu * sensLarge - lambeau.l0 * sensHaut,
        milieu * sensHaut + lambeau.l0 * sensLarge,
        coin1,
      );
      tourne.localToWorld(coin1).project(cam);
      const ecranX = cadre.left + ((coin1.x + 1) / 2) * cadre.width;
      const ecranY = cadre.top + ((1 - coin1.y) / 2) * cadre.height;
      if (i) {
        longueur += Math.hypot(ecranX - trace[i - 1][0], ecranY - trace[i - 1][1]);
      }
      trace.push([ecranX, ecranY, longueur]);
    }

    for (let i = 1; i <= 24; i++) {
      const [debutX, debutY, debut] = trace[i - 1];
      const [suivantX, suivantY, fin] = trace[i];
      const norme = (suivantX - debutX) ** 2 + (suivantY - debutY) ** 2 || 1;
      const avance = borne(((x - debutX) * (suivantX - debutX) + (y - debutY) * (suivantY - debutY)) / norme);
      const distance = Math.hypot(
        debutX + (suivantX - debutX) * avance - x,
        debutY + (suivantY - debutY) * avance - y,
      );
      if (distance < mieux) {
        mieux = distance;
        ici = (debut + (fin - debut) * avance) / longueur;
      }
    }

    return {
      ici,
      long: longueur,
    };
  }

  function pincer(lambeau, x, y) {
    main = lambeau;
    lambeau.main = true;
    jeu.consigne('');
    lambeau.auto = false;
    lambeau.k0 = lambeau.k;
    lambeau.veut = lambeau.k;
    lambeau.x0 = x;
    lambeau.y0 = y;
    lambeau.attend = 0;
    lambeau.u0 = surLeTrace(lambeau, x, y).ici;
    for (const k of lambeau.tenus) {
      lambeau.s.fixe[k] = 1;
    }
  }

  function tirerLaBande(lambeau, x, y) {
    const { ici, long } = surLeTrace(lambeau, x, y);
    lambeau.doigt = [x, y];

    lambeau.veut = Math.max(
      lambeau.veut,
      lambeau.k0 + (1 - lambeau.k0) * borne((ici - lambeau.u0) / Math.max(0.3, 0.86 - lambeau.u0)),
      lambeau.k0 +
        ((1 - lambeau.k0) * Math.hypot(x - lambeau.x0, y - lambeau.y0)) /
          (lambeau.k0 > 0.05
            ? Math.max(90, long * (1 - lambeau.k0) * 0.7)
            : long * Math.max(0.35, 0.95 - lambeau.u0)),
    );
  } // un bout repris vient plus vite

  // ce qui tombe se pose sur ce qui est déjà par terre
  const MAILLES = 84;
  const relief = {
    n: MAILLES,
    pas: 0.11,
    h: new Float32Array(MAILLES * MAILLES),
  };
  const figes = new Float32Array(MAILLES * MAILLES);
  let compteur = 0;

  function semer(hauteurs, tissu) {
    for (let debut = 0; debut < tissu.n * 3; debut += 3) {
      const y = tissu.p[debut + 1] + 0.014;
      const i = Math.floor(tissu.p[debut] / relief.pas + MAILLES / 2);
      const j = Math.floor(tissu.p[debut + 2] / relief.pas + MAILLES / 2);
      if (y > 0.8 || i < 1 || j < 1 || i > MAILLES - 2 || j > MAILLES - 2) continue;

      for (let v = -1; v < 2; v++) {
        for (let u = -1; u < 2; u++) {
          const maille = (j + v) * MAILLES + i + u;
          if (hauteurs[maille] < y) {
            hauteurs[maille] = y;
          }
        }
      }
    }
  }

  function refaireRelief() {
    const pas2 = relief.pas;

    for (let j = 0; j < MAILLES; j++) {
      for (let i = 0; i < MAILLES; i++) {
        const x = (i + 0.5 - MAILLES / 2) * pas2;
        const z = (j + 0.5 - MAILLES / 2) * pas2;
        let y = 0.02;
        if (niv) {
          y += borne((Math.max(Math.abs(x), Math.abs(z)) - 1.7) / 1.2) * 0.1;
        }
        figes[j * MAILLES + i] = y;
      }
    }

    for (const { s: tissu } of niveaux[niv].souples) {
      semer(figes, tissu);
    }
    for (const feuille of emb.bandes) {
      if (feuille.etat === 2 && feuille.s.calme >= 40) {
        semer(figes, feuille.s);
      }
    }
  }

  function reliefPour(feuille) {
    relief.h.set(figes);
    for (const x of emb.bandes) {
      if (x.etat === 2 && x.rang < feuille.rang && x.s.calme < 40) {
        semer(relief.h, x.s);
      }
    }
    return relief;
  }

  // x : vers la droite de l'écran, z : vers nous
  const versNous = (x, z) => V(x, 0, z).applyAxisAngle(V(0, 1, 0), -paquet.rotation.y);

  function tomber(feuille, force) {
    // la bande s'envole
    feuille.etat = 2;
    feuille.t = 0;
    feuille.s.fixe.fill(0);
    feuille.s.actif = true;
    feuille.s.calme = 0;
    detacher(feuille);
    const droite2 = versNous(1, 0);
    let centre = 0;
    for (let k = 0; k < feuille.s.n; k++) {
      centre += feuille.s.p[k * 3] * droite2.x + feuille.s.p[k * 3 + 2] * droite2.z;
    }
    centre /= feuille.s.n;
    feuille.vent = versNous(Math.sign(centre || 1), -0.35 + Math.random() * 0.5).normalize();
    for (const k of feuille.tenus || feuille.s.fixe.keys()) {
      feuille.s.lancer(k, feuille.vent.x * force, 0.5, feuille.vent.z * force, PAS);
    }
  }

  function detacher(lambeau) {
    // une fois tombé il ne tourne plus avec le paquet
    const { c: cosinus, s: sinus } = sens;

    for (const liste of [lambeau.s.p, lambeau.s.o]) {
      for (let debut = 0; debut < liste.length; debut += 3) {
        const x = liste[debut];
        const z = liste[debut + 2];
        liste[debut] = x * cosinus + z * sinus;
        liste[debut + 2] = z * cosinus - x * sinus;
      }
    }

    paquet.add(lambeau.g);
    lambeau.s.dessiner();
  }

  function avancerFeuille(feuille, duree) {
    const { s: tissu } = feuille;
    feuille.t += duree;

    if (feuille.etat === 1) {
      const kAvant = feuille.k;
      if (feuille.main) {
        feuille.k += (Math.min(1, feuille.veut) - feuille.k) * Math.min(1, duree * 14);
      } else if (feuille.auto) {
        feuille.k += duree * 0.85;
      }
      feuille.bruit += feuille.k - kAvant;
      if (feuille.bruit > 0.2 && t - dernier > 0.38) {
        feuille.bruit = 0;
        craquer(0.75);
      }

      if (
        !feuille.main &&
        !feuille.auto &&
        feuille.k > 0.22 &&
        !emb.aire() &&
        (feuille.attend = (feuille.attend || 0) + duree) > 0.9
      ) {
        finir(feuille);
      } // plus rien ne le tient

      const tenue = feuille.main || feuille.auto;
      const [sensLarge, sensHaut] = feuille.d;
      const avancee = feuille.k * (feuille.b - feuille.a + 0.5);
      const long = Math.min(avancee, 1.5) * 0.84;
      const pointLarge = (feuille.a + avancee) * sensLarge - feuille.l0 * sensHaut;
      const v = (feuille.a + avancee) * sensHaut + feuille.l0 * sensLarge;
      feuille.sur(pointLarge, v, axe1);
      feuille
        .sur(pointLarge + sensLarge * 0.02, v + sensHaut * 0.02, axe2)
        .sub(axe1)
        .normalize();
      if (axe2.lengthSq() < 0.5) {
        axe2.set(0, 1, 0);
      }
      emb.dehors(feuille, v, axe3);
      axe4.crossVectors(axe3, axe2).normalize();
      axe1.addScaledVector(axe2, long * 0.42).addScaledVector(axe3, long * 0.9 + 0.05);
      axe1.y = Math.max(0.12, axe1.y);

      if (feuille.main && feuille.doigt) {
        feuille.sur(pointLarge, v, coin1);
        viser(...feuille.doigt);
        const monde = tourne.localToWorld(axe1.clone());
        const regard = cam.getWorldDirection(V());
        const prof = monde.clone().sub(cam.position).dot(regard) / rayon.ray.direction.dot(regard);
        const but = tourne.worldToLocal(rayon.ray.at(prof, V()));
        axe1.lerp(but, 0.75);
        const loin = axe1.distanceTo(coin1);
        const maxi = Math.max(0.12, Math.min(avancee, 2.4) * 0.93);
        if (loin > maxi) {
          axe1.lerpVectors(coin1, axe1, maxi / loin);
        }
        axe1.y = Math.max(0.1, axe1.y);
      } // le bout du papier reste sous le doigt

      if (tenue) {
        for (const k of feuille.tenus) {
          const retard = (feuille.la[k] - feuille.l0) * 0.55 * feuille.mir;
          const recul = feuille.sl[k] - feuille.a;
          const debut = k * 3;
          const melange = Math.min(1, duree * 26);
          tissu.fixe[k] = 1;

          tissu.poser(
            k,
            tissu.p[debut] + (axe1.x + axe4.x * retard - axe2.x * recul * 0.8 - tissu.p[debut]) * melange,
            tissu.p[debut + 1] +
              (axe1.y + axe4.y * retard - axe2.y * recul * 0.8 - tissu.p[debut + 1]) * melange,
            tissu.p[debut + 2] +
              (axe1.z + axe4.z * retard - axe2.z * recul * 0.8 - tissu.p[debut + 2]) * melange,
          );
        }
      }

      let colles = 0;

      for (let k = 0; k < tissu.n; k++) {
        if (tissu.fixe[k]) {
          if (
            feuille.sl[k] - feuille.a + Math.abs(feuille.la[k] - feuille.l0) * 0.3 + feuille.br[k] <
            avancee
          ) {
            tissu.fixe[k] = 0;
          } else {
            colles++;
          }
        }
      }

      if (tenue) {
        for (const k of feuille.tenus) {
          tissu.fixe[k] = 1;
        }
      } else {
        for (const k of feuille.tenus) {
          if (feuille.sl[k] - feuille.a < avancee) {
            tissu.fixe[k] = 0;
          }
        }
      }

      if (!colles || feuille.k > 0.985) {
        if (main === feuille) {
          main = null;
          feuille.main = false;
        }
        tomber(feuille, 2.6);
        for (const maille of emb.miettes(1.15 * emb.largeur, 0.72)) {
          tomber(maille, 0.9);
        }
        setTimeout(() => jeu.son('froisse', 0.45), 350);
      }
    } else if (feuille.t < 1.6 && feuille.vent) {
      for (let k = 0; k < tissu.n; k++) {
        if (tissu.p[k * 3 + 1] > 0.5) {
          tissu.o[k * 3] -= feuille.vent.x * 0.0011;
          tissu.o[k * 3 + 2] -= feuille.vent.z * 0.0011;
        }
      }
    }

    tissu.pas(duree, {
      gravite: 5.4,
      air: 0.978,
      boite: {
        e: COTE_COUVERCLE / 2 + 0.012,
        y: HAUT - 0.018,
        ...(feuille.etat === 2 && sens),
      },
      sol: 0.02,
      relief: feuille.etat === 2 ? reliefPour(feuille) : null,
    });
  }

  // tourner le paquet, il s'arrête sur un quart de tour
  let angle = 0;
  let angleVeut = 0;
  let angle0 = 0;
  let vitA = 0;
  let enMain = false;
  let envie = 0;
  let tirageX = 0;
  let sens = {
    c: 1,
    s: 0,
  };
  const QUART = Math.PI / 2;

  function tournerAvec(x) {
    angleVeut =
      angle0 +
      ((((x - tirageX) * 2 * cam.position.distanceTo(paquet.position) * Math.tan((cam.fov * Math.PI) / 360)) /
        canvas.clientHeight) *
        1.35) /
        ech;
  }

  function lacherPaquet() {
    enMain = false;
    const elan = (angleVeut - angle0) / QUART + borne(Math.abs(vitA) / 9) * Math.sign(vitA) * 0.6;
    angleVeut =
      (Math.round(angle0 / QUART) +
        (Math.abs(elan) > 0.13 ? Math.sign(elan) * Math.max(1, Math.round(Math.abs(elan))) : 0)) *
      QUART;
  }

  function pivoter(dt) {
    if (etape !== 2) return;
    const attachees = emb.bandes.some((lambeau) => lambeau.etat < 2);
    const encore = emb.aire() > 0 || attachees;

    const cherche =
      encore &&
      !enMain &&
      !main &&
      !emb.bandes.some((lambeau) => lambeau.etat < 2 && (lambeau.auto || enVue(lambeau))) &&
      !emb.aire(vues);

    if (!encore && enMain) {
      lacherPaquet();
    }
    if (!encore && emb.bandes.every((lambeau) => lambeau.t > 0.5)) {
      angleVeut = Math.round(angle / (4 * QUART)) * 4 * QUART;
    } // tout est déchiré : le paquet se remet de face

    if (enMain) {
      const angleAvant = angle;
      angle += (angleVeut - angle) * Math.min(1, dt * 22);
      if (dt) {
        vitA += ((angle - angleAvant) / dt - vitA) * Math.min(1, dt * 14);
      }
    } else {
      const vitesseMax = encore ? 5 : 2.7;
      const vitesse = Math.max(-vitesseMax, Math.min(vitesseMax, (angleVeut - angle) * (encore ? 7 : 4.5)));
      const freinage = (encore ? 34 : 8) * dt;
      vitA += Math.max(-freinage, Math.min(freinage, vitesse - vitA));

      if (Math.abs(angleVeut - angle) < 0.004 && Math.abs(vitA) < 0.06) {
        angle = angleVeut;
        vitA = 0;
      } else {
        angle += vitA * dt;
      }
    }

    envie +=
      ((cherche && Math.abs(angleVeut - angle) < 0.02 && !calme ? 1 : 0) - envie) * Math.min(1, dt * 2.5);

    // petit balancement pour montrer qu'on peut le tourner
    const vraiA = angle + envie * 0.075 * Math.sin(t * 2.4);

    if (Math.abs(vitA) > 0.02) {
      for (const { s: tissu } of [
        ...niveaux[niv].souples,
        ...emb.bandes.filter((lambeau) => lambeau.etat === 2),
      ]) {
        if (tissu.calme) {
          for (let debut = 0; debut < tissu.n * 3; debut += 3) {
            if (tissu.p[debut] ** 2 + tissu.p[debut + 2] ** 2 < 2.6) {
              tissu.calme = 0;
              break;
            }
          }
        }
      }
    } // les coins poussent les papiers par terre

    if (Math.abs(vraiA - tourne.rotation.y) > 1e-5) {
      tourne.rotation.y = vraiA;
      tourne.updateMatrixWorld(true);
      sens = {
        c: Math.cos(vraiA),
        s: Math.sin(vraiA),
      };
    }
  }

  function avancer() {
    // au clavier Entrée suffit
    if (enigmes.actif) return;

    if (etape === 0 && prise !== 2) {
      milieuFin(depart);
      cible.copy(depart);
      prise = 2;
      auto = 0;
      detendre();
      jeu.son('ruban', 0.8);
    } else if (etape === 2) {
      const pendante = pendantes()[0];
      const endroit = emb.prochain(vues);

      if (pendante) {
        finir(pendante);
      } else if (endroit) {
        dechirer(endroit, [0, 1], false);
      } else if (emb.aire()) {
        angleVeut += 2 * QUART;
      }
    } else if (etape === 3) {
      soulever(1);
    }
  }

  const finir = (lambeau) => {
    lambeau.auto = true;
    for (const k of lambeau.tenus) {
      lambeau.s.fixe[k] = 1;
    }
  };

  let parti = false;

  function soulever(v) {
    if (parti) return;
    if (v > 0.06 && !posee) {
      posee = true;
      jeu.son('couvercle', 0.9);
    }
    veutLevee = v;
  }

  function brancher(zone) {
    let departX = 0;
    let departY = 0;
    let bas = false;
    let glisse = false;
    let debut = null;
    zone.style.touchAction = 'none';

    const lacher = () => {
      if (main) {
        main.main = false;
        if (Math.max(main.k, main.veut) > (main.b - main.a > 1.7 ? 0.78 : 0.4)) {
          finir(main);
        }
        main = null;
      }
    }; // ça ne tient presque plus

    zone.onpointerdown = (evenement) => {
      lacher();
      bas = true;
      glisse = false;
      departX = evenement.clientX;
      departY = evenement.clientY;
      try {
        zone.setPointerCapture(evenement.pointerId);
      } catch {}

      if (etape === 7) {
        tient = true;
        carte0.x = carteVeut.x;
        carte0.y = carteVeut.y;
        return;
      }

      if (enigmes.actif) {
        viser(departX, departY);
        enigmes.bas(rayon, departX, departY);
        return;
      }
      if (etape === 0 && prise !== 2) {
        saisir(departX, departY);
      }

      debut =
        etape === 2
          ? {
              ...sousLeDoigt(departX, departY),
            }
          : null;
    };

    zone.onpointermove = (evenement) => {
      if (!bas) return;
      if (tient) {
        carteVeut.y = carte0.y + (evenement.clientX - departX) * 0.011;
        carteVeut.x = Math.max(-0.9, Math.min(0.9, carte0.x + (evenement.clientY - departY) * 0.008));
        return;
      }
      if (enigmes.actif) {
        viser(evenement.clientX, evenement.clientY);
        return enigmes.glisse(evenement.clientX, evenement.clientY, rayon);
      }
      const distance = Math.hypot(evenement.clientX - departX, evenement.clientY - departY);

      if (distance > 12 && !glisse) {
        glisse = true;
        if (etape === 0) {
          jeu.son('ruban', 0.8);
        }
      }

      if (prise === 1) {
        suivre(evenement.clientX, evenement.clientY);
      }

      if (etape === 2 && prise !== 1) {
        if (main) {
          tirerLaBande(main, evenement.clientX, evenement.clientY);
        } else if (enMain) {
          tournerAvec(evenement.clientX);
        } else if (!debut) {
          debut = {
            ...sousLeDoigt(evenement.clientX, evenement.clientY),
          };
          departX = evenement.clientX;
          departY = evenement.clientY;
        } else if (!debut.fait && distance > 13) {
          const ecartX = Math.abs(evenement.clientX - departX);
          const ecartY = Math.abs(evenement.clientY - departY);

          if (debut.q || debut.papier) {
            let lambeau = debut.q;

            if (!lambeau) {
              const point = emb.versPlan(rayonLocal(evenement.clientX, evenement.clientY), debut.k);
              lambeau = dechirer(
                debut,
                point ? [point[0] - debut.u, point[1] - debut.v] : [0, departY - evenement.clientY],
                true,
              );
            }

            if (lambeau.etat === 1) {
              pincer(lambeau, departX, departY);
              tirerLaBande(lambeau, evenement.clientX, evenement.clientY);
            }
            debut = {
              fait: true,
            };
          } else if (ecartY >= ecartX) {
            const touche = sousLeDoigt(evenement.clientX, evenement.clientY);
            if (touche && (touche.papier || touche.q)) {
              debut = touche;
              departX = evenement.clientX;
              departY = evenement.clientY;
            }
          } // le doigt arrive du bord
          else if (emb.aire() || emb.bandes.some((pendante) => pendante.etat < 2)) {
            enMain = true;
            tirageX = evenement.clientX;
            angle0 = angleVeut = angle;
            envie = 0;
            jeu.consigne('');
          }
        }
      }

      const tirage = borne((departY - evenement.clientY) / Math.min(230, zone.clientHeight * 0.28));
      if (etape === 3) {
        soulever(tirage);
      }
    };

    zone.onpointerup = zone.onpointercancel = (evenement) => {
      if (!bas) return;
      bas = false;

      if (tient) {
        tient = false;
        if (Math.hypot(evenement.clientX - departX, evenement.clientY - departY) < 8) {
          carteVeut.y += Math.PI;
        }
        return;
      }

      if (enigmes.actif) return enigmes.haut(evenement.clientX);
      lacher();
      if (enMain) {
        lacherPaquet();
      }
      const touche = !glisse && evenement.type === 'pointerup';

      if (prise === 1 && etape > 0) {
        prise = 0;
        const tissu = bout.s;
        tissu.calme = 0;
        for (let k = tissu.n - 3; k < tissu.n; k++) {
          tissu.fixe[k] = 0;
        }
      } else if (etape === 0 && prise === 1) {
        if (tire > 0.86) {
          prise = 2;
          auto = tire * 0.9;
          depart.copy(cible);
        } else {
          prise = 0;
          if (touche) {
            jeu.consigne('Garde le doigt appuyé, et tire');
          }
        }
      } else if (etape === 3) {
        {
          const oui = Math.max(levee, veutLevee) > 0.4;
          soulever(oui ? 1 : 0);
          parti = oui;
        }
        if (touche) {
          jeu.consigne('Fais glisser le couvercle vers le haut');
        }
      } else if (touche && etape === 2) {
        oisif = 2;

        jeu.consigne(
          debut?.papier || debut?.q
            ? 'Fais glisser ton doigt pour déchirer'
            : emb.aire(vues) || pendantes().some(enVue)
              ? 'Continue de déchirer'
              : 'Fais glisser ton doigt pour tourner le paquet',
        );
      }
    };

    zone.onclick = (evenement) => {
      if (evenement.detail === 0 && etape === 7) {
        carteVeut.y += Math.PI;
      } else if (evenement.detail === 0) {
        avancer();
      }
    };
  }

  // PC lent : on baisse la qualité, pas la fluidité
  let lentes = 0;
  let comptees = 0;

  const mesurer = (distances) => {
    if (distances > 0.5 || document.hidden) return;
    comptees++;
    if (distances > 0.03) {
      lentes++;
    }

    if (comptees === 24) {
      if (lentes > 14 && finesse > 0.45) {
        finesse *= 0.72;
        taille();
      }
      comptees = lentes = 0;
    }
  };

  rendu.shadowMap.autoUpdate = false;
  rendu.shadowMap.needsUpdate = true;

  function relier(tissuA, ligneA, tissuB, ligneB) {
    // deux morceaux du même ruban restent attachés
    const pointsA = tissuA.p;
    const pointsB = tissuB.p;
    const debutA = ligneA * tissuA.nx * 3;
    const debutB = ligneB * tissuB.nx * 3;

    const distance = (i, j) =>
      Math.hypot(
        pointsA[debutA + i * 3] - pointsB[debutB + j * 3],
        pointsA[debutA + i * 3 + 1] - pointsB[debutB + j * 3 + 1],
        pointsA[debutA + i * 3 + 2] - pointsB[debutB + j * 3 + 2],
      );

    const droit = distance(0, 0) + distance(2, 2) <= distance(0, 2) + distance(2, 0);

    for (let i = 0; i < 3; i++) {
      for (let cumul = 0; cumul < 3; cumul++) {
        const x = debutA + i * 3 + cumul;
        const y = debutB + (droit ? i : 2 - i) * 3 + cumul;
        const milieu = (pointsA[x] + pointsB[y]) / 2;
        pointsA[x] += (milieu - pointsA[x]) * 0.4;
        pointsB[y] += (milieu - pointsB[y]) * 0.4;
      }
    }

    if (tissuA.calme < 40 || tissuB.calme < 40) {
      tissuA.calme = tissuB.calme = Math.min(tissuA.calme, tissuB.calme);
    }
  }

  function tenirBout(duree) {
    // le bout du ruban reste entre les doigts
    const tissu = bout.s;
    const debut = (tissu.ny - 1) * 3;

    if (!prise) {
      for (let i = 0; i < 3; i++) {
        tissu.fixe[debut + i] = 0;
      }
      return;
    }

    if (etape === 0) {
      milieuFin(finBout);

      tissu.etire = Math.min(
        2.6,
        Math.max(
          tissu.etire,
          ((TAILLE / 2 + Math.hypot(finBout.x, finBout.y - HAUT, finBout.z - TAILLE / 2)) / 2.05) * 1.02,
        ),
      );
    }

    for (let i = 0; i < 3; i++) {
      tissu.fixe[debut + i] = 1;
      finBout.fromArray(tissu.p, (debut + i) * 3);
      const versX = cible.x + (i - 1) * 0.15;
      const force = Math.min(1, duree * 22);

      tissu.poser(
        debut + i,
        finBout.x + (versX - finBout.x) * force,
        finBout.y + (cible.y - finBout.y) * force,
        finBout.z + (cible.z - finBout.z) * force,
      );
    }

    tissu.calme = 0;
  }

  function matiere(duree) {
    // petits pas de temps pour les tissus
    const paquetPlein = {
      e: TAILLE / 2 + 0.012,
      y: HAUT + 0.012,
    };
    const nue = {
      e: COTE_COUVERCLE / 2 + 0.02,
      y: HAUT - 0.01,
    };

    if (etape === 0) {
      if (prise === 2) {
        auto += duree;
        const k = doux(borne(auto / 1.15));
        cible.copy(depart).add(V(-0.35 * k, -0.15 * k + 0.25 * Math.sin(k * Math.PI), 2.3 * k));
      }
      const loin = prise
        ? cible.distanceTo(prise === 1 ? depart : V().fromArray(bout.s.repos, ((bout.s.ny - 1) * 3 + 1) * 3))
        : 0;

      const veut =
        prise === 2
          ? Math.max(tire, borne(auto / 1.05))
          : prise === 1
            ? Math.max(tire, borne(tire0 + loin / 1.4))
            : tire;

      tire += (veut - tire) * Math.min(1, duree * 16);
      tenirBout(duree);
      if (tire > 0.965) return lacherRuban();
    }

    const obstacle =
      etape < 2
        ? paquetPlein
        : etape < 4
          ? {
              ...nue,
              ...sens,
            }
          : {
              e: COTE / 2 + 0.02,
              y: HAUTEUR,
            };

    if (niv) {
    } else if (etape === 0) {
      bouts.forEach(({ s: tissu }, i) =>
        tissu.pas(duree, {
          gravite: 7,
          air: 0.95,
          boite: {
            e: TAILLE / 2 + 0.035,
            y: HAUT + 0.035,
          },
          sol: 0.04 + i * 0.006,
        }),
      );
    } else {
      if (prise === 1) {
        tenirBout(duree);
      }
      surDessus = 0;

      souples.forEach((lambeau, i) => {
        if (lambeau.s.calme >= 40) return;
        if (etape < 3 && glisser(lambeau, duree)) {
          surDessus++;
        }

        lambeau.s.pas(duree, {
          gravite: 7,
          air: 0.985,
          boite: obstacle,
          sol: 0.014 + i * 0.006,
        });
      });

      relier(souples[6].s, 0, souples[5].s, 0);
      relier(souples[7].s, 15, souples[4].s, 0);
    }

    if (emb.bandes.length && compteur++ % 8 === 0) {
      refaireRelief();
    }

    for (const feuille of [...emb.bandes]) {
      if (feuille.etat === 1 && (feuille.main || feuille.auto || (feuille.k > 0.22 && !emb.aire()))) {
        feuille.s.calme = 0;
      }
      if (feuille.s.calme < 40) {
        avancerFeuille(feuille, duree);
      }
    } // réveille la bande si on la touche
  }

  // les murs tombent à plat et on passe au paquet suivant
  const range = [
    [-2.45, -2.2],
    [1.7, -1.5],
  ].map(([x, z], distance) => {
    const placeLibre = versNous(x, z).divideScalar(niveaux[distance].ech);
    return [placeLibre.x, placeLibre.z];
  });

  range.push([-1.25, -2.45]); // où on pose chaque couvercle
  let tMur = 0;
  let ech = 1;
  let sol = 0;
  const COUCHE = 1.5;

  function tomberMurs(dt) {
    const niveau = niveaux[niv];
    const bord = COTE / 2 - 0.015;
    tMur += dt;
    let bouge2 = false;

    for (const mur of niveau.murs) {
      if (tMur < mur.retard || mur.pose) continue;
      bouge2 = true;
      mur.v += (1.6 + 10 * Math.sin(mur.a)) * dt;
      mur.a += mur.v * dt;

      if (mur.a > COUCHE) {
        mur.a = COUCHE;

        if (mur.v > 1.2) {
          jeu.son('pose', 0.42);
          vibre(9);
          mur.v *= -0.16;
        } else {
          mur.pose = true;
        }
      }

      mur.axe.rotation.x = mur.a;
    }

    if (bouge2) {
      for (const { s: tissu } of [...niveau.souples, ...niveau.emb.bandes]) {
        let touche = false;

        for (const {
          a: rotation,
          n: [normaleX, normaleZ],
        } of niveau.murs) {
          if (rotation > 0.2) {
            const cot = 1 / Math.tan(rotation);
            const loin = niveau.Hm * Math.sin(rotation) + 0.03;

            for (let debut = 0; debut < tissu.n * 3; debut += 3) {
              const distance = tissu.p[debut] * normaleX + tissu.p[debut + 2] * normaleZ - bord;

              const hors = Math.max(
                0,
                distance - loin,
                Math.abs(tissu.p[debut] * normaleZ - tissu.p[debut + 2] * normaleX) - COTE / 2,
                -distance,
              );

              if (hors > 0.3 || distance < -0.1) continue;
              const y = Math.max(0.003, Math.min(distance, loin) * cot - 0.02) + hors * 0.4;
              if (tissu.p[debut + 1] > y) {
                tissu.p[debut + 1] = tissu.o[debut + 1] = y;
                touche = true;
              }
            }
          }
        }

        if (touche) {
          tissu.dessiner();
        }
      }
    } // les papiers se font aplatir dessous

    const z = doux(borne((tMur - 0.7) / 1.35));
    const tailleSuivante = niveaux[niv + 1];
    ech = niveau.ech + (tailleSuivante.ech - niveau.ech) * z;
    sol = niveau.y + (tailleSuivante.y - niveau.y) * z;

    if (tMur > 2.1) {
      passerA(niv + 1);
      etape = 2;
      tEtape = tMur = 0;
      angle = angleVeut = vitA = envie = 0;
      sens = {
        c: 1,
        s: 0,
      };
      levee = veutLevee = 0;
      posee = lourd = parti = false;
      tCouvercle = -1;
      oisif = -1.6;
      refaireRelief();
      jeu.consigne(niv === 1 ? 'Encore un paquet ?!' : "Et encore un ! Promis, c'est le dernier");
    }
  }

  // reprendre une partie : on remet directement la table comme elle était, sans refaire les étapes
  const oterRuban = () => {
    ruban.visible = false;

    for (const { s: tissu, m: mesh } of souples) {
      mesh.visible = false;
      tissu.actif = true;
      tissu.calme = 99;
      tissu.p.fill(99);
      tissu.o.fill(99);
    }
  };

  function reprendre({ n: numero, e: etapeVoulue, f: finies, j }) {
    // n : le paquet, e : l'étape, f : ses énigmes sont finies, j : où en sont ses énigmes
    for (let i = 0; i < numero; i++) {
      const niveau = niveaux[i];
      const [x, z] = range[i];
      etages[i].ranger();
      niveau.emb.vider();
      niveau.couvercle.position.set(x, i ? 0.12 : 0, z);
      niveau.couvercle.rotation.set(0, 0.3, 0);
      for (const mur of niveau.murs) {
        mur.a = mur.axe.rotation.x = COUCHE;
        mur.pose = true;
      }
    }

    if (numero || etapeVoulue) {
      oterRuban();
    }
    passerA(numero);
    ({ ech, y: sol } = niveaux[numero]);
    paquet.visible = true;
    etape = numero ? Math.max(2, etapeVoulue) : etapeVoulue;
    tEtape = 0;
    oisif = -1.6;
    if (finies) {
      enigmes.ranger();
    } else if (j) {
      enigmes.remettre(j);
    }

    if (etape === 3) {
      emb.vider();
      if (numero < 2) {
        niveaux[numero + 1].paquet.visible = true;
      }
    }

    if (etape) {
      refaireRelief();
    }
    redire();
  }

  const redire = () =>
    enigmes.actif
      ? enigmes.dire()
      : jeu.consigne(
          {
            0: 'Tire sur le ruban',
            2: 'Déchire le papier',
            3: 'Soulève le couvercle',
          }[etape] || '',
        );

  const penche = new T.Quaternion().setFromEuler(new T.Euler(-0.17, 0, 0));
  const enQ = new T.Quaternion();
  const avant3 = V();
  const couchee = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + 0.1, 0.05, 0.32));
  const face = new T.Quaternion();
  const devant = V();

  // un papier tombé entre nous et le cadeau s'efface doucement
  const genants = [];
  let tVue = 0;

  function gene(objet, tissu) {
    const loin = cam.position.length();
    const cote = 0.62 * COTE * ech;
    const coin = V();
    let [gauche, droite, bas, haut] = [1, -1, 1, -1];
    for (let i = 0; i < 8; i++) {
      coin.set(i & 1 ? cote : -cote, sol + (i & 2 ? 1.5 : 0.2) * ech, i & 4 ? cote : -cote).project(cam);
      gauche = Math.min(gauche, coin.x);
      droite = Math.max(droite, coin.x);
      bas = Math.min(bas, coin.y);
      haut = Math.max(haut, coin.y);
    }
    const devant = coin.set(0, sol + 0.75 * ech, 0).distanceTo(cam.position) - cote;
    let dessus = 0;
    for (let k = 0; k < tissu.n; k += 3) {
      objet.localToWorld(coin.fromArray(tissu.p, k * 3));
      const distance = coin.distanceTo(cam.position);
      if (distance > devant) continue;
      if (distance < loin * 0.4) return true;
      coin.project(cam);
      if (coin.x > gauche && coin.x < droite && coin.y > bas && coin.y < haut && ++dessus > 3) return true;
    }
    return false;
  }

  function degager(dt) {
    tVue += dt;
    if (tVue > 0.25 && etape !== 0) {
      tVue = 0;
      for (const niveau of niveaux.slice(0, niv + 1)) {
        const tombes = niveau.emb.bandes.filter((feuille) => feuille.etat === 2 && feuille.t > 0.7);
        for (const { g, m, s: tissu } of [...tombes, ...niveau.souples]) {
          const objet = g || m;
          if (!objet.visible || objet.userData.part || !gene(objet, tissu)) continue;
          objet.userData.part = true;
          const mailles = objet.isMesh ? [objet] : objet.children;
          for (const maille of mailles) {
            const copier = (matiere) => Object.assign(matiere.clone(), { transparent: true });
            maille.material = Array.isArray(maille.material)
              ? maille.material.map(copier)
              : copier(maille.material);
            maille.castShadow = false;
          }
          genants.push({ objet, matieres: mailles.flatMap((maille) => maille.material), reste: 1 });
        }
      }
    }
    for (const lui of genants) {
      if (lui.reste <= 0) continue;
      lui.reste -= dt / 0.5;
      for (const matiere of lui.matieres) {
        matiere.opacity = Math.max(0, lui.reste);
        if (matiere.alphaMap) {
          matiere.alphaTest = Math.max(0.01, 0.5 * lui.reste);
        }
      }
      lui.objet.visible = lui.reste > 0;
    }
  }

  function defiler(now) {
    const pas = Math.min(50, now - avant);
    for (encore = vite - 1; encore > 0; encore--) {
      image(avant + pas);
    }
    if (vite > 1) {
      avant = now - pas;
    }
    image(now);
  }

  function image(now) {
    const reel = (now - avant) / 1000;
    const dt = Math.max(0, Math.min(0.08, reel));
    avant = now;
    if (!manuel && vite === 1) {
      mesurer(reel);
    }
    t += dt;
    tEtape += dt;
    if (tCouvercle >= 0) {
      tCouvercle += dt;
    }
    reste += dt;
    while (reste >= PAS) {
      reste -= PAS;
      matiere(PAS);
    }
    if (etape === 1 && tEtape > 0.9 && (!surDessus || tEtape > 3)) {
      etape = 2;
      tEtape = 0;
      jeu.consigne('Déchire le papier');
    }
    enigmes.image(dt);
    pivoter(dt);

    if (
      etape === 2 &&
      !emb.aire() &&
      emb.bandes.every((feuille) => feuille.etat === 2 && feuille.t > 0.9) &&
      angle === angleVeut &&
      !enMain
    ) {
      if (niv < 2) {
        niveaux[niv + 1].paquet.visible = true;
      }
      angle = angleVeut = tourne.rotation.y = 0;
      tourne.updateMatrixWorld(true);
      sens = {
        c: 1,
        s: 0,
      };
      etape = 3;
      tEtape = 0;
      jeu.consigne('Soulève le couvercle');
    }

    if (etape === 3) {
      levee += (veutLevee - levee) * Math.min(1, dt * (veutLevee === 1 ? 3 : 10));
      if (levee > 0.93) {
        etape = 4;
        tCouvercle = 0;
        jeu.consigne('');
      }
    }

    if (etape === 8) {
      tomberMurs(dt);
    }
    const levee2 = niv < 2 ? 1.2 : 0.95;
    suit += ((prise === 1 || main ? 0 : 1) - suit) * Math.min(1, dt * 3);
    cameraX += (sourisX - cameraX) * Math.min(1, dt * 3);
    cameraY += (sourisY - cameraY) * Math.min(1, dt * 3);
    const ouvert = tCouvercle < 0 || niv < 2 ? 0 : doux(borne(tCouvercle / 2.6));
    const largeurVue = Math.tan((cam.fov * Math.PI) / 360);
    const dist =
      Math.max(4.3 / (2 * largeurVue), 3.7 / (2 * largeurVue * cam.aspect)) *
      (1 - 0.08 * ouvert) *
      (1 - 0.19 * enigmes.k) *
      ech;
    const azimut = (calme ? 0 : Math.sin(t * 0.32) * 0.05) + cameraX * 0.16 * suit;
    const elevation = 0.4 - 0.16 * enigmes.k + ouvert * 0.2 - cameraY * 0.06 * suit;
    cam.position.set(
      Math.sin(azimut) * Math.cos(elevation) * dist,
      sol + 1.1 * ech + Math.sin(elevation) * dist,
      Math.cos(azimut) * Math.cos(elevation) * dist,
    );
    cam.lookAt(0, sol + (1.2 - 0.37 * enigmes.k + ouvert * 0.2) * ech, 0);
    if (soleil.shadow.focus !== Math.min(1, ech * 1.3)) {
      soleil.shadow.focus = Math.min(1, ech * 1.3);
      soleil.shadow.normalBias = 0.02 * ech;
      soleil.target.position.y = 0.6 * ech;
    }
    cam.updateMatrixWorld();
    degager(dt);
    flotter(dt, t, cam, dist);

    if (etape === 0) {
      if (!prise && !calme && !enigmes.actif && t % 5.5 > 4.6 && t % 5.5 < 5) {
        for (let i = 0; i < 6; i++) {
          bout.s.o[((bout.s.ny - 1 - (i >> 1)) * 3 + (i % 3)) * 3 + 2] -= 0.0007;
        }
      }

      if (Math.abs(tire - tireVu) > 0.002) {
        tireVu = tire;
        const k = 1 - borne(tire / 0.84);
        const serrage = doux(borne((tire - 0.66) / 0.3));
        boucleA.visible = k > 0.03;

        if (boucleA.visible) {
          bande(boucle(k), axeB, (u) => largeurB(u) * Math.min(1, 0.35 + k * 2.2), {
            ...optB,
            plis: 0.03 * k,
            g0: boucleA.geometry,
          });
        }

        bande(nouer(serrage), axeN, largeurN, {
          ...optN,
          g0: noeud.geometry,
        });
      }
    }

    if (etape === 0) {
      for (const bout2 of bouts) {
        bout2.s.dessiner(true);
      }
    } else if (!niv) {
      for (const bout2 of souples) {
        if (bout2.s.calme < 40) {
          bout2.s.dessiner(bout2.fente);
        }
      }
    }

    for (const lambeau of emb.bandes) {
      if (lambeau.s.calme < 40) {
        emb.dessiner(lambeau);
      }
    }

    if (etape === 2 && !enigmes.actif) {
      // on dit quoi faire après un petit moment sans rien
      const attachees = pendantes();
      const vues2 = emb.aire(vues) > 0 || attachees.some(enVue);
      const attend = vues2 ? 1.8 : 0.5;

      if (
        main ||
        enMain ||
        vitA ||
        !(emb.aire() || attachees.length) ||
        emb.bandes.some((feuille) => feuille.auto && feuille.etat === 1)
      ) {
        oisif = Math.min(oisif, 0);
      } else if ((oisif += dt) > attend && oisif - dt <= attend) {
        jeu.consigne(
          !vues2
            ? 'Tourne le paquet'
            : emb.bandes.length
              ? 'Continue de déchirer'
              : niv
                ? 'Déchire, dans le sens que tu veux'
                : 'Déchire le papier',
        );
      }
    }

    if (etape === 3) {
      const montee = doux(levee);
      couvercle.position.set(0, baseCouvercle + montee * levee2, 0);
      couvercle.rotation.set(-montee * 0.07, 0, montee * 0.035);
    }

    if (tCouvercle >= 0) {
      // la main pose le couvercle derrière, sur la table
      const depuis = tCouvercle;
      const avance = doux(borne(depuis / 1));
      const descente = doux(borne((depuis - 0.72) / 0.75));
      const [rangeX, rangeZ] = range[niv];

      couvercle.position.set(
        rangeX * avance,
        (baseCouvercle + levee2 + Math.sin(avance * Math.PI) * 0.12) * (1 - descente) +
          (niv ? 0.12 : 0) * descente,
        rangeZ * avance,
      );

      couvercle.rotation.set(
        -0.07 * (1 - descente),
        avance * 0.3,
        0.035 * (1 - descente) + Math.sin(avance * Math.PI) * 0.06,
      );
      if (depuis > 1.36 && !lourd) {
        lourd = true;
        jeu.son('pose', 0.7);
        vibre(12);
      }

      if (niv < 2) {
        if (depuis > 1.5 && etape === 4) {
          etape = 8;
          tMur = 0;
        }
      } else if (carte) {
        // assez près pour remplir l'écran, et encore un peu plus près côté code
        const taille = carte.scale.x * paquet.scale.x;
        const place = 0.6 + 0.09 * borne(-Math.cos(carteA.y) * 1.5);
        const pres = Math.max(
          (CARTE_L * taille) / (0.9 * 2 * largeurVue * cam.aspect),
          (CARTE_H * taille) / (place * 2 * largeurVue),
        );
        // la carte monte de la boîte en tournant, puis vient devant nous
        const monte = doux(borne((depuis - 2.1) / 1.8));
        const leve = doux(borne((depuis - 2.6) / 1.3));
        const vient = doux(borne((depuis - 3.4) / 1.7));
        const fremit = borne((depuis - 1.3) / 0.5) * (1 - monte);
        const inv = enQ.copy(paquet.quaternion).invert();
        face.copy(inv).multiply(cam.quaternion);
        if (depuis > 1.3 && !prisEnv) {
          prisEnv = true;
          jeu.son('deplie', 0.45, 0.8);
        }
        devant.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(pres).add(cam.position);
        paquet.worldToLocal(devant);
        avant3.set(0.02, HAUTEUR - 0.2 + 1.2 * monte + 0.012 * fremit * Math.abs(Math.sin(t * 19)), 0.05);
        carte.position.lerpVectors(avant3, devant, vient);
        lueur.intensity = 5 * doux(borne((depuis - 0.7) / 1.4)) * (1 - 0.75 * vient);
        if (depuis > 5.2 && etape === 4) {
          etape = 7;
          jeu.son('ding', 0.8);
          jeu.fini();
        }

        if (etape === 7) {
          if (!tient) {
            carteVeut.y = Math.round(carteVeut.y / Math.PI) * Math.PI;
            carteVeut.x = 0;
          }
          const v = Math.min(1, dt * (tient ? 20 : 5));
          carteA.y += (carteVeut.y - carteA.y) * v;
          carteA.x += (carteVeut.x - carteA.x) * v;
        }

        // presque immobile côté code, pour pouvoir le lire
        const auDos = Math.cos(carteA.y) < 0;
        const libre = tient ? 0 : vient * (0.15 + 0.85 * Math.max(0, Math.cos(carteA.y)));
        if (etape === 7 && auDos !== dosVu) {
          dosVu = auDos;
          jeu.carteTournee(auDos);
        }
        carte.userData.vivre(t);

        penche.setFromEuler(
          new T.Euler(
            carteA.x + 0.07 * Math.sin(t * 1.1) * libre,
            carteA.y - (1 - doux(borne((depuis - 2.6) / 2.5))) * TOURC + 0.22 * Math.sin(t * 0.8) * libre,
            0,
          ),
        );

        carte.quaternion.copy(couchee).slerp(enQ.copy(face).multiply(penche), leve);
        if (fremit) {
          carte.rotateZ(0.012 * fremit * Math.sin(t * 23));
        }
      }
    }

    for (const lampion of lampions) {
      lampion.material.opacity =
        lampion.userData.b * (0.72 + 0.28 * Math.sin(t * lampion.userData.v + lampion.userData.p));
    }

    grains.forEach((grain, i) => {
      const scintille = 0.14 + 0.12 * Math.sin(t * 2 + grain.a * 5);
      positionsGrains[i * 3] = grain.x + Math.sin(t * 0.4 + grain.a) * 0.25;
      positionsGrains[i * 3 + 1] = 0.2 + ((grain.y + t * grain.v) % 4.5);
      positionsGrains[i * 3 + 2] = grain.z;
      couleursGrains[i * 3] = scintille;
      couleursGrains[i * 3 + 1] = scintille * 0.66;
      couleursGrains[i * 3 + 2] = scintille * 0.24;
    });

    geometrie.attributes.position.needsUpdate = geometrie.attributes.color.needsUpdate = true;
    if (encore) return;
    rendu.shadowMap.needsUpdate = enigmes.actif || etape > 0 || prise > 0 || t < 1;
    rendu.render(scene, cam);
    if (!arretImage) {
      requestAnimationFrame(defiler);
    }
  }

  const TOURC = Math.PI * 2;
  const lueur = new T.PointLight('#ffd98a', 0, 2.2, 1.6);
  lueur.position.set(0, HAUTEUR - 0.1, 0);
  niveaux[2].paquet.add(lueur);
  let carte = null;
  let dosVu = false;
  let tient = false;
  const carteA = {
    x: 0,
    y: 0,
  };
  const carteVeut = {
    x: 0,
    y: 0,
  };
  const carte0 = {
    x: 0,
    y: 0,
  };
  let oisif = 0;
  let tireVu = 0;
  let lourd = false;
  let prisEnv = false;
  image(avant + 16);

  return {
    jouer(j) {
      jeu = {
        ...jeu,
        ...j,
      };
      for (const lambeau of souples) {
        lambeau.m.visible = true;
      }
      for (const nom of niveaux) {
        nom.paquet.visible = true;
      }
      rendu.shadowMap.needsUpdate = true;
      rendu.render(scene, cam);
      souples.slice(6).forEach((lambeau) => {
        lambeau.m.visible = false;
      });
      for (const nom of niveaux) {
        nom.paquet.visible = nom === niveaux[0];
      } // préparée d'avance, pour ne pas saccader à l'ouverture
      carte = creerCarte({
        aniso,
        ...j.carte,
      });
      carte.scale.setScalar(0.9);
      carte.position.set(0.02, HAUTEUR - 0.2, 0.05);
      carte.quaternion.copy(couchee);
      niveaux[2].paquet.add(carte);
      brancher(j.zone);
      if (j.reprise) {
        reprendre(j.reprise);
      } else {
        enigmes.dire();
      }
    },
    avancer,
    get temps() {
      return t;
    },
    accelerer(fois) {
      vite = fois;
    },
    redire,
    get etat() {
      if (niv < 2 && (etape === 4 || etape === 8))
        return {
          n: niv + 1,
          e: 2,
          f: 0,
          j: null,
        };

      const finies = +enigmes.resolu;
      const j = finies ? null : enigmes.etat;

      return finies || j
        ? {
            n: niv,
            e: etape === 1 ? 2 : Math.min(3, etape),
            f: finies,
            j,
          }
        : null;
    },
    // null : rien n'est commencé
    get indice() {
      return enigmes.actif
        ? enigmes.cle
        : {
            0: 'ruban',
            2: 'papier',
            3: 'couvercle',
          }[etape];
    },
    get enigmes() {
      return enigmes;
    },
    montrer(guide) {
      return enigmes.actif && montrerCoup(enigmes, enigmes.cle, guide);
    },
    cacherCoup,
    ou(objet) {
      const v = objet.getWorldPosition(V()).project(cam);
      const cadre = canvas.getBoundingClientRect();
      return [cadre.left + ((v.x + 1) / 2) * cadre.width, cadre.top + ((1 - v.y) / 2) * cadre.height];
    },
    rubans: bouts.map((lambeau) => lambeau.s),
    essai(secondes) {
      manuel = arretImage = true;
      const images = Math.max(1, Math.round(secondes * 30));
      for (encore = images - 1; encore >= 0; encore--) {
        image(avant + 1000 / 30);
      }
      encore = 0;

      return {
        etape,
        tire: +tire.toFixed(2),
        niveau: niv,
        papier: emb.aire(),
        bandes: emb.bandes.length,
      };
    },
    // pour les essais
    get genants() {
      return genants.length;
    },
    pause() {
      arretImage = true;
    },
  };
}
