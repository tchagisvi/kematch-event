/**
 * Legal and information pages (French). TEMPLATES to be completed and validated by KEMATCH EVENT
 * and a legal advisor before commercial use — no legal compliance is claimed.
 */
export interface InfoPage {
  title: string;
  sections: { heading: string; body: string }[];
}

const TODO = "[à compléter par KEMATCH EVENT]";

export const INFO_PAGES: Record<string, InfoPage> = {
  "mentions-legales": {
    title: "Mentions légales",
    sections: [
      { heading: "Éditeur du site", body: `KEMATCH EVENT — forme juridique ${TODO} — siège social ${TODO}, Belgique — numéro d'entreprise (BCE) ${TODO} — TVA ${TODO}.` },
      { heading: "Contact", body: `E-mail : ${TODO} — Téléphone / WhatsApp : ${TODO}.` },
      { heading: "Hébergement", body: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Base de données : Neon (Postgres managé)." },
      { heading: "Propriété intellectuelle", body: "Le logo, le nom KEMATCH EVENT et les contenus du site sont la propriété de KEMATCH EVENT. Les visuels produits actuels sont des illustrations." },
    ],
  },
  cgv: {
    title: "Conditions générales de vente",
    sections: [
      { heading: "1. Objet", body: "Les présentes conditions régissent les commandes de produits traiteur (mignardises, bouchées salées, boissons) et les demandes de devis pour prestations événementielles passées sur ce site." },
      { heading: "2. Commandes", body: "Toute commande passée en ligne est enregistrée avec le statut « en attente ». Elle ne devient ferme qu'après confirmation par KEMATCH EVENT (e-mail, téléphone ou WhatsApp)." },
      { heading: "3. Prix", body: "Les prix affichés sont indiqués en euros TVA comprise, à titre indicatif. Le prix définitif est celui confirmé par KEMATCH EVENT. Les prestations sur mesure (gâteaux, décoration, bar à cocktails) font l'objet d'un devis." },
      { heading: "4. Paiement", body: "Aucun paiement n'est encaissé sur le site. Les modalités (virement, Bancontact, acompte pour les événements) sont communiquées lors de la confirmation." },
      { heading: "5. Livraison et retrait", body: "Livraison selon les zones et frais indiqués lors de la commande, ou retrait à l'atelier. Un délai de préparation minimum s'applique selon les produits." },
      { heading: "6. Annulation", body: `Conditions d'annulation et de remboursement : ${TODO}.` },
      { heading: "7. Boissons alcoolisées", body: "La vente d'alcool est interdite aux mineurs de moins de 18 ans pour les spiritueux (16 ans pour la bière et le vin). Les cocktails alcoolisés sont proposés uniquement sur devis, avec vérification de l'âge." },
      { heading: "8. Droit applicable", body: "Droit belge. Tribunaux compétents : " + TODO + "." },
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité",
    sections: [
      { heading: "Données collectées", body: "Nom, e-mail, téléphone, adresse de livraison et détails de l'événement, uniquement pour traiter votre commande ou votre demande de devis." },
      { heading: "Base légale", body: "Exécution d'un contrat ou de mesures précontractuelles (art. 6.1.b RGPD)." },
      { heading: "Conservation", body: `Les données sont conservées pendant la durée nécessaire au traitement et aux obligations comptables (${TODO}).` },
      { heading: "Sous-traitants", body: "Vercel (hébergement), Neon (base de données), Resend (e-mails de notification, si activé). Aucune donnée n'est vendue." },
      { heading: "Vos droits", body: `Accès, rectification, effacement, opposition : écrivez à ${TODO}. Vous pouvez aussi saisir l'Autorité de protection des données (APD, Belgique).` },
    ],
  },
  cookies: {
    title: "Politique cookies",
    sections: [
      { heading: "Cookies utilisés", body: "Ce site n'utilise aucun cookie publicitaire ni de mesure d'audience. Il utilise uniquement le stockage local du navigateur pour votre panier, votre langue et votre brouillon de devis, et un cookie de session strictement nécessaire pour l'espace administrateur." },
    ],
  },
  livraison: {
    title: "Conditions de livraison",
    sections: [
      { heading: "Zones et frais", body: "Retrait à l'atelier : gratuit. Bruxelles : 15 € (gratuit dès 300 €). Brabant wallon / flamand : 25 € (gratuit dès 500 €). Autres provinces de Wallonie ou de Flandre : 40 € (gratuit dès 800 €). Tarifs indicatifs à valider." },
      { heading: "Délais", body: "Délai de préparation minimum : 2 jours pour le catalogue, 3 jours pour les mocktails Signature, 7 jours pour les demandes de devis événementielles." },
      { heading: "Créneaux", body: "Matin (9h–12h), après-midi (12h–17h) ou soirée (17h–20h)." },
    ],
  },
  allergenes: {
    title: "Informations allergènes",
    sections: [
      { heading: "Information importante", body: "Nos préparations peuvent contenir les 14 allergènes réglementaires (gluten, crustacés, œufs, poissons, arachides, soja, lait, fruits à coque, céleri, moutarde, sésame, sulfites, lupin, mollusques). La liste exacte par produit est en cours de validation et vous sera communiquée sur demande avant toute commande." },
      { heading: "Allergies et régimes", body: "Signalez toute allergie dans les remarques de votre commande ou de votre devis : nous vous contacterons." },
    ],
  },
};
