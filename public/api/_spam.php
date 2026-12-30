<?php
/**
 * Filtre anti-spam du formulaire de contact (08/12/2026, élargi le 27/12/2026).
 *
 * Une demande reconnue ici est rangée au statut « spam » du CRM : aucun e-mail
 * ne part, ni à l'équipe, ni à l'adresse saisie. Le visiteur voit la même
 * réponse qu'une vraie demande. Copie côté navigateur : app/lib/spam.ts.
 */

declare(strict_types=1);

// Raccourcisseurs et liens de partage : ils masquent la destination.
const KN_SPAM_HOTES = [
    'share.google', 'bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'v.gd', 'cutt.ly', 'rb.gy',
    'ow.ly', 'shorturl.at', 'rebrand.ly', 'tiny.cc', 's.id', 't.me', 'telegra.ph',
];
const KN_SPAM_EMAILS = ['my.id', 'euploading.com'];

/** @return string[] hôtes des liens d'un texte, avec ou sans https:// */
function kn_spam_hotes(string $texte): array
{
    $hotes = [];
    if (preg_match_all('~(?:https?://|www\.)([^\s/?#<>"\']+)~iu', $texte, $m)) {
        foreach ($m[1] as $hote) {
            $hote = strtolower($hote);
            $hote = substr($hote, (int) strrpos('@' . $hote, '@'));   // retire un éventuel « user@ »
            $hotes[] = rtrim((string) preg_replace('~:\d*$~', '', $hote), '.,;:!)]}');
        }
    }
    // Lien sans schéma : domaine.tld/chemin
    if (preg_match_all('~(?<![@\w./-])((?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?/~iu', $texte, $m)) {
        foreach ($m[1] as $hote) {
            $hotes[] = strtolower($hote);
        }
    }
    return $hotes;
}

function kn_spam_domaine(string $hote, array $domaines): bool
{
    foreach ($domaines as $d) {
        if ($hote === $d || str_ends_with($hote, '.' . $d)) {
            return true;
        }
    }
    return false;
}

function kn_contact_est_spam(string $email, array $champs): bool
{
    $domaine = strtolower(substr($email, (int) strrpos('@' . $email, '@')));
    if (kn_spam_domaine($domaine, KN_SPAM_EMAILS)) {
        return true;
    }
    foreach ($champs as $texte) {
        if (!is_string($texte) || $texte === '') {
            continue;
        }
        // « /mkt/ » dans une URL (avec ou sans https://)
        if (preg_match('~(?:https?://|[a-z0-9-]\.[a-z]{2,})[^\s<>"\']*/mkt/~iu', $texte)) {
            return true;
        }
        foreach (kn_spam_hotes($texte) as $hote) {
            if (str_ends_with($hote, '.online') || kn_spam_domaine($hote, KN_SPAM_HOTES)) {
                return true;
            }
        }
        // Vague du 26/12/2026 : « Prize winner> https://… », « -> https://… << »
        if (preg_match('~>\s*https?://~iu', $texte)) {
            return true;
        }
        if (preg_match('~https?://~iu', $texte)
            && preg_match('~prize winner|you.{1,3}ve won|you.{1,3}re (?:a|the) (?:winner|lucky)|your prize|(?:cash|grand|special) prize|claim your (?:reward|prize|gift)|lucky you~iu', $texte)) {
            return true;
        }
    }
    return false;
}

/** Un lien, dans n'importe quel champ (pendant une vague d'envois : mention « À vérifier », jamais spam). */
function kn_contact_a_un_lien(array $champs): bool
{
    foreach ($champs as $texte) {
        if (is_string($texte) && kn_spam_hotes($texte)) {
            return true;
        }
    }
    return false;
}

/**
 * Vague en cours : 3 envois du formulaire dans l'heure ou 8 dans la journée,
 * toutes adresses IP confondues (le site en reçoit normalement quelques-uns par mois).
 */
function kn_contact_vague(PDO $db): bool
{
    $q = $db->prepare("SELECT COUNT(*) FROM leads WHERE formulaire = 'contact' AND date >= ?");
    foreach ([[3600, 3], [86400, 8]] as [$secondes, $max]) {
        $q->execute([(int) round((microtime(true) - $secondes) * 1000)]);
        if ((int) $q->fetchColumn() >= $max) {
            return true;
        }
    }
    return false;
}
