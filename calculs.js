// petits calculs utilisés partout
import * as T from './lib/three.module.js';

export const V = (x, y, z) => new T.Vector3(x, y, z);

const hasard = (() => {
  let graine = 20261224;
  return () => {
    graine = (graine * 1664525 + 1013904223) >>> 0;
    return graine / 4294967296;
  };
})();

export const entre = (mini, maxi) => mini + (maxi - mini) * hasard();

export const doux = (t) => t * t * (3 - 2 * t);

export const borne = (t) => Math.min(1, Math.max(0, t));

export const toile = (largeur, hauteur, dessin) => {
  const support = document.createElement('canvas');
  support.width = largeur;
  support.height = hauteur;
  dessin(support.getContext('2d'), largeur, hauteur);
  return support;
};
