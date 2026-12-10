"""Grille des prix Kinome en PDF (public/documents/grille-tarifs-kinome-2026.pdf).

Les prix et délais viennent des pages service du site (/services/...) et de la
source de vérité du chatbot, qui les reprend. Ils font foi : si une page service
change, corriger ici puis relancer `python3 scripts/grille-tarifs.py`.
Garder app/lib/agents.ts aligné sur les mêmes valeurs.
"""
from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer

SORTIE = Path(__file__).resolve().parent.parent / "public/documents/grille-tarifs-kinome-2026.pdf"
MISE_A_JOUR = "10 décembre 2026"
ACCENT = colors.HexColor("#e04034")
CREME = colors.HexColor("#f3efe6")
GRIS = colors.HexColor("#555555")
NB = " "

def n(t: str) -> str:
    """Espaces insécables : milliers, avant CHF, avant les deux-points."""
    import re
    t = re.sub(r"(\d) (\d{3})", lambda m: m.group(1) + NB + m.group(2), t)
    t = t.replace(" CHF", NB + "CHF").replace(" :", NB + ":").replace(" /", NB + "/")
    return t

SECTIONS = [
    ("Marque et identité", [
        ("Création de logo", "Brief, recherche, 3 à 5 concepts, affinage de la piste retenue, pack logo complet et brandbook", "1 500 à 5 000 CHF", "2 à 3 semaines"),
        ("Identité visuelle complète", "Logo, palette, typographies, charte graphique de 30 à 60 pages, gabarits (réseaux sociaux, présentations, papeterie)", "4 000 à 15 000 CHF", "4 à 6 semaines"),
        ("Refonte d'identité", "Logo retravaillé ou nouveau, charte et déclinaisons, selon ce qui est gardé", "3 000 à 15 000 CHF", "selon le périmètre"),
        ("Stratégie de marque", "Entretiens, recherche marché, ateliers de positionnement, plateforme de marque", "sur devis", "cadrage de 3 à 5 semaines"),
        ("Branding complet", "Stratégie de marque et identité visuelle", "8 000 à 25 000 CHF", "selon le périmètre"),
        ("Branding 360°", "Stratégie, identité visuelle et site internet", "dès 15 000 CHF", "selon le périmètre"),
    ]),
    ("Site internet", [
        ("Landing page", "Une page, conception, développement, formulaire", "1 500 à 4 500 CHF", "selon le périmètre"),
        ("Site vitrine", "Design, développement, contenus, SEO de base, back-office et formation, selon le nombre de pages et le sur-mesure", "3 000 à 12 000 CHF", "6 à 10 semaines"),
        ("Boutique en ligne", "Catalogue, paiements, livraison, intégrations", "8 000 à 30 000 CHF", "selon le catalogue et les intégrations"),
        ("Refonte d'un site existant", "Audit, redesign, migration, préservation du référencement", "dès 3 000 CHF", "selon le périmètre"),
    ]),
    ("Visibilité", [
        ("Audit SEO", "Audit technique, contenus, mots-clés, plan d'action", "800 à 3 000 CHF", "selon la taille du site"),
        ("Accompagnement SEO mensuel", "Contenus, optimisations techniques, suivi", "800 à 2 500 CHF / mois", "positions durables en 3 à 6 mois"),
        ("Réseaux sociaux", "Ligne éditoriale, production des contenus, community management, rapport mensuel, 4 à 12 publications par mois", "dès 1 500 CHF / mois", "mensuel"),
        ("Carte de vœux d'entreprise", "Déclinaison de votre identité, fichiers d'impression et versions numériques", "quelques centaines de CHF", "sur devis"),
    ]),
]

def main():
    st_titre = ParagraphStyle("t", fontName="Helvetica", fontSize=20, leading=24, spaceAfter=4)
    st_intro = ParagraphStyle("i", fontName="Helvetica", fontSize=9.5, leading=13, textColor=GRIS)
    st_h = ParagraphStyle("h", fontName="Helvetica", fontSize=11.5, leading=15, spaceBefore=10, spaceAfter=4)
    st_c = ParagraphStyle("c", fontName="Helvetica", fontSize=8, leading=10.5)
    st_e = ParagraphStyle("e", fontName="Helvetica", fontSize=8, leading=10.5, textColor=GRIS)
    st_note = ParagraphStyle("n", fontName="Helvetica", fontSize=9, leading=12.5)
    st_pied = ParagraphStyle("p", fontName="Helvetica", fontSize=7, leading=9, textColor=GRIS)

    def entete(c, doc):
        c.saveState()
        c.setFillColor(ACCENT); c.rect(18 * mm, A4[1] - 14 * mm, A4[0] - 36 * mm, 1.2 * mm, stroke=0, fill=1)
        c.setFont("Helvetica", 7); c.setFillColor(GRIS)
        c.drawCentredString(A4[0] / 2, 10 * mm, n("Agence Kinome Sàrl · Route de Jussy 35, 1226 Thônex, Genève · contact@agence-kinome.ch · +41 78 265 20 14 · agence-kinome.ch"))
        c.restoreState()

    doc = SimpleDocTemplate(str(SORTIE), pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=20 * mm, bottomMargin=16 * mm,
                            title="Grille des prix 2026, Agence Kinome", author="Agence Kinome")
    el = [Paragraph("Grille des prix 2026", st_titre),
          Paragraph(n("Agence Kinome, agence de communication à Genève. Fourchettes indicatives en francs suisses, hors TVA, telles qu'elles sont publiées sur nos pages service. Chaque projet reçoit un devis détaillé après un premier échange de 30 minutes, offert."), st_intro)]
    larg = [38 * mm, 70 * mm, 30 * mm, 32 * mm]
    for titre, lignes in SECTIONS:
        el.append(Paragraph(titre, st_h))
        data = [[Paragraph(x, st_e) for x in ("Prestation", "Ce qui est compris", "Fourchette", "Délai indicatif")]]
        for nom, comp, prix, delai in lignes:
            data.append([Paragraph(n(nom), st_c), Paragraph(n(comp), st_c), Paragraph(n(prix), st_c), Paragraph(n(delai), st_c)])
        t = Table(data, colWidths=larg, repeatRows=1)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), CREME),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LINEBELOW", (0, 1), (-1, -1), 0.4, colors.HexColor("#dddddd")),
            ("TOPPADDING", (0, 0), (-1, -1), 3.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
        ]))
        el.append(t)
    el += [Spacer(1, 8), Paragraph("Comment lire cette grille", st_h),
           Paragraph(n("Le bas d'une fourchette correspond à un périmètre resserré, le haut à un projet complet. Les projets se facturent au forfait, avec des étapes validées une à une. Taux horaire pour les missions ponctuelles : 120 à 250 CHF selon l'expertise."), st_note),
           Spacer(1, 4),
           Paragraph(n(f"Document mis à jour le {MISE_A_JOUR}. Le détail de chaque prestation est sur agence-kinome.ch/services/."), st_pied)]
    doc.build(el, onFirstPage=entete, onLaterPages=entete)
    print(SORTIE)

if __name__ == "__main__":
    main()
