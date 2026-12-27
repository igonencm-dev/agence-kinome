/**
 * Filtre anti-spam des formulaires (08/12/2026, élargi le 27/12/2026), copie
 * de public/api/_spam.php : modifier les deux ensemble.
 *
 * Côté navigateur, la demande part quand même (le serveur la range au statut
 * spam sans envoyer d'e-mail) : ce filtre sert seulement à ne pas compter de
 * conversion (suivi interne, GA4) pour ces envois.
 */
const HOTES = [
  "share.google", "bit.ly", "tinyurl.com", "t.co", "is.gd", "v.gd", "cutt.ly", "rb.gy",
  "ow.ly", "shorturl.at", "rebrand.ly", "tiny.cc", "s.id", "t.me", "telegra.ph",
];
const EMAILS = ["my.id", "euploading.com"];

const correspond = (hote: string, domaines: string[]) =>
  domaines.some((d) => hote === d || hote.endsWith(`.${d}`));

function hotes(texte: string): string[] {
  const liste: string[] = [];
  for (const m of texte.matchAll(/(?:https?:\/\/|www\.)([^\s/?#<>"']+)/gi)) {
    let hote = m[1].toLowerCase();
    hote = hote.slice(hote.lastIndexOf("@") + 1);
    liste.push(hote.replace(/:\d*$/, "").replace(/[.,;:!)\]}]+$/, ""));
  }
  for (const m of texte.matchAll(/(?<![@\w./-])((?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?\//gi)) {
    liste.push(m[1].toLowerCase());
  }
  return liste;
}

export function estSpam(email: string, champs: Array<string | null | undefined>): boolean {
  const adresse = email.trim().toLowerCase();
  if (correspond(adresse.slice(adresse.lastIndexOf("@") + 1), EMAILS)) return true;
  for (const texte of champs) {
    if (!texte) continue;
    if (/(?:https?:\/\/|[a-z0-9-]\.[a-z]{2,})[^\s<>"']*\/mkt\//i.test(texte)) return true;
    if (hotes(texte).some((h) => h.endsWith(".online") || correspond(h, HOTES))) return true;
    if (/>\s*https?:\/\//i.test(texte)) return true;
    if (
      /https?:\/\//i.test(texte) &&
      /prize winner|you.{1,3}ve won|you.{1,3}re (?:a|the) (?:winner|lucky)|your prize|(?:cash|grand|special) prize|claim your (?:reward|prize|gift)|lucky you/i.test(texte)
    ) return true;
  }
  return false;
}
