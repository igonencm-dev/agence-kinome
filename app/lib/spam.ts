/**
 * Filtre anti-spam des formulaires (08/12/2026), copie de celui de
 * public/api/contact.php : e-mail en « .my.id », OU lien dont l'hôte finit
 * par « .online », OU « /mkt/ » dans une URL.
 *
 * Côté navigateur, la demande part quand même (le serveur la range au statut
 * spam sans envoyer d'e-mail) : ce filtre sert seulement à ne pas compter de
 * conversion (suivi interne, GA4) pour ces envois.
 */
export function estSpam(email: string, champs: Array<string | null | undefined>): boolean {
  if (email.trim().toLowerCase().endsWith(".my.id")) return true;
  for (const texte of champs) {
    if (!texte) continue;
    if (/(?:https?:\/\/|[a-z0-9-]\.[a-z]{2,})[^\s<>"']*\/mkt\//i.test(texte)) return true;
    for (const m of texte.matchAll(/(?:https?:\/\/|www\.)([^\s/?#<>"']+)/gi)) {
      let hote = m[1].toLowerCase();
      hote = hote.slice(hote.lastIndexOf("@") + 1);
      hote = hote.replace(/:\d*$/, "").replace(/[.,;:!)\]}]+$/, "");
      if (hote.endsWith(".online")) return true;
    }
    if (/(?<![@\w.-])(?:[a-z0-9-]+\.)+online(?::\d+)?\//i.test(texte)) return true;
  }
  return false;
}
