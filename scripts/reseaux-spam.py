#!/usr/bin/env python3
"""Régénère public/api/_reseaux.php : plages d'adresses des loueurs de serveurs
utilisés par le robot de spam du formulaire (vague du 26/12/2026).
Source : plages annoncées, stat.ripe.net. Usage : python3 scripts/reseaux-spam.py
Pour ajouter un réseau, compléter RESEAUX."""
import ipaddress, json, pathlib, urllib.request

RESEAUX = {62240: "Clouvider", 202656: "XServerCloud", 44559: "IT Hostline"}
SORTIE = pathlib.Path(__file__).resolve().parent.parent / "public/api/_reseaux.php"

v4, v6 = [], []
for asn, nom in RESEAUX.items():
    url = f"https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS{asn}"
    with urllib.request.urlopen(url, timeout=60) as r:
        prefixes = [p["prefix"] for p in json.load(r)["data"]["prefixes"]]
    if not prefixes:
        raise SystemExit(f"Aucune plage reçue pour {nom} : fichier inchangé.")
    for p in prefixes:
        n = ipaddress.ip_network(p)
        # garde-fou : jamais une plage démesurée (erreur d'annonce)
        if n.prefixlen < (12 if n.version == 4 else 24):
            raise SystemExit(f"Plage anormalement grande : {p}. Fichier inchangé.")
        (v4 if n.version == 4 else v6).append(n)

def bornes(reseaux):
    out = []
    for n in ipaddress.collapse_addresses(reseaux):
        a, b = n.network_address.packed.hex(), n.broadcast_address.packed.hex()
        if out and int(out[-1][1], 16) + 1 == int(a, 16):
            out[-1][1] = b
        else:
            out.append([a, b])
    return out

def php(liste):
    return "\n".join(f"    ['{a}', '{b}']," for a, b in liste)

SORTIE.write_text(f"""<?php
/**
 * Réseaux de serveurs loués d'où part le robot de spam du formulaire :
 * {", ".join(f"{n} (AS{a})" for a, n in RESEAUX.items())}.
 * Fichier GÉNÉRÉ par scripts/reseaux-spam.py : ne pas modifier à la main.
 * Le site reste lisible depuis ces réseaux ; seuls le formulaire (contact.php)
 * et la mesure d'audience (t.php) les refusent.
 */

declare(strict_types=1);

// Bornes [première adresse, dernière adresse] en hexadécimal, triées.
const KN_RESEAUX_V4 = [
{php(bornes(v4))}
];
const KN_RESEAUX_V6 = [
{php(bornes(v6))}
];

function kn_reseau_bloque(string $ip): bool
{{
    $brut = @inet_pton($ip);
    if ($brut === false) {{
        return false;
    }}
    // IPv4 écrite en IPv6 (::ffff:a.b.c.d)
    if (strlen($brut) === 16 && str_starts_with($brut, str_repeat("\\0", 10) . "\\xff\\xff")) {{
        $brut = substr($brut, 12);
    }}
    $hex = bin2hex($brut);
    $liste = strlen($brut) === 4 ? KN_RESEAUX_V4 : KN_RESEAUX_V6;
    $bas = 0;
    $haut = count($liste) - 1;
    while ($bas <= $haut) {{
        $milieu = intdiv($bas + $haut, 2);
        if (strcmp($hex, $liste[$milieu][0]) < 0) {{
            $haut = $milieu - 1;
        }} elseif (strcmp($hex, $liste[$milieu][1]) > 0) {{
            $bas = $milieu + 1;
        }} else {{
            return true;
        }}
    }}
    return false;
}}
""")
print(len(bornes(v4)), "plages IPv4,", len(bornes(v6)), "plages IPv6")
