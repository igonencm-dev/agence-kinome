"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPath, t } from "../lib/i18n";
import { contexteSuivi, formulaireEnvoye } from "../lib/suivi";
import { estSpam } from "../lib/spam";

type Etat = "idle" | "envoi" | "succes" | "erreur";

// Attributs inconnus de React : passés tels quels au DOM.
const OUTIL_FORMULAIRE = {
  toolname: "demander_un_devis_kinome",
  tooldescription:
    "Envoyer une demande à l'Agence Kinome (agence de communication à Genève) : prénom, nom, e-mail, entreprise, besoin (logo, site, identité…) et message. Réponse sous 24 h ouvrées.",
} as Record<string, string>;

export default function ContactForm() {
  const [etat, setEtat] = useState<Etat>("idle");
  const [erreurMsg, setErreurMsg] = useState<string>("");

  // Détection de la locale via le path. Marche pour /contact/ ET /en/contact/.
  const locale = getLocaleFromPath(usePathname() ?? "/");

  // Besoin prérempli depuis un lien d'offre (11/11/2026) : /contact/?besoin=Carte%20de%20vœux%202027
  const [besoin, setBesoin] = useState("");
  useEffect(() => {
    const valeur = new URLSearchParams(window.location.search).get("besoin");
    if (valeur) setBesoin(valeur.slice(0, 200));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (etat === "envoi") return;

    const form = e.currentTarget;
    const data = new FormData(form);

    // Honeypot anti-bot : si rempli, on simule un succès sans envoyer
    if ((data.get("website") as string)?.length) {
      setEtat("succes");
      return;
    }

    const source = ((data.get("source") as string) ?? "").trim();

    const payload = {
      prenom: (data.get("prenom") as string) ?? "",
      nom: (data.get("nom") as string) ?? "",
      email: (data.get("email") as string) ?? "",
      societe: (data.get("societe") as string) ?? "",
      besoin: (data.get("besoin") as string) ?? "",
      message:
        ((data.get("message") as string) ?? "") +
        (source ? `\n\nComment nous avez-vous connus : ${source}` : ""),
      // Tableau de bord /admin/ : la demande est reliée à la visite (et à
      // tout le parcours du visiteur s'il a accepté la mesure d'audience).
      origine: source,
      chemin: window.location.pathname,
      ...contexteSuivi(),
    };

    setEtat("envoi");
    setErreurMsg("");

    try {
      const res = await fetch("/api/contact.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (res.ok && json?.ok) {
        // Spam (filtre identique au serveur) : même écran de succès, aucune conversion comptée
        if (!estSpam(payload.email, [payload.prenom, payload.nom, payload.email, payload.societe, payload.besoin, payload.message, payload.origine])) {
          formulaireEnvoye("contact");
        }
        setEtat("succes");
        form.reset();
        setBesoin("");
      } else {
        setEtat("erreur");
        setErreurMsg(json?.error ?? t("form_error_generic", locale));
      }
    } catch {
      setEtat("erreur");
      setErreurMsg(t("form_error_network", locale));
    }
  }

  if (etat === "succes") {
    return (
      <div className="rounded-[24px] bg-kinome-dark p-[clamp(24px,5vw,60px)] text-center text-white">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-kinome-cream">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-kinome-black"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 className="mb-4 font-heading text-[2rem] font-semibold">
          {t("form_success_title", locale)}
        </h2>
        <p className="mx-auto mb-2 max-w-[400px] font-body text-[clamp(15px,1.1vw,17px)] font-light leading-[1.6]">
          {t("form_success_text", locale)}
        </p>
        <p className="mx-auto max-w-[400px] font-body text-[0.95rem] font-light leading-[1.6] opacity-80">
          {t("form_success_email", locale)}
        </p>
        <button
          type="button"
          onClick={() => setEtat("idle")}
          className="mt-8 cursor-pointer rounded-full border-2 border-kinome-cream bg-transparent px-10 py-3 font-heading text-[0.95rem] font-semibold text-white transition-colors hover:bg-kinome-cream hover:text-kinome-black"
        >
          {t("form_send_another", locale)}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-[24px] bg-kinome-dark p-[clamp(24px,5vw,60px)] text-white">
      <h2 className="mb-10 text-center font-heading text-[2.2rem] font-semibold">
        {t("form_title", locale)}
      </h2>
      {/* Attributs WebMCP déclaratifs (25/11/2026) : un agent IA du navigateur peut proposer
          de remplir ce formulaire pour le visiteur ; l'envoi reste celui du visiteur. */}
      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate data-suivi-form="contact" {...OUTIL_FORMULAIRE}>
        {/* Honeypot caché — les bots le remplissent, pas les humains */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "-5000px",
            width: "1px",
            height: "1px",
            overflow: "hidden",
          }}
        >
          <label>
            {t("form_honeypot", locale)}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
        </div>

        <div>
          <label htmlFor="cf-prenom" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_first_name", locale)}
          </label>
          <input
            id="cf-prenom"
            type="text"
            name="prenom"
            placeholder={t("form_first_name", locale)}
            required
            maxLength={80}
            autoComplete="given-name"
            className="w-full rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>
        <div>
          <label htmlFor="cf-nom" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_last_name", locale)}
          </label>
          <input
            id="cf-nom"
            type="text"
            name="nom"
            placeholder={t("form_last_name", locale)}
            required
            maxLength={80}
            autoComplete="family-name"
            className="w-full rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>
        <div>
          <label htmlFor="cf-email" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_email", locale)}
          </label>
          <input
            id="cf-email"
            type="email"
            name="email"
            placeholder={t("form_email", locale)}
            required
            autoComplete="email"
            className="w-full rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>
        <div>
          <label htmlFor="cf-societe" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_company", locale)}
          </label>
          <input
            id="cf-societe"
            type="text"
            name="societe"
            placeholder={t("form_company", locale)}
            required
            maxLength={120}
            autoComplete="organization"
            className="w-full rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>
        <div>
          <label htmlFor="cf-besoin" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_need", locale)}
          </label>
          <input
            id="cf-besoin"
            type="text"
            name="besoin"
            value={besoin}
            onChange={(e) => setBesoin(e.target.value)}
            placeholder={t("form_need", locale)}
            maxLength={200}
            className="w-full rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>
        {/* Attribution : d'où vient le lead ? (optionnel, ajouté au message) */}
        <div>
          <label htmlFor="cf-source" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_source", locale)}
          </label>
          <select
            id="cf-source"
            name="source"
            defaultValue=""
            className="w-full cursor-pointer rounded-[12px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none focus-visible:ring-2 focus-visible:ring-kinome-accent"
          >
            <option value="">{t("form_source", locale)}</option>
            <option value={t("form_source_google", locale)}>{t("form_source_google", locale)}</option>
            <option value={t("form_source_ai", locale)}>{t("form_source_ai", locale)}</option>
            <option value={t("form_source_social", locale)}>{t("form_source_social", locale)}</option>
            <option value={t("form_source_referral", locale)}>{t("form_source_referral", locale)}</option>
            <option value={t("form_source_event", locale)}>{t("form_source_event", locale)}</option>
            <option value={t("form_source_other", locale)}>{t("form_source_other", locale)}</option>
          </select>
        </div>

        <div>
          <label htmlFor="cf-message" className="mb-1.5 block pl-1 font-body text-[0.8rem] font-medium text-white/70">
            {t("form_message", locale)}
          </label>
          <textarea
            id="cf-message"
            name="message"
            placeholder={t("form_message", locale)}
            required
            rows={6}
            minLength={10}
            maxLength={5000}
            className="w-full resize-none rounded-[15px] bg-kinome-cream px-5 py-4 font-body text-[1rem] text-kinome-black outline-none placeholder:text-[#9f9f9f] focus-visible:ring-2 focus-visible:ring-kinome-accent"
          />
        </div>

        {etat === "erreur" && (
          <p
            role="alert"
            className="rounded-[12px] bg-[#3a1f1f] px-4 py-3 font-body text-[0.95rem] text-[#ffb3b3]"
          >
            {erreurMsg}
          </p>
        )}

        <p className="mt-2 text-center font-body text-[0.85rem] font-light leading-[1.5] opacity-70">
          {t("form_consent", locale)}
        </p>

        <div className="mt-2 flex justify-center">
          <button
            type="submit"
            disabled={etat === "envoi"}
            className="cursor-pointer rounded-full border-2 border-kinome-cream bg-transparent px-12 py-3 font-heading text-[1rem] font-semibold text-white transition-colors hover:bg-kinome-cream hover:text-kinome-black disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-white"
          >
            {etat === "envoi"
              ? t("form_submitting", locale)
              : t("form_submit", locale)}
          </button>
        </div>
      </form>
    </div>
  );
}
