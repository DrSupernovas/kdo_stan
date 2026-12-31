// le code de la carte : chiffré dans carte.bin, la clé est à la fin du lien (après le #)
export async function lireSecret() {
  let cle = location.hash.match(/[\w-]{43}/)?.[0];
  try {
    // s'il revient plus tard par une adresse coupée, la carte s'ouvre quand même
    if (cle) {
      localStorage.setItem('kdo_stan_fin', cle);
    } else {
      cle = localStorage.getItem('kdo_stan_fin');
    }
  } catch {}
  if (!cle) return null;

  try {
    const octets = await (await fetch('carte.bin')).arrayBuffer();
    const brute = Uint8Array.from(atob(cle.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const aes = await crypto.subtle.importKey('raw', brute, 'AES-GCM', false, ['decrypt']);
    const iv = octets.slice(0, 12);
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aes, octets.slice(12));
    const secret = JSON.parse(new TextDecoder().decode(clair));

    const barres = new Image();
    barres.src = `data:image/png;base64,${secret.barres}`;
    await barres.decode();
    return { ...secret, barres };
  } catch (erreur) {
    console.error(erreur);
    return null;
  }
}
