// énigmes du premier paquet, le ruban est bloqué tant qu'il en reste
import * as T from './lib/three.module.js';
import { creerTrappe } from './trappe.js';
import { creerMecanique } from './mecanique.js';
import { creerAtelier, dessins, peindreGateau } from './atelier.js';

const TOUR = Math.PI * 2;
const QUART = Math.PI / 2;
const borne = (x) => Math.min(1, Math.max(0, x));
const doux = (x) => x * x * (3 - 2 * x);
const CODE = [3, 1, 1, 2];
const POLICE = '"Trebuchet MS", Verdana, sans-serif';

export function creerEnigmes({ paquet, S: TAILLE, HT: HAUT, aniso, son, consigne, mots }) {
  const repos = paquet.rotation.y;
  const atelier = creerAtelier(aniso);
  const { image, poser, laiton, acier, laque, pave, plaquer, lueur } = atelier;

  const mecanique = creerMecanique({
    paquet,
    S: TAILLE,
    A: atelier,
    son,
  });

  const face = (k) => {
    const devant = new T.Group();
    devant.rotation.y = k * QUART;
    paquet.add(devant);
    return devant;
  }; // 0 devant, 1 droite, 2 derrière, 3 gauche

  // le cadenas, sur le devant
  const CADENAS_Y = 0.78;
  const cadenas = new T.Group();
  cadenas.position.set(0, CADENAS_Y, TAILLE / 2);
  face(0).add(cadenas);

  {
    const forme = new T.Shape();
    const demiLargeur = 0.74;
    const demiHauteur = 0.33;
    const arrondi = 0.12;
    forme.moveTo(-demiLargeur + arrondi, -demiHauteur);
    forme.lineTo(demiLargeur - arrondi, -demiHauteur);
    forme.quadraticCurveTo(demiLargeur, -demiHauteur, demiLargeur, -demiHauteur + arrondi);
    forme.lineTo(demiLargeur, demiHauteur - arrondi);
    forme.quadraticCurveTo(demiLargeur, demiHauteur, demiLargeur - arrondi, demiHauteur);
    forme.lineTo(-demiLargeur + arrondi, demiHauteur);
    forme.quadraticCurveTo(-demiLargeur, demiHauteur, -demiLargeur, demiHauteur - arrondi);
    forme.lineTo(-demiLargeur, -demiHauteur + arrondi);
    forme.quadraticCurveTo(-demiLargeur, -demiHauteur, -demiLargeur + arrondi, -demiHauteur);

    const facade = poser(
      new T.Mesh(
        new T.ExtrudeGeometry(forme, {
          depth: 0.12,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.025,
          bevelSegments: 4,
          curveSegments: 14,
        }),
        laiton,
      ),
    );

    facade.position.z = 0.02;
    cadenas.add(facade);

    // le boîtier derrière les molettes, on le voit quand le cadenas tombe
    const boitier = poser(new T.Mesh(atelier.pave(1.44, 0.62, 0.29, 0.1, 0.02), laiton));
    boitier.position.z = -0.265;
    cadenas.add(boitier);
    const plaqueLarge = 1.44;
    const plaqueHaute = 0.62;
    const LARGE = 2048;
    const HAUTE = 882;
    const parUnite = LARGE / plaqueLarge;

    const brosse = (ctx, fonce) => {
      for (let i = 0; i < 5200; i++) {
        const y = Math.random() * HAUTE;
        ctx.fillStyle =
          Math.random() < 0.5
            ? `rgba(255,255,255,${0.05 + Math.random() * 0.1})`
            : `rgba(${fonce},${0.05 + Math.random() * 0.12})`;
        ctx.fillRect(Math.random() * LARGE - 300, y, 200 + Math.random() * 900, 0.8 + Math.random() * 1.2);
      }
    };

    const fentes = (x, silhouette) => {
      for (let i = 0; i < 4; i++) {
        silhouette(LARGE / 2 + (i - 1.5) * 0.33 * parUnite, HAUTE / 2, 0.286 * parUnite, 0.53 * parUnite);
      }
    };
    const trait = (ctx, matiereTrait, rayon) => {
      ctx.beginPath();
      ctx.roundRect(matiereTrait, matiereTrait, LARGE - 2 * matiereTrait, HAUTE - 2 * matiereTrait, rayon);
      ctx.stroke();
    };

    const carte = image(LARGE, HAUTE, (ctx) => {
      ctx.fillStyle = '#d9a03a';
      ctx.fillRect(0, 0, LARGE, HAUTE);
      brosse(ctx, '90,50,0');
      const degrade = ctx.createRadialGradient(LARGE / 2, HAUTE / 2, 500, LARGE / 2, HAUTE / 2, 1180);
      degrade.addColorStop(0, 'rgba(70,35,0,0)');
      degrade.addColorStop(1, 'rgba(70,35,0,.42)');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, LARGE, HAUTE);
      ctx.lineWidth = 9;
      ctx.strokeStyle = 'rgba(60,28,0,.75)';
      trait(ctx, 40, 110);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,240,200,.75)';
      trait(ctx, 47, 104);

      fentes(ctx, (posX, posY, largeur, hauteur) => {
        ctx.save();
        ctx.shadowColor = 'rgba(40,18,0,.85)';
        ctx.shadowBlur = 26;
        ctx.fillStyle = '#1c0f06';
        ctx.beginPath();
        ctx.roundRect(posX - largeur / 2, posY - hauteur / 2, largeur, hauteur, 26);
        ctx.fill();
        ctx.restore();
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#f2cf86';
        ctx.beginPath();
        ctx.roundRect(posX - largeur / 2 - 6, posY - hauteur / 2 - 6, largeur + 12, hauteur + 12, 32);
        ctx.stroke();
      });
    });

    const grain = image(LARGE, HAUTE, (ctx) => {
      ctx.fillStyle = '#7d7d7d';
      ctx.fillRect(0, 0, LARGE, HAUTE);
      brosse(ctx, '0,0,0');
      fentes(ctx, (posX, posY, largeur, hauteur) => {
        ctx.fillStyle = '#fff';
        ctx.fillRect(posX - largeur / 2, posY - hauteur / 2, largeur, hauteur);
      });
    });

    grain.colorSpace = T.NoColorSpace;

    const devant = new T.Mesh(
      plaquer(new T.ShapeGeometry(atelier.rond(plaqueLarge, plaqueHaute, 0.1), 14), plaqueLarge, plaqueHaute),
      new T.MeshStandardMaterial({
        map: carte,
        metalness: 1,
        roughness: 0.72,
        roughnessMap: grain,
        bumpMap: grain,
        bumpScale: 0.35,
        envMap: atelier.STUDIO,
      }),
    );

    devant.position.z = 0.1665;
    devant.receiveShadow = true;
    cadenas.add(devant); // façade

    for (const x of [-1, 1]) {
      for (const y of [-1, 1]) {
        const vis = new T.Group();
        const tete = poser(new T.Mesh(new T.CylinderGeometry(0.026, 0.03, 0.016, 28), acier));

        const fente = new T.Mesh(
          new T.BoxGeometry(0.04, 0.007, 0.003),
          new T.MeshStandardMaterial({
            color: '#2b2f36',
          }),
        );

        tete.rotation.x = QUART;
        fente.position.z = 0.009;
        vis.add(tete, fente);
        vis.position.set(x * 0.675, y * 0.255, 0.172);
        vis.rotation.z = x * 1.1 + y * 0.6;
        cadenas.add(vis);
      }
    }
  } // quatre vis

  const anse = new T.Group();
  anse.position.set(0.3, 0.3, 0.09);
  cadenas.add(anse);

  {
    const courbe = new T.CurvePath();
    const v = (x, y) => new T.Vector3(x, y, 0);
    courbe.add(new T.LineCurve3(v(0, -0.5), v(0, 0.12)));
    courbe.add(new T.CubicBezierCurve3(v(0, 0.12), v(0, 0.5), v(-0.6, 0.5), v(-0.6, 0.12)));
    courbe.add(new T.LineCurve3(v(-0.6, 0.12), v(-0.6, -0.05)));
    anse.add(poser(new T.Mesh(new T.TubeGeometry(courbe, 70, 0.058, 18), acier)));
  }

  {
    const trou = new T.Mesh(
      new T.CircleGeometry(0.07, 28),
      new T.MeshBasicMaterial({
        color: '#2a1406',
      }),
    );

    trou.rotation.x = -QUART;
    trou.position.set(-0.3, 0.357, 0.09);
    cadenas.add(trou);
  }

  const RAYON = 0.27;
  const LONGUEUR = 0.25;

  const bande = image(2048, 256, (ctx, largeur, hauteur) => {
    // les chiffres font le tour de la molette
    {
      const degrade = ctx.createLinearGradient(0, 0, 0, hauteur);
      degrade.addColorStop(0, '#8f969e');
      degrade.addColorStop(0.14, '#eef1f4');
      degrade.addColorStop(0.86, '#eef1f4');
      degrade.addColorStop(1, '#8f969e');
      ctx.fillStyle = degrade;
      ctx.fillRect(0, 0, largeur, hauteur);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(60,70,85,.10)';
        ctx.fillRect(0, Math.random() * hauteur, largeur, 1);
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 178px ${POLICE}`;

    for (let decalage = 0; decalage <= 10; decalage++) {
      ctx.setTransform(0, 1, -1, 0, (decalage * largeur) / 10, hauteur / 2);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.fillText(String(decalage % 10), 3, 11);
      ctx.fillStyle = '#14100e';
      ctx.fillText(String(decalage % 10), 0, 8);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(30,34,40,.7)';
      ctx.fillRect(((decalage + 0.5) * largeur) / 10 - 4, 0, 6, hauteur);
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.fillRect(((decalage + 0.5) * largeur) / 10 + 2, 0, 3, hauteur);
    }
  });

  const molettes = CODE.map((rien, i) => {
    const geometrie = new T.CylinderGeometry(RAYON, RAYON, LONGUEUR, 60, 1, true);
    geometrie.rotateZ(QUART);

    const cylindre = poser(
      new T.Mesh(
        geometrie,
        new T.MeshStandardMaterial({
          map: bande,
          metalness: 0.72,
          roughness: 0.36,
          envMap: atelier.STUDIO,
        }),
      ),
    );

    cylindre.position.set((i - 1.5) * 0.33, 0, 0.04);
    cadenas.add(cylindre);

    for (const signe of [-1, 1]) {
      // la molette est pleine : sans ça on voit à travers par le côté
      const flanc = new T.Mesh(new T.CircleGeometry(RAYON, 60), acier);
      flanc.rotation.y = signe * QUART;
      flanc.position.x = (signe * LONGUEUR) / 2;
      cylindre.add(flanc);

      const joue = new T.Mesh(new T.TorusGeometry(RAYON, 0.014, 8, 48), laiton);
      joue.rotation.y = QUART;
      joue.position.x = (signe * LONGUEUR) / 2;
      cylindre.add(joue);
    }

    return {
      m: cylindre,
      a: 0,
      veut: 0,
      cran: 0,
    };
  });

  for (const signe of [-1, 1]) {
    const repere = new T.Mesh(
      new T.ConeGeometry(0.05, 0.09, 3),
      new T.MeshStandardMaterial({
        color: '#c2201f',
        roughness: 0.5,
      }),
    );

    repere.rotation.z = signe * QUART;
    repere.position.set(signe * 0.69, 0, 0.19);
    cadenas.add(repere);
  } //

  // les 4 plaquettes sous le cadenas, le mécanisme les retourne
  const PLAQUE_Y = -0.53;
  const PLAQUE_Z = 0.16;
  const rouleau = new T.Group();
  rouleau.position.set(0, PLAQUE_Y, PLAQUE_Z);
  cadenas.add(rouleau);

  {
    const bloc = (largeur, hauteur, epaisseur, x, y, matiere = atelier.noyer) => {
      const boitier = poser(new T.Mesh(pave(largeur, hauteur, epaisseur, 0.02, 0.006), matiere));
      boitier.position.set(x, PLAQUE_Y + y, 0);
      cadenas.add(boitier);
    };
    bloc(1.44, 0.34, 0.03, 0, 0, atelier.sombre);

    for (const signe of [-1, 1]) {
      bloc(0.07, 0.37, 0.22, signe * 0.705, 0);
      bloc(1.44, 0.034, 0.13, 0, signe * 0.165);
      const palier = poser(new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.03, 28), laiton));
      palier.rotation.z = QUART;
      palier.position.set(signe * 0.745, PLAQUE_Y, PLAQUE_Z);
      cadenas.add(palier);
    }

    const axe = poser(new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 1.46, 20), acier));
    axe.rotation.z = QUART;
    rouleau.add(axe);

    [
      (x) => dessins.bougie(x, 256, 300, 2.1),
      (x) => dessins.soleil(x, 256, 256, 3),
      (x) => dessins.coeur(x, 256, 268, 3.3),
      (x) => dessins.ballon(x, 256, 200, 1.65),
    ].forEach((dessin, i) => {
      const plaquette = new T.Group();
      const plaque = poser(new T.Mesh(pave(0.27, 0.245, 0.03, 0.03, 0.008).translate(0, 0, -0.015), laiton));

      const image2 = new T.Mesh(
        plaquer(new T.ShapeGeometry(atelier.rond(0.238, 0.213, 0.02)), 0.238, 0.213),
        new T.MeshPhysicalMaterial({
          roughness: 0.5,
          clearcoat: 0.5,
          color: '#e6dfd4',
          map: image(512, 458, (ctx, largeur, hauteur) => {
            const degrade = ctx.createRadialGradient(
              largeur / 2,
              hauteur / 2,
              30,
              largeur / 2,
              hauteur / 2,
              340,
            );

            degrade.addColorStop(0, '#fffaea');
            degrade.addColorStop(1, '#f5dca8');
            ctx.fillStyle = degrade;
            ctx.fillRect(0, 0, largeur, hauteur);
            ctx.translate(0, -27);
            dessin(ctx);
          }),
        }),
      );

      image2.rotation.x = Math.PI;
      image2.position.z = -0.0165;
      plaquette.position.x = (i - 1.5) * 0.33;
      plaquette.add(plaque, image2);

      for (const posX of [-1, 1]) {
        for (const posY of [-1, 1]) {
          const piece = poser(new T.Mesh(new T.SphereGeometry(0.011, 12, 8), acier));
          piece.scale.z = 0.6;
          piece.position.set(posX * 0.108, posY * 0.095, 0.015);
          plaquette.add(piece);
        }
      }

      const objet = poser(new T.Mesh(new T.TorusGeometry(0.052, 0.008, 10, 36), laiton));
      objet.position.z = 0.016;
      plaquette.add(objet);
      rouleau.add(plaquette);
    });
  }

  // l'étiquette
  const etiquette = new T.Group();
  etiquette.position.set(-0.7, HAUT - 0.1, TAILLE / 2 + 0.03);
  etiquette.rotation.z = 0.1;
  face(0).add(etiquette);

  {
    const forme = new T.Shape();
    const LARGEUR = 0.8;
    const HAUTEUR = 0.46;
    const COUPE = 0.1;
    forme.moveTo(-LARGEUR / 2 + COUPE, 0);
    forme.lineTo(LARGEUR / 2 - COUPE, 0);
    forme.lineTo(LARGEUR / 2, -COUPE);
    forme.lineTo(LARGEUR / 2, -HAUTEUR - 0.06);
    forme.lineTo(-LARGEUR / 2, -HAUTEUR - 0.06);
    forme.lineTo(-LARGEUR / 2, -COUPE);
    forme.closePath();
    const trou = new T.Path();
    trou.absarc(0, -0.055, 0.022, 0, 7);
    forme.holes.push(trou);

    const kraft = image(1024, 666, (ctx, toileLarge, k) => {
      ctx.fillStyle = '#d3a566';
      ctx.fillRect(0, 0, toileLarge, k);
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(90,50,10,.10)' : 'rgba(255,235,200,.12)';
        ctx.fillRect(Math.random() * toileLarge, Math.random() * k, 2 + Math.random() * 12, 1.4);
      }
      ctx.save();
      ctx.translate(toileLarge / 2, k * 0.5);
      ctx.rotate(-0.03);
      const [pour, nom] = mots;
      const echellePour = 720 / pour.width;
      const echelleNom = 600 / nom.width;
      ctx.drawImage(pour, -360, (-pour.height * echellePour) / 2 - 40, 720, pour.height * echellePour);
      ctx.drawImage(nom, -290, 120, 600, nom.height * echelleNom);
      ctx.restore();
    });

    const geometrie = new T.ExtrudeGeometry(forme, {
      depth: 0.012,
      bevelEnabled: false,
    });
    const positions = geometrie.attributes.position;
    const uvs = geometrie.attributes.uv;
    for (let i = 0; i < positions.count; i++) {
      uvs.setXY(i, positions.getX(i) / LARGEUR + 0.5, 1 + positions.getY(i) / (HAUTEUR + 0.06));
    }

    etiquette.add(
      poser(
        new T.Mesh(
          geometrie,
          new T.MeshStandardMaterial({
            map: kraft,
            color: '#e6dccb',
            roughness: 0.95,
          }),
        ),
      ),
    );

    const oeillet = poser(new T.Mesh(new T.TorusGeometry(0.03, 0.0085, 12, 32), laiton));
    oeillet.position.set(0, -0.055, 0.014);
    etiquette.add(oeillet);
  }

  // la ficelle de l'étiquette, elle part sous le nœud du ruban
  const ficelle = [];

  {
    const v = (x, y, z) => new T.Vector3(x, y, z);
    const ici = (x, y, z) =>
      v(x + 0.7, y - (HAUT - 0.1), z - (TAILLE / 2 + 0.03)).applyAxisAngle(v(0, 0, 1), -0.1);

    const mats = ['#fff1d0', '#e39a1e'].map(
      (color) =>
        new T.MeshStandardMaterial({
          color,
          roughness: 0.85,
        }),
    );

    const corde = (courbe, etapes, tours, garde) =>
      mats.map((matiere, brin) => {
        const reperes = courbe.computeFrenetFrames(etapes, false);
        const pointsCourbe = courbe.getSpacedPoints(etapes);

        const spirale = pointsCourbe.map((point, i) => {
          const rotation = (i / etapes) * tours * TOUR + brin * Math.PI;
          return point
            .clone()
            .addScaledVector(reperes.normals[i], Math.cos(rotation) * 0.0068)
            .addScaledVector(reperes.binormals[i], Math.sin(rotation) * 0.0068);
        });

        const brin2 = poser(
          new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spirale), etapes, 0.0078, 7), matiere),
        );
        etiquette.add(brin2);
        if (garde) {
          ficelle.push(brin2);
        }
        return brin2;
      });

    const boucle = v(0.004, 0.06, 0.006);

    corde(
      new T.CatmullRomCurve3([
        boucle,
        v(-0.012, 0.02, 0.03),
        v(-0.004, -0.035, 0.034),
        v(0, -0.055, 0.012),
        v(0.004, -0.035, -0.014),
        v(0.014, 0.02, -0.013),
        boucle,
      ]),
      70,
      9,
    );

    corde(
      new T.CatmullRomCurve3([
        boucle,
        ici(-0.69, HAUT + 0.004, TAILLE / 2 + 0.026),
        ici(-0.665, HAUT + 0.02, TAILLE / 2 - 0.03),
        ici(-0.6, HAUT + 0.016, 0.86),
        ici(-0.47, HAUT + 0.016, 0.68),
        ici(-0.43, HAUT + 0.016, 0.5),
        ici(-0.31, HAUT + 0.018, 0.33),
        ici(-0.2, HAUT + 0.045, 0.22),
        ici(-0.07, HAUT + 0.1, 0.1),
      ]),
      300,
      40,
      true,
    );

    const noeud = poser(new T.Mesh(new T.TorusKnotGeometry(0.0125, 0.0075, 60, 8, 2, 3), mats[0]));
    noeud.position.copy(boucle);
    etiquette.add(noeud);

    for (const [origine, fin2] of [
      [-0.05, 0.035],
      [-0.034, 0.055],
    ]) {
      corde(
        new T.CatmullRomCurve3([
          boucle,
          v(origine * 0.5, boucle.y + fin2 * 0.2, 0.022),
          v(origine, boucle.y - fin2, 0.03),
        ]),
        16,
        2,
      );
    }
  }

  // un panneau par côté, dans le désordre exprès : circuit à gauche, boutons à droite, image derrière
  const PLACE = {
    1: 3,
    2: 1,
    3: 2,
  };
  const MOTIF = [1, 1, 0, 0, 1, 0, 0, 1, 1];
  let reveil = 0;
  let courant = false;
  let ouvert = false;
  let trappe = null;
  const panneaux = [];

  function panneau(k, aide, motifDos, avant = 0.05) {
    const cadre = new T.Group();
    cadre.position.set(0, 0.68, TAILLE / 2 + 0.06);
    face(PLACE[k]).add(cadre);
    atelier.cadre(cadre, {
      avant,
    });

    if (motifDos) {
      const dos = new T.Mesh(
        new T.PlaneGeometry(1.24, 1.12),
        new T.MeshStandardMaterial({
          roughness: 0.7,
          map: image(1024, 925, motifDos),
        }),
      );

      dos.rotation.y = Math.PI;
      dos.position.z = -0.022;
      cadre.add(dos);
    }

    const lui = {
      g: cadre,
      k,
      face: PLACE[k],
      aide,
      retourne: !!motifDos,
      fait: false,
      t: -1,
      image: null,
    };

    lui.gagne = () => {
      if (lui.fait) return;
      lui.fait = true;
      lui.t = -0.45;
      son('ding', 0.7);
      lui.suite?.();
      dire();
    };

    panneaux.push(lui);
    return lui;
  }

  const bouton = (objet, action) => {
    objet.traverse((options) => {
      options.userData.geste = action;
    });
    return objet;
  };

  // à gauche : le circuit
  const BONBONS = ['#ff4f93', '#ffc31f', '#1fb5a0'];

  {
    const circuit = panneau(
      1,
      () =>
        circuit.fait
          ? 'Le courant est revenu… et ce motif, il sert à quoi ?'
          : 'Amène chaque lumière à son ampoule',
      (ctx, largeur, hauteur) => {
        const degrade = ctx.createRadialGradient(largeur / 2, hauteur / 2, 60, largeur / 2, hauteur / 2, 680);
        degrade.addColorStop(0, '#fff6dc');
        degrade.addColorStop(1, '#f0d29a');
        ctx.fillStyle = degrade;
        ctx.fillRect(0, 0, largeur, hauteur);

        MOTIF.forEach((v, i) => {
          const cx = largeur / 2 + ((i % 3) - 1) * 300;
          const cy = hauteur / 2 + (((i / 3) | 0) - 1) * 285;
          const couleur = v ? BONBONS[((i % 3) + ((i / 3) | 0)) % 3] : '#6b5140';
          const reflet = ctx.createRadialGradient(cx - 30, cy - 36, 6, cx, cy, 112);
          ctx.save();
          ctx.shadowColor = 'rgba(80,40,0,.4)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 8;
          ctx.fillStyle = '#c98f2a';
          ctx.beginPath();
          ctx.arc(cx, cy, 126, 0, 7);
          ctx.fill();
          ctx.restore();
          ctx.fillStyle = '#8a5a14';
          ctx.beginPath();
          ctx.arc(cx, cy, 112, 0, 7);
          ctx.fill();
          reflet.addColorStop(0, atelier.teinter(couleur, v ? 0.7 : 0.25));
          reflet.addColorStop(0.5, couleur);
          reflet.addColorStop(1, atelier.teinter(couleur, -0.4));
          ctx.fillStyle = reflet;
          ctx.beginPath();
          ctx.arc(cx, cy, 104, 0, 7);
          ctx.fill();
        });
      },
    );

    const COTE = 5;
    const PAS = 0.212;
    const FORME = ['IILLL', 'LILIL', 'LIILI', 'LLLLL', 'LLLLI'];
    const cases = [];
    const COUL = ['#ffc21a', '#1fb9e0'];
    const VIFS = ['#fff3b0', '#c9f4ff'];
    const carreau = pave(0.206, 0.206, 0.05, 0.022, 0.01);

    const dalle = new T.MeshPhysicalMaterial({
      map: atelier.erable.map,
      color: '#d9c6a6',
      roughness: 0.5,
      clearcoat: 0.5,
    });

    const CASE = 0.103;
    const TUBE_Z = 0.058;
    const tuyau = {
      I: (rayon) => new T.CylinderGeometry(rayon, rayon, 0.206, 20, 1),
      L: (rayon) => new T.TorusGeometry(CASE, rayon, 16, 26, QUART).rotateZ(Math.PI).translate(CASE, CASE, 0),
    };
    const formes = {
      I: [tuyau.I(0.034), tuyau.I(0.017)],
      L: [tuyau.L(0.034), tuyau.L(0.017)],
    };

    const verre = new T.MeshPhysicalMaterial({
      color: '#f4e9da',
      roughness: 0.06,
      clearcoat: 1,
      transparent: true,
      opacity: 0.5,
    });

    const pleins = COUL.map(
      (ligne) =>
        new T.MeshPhysicalMaterial({
          color: ligne,
          emissive: ligne,
          emissiveIntensity: 0.55,
          roughness: 0.1,
          clearcoat: 1,
          transparent: true,
          opacity: 0.82,
        }),
    );

    const coeurs = [
      new T.MeshStandardMaterial({
        color: '#8d7a66',
        roughness: 0.7,
      }),
      ...VIFS.map(
        (ligne, lumiere) =>
          new T.MeshStandardMaterial({
            color: ligne,
            emissive: COUL[lumiere],
            emissiveIntensity: 1.3,
          }),
      ),
    ];

    const bague = new T.TorusGeometry(0.036, 0.009, 10, 24);

    const lampe = (x, ligne, numero, flanc) => {
      const ampoule = new T.Group();
      const culot = poser(new T.Mesh(new T.CylinderGeometry(0.052, 0.06, 0.05, 28), laiton));

      const eprouvette = poser(
        new T.Mesh(
          new T.SphereGeometry(0.05, 26, 18),
          new T.MeshPhysicalMaterial({
            color: COUL[numero],
            emissive: COUL[numero],
            emissiveIntensity: flanc,
            roughness: 0.08,
            clearcoat: 1,
          }),
        ),
      );

      const halo = lueur(COUL[numero], 0.34);
      culot.rotation.x = QUART;
      culot.position.z = 0.025;
      eprouvette.position.z = 0.075;
      eprouvette.scale.z = 1.15;
      halo.position.z = 0.13;
      halo.material.opacity = flanc;
      ampoule.add(culot, eprouvette, halo);
      ampoule.position.set(x, (2 - ligne) * PAS, 0.03);
      circuit.g.add(ampoule);
      return {
        m: eprouvette,
        h: halo,
      };
    };

    lampe(-0.572, 0, 0, 0.9);
    lampe(-0.572, 4, 1, 0.9);
    const ampoules = [lampe(0.572, 1, 0, 0), lampe(0.572, 4, 1, 0)];
    const DEPART = [0, 4];
    const ARRIVEE = [1, 4];

    FORME.forEach((ligne, tours) =>
      [...ligne].forEach((forme, colonne) => {
        const carre = new T.Group();
        const dalle2 = poser(new T.Mesh(carreau, dalle));
        const tube = poser(new T.Mesh(formes[forme][0], verre));
        const coeur = new T.Mesh(formes[forme][1], coeurs[0]);
        tube.position.z = coeur.position.z = TUBE_Z;
        carre.add(dalle2, coeur, tube);

        for (const [origine, fin2, lueurTuyau] of forme === 'I'
          ? [
              [0, CASE - 0.008, 1],
              [0, -CASE + 0.008, 1],
            ]
          : [
              [0, CASE - 0.008, 1],
              [CASE - 0.008, 0, 0],
            ]) {
          const anneau = new T.Mesh(bague, laiton);
          anneau.position.set(origine, fin2, TUBE_Z);
          if (lueurTuyau) {
            anneau.rotation.x = QUART;
          } else {
            anneau.rotation.y = QUART;
          }
          carre.add(anneau);
        }

        carre.position.set((colonne - 2) * PAS, (2 - tours) * PAS, 0.025);
        circuit.g.add(carre);

        const troncon = {
          f: forme,
          m: carre,
          v: tube,
          c: coeur,
          q: 0,
          a: 0,
        };

        cases.push(troncon);
        bouton(carre, () => {
          troncon.q++;
          son('pose', 0.3, 1.9);
          suivre(true);
        });
      }),
    );

    const sorties = (troncon) =>
      // 0 haut, 1 droite, 2 bas, 3 gauche
      (troncon.f === 'I' ? [0, 2] : [0, 1]).map((direction) => (direction + troncon.q) % 4);

    function suivre(joue) {
      const vus = new Map();
      const bons = [false, false];

      for (const numero of [0, 1]) {
        let ligne = DEPART[numero];
        let colonne = 0;
        let par = 3;

        while (ligne >= 0 && colonne >= 0 && ligne < COTE && colonne < COTE) {
          const troncon = cases[ligne * COTE + colonne];
          const bouts = sorties(troncon);
          if (vus.has(troncon) || !bouts.includes(par)) break;
          vus.set(troncon, numero);
          const sortie = bouts[0] === par ? bouts[1] : bouts[0];
          if (ligne === ARRIVEE[numero] && colonne === COTE - 1 && sortie === 1) {
            bons[numero] = true;
            break;
          }
          ligne += [-1, 0, 1, 0][sortie];
          colonne += [0, 1, 0, -1][sortie];
          par = (sortie + 2) % 4;
        }

        ampoules[numero].m.material.color.set(bons[numero] ? COUL[numero] : ['#a87608', '#0f6d88'][numero]);
        ampoules[numero].m.material.emissiveIntensity = bons[numero] ? 1.2 : 0;
        ampoules[numero].h.material.opacity = bons[numero] ? 1 : 0;
      }

      for (const troncon of cases) {
        const lumiere = vus.has(troncon) ? vus.get(troncon) + 1 : 0;
        troncon.v.material = lumiere ? pleins[lumiere - 1] : verre;
        troncon.c.material = coeurs[lumiere];
      }
      if (bons[0] && bons[1] && joue) {
        circuit.gagne();
      }
      return vus.size;
    }

    do {
      for (const troncon of cases) {
        troncon.a = troncon.q = Math.floor(Math.random() * 4);
      }
    } while (suivre(false) > 3);
    const sortieY = (numero) => 0.68 + (2 - ARRIVEE[numero]) * PAS;

    const jets = COUL.map((couleur, numero) => [
      mecanique.tuyau({
        face: PLACE[1],
        y: sortieY(numero),
        x0: 0.725,
        x1: 0.92,
        couleur: couleur,
      }),
      mecanique.tuyau({
        face: PLACE[2],
        y: sortieY(numero),
        x0: 0.725,
        x1: 0.92,
        couleur: couleur,
        sort: true,
      }),
    ]);

    circuit.suite = () =>
      jets.forEach(([entre, sort], numero) =>
        entre.lancer(0.15 + numero * 0.25, 0.8, () =>
          sort.lancer(0.4, 0.8, () => {
            courant = true;
            son('ding', 0.35, numero ? 1.5 : 1.2);
            reveil = 1.2;
            dire();
          }),
        ),
      ); // la lumière ressort en face, chez les boutons

    circuit.image = (dt) => {
      for (const troncon of cases) {
        troncon.a += (troncon.q - troncon.a) * Math.min(1, dt * 14);
        troncon.m.rotation.z = -troncon.a * QUART;
        troncon.m.position.z = 0.025 + 0.07 * Math.sin(Math.PI * (troncon.a % 1));
      }
    };

    circuit.etat = () => cases.map((troncon) => troncon.q % 4);

    circuit.remet = (tours, fait) => {
      cases.forEach((troncon, i) => {
        troncon.a = troncon.q = tours[i];
      });
      suivre(false);
      if (fait) {
        jets.flat().forEach((j) => j.fini());
        courant = true;
      }
    };

    circuit.essai = {
      cases,
      solution: [1, 1, 2, 1, 2, 1, 1, 3, 0, 0, 0, 1, 1, 3, 0, 1, 2, 1, 2, 0, 3, 0, 3, 0, 1],
    };
  }

  // à droite : les boutons, chacun change aussi ses voisins
  {
    const simon = panneau(2, () =>
      simon.fait
        ? ouvert
          ? "Clac ! Quelque chose s'est ouvert…"
          : ''
        : courant
          ? 'Un bouton change aussi ses voisins'
          : 'Pas de courant ici…',
    );

    const boutons = [];
    const plateau = poser(new T.Mesh(pave(1.18, 1.06, 0.03, 0.05), atelier.erable));
    plateau.position.z = 0.015;
    simon.g.add(plateau);

    for (let i = 0; i < 9; i++) {
      const couleur = BONBONS[((i % 3) + ((i / 3) | 0)) % 3];
      const support = new T.Group();

      const dome = poser(
        new T.Mesh(
          new T.SphereGeometry(0.122, 40, 20, 0, TOUR, 0, QUART),
          laque('#ffffff', {
            roughness: 0.16,
          }),
        ),
      );

      const socle = poser(
        new T.Mesh(
          new T.LatheGeometry(
            [
              [0.118, 0],
              [0.172, 0],
              [0.172, 0.02],
              [0.16, 0.042],
              [0.142, 0.05],
              [0.126, 0.044],
              [0.118, 0.02],
            ].map(([colonne, ligne]) => new T.Vector2(colonne, ligne)),
            56,
          ),
          laiton,
        ),
      );

      const halo = lueur(couleur, 0.62);
      support.rotation.x = QUART;
      support.position.set(((i % 3) - 1) * 0.37, (1 - ((i / 3) | 0)) * 0.34, 0.045);
      dome.position.y = 0.015;
      halo.rotation.x = -QUART;
      halo.position.y = 0.06;
      support.add(socle, dome, halo);
      simon.g.add(support);

      const poussoir = {
        dome,
        h: halo,
        c: new T.Color(couleur),
        on: false,
        e: 0,
        appui: 0,
      };

      boutons.push(poussoir);

      bouton(support, () => {
        poussoir.appui = 1;
        son('pose', courant ? 0.4 : 0.2, courant ? 1.5 : 0.8);
        if (!courant) return;
        appuyer(i);
        if (boutons.every((ligne, j) => ligne.on === !!MOTIF[j])) {
          simon.gagne();
        }
      });
    }

    function appuyer(i) {
      const x = i % 3;
      const y = (i / 3) | 0;
      boutons.forEach((poussoir, j) => {
        if (Math.abs((j % 3) - x) + Math.abs(((j / 3) | 0) - y) < 2) {
          poussoir.on = !poussoir.on;
        }
      });
    }

    const eteint = new T.Color('#6b5140');

    const lien = mecanique.lier({
      de: PLACE[2],
      vers: PLACE[3],
      signe: 'eclair',
      x: -0.9,
      bas: 0.6,
      dents: [14, 18, 14, 18],
      arrivee: {
        x: 0.6,
        y: 1.48,
        z: TAILLE / 2 + 0.205,
        z0: TAILLE / 2 + 0.06,
        xb: 0,
        pied: 1.325,
      },
    });

    simon.suite = () => {
      lien.lancer(0.3, 4.5, () => {
        ouvert = true;
        son('couvercle', 0.4, 1.8);
        trappe.ouvrir(0.01);
        dire();
      });
    };

    simon.essai = {
      B: boutons,
      solution: [1, 2, 4, 6, 7],
    };
    simon.etat = () => boutons.map((poussoir) => +poussoir.on);

    simon.remet = (allumes, fait) => {
      boutons.forEach((poussoir, i) => {
        poussoir.on = !!allumes[i];
        poussoir.e = allumes[i];
      });
      if (fait) {
        lien.fini();
        ouvert = true;
        trappe.ouverte();
      }
    };

    simon.image = (dt) => {
      reveil -= dt;

      for (const poussoir of boutons) {
        poussoir.e += ((poussoir.on ? 1 : 0) - poussoir.e) * Math.min(1, dt * 12);
        poussoir.appui = Math.max(0, poussoir.appui - dt * 5);
        poussoir.dome.material.color.lerpColors(eteint, poussoir.c, poussoir.e);
        poussoir.dome.material.emissive.copy(poussoir.c);
        const eclat = reveil > 0 ? Math.abs(Math.sin(reveil * 8)) * 0.8 : 0;
        poussoir.dome.material.emissiveIntensity = 0.5 * poussoir.e + eclat;
        poussoir.h.material.opacity = 0.75 * Math.max(poussoir.e, eclat);
        poussoir.dome.scale.y = 0.72 - 0.4 * poussoir.appui;
      }
    };
  }

  // derrière : l'image à remettre dans l'ordre
  {
    const puzzle = panneau(
      3,
      () => (puzzle.fait ? 'Regarde bien cette image…' : ouvert ? "Refais l'image" : "C'est bien fermé…"),
      null,
      0.1,
    );

    const PAS = 0.352;
    const COTE_IMAGE = 256;
    const tout = document.createElement('canvas');
    tout.width = tout.height = COTE_IMAGE * 3;
    peindreGateau(tout.getContext('2d'));
    const pieces = [];
    const place = (numero) => [((numero % 3) - 1) * PAS, (1 - ((numero / 3) | 0)) * PAS];
    let trou = 8;

    for (let i = 0; i < 9; i++) {
      const carre = new T.Group();

      const dessin = new T.Mesh(
        plaquer(new T.ShapeGeometry(atelier.rond(0.312, 0.312, 0.022), 6), 0.312, 0.312),
        new T.MeshPhysicalMaterial({
          roughness: 0.4,
          clearcoat: 0.5,
          clearcoatRoughness: 0.15,
          color: '#c4b9ae',
          map: image(COTE_IMAGE * 2, COTE_IMAGE * 2, (ctx) => {
            ctx.drawImage(
              tout,
              (i % 3) * COTE_IMAGE,
              ((i / 3) | 0) * COTE_IMAGE,
              COTE_IMAGE,
              COTE_IMAGE,
              0,
              0,
              COTE_IMAGE * 2,
              COTE_IMAGE * 2,
            );
          }),
        }),
      );

      dessin.position.z = 0.0615;
      carre.add(poser(new T.Mesh(pave(0.342, 0.342, 0.06, 0.035, 0.014), atelier.erable)), dessin);
      dessin.receiveShadow = true;
      puzzle.g.add(carre);

      const piece = {
        i,
        n: i,
        m: carre,
        x: 0,
        y: 0,
      };

      if (i === 8) {
        puzzle.dernier = piece;
      }
      pieces.push(piece);

      bouton(carre, () => {
        if (ouvert && i < 8 && voisins(trou).includes(piece.n)) {
          [piece.n, trou] = [trou, piece.n];
          puzzle.dernier.n = trou;
          son('froisse', 0.12, 2.2);
          if (pieces.every((quart) => quart.n === quart.i)) {
            envoler();
            puzzle.gagne();
          }
        }
      });
    }

    const voisins = (numero) =>
      [numero % 3 ? numero - 1 : -1, numero % 3 < 2 ? numero + 1 : -1, numero - 3, numero + 3].filter(
        (v) => v >= 0 && v < 9,
      );
    const chemin = [];
    let avant = -1;

    for (let k = 0; k < 50; k++) {
      const v = voisins(trou).filter((rang) => rang !== avant);
      const numero = v[Math.floor(Math.random() * v.length)];
      const piece = pieces.find((autre) => autre.n === numero && autre.i !== 8);
      chemin.unshift(piece);
      avant = trou;
      piece.n = trou;
      trou = numero;
      puzzle.dernier.n = trou;
    }

    if (pieces.every((autre) => autre.n === autre.i)) {
      const piece = pieces.find((autre) => autre.n === 5);
      [piece.n, trou] = [8, 5];
      puzzle.dernier.n = 5;
      chemin.length = 0;
      chemin.push(piece);
    }

    for (const piece of pieces) {
      [piece.x, piece.y] = place(piece.n);
    }
    puzzle.essai = {
      chemin,
      T8: pieces,
    };

    const lien = mecanique.lier({
      de: PLACE[3],
      vers: 0,
      signe: 'lune',
      x: -0.9,
      bas: 0.6,
      dents: [18, 14, 18, 14],
      arrivee: {
        x: -0.93,
        y: 0.25,
        z: TAILLE / 2 + PLAQUE_Z,
        z0: TAILLE / 2 - 0.01,
        xb: -0.74,
        verrou: false,
      },
      tours: 3.5,
    });

    lien.tour = (progres) => {
      rouleau.rotation.x = progres;
    };

    puzzle.suite = () => {
      lien.lancer(0.25, 5, () => {
        son('ding', 0.5, 1.3);
        dire();
      });
    };

    puzzle.etat = () => pieces.map((piece) => piece.n);

    puzzle.remet = (places, fait) => {
      pieces.forEach((piece, i) => {
        piece.n = places[i];
        [piece.x, piece.y] = place(piece.n);
      });
      trou = puzzle.dernier.n;
      if (fait) {
        envoler();
        vol = 1;
        lien.fini();
      }
    };

    trappe = creerTrappe({
      parent: puzzle.g,
      z: 0.15,
      sol: 0.13 / 1.1,
      laiton,
      image,
      poser,
      son,
    });

    // le dernier morceau attend sur la trappe, puis s'envole dans le trou
    const dernier = puzzle.dernier.m;
    trappe.axe.add(dernier);
    dernier.position.set(0.36, 0.23, -0.0225);
    dernier.rotation.set(Math.PI, 0, 0.12);
    const arrivee = new T.Vector3(...place(8), 0.024);
    const droit = new T.Quaternion();
    let depart = null;
    let penche = null;
    let vol = -1;

    function envoler() {
      puzzle.g.attach(dernier);
      depart = dernier.position.clone();
      penche = dernier.quaternion.clone();
      vol = 0;
    }

    function voler(dt) {
      const avant = vol;
      vol = Math.min(1, vol + dt / 1.1);
      const k = doux(vol);
      dernier.position.lerpVectors(depart, arrivee, k);
      dernier.position.z += 0.3 * Math.sin(Math.PI * k); // il passe devant le cadre
      dernier.quaternion.slerpQuaternions(penche, droit, doux(borne(vol * 1.25)));
      if (avant < 1 && vol === 1) {
        son('pose', 0.55, 1.4);
      }
    }

    puzzle.image = (dt) => {
      if (vol >= 0) {
        voler(dt);
      }
      for (const piece of pieces) {
        if (piece === puzzle.dernier) continue;
        const [cibleX, cibleY] = place(piece.n);
        const v = Math.min(1, dt * 16);
        piece.x += (cibleX - piece.x) * v;
        piece.y += (cibleY - piece.y) * v;
        piece.m.position.set(piece.x, piece.y, 0.024);
      }

      trappe.image(dt);
    };
  }

  // souris et doigt : une molette, sinon on tourne le paquet
  const DEVANT = -0.3;
  let prise = null;
  let geste = null;
  let sens = 1;
  let cote = 0;
  let angle = repos;
  let veut = repos;
  let depart = 0;
  let departX = 0;
  let departY = 0;
  let bouge = false;
  let fin = -1;
  let k = 0;
  let debut = false;
  let actif = true;
  let tourne = false;
  let muet = 0;
  const cotes = () => ((cote % 4) + 4) % 4;
  const chiffre = (molette) => ((Math.round(molette.veut / (TOUR / 10)) % 10) + 10) % 10;

  const demarrer = () => {
    if (!debut) {
      son('froisse', 0.18);
    }
    debut = true;
    veut = DEVANT;
  };

  const dire = () => {
    if (fin >= 0) return;
    if (!debut) {
      consigne('Touche le cadeau');
      return;
    }
    const enCours = panneaux.find((autre) => autre.face === (4 - cotes()) % 4);
    const faits = panneaux.filter((autre) => autre.fait).length;

    consigne(
      enCours
        ? enCours.aide()
        : faits === 3
          ? '4 chiffres… et 4 petits dessins'
          : faits || tourne
            ? 'Il manque encore des indices'
            : 'Un cadenas ! Tourne le paquet',
    );
  };

  function verifier() {
    if (fin < 0 && molettes.every((molette, i) => chiffre(molette) === CODE[i])) {
      fin = 0;
      son('ding', 0.8);
      consigne('31/12… ton anniversaire !');
    }
  }

  function ranger() {
    paquet.rotation.y = repos;
    mecanique.retirer();
    paquet.attach(etiquette);
    k = 0;
    actif = false;
    cadenas.removeFromParent();
    panneaux.forEach((lui) => lui.g.parent.removeFromParent());
  }

  return {
    // pour la sauvegarde
    get etat() {
      return debut
        ? {
            c: cote,
            m: molettes.map(chiffre),
            p: panneaux.map((lui) => [lui.etat(), +lui.fait]),
          }
        : null;
    },
    get resolu() {
      return !actif || fin >= 0;
    },
    remettre(sauvegarde) {
      debut = true;
      k = 1;
      cote = sauvegarde.c;
      tourne = cote !== 0;
      angle = veut = DEVANT + cote * QUART;
      molettes.forEach((molette, i) => {
        molette.a = molette.veut = (sauvegarde.m[i] * TOUR) / 10;
        molette.cran = sauvegarde.m[i];
      });

      panneaux.forEach((lui, i) => {
        const [jeu, fini] = sauvegarde.p[i];
        lui.fait = !!fini;
        lui.remet(jeu, lui.fait);

        if (fini) {
          lui.t = 1;
          if (lui.retourne) {
            lui.g.rotation.y = Math.PI;
          }
        }
      });

      verifier();
    },
    ranger() {
      for (const lui of ficelle) {
        lui.geometry.setDrawRange(0, Math.round(lui.geometry.index.count / 420) * 42);
      }
      etiquette.position.set(-0.85, 0.02, TAILLE / 2 + 0.58);
      etiquette.rotation.set(-QUART, 0, 0.35);
      ranger();
    },
    get actif() {
      return actif;
    },
    get k() {
      return doux(k);
    },
    dire,
    bas(rayon, x, y) {
      departX = x;
      departY = y;
      bouge = false;
      geste = null;
      if (!debut) {
        demarrer();
        dire();
        return;
      }
      if (fin >= 0) return;
      const t = rayon
        .intersectObjects([cadenas, ...panneaux.map((visee) => visee.g)], true)
        .find((autre) => autre.object.visible);
      const molette = t && molettes.find((autre) => autre.m === t.object || autre.m === t.object.parent);

      const touche =
        t &&
        panneaux.find((autre) => {
          let objet = t.object;
          while (objet && objet !== autre.g) {
            objet = objet.parent;
          }
          return objet;
        });

      if (touche && !touche.fait) {
        geste = t.object.userData.geste || null;
      }
      prise = molette || 'paquet';
      depart = molette ? molette.veut : veut;
      sens = molette && cadenas.worldToLocal(t.point.clone()).y < -0.05 ? -1 : 1;
    },
    glisse(x, y) {
      if (!prise) return;
      if (Math.hypot(x - departX, y - departY) > 10) {
        bouge = true;
      }

      if (prise === 'paquet') {
        if (bouge) {
          veut = depart + (x - departX) * 0.008;
        }
      } else {
        prise.veut = depart + (y - departY) * 0.016;
      }
    },
    haut(x) {
      if (!prise) return;

      if (prise === 'paquet' && !bouge) {
        geste?.();
      } else if (prise === 'paquet') {
        const ecart = x - departX;
        if (Math.abs(ecart) > 35) {
          cote += Math.sign(ecart) * Math.max(1, Math.round((Math.abs(ecart) * 0.008) / QUART));
          tourne = true;
        }
        veut = DEVANT + cote * QUART;
        dire();
      } else {
        if (!bouge) {
          prise.veut = depart + (sens * TOUR) / 10;
        }
        prise.veut = (Math.round(prise.veut / (TOUR / 10)) * TOUR) / 10;
        verifier();
      }

      prise = null;
    },
    get cle() {
      const [signatures, finis, i] = [1, 2, 3].map((devant) => panneaux.find((lui) => lui.k === devant));
      const flanc = (4 - cotes()) % 4;
      const v = flanc && panneaux.find((lui) => lui.face === flanc).k;
      if (v === 0) return !debut ? 'debut' : i.fait ? 'cadenas' : 'cadenas_tot';
      if (v === 1) return !signatures.fait ? 'circuit' : finis.fait ? 'fini' : 'motif';
      if (v === 2) return !finis.fait ? (courant ? 'boutons' : 'sans_courant') : i.fait ? 'fini' : 'signe';
      return i.fait ? 'gateau' : ouvert ? 'image' : 'trappe';
    },
    panneaux,
    motif: MOTIF,
    get fini() {
      return fin >= 0;
    },
    code(chiffres) {
      demarrer();
      chiffres.forEach((valeur, i) => {
        molettes[i].veut = (valeur * TOUR) / 10;
      });
      verifier();
    },
    face(numero) {
      demarrer();
      cote = numero;
      tourne = true;
      veut = DEVANT + numero * QUART;
      dire();
    },
    // pour les essais
    image(dt) {
      if (!actif) return;
      muet -= dt;
      mecanique.image(dt);

      for (const lui of panneaux) {
        lui.image(dt);

        if (lui.fait && lui.retourne && lui.t < 1) {
          const precedent = lui.t;
          lui.t = Math.min(1, lui.t + dt / 1.1);
          if (precedent < 0 && lui.t >= 0) {
            son('deplie', 0.5);
            dire();
          }
          const enfonce = doux(borne(lui.t));
          lui.g.rotation.y = Math.PI * enfonce;
          lui.g.position.z = TAILLE / 2 + 0.06 + 0.7 * Math.sin(Math.PI * enfonce);
        }
      }

      for (const molette of molettes) {
        molette.a += (molette.veut - molette.a) * Math.min(1, dt * 16);
        molette.m.rotation.x = molette.a;
        const cran = Math.round(molette.a / (TOUR / 10));

        if (cran !== molette.cran) {
          molette.cran = cran;
          if (muet <= 0) {
            muet = 0.05;
            son('pose', 0.22, 2.6);
          }
        }
      }

      if (debut && fin < 0) {
        k = Math.min(1, k + dt / 1.1);
      }
      if (fin < 0) {
        angle += (veut - angle) * Math.min(1, dt * 9);
        paquet.rotation.y = angle;
        return;
      }
      const avant = fin;
      fin += dt;
      const passe = (flanc) => avant < flanc && fin >= flanc;
      const secousse = Math.max(0, fin - 0.5);
      const ouvre = borne((fin - 0.95) / 0.45);
      const chute = Math.max(0, fin - 1.65);
      const GRAVITE = 3.4;
      const SOL = 0.36; // ouverture du cadenas : l'anse saute, pivote, puis tout tombe
      anse.position.y =
        0.3 + (secousse ? 0.17 * (1 - Math.exp(-11 * secousse) * Math.cos(24 * secousse)) : 0);
      anse.rotation.y = 2.05 * (1 - (1 - ouvre) ** 3);
      if (passe(0.5)) {
        son('couvercle', 0.7, 1.7);
      }
      if (passe(0.95)) {
        son('pose', 0.3, 1.9);
      }
      const duree1 = Math.sqrt((CADENAS_Y - SOL) / GRAVITE);
      const duree2 = 0.52;
      const u = chute - duree1;
      const apres = u - duree2;

      const y =
        chute < duree1
          ? CADENAS_Y - GRAVITE * chute * chute
          : u < duree2
            ? SOL + GRAVITE * u * (duree2 - u)
            : SOL + GRAVITE * Math.max(0, apres) * Math.max(0, 0.3 - apres);

      cadenas.position.set(
        -(chute * 1.1 + chute * chute * 1.15),
        y,
        TAILLE / 2 + 0.5 * borne(chute / 0.25) + chute * 0.7,
      );
      cadenas.rotation.set(
        -0.35 * borne(chute / 0.4),
        0.25 * borne(chute / 0.5),
        0.04 * Math.sin(secousse * 42) * Math.exp(-secousse * 7) + chute * 2.3,
      );
      if (passe(1.65 + duree1)) {
        son('pose', 0.85);
      }
      if (passe(1.65 + duree1 + duree2)) {
        son('pose', 0.5, 1.15);
      }
      cadenas.visible = chute < 1.9;
      const attente = Math.max(0, fin - 1.85);
      const glisse = borne(attente / 0.55);

      for (const lui of ficelle) {
        lui.geometry.setDrawRange(
          0,
          Math.round((lui.geometry.index.count / 42) * (1 - 0.9 * borne(attente / 0.28))) * 42,
        );
      }

      etiquette.position.set(
        -0.7 - 0.15 * glisse,
        Math.max(0.02, HAUT - 0.1 - 5.6 * attente * attente),
        TAILLE / 2 + 0.03 + 0.55 * doux(glisse),
      );
      etiquette.rotation.set(-QUART * doux(glisse), 0, 0.1 + 0.25 * glisse);
      const attente2 = Math.max(0, fin - 1.35);
      for (const { g: lumiere } of panneaux) {
        lumiere.position.y = 0.68 - 4 * attente2 * attente2;
      }
      mecanique.tomber(4 * attente2 * attente2);
      if (passe(1.75)) {
        son('pose', 0.5, 0.8);
      }
      const but = repos + Math.round((angle - repos) / TOUR) * TOUR;
      if (fin > 2.1) {
        angle += (but - angle) * Math.min(1, dt * 4);
        k = Math.max(0, k - dt / 1.3);
      }
      paquet.rotation.y = angle;
      if (fin > 3.8) {
        ranger();
        consigne('Tire sur le ruban');
      }
    },
  };
}
